import { surface } from "./effects.ts";
import * as T from "three";
import { decal } from "./model.ts";
import type { Track } from "./track.ts";
export function scenery(scene: T.Scene, t: Track, night: boolean) {
  const bricks = surface(true);
  for (const map of Object.values(bricks)) map.repeat.set(5, 5);
  const batches = new Map<string, { matrix: T.Matrix4; color: T.Color }[]>(),
    o = new T.Object3D();
  function put(
    s: number,
    d: number,
    y: number,
    w: number,
    h: number,
    l: number,
    color: number,
    kind = "box",
  ) {
    const p = t.sample(s, d);
    o.position.set(p.x, p.y + y, p.z);
    o.rotation.set(-p.grade, p.yaw, p.bank, "YXZ");
    o.scale.set(w, h, l);
    o.updateMatrix();
    const key = kind + Math.floor(s / 180);
    if (!batches.has(key)) batches.set(key, []);
    batches
      .get(key)!
      .push({ matrix: o.matrix.clone(), color: new T.Color(color) });
  }
  for (let i = 0; i < t.n; i++) {
    const s = i * t.ds;
    const center = t.sample(s);
    const bridge = t.id === 7 && Math.hypot(center.x - 175, center.z) < 70;
    const tunnel = t.id === 1 && s > t.length * 0.37 && s < t.length * 0.44;
    if (bridge && center.y > 0) {
      put(s, 0, -0.65, 27, 1.2, t.ds + 0.3, 0x474957);
      if (i % 10 === 0 && Math.abs(center.x - 175) > 19)
        for (const side of [-1, 1]) put(s, side * 9, -9, 2, 16, 2, 0x4f525d);
    }
    if (tunnel) put(s, 0, 8.8, 27, 1, t.ds + 1.4, 0x353644);
    for (const side of [-1, 1]) {
      if (tunnel) {
        put(s, side * 12.2, 4, 0.8, 9, t.ds + 1.5, 0x73686b, "brick");
        put(s, side * 7, 8.12, 0.3, 0.15, t.ds + 0.4, 0xffdcaf, "light");
      }
      put(
        s,
        side * 8.48,
        0.02,
        0.96,
        0.08,
        t.ds + 0.03,
        i % 4 < 2 ? 0xe84c40 : 0xfff8ea,
      );
      put(
        s,
        side * 11.66,
        0.57,
        0.42,
        1.14,
        t.ds + 0.06,
        i % 12 < 6 ? 0x263145 : 0xb7bdc9,
      );
      if (i % 5 === 0) put(s, side * 11.66, 1.8, 0.12, 2.4, 0.12, 0x384253);
      if (i % 6 === 0)
        put(
          s,
          side * 11.66,
          1.17,
          0.46,
          0.12,
          12.1,
          night ? (side > 0 ? 0x23ffdd : 0xfe3f9d) : 0xf8bb4c,
          "light",
        );
      if (i % 20 === 0) {
        put(s, side * 12.4, 4, 0.19, 8, 0.19, 0x303849);
        put(s, side * 11, 8, 3, 0.14, 0.36, 0xfefcf5, "light");
      }
      if (!bridge && !tunnel && i % 8 === 0 && s > 72 && s < t.length - 60) {
        const r = Math.abs(Math.sin((i + side) * 19.2721) * 412.2) % 1,
          d = side * (25 + r * 16);
        if ([0, 1, 5].includes(t.id)) {
          put(s, d, 2, 0.6, 6, 0.6, 0x493a35);
          put(
            s,
            d,
            6,
            3.5,
            7 + r * 9,
            3.5,
            r > 0.5 ? 0x1a5446 : 0x385d3b,
            "pine",
          );
        } else {
          const h = t.id === 7 ? 5 : 7 + r * (night ? 62 : 14);
          put(
            s,
            d,
            h * 0.5,
            12,
            h,
            12,
            t.id === 7
              ? [0x257788, 0xd25133, 0xe0a738][i % 3]
              : night
                ? 0x20203e
                : 0xe1c297,
            t.id === 2 || t.id === 7 ? "brick" : "box",
          );
          for (let a = 2; a < h; a += 4)
            put(
              s,
              d - side * 6.06,
              a,
              0.15,
              0.66,
              10,
              night ? (i % 3 ? 0xa175ff : 0x48faff) : 0x35495a,
              "light",
            );
        }
      }
    }
    if (i % 4 === 0) put(s, 0, 0.02, 0.13, 0.01, 2, 0xdbdbcd);
  }
  for (const side of [-1, 1]) put(0, side * 10.8, 4, 0.8, 8, 1, 0x1d2739);
  put(0, 0, 7.55, 22, 1.82, 0.8, 0x17202d);
  for (let i = -8; i < 8; i++)
    for (let j = 0; j < 2; j++)
      put(j, i + 0.5, 0.026, 1, 0.02, 1, (i + j) % 2 ? 0x171723 : 0xffffff);
  for (let i = 0; i < 12; i++) {
    const s = 20 + i * 4;
    for (let j = 0; j < 6; j++)
      put(
        s,
        -14 - j,
        1.8 + j * 0.5,
        1,
        0.5,
        4,
        [0xd44d43, 0x263450, 0xeee6ce][(i + j) % 3],
      );
    put(s, -17, 8, 11, 0.26, 4, 0x252f45);
    put(s, -20, 4, 0.22, 8, 0.22, 0x384253);
  }
  const banner = decal("K A R T B L I T Z     /     3 D", "#82ffda", 19, 1.72);
  const p = t.sample(0);
  banner.position.set(p.x, p.y + 7.55, p.z);
  banner.rotation.y = p.yaw + Math.PI;
  banner.translateZ(0.75);
  scene.add(banner);
  for (const [key, items] of batches) {
    const geo = key.startsWith("pine")
      ? new T.ConeGeometry(1, 1, 7)
      : new T.BoxGeometry();
    const batch = new T.InstancedMesh(
      geo,
      key.startsWith("light")
        ? new T.MeshBasicMaterial()
        : new T.MeshStandardMaterial(key.startsWith("brick") ? bricks : {}),
      items.length,
    );
    items.forEach((e, i) => {
      batch.setMatrixAt(i, e.matrix);
      batch.setColorAt(i, e.color);
    });
    scene.add(batch);
  }
}
