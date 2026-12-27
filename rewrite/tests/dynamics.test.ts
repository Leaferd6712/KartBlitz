import { test } from "node:test";
import assert from "node:assert/strict";
import { car, step, idle, contacts } from "../src/sim.ts";
import { circuit } from "../src/track.ts";
const t = circuit(1);
test("same recorded input at 30, 60 and 120 fps", () => {
  function replay(fps: number) {
    let tick = 0;
    const c = car();
    for (let frame = 1; frame <= fps * 10; frame++)
      while (tick < Math.floor((frame * 60) / fps)) {
        step(t, c, { ...idle, gas: 1, steer: Math.sin(tick++ / 90) });
      }
    return c;
  }
  assert.deepEqual(replay(30), replay(60));
  assert.deepEqual(replay(60), replay(120));
});
test("60 and 120 Hz integration agree on straight acceleration", () => {
  function drive(hz: number) {
    const c = car();
    for (let i = 0; i < 2 * hz; i++) step(t, c, { ...idle, gas: 1 }, 0, 1 / hz);
    return c;
  }
  assert.ok(Math.abs(drive(60).s - drive(120).s) < 0.3);
});
test("momentum transfer and different decks", () => {
  const a = car(),
    b = car(1);
  b.d = 0;
  b.s = 4;
  a.v = 40;
  b.v = 10;
  contacts(t, [a, b]);
  assert.ok(b.v > 10);
  assert.equal(a.v + b.v, 50);
  b.s = t.length / 2;
  const old = b.v;
  contacts(t, [a, b]);
  assert.equal(b.v, old);
  assert.ok(Math.abs(t.sample(t.length / 8).y) > 20);
});
test("Port Azure cars can cross on separate decks without contact", () => {
  const track = circuit(7),
    a = car(),
    b = car(1);
  a.s = 175;
  b.s = 1193;
  b.d = 0;
  a.v = 32;
  b.v = 12;
  const p = track.sample(a.s),
    q = track.sample(b.s);
  assert.ok(Math.hypot(p.x - q.x, p.z - q.z) < 0.5);
  assert.ok(p.y - q.y > 12);
  for (let i = 0; i < 30; i++) {
    contacts(track, [a, b]);
    step(track, a, idle);
    step(track, b, idle);
  }
  assert.ok(a.v > 29 && b.v < 12 && b.v > 10);
});
