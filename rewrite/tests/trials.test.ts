import { host } from "../server/room.ts";
import { WebSocket } from "ws";
import { once } from "node:events";
import { test } from "node:test";
import assert from "node:assert/strict";
import { pack, verify } from "../src/trial.ts";
import { Race, standard } from "../src/race.ts";
import { circuit } from "../src/track.ts";
import { idle } from "../src/sim.ts";
test("replay validates a real lap using normalized steering and rejects truncated input", async (ctx) => {
  const r = new Race(circuit(0), { ...standard, mode: "Time trial" });
  let actions = "";
  const c = r.cars[0];
  while (!c.lap && r.tick < 10000) {
    const demand =
      r.t.sample(c.s + c.v * 0.1).curve * c.v * c.v - c.d * 6 - c.side * 2;
    const a = {
      ...idle,
      gas: c.v < 22 ? 1 : 0,
      steer:
        Math.abs(demand - c.turn * 40) < 2
          ? 0
          : Math.sign(demand - c.turn * 40),
    };
    r.update([a]);
    actions += pack(a);
  }
  const entry = { track: 0, weather: 0, wing: 0, tyre: 1, actions };
  assert.ok(c.last > 0);
  assert.equal(verify(entry), c.last);
  const server = host(0);
  ctx.after(() => {
    for (const s of server.clients) s.terminate();
    server.close();
  });
  await once(server, "listening");
  const url =
    "ws://127.0.0.1:" +
    (server.address() as { port: number }).port +
    "/records/v1";
  for (const send of [true, false]) {
    const socket = new WebSocket(url);
    await once(socket, "open");
    socket.send(
      JSON.stringify({
        ...entry,
        driver: "TEST01",
        actions: send ? entry.actions : undefined,
        ticks: 1,
      }),
    );
    const response = JSON.parse(String((await once(socket, "message"))[0]));
    assert.deepEqual(response, [{ driver: "TEST01", ticks: c.last }]);
  }
  assert.equal(verify({ ...entry, actions: actions.slice(1) }), 0);
  assert.equal(verify({ ...entry, actions: "fake" }), 0);
});
