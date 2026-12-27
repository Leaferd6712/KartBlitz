import { test } from "node:test";
import assert from "node:assert/strict";
import { circuit, tracks } from "../src/track.ts";
import { Race, standard } from "../src/race.ts";
for (const [id, name] of tracks.entries())
  test(name + " all routes dry and wet", () => {
    const t = circuit(id);
    for (const weather of [0, 1]) {
      const race = new Race(t, { ...standard, mode: "Custom race", weather });
      for (let tick = 0; tick < 18000 && !race.done; tick++) race.update([]);
      assert.ok(
        race.done,
        name + " weather " + weather + " distance " + race.cars[0].s,
      );
      assert.ok(
        race.cars.every((c) => Number.isFinite(c.s) && Number.isFinite(c.d)),
      );
    }
  });
