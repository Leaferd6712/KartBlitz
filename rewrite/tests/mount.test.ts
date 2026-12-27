import { test } from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { formula, mint } from "../src/model.ts";
import { chase, steerWheels } from "../src/mount.ts";
test("camera stays centered and hubs steer without wobble", () => {
  const { group, wheels } = formula(mint, false);
  const camera = new T.PerspectiveCamera();
  const hubs = wheels.map((w) => w.position.clone());
  assert.equal(wheels.length, 4);
  let center = 0;
  for (const turn of [0, 1, -1, 0.4]) {
    group.position.set(100 * turn, 7, 95);
    group.rotation.set(0.15 * turn, 3 * turn, 0.1 * turn, "YXZ");
    chase(camera, group);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    const point = group.position.clone().project(camera);
    if (turn === 0) center = point.y;
    assert.ok(Math.abs(point.x) < 1e-8 && Math.abs(point.y - center) < 1e-8);
    steerWheels(wheels, turn);
    wheels.forEach((w, i) => {
      assert.ok(w.position.equals(hubs[i]));
      assert.equal(w.rotation.y, w.position.z > 0 ? turn * 0.28 : 0);
      assert.equal(w.rotation.x, 0);
      assert.equal(w.rotation.z, 0);
    });
  }
});
