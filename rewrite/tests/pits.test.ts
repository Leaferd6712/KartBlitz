import { test } from "node:test";
import assert from "node:assert/strict";
import { circuit } from "../src/track.ts";
import { car, step, idle } from "../src/sim.ts";
import { team, entry, boxAt } from "../src/pits.ts";
test("paired garages and four distinct wheel changes before pit exit", () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5].map(team), [0, 0, 1, 1, 2, 2]);
  for (let id = 0; id < 22; id += 2) assert.ok(boxAt(id) - boxAt(id + 1) > 5);
  for (let i = 0; i < 8; i++)
    for (const id of [0, 5, 21]) {
      const c = car(id),
        t = circuit(i);
      c.s = t.length + entry;
      c.v = 75;
      c.wear = 0.8;
      c.gate = 8;
      step(t, c, { ...idle, pit: true, wheels: 0 });
      assert.ok(c.inLane);
      for (let n = 0; n < 1200 && c.pit < 0; n++)
        step(t, c, { ...idle, wheels: 0 });
      assert.ok(c.pit > 0);
      assert.ok(Math.abs(c.s - t.length - boxAt(id)) < 0.001);
      assert.equal(Math.abs(c.d), 17.5);
      for (let n = 0; n < 220; n++) step(t, c, { ...idle, wheels: 7 }, 1);
      assert.equal(c.v, 0);
      assert.equal(c.wear, 0.8);
      step(t, c, { ...idle, wheels: 15 }, 1);
      assert.equal(c.wear, 0);
      assert.equal(c.tyre, 4);
      for (let n = 0; n < 900 && c.inLane; n++)
        step(t, c, { ...idle, wheels: 0 });
      assert.equal(c.inLane, false);
      assert.equal(c.lap, 1);
      assert.equal(c.last, 0);
    }
});
