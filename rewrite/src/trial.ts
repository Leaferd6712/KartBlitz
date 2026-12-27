import { Race, standard } from "./race.ts";
import { circuit, tracks } from "./track.ts";
import type { Input } from "./sim.ts";
export function pack(a: Input) {
  return String.fromCharCode(
    64 +
      (a.steer + 1) +
      4 * a.gas +
      8 * a.brake +
      16 * Number(a.boost) +
      32 * Number(a.zone) +
      64 * Number(a.pit),
  );
}
export type Submission = {
  track: number;
  weather: number;
  wing: number;
  tyre: number;
  actions: string;
};
export function validSetup(r: Submission) {
  return (
    r &&
    Number.isInteger(r.track) &&
    !!tracks[r.track] &&
    [0, 1, 2].includes(r.weather) &&
    [-1, 0, 1].includes(r.wing) &&
    [0, 1, 2, 3, 4].includes(r.tyre)
  );
}
export function boardName(r: Submission) {
  return ["v1", r.track, r.weather, r.wing, r.tyre].join("/");
}
export function verify(r: Submission) {
  if (
    !validSetup(r) ||
    typeof r.actions !== "string" ||
    !r.actions.length ||
    r.actions.length > 72000
  )
    return 0;
  const trial = new Race(circuit(r.track), {
    ...standard,
    weather: r.weather,
    wing: r.wing,
    tyre: r.tyre,
    mode: "Time trial",
  });
  for (const symbol of r.actions) {
    const n = symbol.charCodeAt(0) - 64;
    if (n < 0 || n > 127 || (n & 3) === 3) return 0;
    trial.update([
      {
        gas: +!!(n & 4),
        steer: (n & 3) - 1,
        brake: +!!(n & 8),
        boost: !!(n & 16),
        zone: !!(n & 32),
        pit: !!(n & 64),
      },
    ]);
  }
  return trial.cars[0].ticks === 0 ? trial.cars[0].last : 0;
}
