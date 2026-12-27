import { test } from "node:test";
import assert from "node:assert/strict";
import { car, step, idle } from "../src/sim.ts";
import { circuit } from "../src/track.ts";
test("valid lap and missed gates", () => {
  const t = circuit(0),
    c = car();
  c.s = t.length - 0.2;
  c.v = 40;
  step(t, c, idle);
  assert.equal(c.last, 0);
  const a = car();
  for (let k = 0; k < 13000 && !a.lap; k++) {
    const steer = (t.sample(a.s).curve * a.v * a.v) / 40;
    step(t, a, { ...idle, gas: a.v < 18 ? 1 : 0, steer });
  }
  assert.equal(a.lap, 1);
  assert.ok(a.best > 0);
});
