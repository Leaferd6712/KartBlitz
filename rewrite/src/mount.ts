import * as T from "three";

// Car-local +Z is forward. The fixed sight line keeps the driver's position
// stable even when the racing line has a different radius from the centerline.
const tilt = new T.Quaternion().setFromEuler(
  new T.Euler(-0.158, Math.PI, 0, "YXZ"),
);
export function chase(camera: T.PerspectiveCamera, chassis: T.Object3D) {
  camera.position
    .set(0, 3.55, -7.6)
    .applyQuaternion(chassis.quaternion)
    .add(chassis.position);
  camera.quaternion.copy(chassis.quaternion).multiply(tilt);
  camera.fov = 62;
}

export function steerWheels(wheels: T.Group[], turn: number) {
  const angle = T.MathUtils.clamp(turn, -1, 1) * 0.28;
  for (const hub of wheels) hub.rotation.y = hub.position.z > 0 ? angle : 0;
}
