import { test } from "node:test";
import assert from "node:assert/strict";
import { Race, standard } from "../src/race.ts";
import { circuit } from "../src/track.ts";
test("20 simulated minutes with changing weather and twelve drivers", () => {
  const r = new Race(circuit(0), {
    ...standard,
    laps: 100,
    grid: 12,
    weather: 2,
  });
  for (let i = 0; i < 72000; i++) r.update([]);
  assert.equal(r.tick, 72000);
  assert.ok(
    r.cars.every(
      (c) => c.lap > 5 && Number.isFinite(c.v) && Math.abs(c.d) <= 10,
    ),
  );
});
test("22-car race runs through the first finisher", () => {
  const r = new Race(circuit(3), { ...standard, grid: 22, weather: 1 });
  for (let i = 0; i < 18000 && !r.done; i++) r.update([]);
  assert.ok(r.done);
  assert.ok(r.cars.every((c) => Number.isFinite(c.v) && Math.abs(c.d) <= 10));
});
