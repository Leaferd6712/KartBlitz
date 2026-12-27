import { test } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { WebSocket } from "ws";
import { host } from "../server/room.ts";
import { idle } from "../src/sim.ts";
test("two clients share authoritative positions and reject invalid inputs", async (ctx) => {
  const server = host(0);
  await once(server, "listening");
  const { port } = server.address() as { port: number };
  const sockets = [0, 1].map(
    () => new WebSocket("ws://127.0.0.1:" + port + "/test"),
  );
  ctx.after(() => {
    sockets.forEach((s) => s.terminate());
    server.close();
  });
  const welcomes = await Promise.all(
    sockets.map(async (s) => JSON.parse(String((await once(s, "message"))[0]))),
  );
  const leader = sockets[welcomes.findIndex((w) => w.you === 0)];
  leader.send(JSON.stringify({ ...idle, seq: 1, gas: 1, start: true }));
  leader.send(JSON.stringify({ ...idle, seq: 2, gas: 100 }));
  const states = await Promise.all(
    sockets.map(async (s) => {
      for (;;) {
        const r = JSON.parse(
          String(
            (
              await once(s, "message", { signal: AbortSignal.timeout(6000) })
            )[0],
          ),
        );
        if (r.tick >= 210) return r;
      }
    }),
  );
  assert.deepEqual(states[0].cars, states[1].cars);
  assert.equal(states[0].acks[0], 1);
  assert.ok(states[0].cars[0].v > 0);
});
