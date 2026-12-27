import { test } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { WebSocket } from "ws";
import { host } from "../server/room.ts";
for (const count of [6, 12, 22])
  test(
    "admit, enforce limit and recover seats for " + count,
    { timeout: 20000 },
    async (ctx) => {
      const server = host(0, count === 22 ? 22 : 12);
      await once(server, "listening");
      const base =
        "ws://127.0.0.1:" +
        (server.address() as { port: number }).port +
        "/race";
      const sockets: WebSocket[] = [];
      ctx.after(() => {
        sockets.forEach((s) => s.terminate());
        server.close();
      });
      async function connect(suffix = "") {
        const s = new WebSocket(base + suffix);
        sockets.push(s);
        return JSON.parse(String((await once(s, "message"))[0]));
      }
      const welcome = await Promise.all(
        Array.from({ length: count }, () => connect()),
      );
      assert.equal(new Set(welcome.map((x) => x.you)).size, count);
      if (count !== 6) {
        const extra = new WebSocket(base);
        sockets.push(extra);
        assert.equal((await once(extra, "close"))[0], 4001);
      }
      sockets[0].close();
      await once(sockets[0], "close");
      const returned = await connect("?token=" + welcome[0].token);
      assert.equal(returned.you, welcome[0].you);
      const packet = JSON.parse(String((await once(sockets[1], "message"))[0]));
      assert.equal(packet.cars.length, count);
    },
  );
