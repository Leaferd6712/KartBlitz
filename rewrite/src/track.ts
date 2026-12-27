import { layouts } from "./layouts.ts";
export const clamp = (x: number, a: number, b: number) =>
  Math.max(a, Math.min(b, x));
export const wrap = (s: number, L: number) => ((s % L) + L) % L;
export const tracks = [
  "Sunset Speedway",
  "Hurricane Pass",
  "Riviera GP",
  "Neon City GP",
  "Apex International",
  "Verdant Valley",
  "Solaris Circuit",
  "Port Azure",
];
export function circuit(id: number) {
  const points = layouts[id],
    count = points.length;
  const at = (i: number) => points[wrap(i, count)];
  const raw = [{ x: points[0][0], z: points[0][1], s: 0 }];
  for (let i = 0; i < count; i++)
    for (let j = 1; j <= 24; j++) {
      const t = j / 24;
      function evalAxis(k: number) {
        const [a, b, c, d] = [i - 1, i, i + 1, i + 2].map((q) => at(q)[k]);
        return (
          b +
          0.5 *
            t *
            (c -
              a +
              t * (2 * a - 5 * b + 4 * c - d + t * (3 * b - 3 * c + d - a)))
        );
      }
      const x = evalAxis(0),
        z = evalAxis(1),
        last = raw.at(-1)!;
      raw.push({ x, z, s: last.s + Math.hypot(x - last.x, z - last.z) });
    }
  const length = raw.at(-1)!.s,
    n = Math.ceil(length / 2),
    ds = length / n;
  let j = 1;
  const path = Array.from({ length: n }, (_, i) => {
    const s = i * ds;
    while (raw[j].s < s) j++;
    const a = raw[j - 1],
      b = raw[j],
      t = (s - a.s) / (b.s - a.s || 1);
    const u = (s / length) * Math.PI * 2;
    return {
      x: a.x + (b.x - a.x) * t,
      z: a.z + (b.z - a.z) * t,
      y:
        id === 7
          ? 8 * Math.cos(u - (175 / length) * 2 * Math.PI)
          : (id === 1 ? 29 : 5) * Math.sin(u * 2) + 3 * Math.cos(5 * u),
    };
  });
  const node = (i: number) => path[wrap(i, n)];
  const samples = path.map((p, i) => {
    const a = node(i - 3),
      b = node(i + 3);
    const yaw = Math.atan2(b.x - a.x, b.z - a.z),
      grade = (b.y - a.y) / (6 * ds);
    const bend = (d: number) =>
      Math.atan2(node(i + d).x - p.x, node(i + d).z - p.z);
    const curve = clamp(
      Math.sin(bend(6) - Math.atan2(p.x - node(i - 6).x, p.z - node(i - 6).z)) /
        (6 * ds),
      -0.06,
      0.06,
    );
    return { ...p, yaw, grade, curve, bank: curve * -2 };
  });
  function sample(s: number, d = 0) {
    const q = wrap(s, length) / ds,
      i = Math.floor(q) % n,
      t = q % 1,
      a = samples[i],
      b = samples[(i + 1) % n];
    const yaw =
      a.yaw + Math.atan2(Math.sin(b.yaw - a.yaw), Math.cos(b.yaw - a.yaw)) * t;
    return {
      x: a.x + t * (b.x - a.x) + Math.cos(yaw) * d,
      y: a.y + t * (b.y - a.y) + a.bank * d,
      z: a.z + t * (b.z - a.z) - Math.sin(yaw) * d,
      yaw,
      grade: a.grade,
      bank: a.bank,
      curve: a.curve,
    };
  }
  return { id, length, n, ds, sample };
}
export type Track = ReturnType<typeof circuit>;
