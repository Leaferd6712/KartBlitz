import { test } from "node:test";
import assert from "node:assert/strict";
import { Race, standard } from "../src/race.ts";
import { circuit } from "../src/track.ts";
import { idle } from "../src/sim.ts";
test("12 car grid completes wet transition, line dries, no runaway poses", () => {
  const r = new Race(circuit(0), {
    ...standard,
    grid: 12,
    weather: 2,
    laps: 3,
  });
  for (let i = 0; i < 3600; i++) r.update([]);
  assert.ok(r.surface.some((w, i) => w > r.line[i]));
  assert.ok(r.cars.every((c) => c.s > 0 && Math.abs(c.d) <= 10));
  for (let i = 0; i < 18000 && !r.done; i++) r.update([]);
  assert.ok(r.done);
});
test("equal trials, pit service and progression", () => {
  const t = circuit(0),
    trial = new Race(t, { ...standard, mode: "Time trial", power: 2 });
  assert.equal(trial.cars[0].power, 0);
  const race = new Race(t, { ...standard, power: 2, weather: 1 });
  const c = race.cars[0];
  assert.equal(c.power, 2);
  c.s = t.length - 12;
  c.wear = 0.9;
  c.tyre = 1;
  race.update([{ ...idle, pit: true }]);
  for (let i = 0; i < 190; i++) race.update([idle]);
  assert.equal(c.tyre, 4);
  assert.equal(c.wear, 0);
});
