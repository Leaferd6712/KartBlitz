import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
export const mint = {
  body: "#12deac",
  accent: "#ffffff",
  finish: "Gloss",
  number: 27,
  helmet: "#fdd234",
  rims: "#dfebff",
  wing: "#141925",
  stripe: "Twin",
};
export type Paint = typeof mint;
const tyre = new T.CylinderGeometry(0.38, 0.38, 0.48, 20).rotateZ(Math.PI / 2),
  rim = new T.CylinderGeometry(0.24, 0.24, 0.5, 16).rotateZ(Math.PI / 2);
const rubber = new T.MeshStandardMaterial({ color: 0x11111b }),
  carbon = new T.MeshStandardMaterial({ color: 0x232333 }),
  cube = new T.BoxGeometry();
export function decal(text: string, color: string, w: number, h: number) {
  const tile = document.createElement("canvas");
  tile.width = 1024;
  tile.height = 110;
  const ctx = tile.getContext("2d")!;
  ctx.fillStyle = "#111624";
  ctx.fillRect(0, 0, 1024, 110);
  ctx.fillStyle = color;
  ctx.font = "italic 900 86px Arial";
  ctx.textAlign = "center";
  ctx.fillText(text, 512, 88);
  const map = new T.CanvasTexture(tile);
  map.colorSpace = T.SRGBColorSpace;
  return new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({ map }),
  );
}
export function formula(p: Paint, detail: boolean) {
  const helmet = new T.MeshStandardMaterial({ color: p.helmet }),
    rims = new T.MeshStandardMaterial({ color: p.rims }),
    wing = new T.MeshStandardMaterial({ color: p.wing });
  const group = new T.Group(),
    accent = new T.MeshStandardMaterial({ color: p.accent });
  const body = detail
    ? new T.MeshPhysicalMaterial({
        color: p.body,
        metalness: p.finish === "Metallic" ? 0.78 : 0.3,
        roughness: p.finish === "Matte" ? 0.9 : 0.24,
        clearcoat: p.finish === "Matte" ? 0 : 1,
      })
    : new T.MeshStandardMaterial({ color: p.body });
  function box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    l: number,
    m: T.Material = body,
    g: T.BufferGeometry = cube,
  ) {
    const o = new T.Mesh(g, m);
    o.scale.set(w, h, l);
    o.position.set(x, y, z);
    group.add(o);
    return o;
  }
  box(0, 0.16, 0, 1.85, 0.1, 3.6, carbon);
  // Chassis cross sections run from the gearbox through the cockpit to the nose.
  function shell(sections: number[][], offset: number, material: T.Material) {
    const pos: number[] = [],
      indices: number[] = [];
    sections.forEach(([z, w, base, top], i) => {
      const h = top - base;
      for (const [u, v] of [
        [-1, 0.16],
        [-0.94, 0.72],
        [-0.68, 0.96],
        [0, 1],
        [0.68, 0.96],
        [0.94, 0.72],
        [1, 0.16],
        [0, 0],
      ])
        pos.push(offset + u * w, base + v * h, z);
      if (i)
        for (let j = 0; j < 8; j++) {
          const a = (i - 1) * 8 + j,
            b = (i - 1) * 8 + ((j + 1) % 8);
          indices.push(a, a + 8, b, b, a + 8, b + 8);
        }
    });
    const end = (sections.length - 1) * 8;
    for (let k = 1; k < 7; k++)
      indices.push(0, k, k + 1, end, end + k + 1, end + k);
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    group.add(new T.Mesh(geo, material));
  }
  shell(
    [
      [-1.77, 0.15, 0.22, 0.48],
      [-1.22, 0.3, 0.19, 0.77],
      [-0.37, 0.43, 0.19, 0.87],
      [0.47, 0.4, 0.19, 0.78],
      [1.16, 0.29, 0.22, 0.63],
      [1.95, 0.17, 0.25, 0.42],
      [2.25, 0.15, 0.25, 0.33],
    ],
    0,
    body,
  );
  for (const side of [-1, 1])
    shell(
      [
        [-1.27, 0.05, 0.21, 0.32],
        [-0.8, 0.2, 0.21, 0.5],
        [-0.22, 0.38, 0.21, 0.71],
        [0.49, 0.41, 0.24, 0.69],
        [0.69, 0.34, 0.33, 0.61],
      ],
      side * 0.56,
      body,
    );
  box(0, 0.25, 2, 2.2, 0.12, 0.46, wing);
  shell(
    [
      [-1.78, 0.1, 0.4, 0.52],
      [-1.21, 0.18, 0.51, 0.82],
      [-0.53, 0.25, 0.65, 1.21],
      [-0.26, 0.2, 0.68, 1.23],
    ],
    0,
    body,
  );
  box(0, 1.095, -0.245, 0.25, 0.14, 0.06, carbon);
  if (detail) {
    const halo = new T.CatmullRomCurve3([
      new T.Vector3(-0.38, 0.84, -0.26),
      new T.Vector3(-0.38, 1.14, 0.22),
      new T.Vector3(0, 1.16, 0.62),
      new T.Vector3(0.38, 1.14, 0.22),
      new T.Vector3(0.38, 0.84, -0.26),
    ]);
    group.add(
      new T.Mesh(new T.TubeGeometry(halo, 28, 0.035, 7, false), carbon),
    );
    box(0, 0.96, 0.61, 0.048, 0.41, 0.05, carbon).rotation.x = 0.18;
  }
  box(0, 0.77, 0.14, 0.7, 0.14, 0.92, carbon);
  box(0, 0.89, 0.13, 1, 1, 1, helmet, new T.SphereGeometry(0.29, 14, 10));
  box(0, 0.95, 0.36, 0.5, 0.095, 0.2, carbon);
  box(0, 0.63, -1.85, 0.23, 1, 0.2, carbon);
  box(0, 0.96, -2, 2.1, 0.12, 0.45, wing);
  const flap = box(0, 1.16, -2, 2.1, 0.24, 0.11, carbon);
  const wheels: T.Group[] = [];
  for (const x of [-1, 1]) {
    for (const z of [-1.4, 1.5]) {
      const hub = new T.Group();
      hub.position.set(x, 0.39, z);
      group.add(hub);
      wheels.push(hub);
      const first = group.children.length;
      box(x, 0.39, z, 1, 1, 1, rubber, tyre);
      if (detail) {
        box(x, 0.39, z, 1, 1, 1, rims, rim);
        box(x, 0.39, z, 1.035, 0.7, 0.7, carbon, rim);
        box(x, 0.39, z, 1.05, 0.2, 0.2, accent, rim);
        for (let j = 0; j < 4; j++)
          box(x * 1.258, 0.39, z, 0.018, 0.38, 0.022, rims).rotation.x =
            (j * Math.PI) / 4;
      }
      // Only the wheel assembly steers. Suspension links stay on the chassis.
      for (const part of group.children.slice(first)) {
        part.position.sub(hub.position);
        hub.add(part);
      }
      if (detail) box(x * 0.62, 0.34, z, 0.74, 0.09, 0.12, carbon);
    }
    box(x * 1.03, 1.08, -2, 0.08, 0.5, 0.54);
    box(x * 1.02, 0.28, 2, 0.11, 0.27, 0.5, accent);
    if (p.stripe === "Twin")
      box(x * 0.7, 0.673, 0.15, 0.11, 0.027, 0.86, accent);
    if (p.stripe === "Flare")
      for (const z of [-0.6, 0, 0.6])
        box(x * 0.8, 0.43, z, 0.05, 0.46, 0.18, accent).rotation.x = 0.4;
    if (detail) {
      box(x * 0.39, 0.66, 0.7, 0.11, 0.08, 0.48, carbon);
      box(x * 0.43, 0.78, 0.65, 0.23, 0.12, 0.11, wing);
      box(x * 0.49, 0.34, -1.88, 0.1, 0.44, 0.38, carbon);
      box(x * 0.67, 0.33, -1.78, 0.15, 0.12, 0.6, accent);
    }
  }
  if (detail) {
    const plate = decal("KARTBLITZ   /   " + p.number, p.accent, 2, 0.22);
    plate.position.z = -0.57;
    plate.scale.set(1 / 2.1, 1 / 0.24, 1);
    plate.rotation.y = Math.PI;
    flap.add(plate);
  }
  box(
    0,
    0.41,
    -2,
    0.26,
    0.17,
    0.09,
    new T.MeshBasicMaterial({ color: 0xff2344 }),
  );
  box(
    0,
    0.074,
    0,
    1.45,
    2.42,
    1,
    new T.MeshBasicMaterial({
      color: 0x090919,
      transparent: true,
      opacity: 0.65,
    }),
    new T.CircleGeometry(1, 16),
  ).rotation.x = -Math.PI / 2;
  // Keep the player's paint groups editable. Bake other static parts by color
  // so the number of draw calls doesn't grow with every vane and wheel spoke.
  const parts = new Map<T.Material, T.BufferGeometry[]>();
  const combined = new T.MeshStandardMaterial({ vertexColors: true });
  for (const mesh of [...group.children]) {
    if (!(mesh instanceof T.Mesh) || mesh.material.transparent || mesh === flap)
      continue;
    mesh.updateMatrix();
    const g = mesh.geometry.clone().applyMatrix4(mesh.matrix);
    g.deleteAttribute("uv");
    const material = detail ? mesh.material : combined;
    if (!detail) {
      const colors = new Float32Array(g.attributes.position.count * 3);
      for (let i = 0; i < colors.length; i += 3)
        mesh.material.color.toArray(colors, i);
      g.setAttribute("color", new T.BufferAttribute(colors, 3));
    }
    if (!parts.has(material)) parts.set(material, []);
    parts.get(material)!.push(g);
    group.remove(mesh);
  }
  for (const [material, pieces] of parts)
    group.add(new T.Mesh(mergeGeometries(pieces), material));
  return { group, wheels, flap, body, accent, helmet, rims, wing };
}
