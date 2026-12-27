import { clamp, wrap, type Track } from "./track.ts";
export const dt = 1 / 60;
export const idle = {
  steer: 0,
  gas: 0,
  brake: 0,
  boost: false,
  zone: false,
  pit: false,
};
export type Input = typeof idle;
export const compounds = ["Soft", "Medium", "Hard", "Intermediate", "Wet"];
export function car(id = 0) {
  return {
    id,
    s: -id * 6,
    d: id ? (id % 2 ? 3 : -3) : 0,
    v: 0,
    side: 0,
    turn: 0,
    lap: 0,
    ticks: 0,
    last: 0,
    best: 0,
    gate: 1,
    invalid: false,
    charge: 100,
    tyre: 1,
    wear: 0,
    temp: 65,
    pit: 0,
    armed: false,
    yaw: 0,
    pitch: 0,
    roll: 0,
    power: 0,
    brakes: 0,
    energy: 0,
    wing: 0,
    finish: 0,
    draft: 0,
  };
}
export type Car = ReturnType<typeof car>;
export function zoneAt(s: number, t: Track) {
  return (wrap(s, t.length) / t.length) % 0.5 < 0.1;
}
export function step(t: Track, c: Car, a: Input, wet = 0, h = dt) {
  if (c.finish) return;
  const p = t.sample(c.s),
    s = c.s;
  if (a.pit && !c.armed && c.pit === 0) c.pit = -1;
  c.armed = a.pit;
  if (c.pit < 0 && wrap(c.s, t.length) > t.length - 28) {
    c.pit = 3;
    c.v = 0;
    c.side = 0;
  }
  if (c.pit > 0) {
    c.ticks++;
    c.pit = Math.max(0, c.pit - h);
    if (!c.pit) {
      c.tyre = wet > 0.67 ? 4 : wet > 0.25 ? 3 : 1;
      c.wear = 0;
      c.temp = 68;
    }
    return;
  }
  const zone = a.zone && zoneAt(s, t) && wet < 0.38;
  const boost = a.boost && c.charge > 1;
  c.charge = clamp(
    c.charge + h * (boost ? -18 + c.energy : 2 + a.brake * (8 + c.energy)),
    0,
    100,
  );
  c.turn += (a.steer - c.turn) * (1 - Math.exp(-10 * h));
  const grip =
    ([1.08, 1, 0.97, 0.9, 0.79][c.tyre] -
      wet * [0.62, 0.56, 0.55, 0.24, 0.05][c.tyre]) *
    (1 - c.wear * 0.38) *
    (1 - clamp(Math.abs(c.temp - 84) - 20, 0, 40) * 0.006);
  const aero = c.v * c.v * 0.003 * (1 + c.wing * 0.15) * (1 - c.draft * 0.22);
  const limit = (19 + aero) * grip;
  const accel =
    clamp(
      a.gas * (12 + c.power) + (boost ? 6 : 0) - a.brake * (25 + c.brakes),
      -limit * (1 + c.brakes * 0.035),
      limit,
    ) -
    0.9 -
    c.v * c.v * (zone ? 0.0012 : 0.0018) * (1 + c.wing * 0.1 - c.draft * 0.18) -
    9.8 * p.grade;
  c.v = clamp(c.v + h * accel, 0, 94);
  const lateral = Math.sqrt(Math.max(0, limit ** 2 - accel ** 2 * 0.5));
  const turnForce = clamp(c.turn * Math.min(c.v * 3, 40), -lateral, lateral);
  c.side +=
    h *
    (turnForce -
      p.curve * c.v * c.v -
      p.bank * 9.8 -
      c.side * (3.8 - a.brake * 0.8) * grip);
  c.yaw += (clamp(c.side * 0.017 + c.turn * 0.11, -0.4, 0.4) - c.yaw) * h * 9;
  c.roll += (turnForce * 0.002 - c.roll) * h * 6;
  c.pitch += (accel * 0.002 - c.pitch) * h * 6;
  c.temp +=
    h *
    (65 + Math.abs(turnForce) * 1.6 + 18 * a.brake - 18 * wet - c.temp) *
    0.09;
  c.wear = Math.min(
    1,
    c.wear +
      (c.v * h * (1 + Math.abs(c.side) * 0.2)) /
        [7500, 12000, 18000, 10000, 8000][c.tyre],
  );
  c.d += c.side * h;
  if (Math.abs(c.d) > 8) {
    c.v *= Math.exp(-1.6 * h);
    c.invalid = true;
    if (Math.abs(c.d) > 10) {
      c.d = Math.sign(c.d) * 10;
      c.side *= -0.25;
    }
  }
  c.s += c.v * h;
  c.ticks++;
  if (c.s >= (c.lap + c.gate / 8) * t.length) c.gate++;
  if (c.s >= (c.lap + 1) * t.length) {
    c.last = c.invalid || c.gate !== 9 ? 0 : c.ticks;
    if (c.last && (!c.best || c.last < c.best)) c.best = c.last;
    c.lap++;
    c.gate = 1;
    c.ticks = 0;
    c.invalid = false;
  }
}
export function contacts(t: Track, cars: Car[]) {
  for (const c of cars) c.draft = 0;
  for (let i = 0; i < cars.length; i++)
    for (let j = i + 1; j < cars.length; j++) {
      let a = cars[i],
        b = cars[j];
      if (a.finish || b.finish || a.pit > 0 || b.pit > 0) continue;
      let gap = wrap(b.s - a.s + t.length / 2, t.length) - t.length / 2;
      if (gap < 0) {
        [a, b] = [b, a];
        gap = -gap;
      }
      const dx = b.d - a.d;
      if (Math.abs(dx) < 2.5 && gap < 32)
        a.draft = Math.max(a.draft, 1 - gap / 32);
      if (gap >= 4.6 || Math.abs(dx) >= 2.3) continue;
      if (gap > 2.6 && Math.abs(dx) < 1.8) {
        const impact = Math.max(0, a.v - b.v) * 0.6;
        a.v -= impact;
        b.v += impact;
        a.s -= 4.6 - gap;
      } else {
        const dir = Math.sign(dx) || 1,
          impulse = Math.max(0, (a.side - b.side) * dir) * 0.65;
        a.side -= impulse * dir;
        b.side += impulse * dir;
        const push = (2.3 - Math.abs(dx)) * 0.5 * dir;
        a.d = clamp(a.d - push, -10, 10);
        b.d = clamp(b.d + push, -10, 10);
      }
    }
}
