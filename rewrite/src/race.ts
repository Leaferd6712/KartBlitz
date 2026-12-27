import { pace } from "./pace.ts";
import { coefficients } from "./braking.ts";
import { type Track, clamp, wrap } from "./track.ts";
import { type Car, type Input, car, step, idle, contacts, dt } from "./sim.ts";
export type Mode =
  | "Quick race"
  | "Custom race"
  | "Time trial"
  | "Shootout"
  | "Split screen"
  | "Online";
export type Setup = {
  mode: Mode;
  grid: number;
  laps: number;
  weather: number;
  difficulty: number;
  tyre: number;
  wing: number;
  power: number;
};
export const standard: Setup = {
  mode: "Quick race",
  grid: 4,
  laps: 1,
  weather: 0,
  difficulty: 1,
  tyre: 1,
  wing: 0,
  power: 0,
};
export const rank = (a: Car, b: Car) =>
  a.finish && b.finish
    ? a.finish - b.finish
    : a.finish
      ? -1
      : b.finish
        ? 1
        : b.s - a.s;
export function ai(
  t: Track,
  c: Car,
  cars: Car[],
  wet: number,
  difficulty: number,
) {
  const [dry, rain] = pace[t.id];
  const strength =
    (dry + (rain - dry) * wet) *
    (0.84 + 0.08 * difficulty - ((c.id * 7) % 11) * 0.003);
  const [b0, b1, b2, b3] = coefficients;
  const learned = b0 + b1 * wet + b2 * wet * wet + (b3 * c.v * c.v) / 6400;
  const fallback = 26 - 10 * wet;
  // Blend cautiously because the training runs used level, straight asphalt.
  const braking =
    Number.isFinite(learned) && learned > 0
      ? fallback * 0.8 + clamp(0.7 / learned, 14, 32) * 0.2
      : fallback;
  let target = 85 * strength;
  for (let i = 0; i <= 220; i += 10) {
    const curve = Math.abs(t.sample(c.s + i).curve);
    const limit = Math.sqrt((19 - 7 * wet) / (curve + 0.0001)) * strength;
    target = Math.min(target, Math.sqrt(limit ** 2 + i * braking));
  }
  let lane = Math.sin(c.s * 0.008 + c.id) * 0.8;
  for (const other of cars) {
    if (other === c || other.finish || other.inLane) continue;
    const gap = wrap(other.s - c.s + t.length / 2, t.length) - t.length / 2;
    if (gap > 0 && gap < 22 && Math.abs(other.d - c.d) < 2.8) {
      lane = other.d + (other.d > 0 ? -3.5 : 3.5);
      if (gap < 7) target = Math.min(target, other.v - 2);
    } else if (Math.abs(gap) < 5 && Math.abs(c.d - other.d) < 3)
      lane = c.d + Math.sign(c.d - other.d);
  }
  if (Math.abs(c.d) > 5) target *= 0.6;
  const p = t.sample(c.s + c.v * 0.07);
  const steer = clamp(
    (p.curve * c.v * c.v + p.bank * 9.8 + (lane - c.d) * 6 - c.side * 1.65) /
      Math.max(1, Math.min(c.v * 3, 40)),
    -1,
    1,
  );
  return {
    steer,
    gas: clamp((target - c.v) * 0.5, 0, 1),
    brake: clamp((c.v - target - 1) * 0.25, 0, 1),
    zone: true,
    boost: c.v > 33 && target > c.v + 3 && Math.abs(steer) < 0.25,
    pit:
      c.wear > 0.82 || (wet > 0.63 && c.tyre < 3) || (wet < 0.14 && c.tyre > 2),
  };
}
export class Race {
  t: Track;
  opts: Setup;
  cars: Car[];
  players: number;
  tick = 0;
  rain = 0;
  surface = new Array<number>(32).fill(0);
  line = [...this.surface];
  done = false;
  recording: number[][] = [];
  ghost: number[][] = [];
  best = 0;
  constructor(t: Track, opts: Setup) {
    this.t = t;
    this.opts = opts;
    this.players = opts.mode === "Split screen" ? 2 : 1;
    if (opts.mode === "Time trial") this.recording = [];
    const solo = opts.mode === "Time trial";
    this.cars = Array.from(
      { length: solo ? 1 : opts.mode === "Split screen" ? 2 : opts.grid },
      (_, i) => car(i),
    );
    for (const c of this.cars) {
      c.tyre = opts.weather === 1 ? 4 : opts.tyre;
      c.power =
        solo || opts.mode === "Split screen" || opts.mode === "Online"
          ? 0
          : opts.power;
      c.wing = opts.wing;
    }
    if (opts.weather === 1) {
      this.surface.fill(0.85);
      this.line.fill(0.85);
    }
  }
  sector(c: Car) {
    return Math.floor((wrap(c.s, this.t.length) / this.t.length) * 32) % 32;
  }
  wet(c: Car) {
    return (Math.abs(c.d) < 2 ? this.line : this.surface)[this.sector(c)];
  }
  update(inputs: Input[]) {
    if (this.done) return;
    this.tick++;
    const { weather, mode, laps, difficulty } = this.opts;
    this.rain =
      weather === 2
        ? clamp(1.5 * Math.sin((this.tick * dt * Math.PI) / 54), 0, 1)
        : weather;
    for (let i = 0; i < 32; i++) {
      const change =
        dt *
        (this.rain * 0.055 - (1 - this.rain) * (0.014 + 0.003 * Math.sin(i)));
      this.surface[i] = clamp(this.surface[i] + change, 0, 1);
      this.line[i] = clamp(this.line[i] + change, 0, this.surface[i]);
    }
    for (const c of this.cars) {
      if (c.finish) continue;
      const wet = this.wet(c),
        a = inputs[c.id] ?? ai(this.t, c, this.cars, wet, difficulty);
      if (Math.abs(c.d) < 2 && c.v > 3) this.line[this.sector(c)] *= 0.9997;
      const lap = c.lap;
      if (mode === "Time trial" && c.ticks % 3 === 0 && c.ticks < 60 * 1200)
        this.recording.push([
          +wrap(c.s, this.t.length).toFixed(2),
          +c.d.toFixed(2),
        ]);
      step(this.t, c, a, wet);
      if (c.lap > lap) {
        if (mode === "Time trial") {
          if (c.last && (!this.best || c.last < this.best)) {
            this.best = c.last;
            this.ghost = this.recording;
          }
          this.recording = [];
        } else if (c.lap >= laps) c.finish = this.tick;
      }
    }
    contacts(this.t, this.cars);
    this.done = this.cars.slice(0, this.players).every((c) => c.finish);
  }
}
export const award = (place: number, grid: number) =>
  50 + Math.round((100 * (grid - place)) / Math.max(1, grid - 1));
