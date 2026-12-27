import { clamp, type Track } from "./track.ts";
import type { Car, Input } from "./sim.ts";
export const pitSide = (t: Track) => (t.id < 3 ? -1 : 1);
export const team = (id: number) => Math.floor(id / 2);
// Tandem service spots share one garage frontage.
export const boxAt = (id: number) => -12 - 5.4 * id;
export const entry = -230,
  exit = 55;
function ease(x: number) {
  const u = clamp(x, 0, 1);
  return u * u * (3 - 2 * u);
}
export function pitStep(t: Track, c: Car, a: Input, wet: number, h: number) {
  if (a.pit && !c.armed && !c.inLane) c.pit = c.pit === -1 ? 0 : -1;
  c.armed = a.pit;
  const box = boxAt(c.id);
  const distance = c.s - (c.lap + 1) * t.length;
  if (
    !c.inLane &&
    c.pit === -1 &&
    ((distance >= entry && distance < entry + 3) ||
      (distance === box && c.v === 0))
  ) {
    c.inLane = true;
    c.pitLine = (c.lap + 1) * t.length;
    c.entryOffset = c.d;
    c.changed = 0;
    c.side = 0;
    c.invalid = true;
  }
  if (!c.inLane) return false;
  const s = c.s - c.pitLine;
  const approach = c.pit < 0;
  if (approach && s >= box - 1e-6) {
    c.pit = 3;
    c.v = 0;
  }
  if (c.pit > 0) {
    c.changed |= (a.wheels ?? 0) & 15;
    c.pit = Math.max(0, c.pit - h);
    if (!c.pit && a.wheels !== undefined && c.changed !== 15) c.pit = h;
    if (!c.pit) {
      c.tyre = wet > 0.67 ? 4 : wet > 0.25 ? 3 : 1;
      c.wear = 0;
      c.temp = 68;
    }
  } else {
    const target = approach
      ? Math.min(20, Math.sqrt(32 * Math.max(0, box - s)))
      : 20;
    c.v += clamp(target - c.v, -40 * h, 10 * h);
    c.s = approach ? Math.min(c.pitLine + box, c.s + h * c.v) : c.s + h * c.v;
  }
  const at = c.s - c.pitLine;
  const enter = ease((at - entry) / 78);
  const leave = ease((at - 3) / (exit - 3));
  const bay = ease(1 - Math.abs(at - box) / 10);
  c.d =
    c.entryOffset * (1 - enter) +
    pitSide(t) * ((14 + 3.5 * bay) * enter * (1 - leave) + 5 * leave);
  c.turn = c.yaw = c.pitch = c.roll = 0;
  if (at >= exit) {
    c.inLane = false;
    c.changed = 0;
  }
  return true;
}
