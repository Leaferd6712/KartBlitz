import type { Track } from "./track.ts";
import type { Car } from "./sim.ts";
export function minimap(t: Track) {
  const points = Array.from({ length: 200 }, (_, i) =>
    t.sample((t.length * i) / 200),
  );
  const xs = points.map((p) => p.x),
    zs = points.map((p) => p.z);
  const x = Math.min(...xs),
    z = Math.min(...zs);
  const scale = 162 / Math.max(Math.max(...xs) - x, Math.max(...zs) - z);
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 188 188");
  svg.id = "map";
  const coords = (p: { x: number; z: number }) => [
    13 + (p.x - x) * scale,
    13 + (p.z - z) * scale,
  ];
  const road = document.createElementNS(svg.namespaceURI, "polygon");
  road.setAttribute("points", points.map((p) => coords(p).join(",")).join(" "));
  road.setAttribute("stroke", "#deebf7");
  road.setAttribute("stroke-width", "3");
  road.setAttribute("fill", "none");
  svg.append(road);
  return (cars: Car[]) => {
    if (!svg.isConnected) document.querySelector("main")!.append(svg);
    if (svg.childElementCount !== cars.length + 1) {
      svg.replaceChildren(road);
      for (let i = cars.length - 1; i >= 0; i--) {
        const dot = document.createElementNS(svg.namespaceURI, "circle");
        dot.setAttribute("r", i ? "3" : "6");
        dot.setAttribute("stroke", "#091323");
        dot.setAttribute("fill", i ? "#ffad52" : "#53ffd2");
        svg.append(dot);
      }
    }
    cars.forEach((c, i) => {
      const [a, b] = coords(t.sample(c.s)),
        dot = svg.children[cars.length - i];
      dot.setAttribute("cx", String(a));
      dot.setAttribute("cy", String(b));
    });
  };
}
