import { type Car, type Input, step, dt } from "./sim.ts";
import type { Track } from "./track.ts";
export function join(
  track: Track,
  name: string,
  endpoint: string,
  input: () => Input,
) {
  const url = new URL("/" + name, endpoint);
  url.searchParams.set("track", String(track.id));
  let ws: WebSocket,
    you = -1,
    seq = 0,
    attempt = 0,
    playing = false,
    stopped = false;
  const room = {
    cars: [] as Car[],
    status: "Connecting…",
    host: false,
    start: () => {
      if (ws.readyState === 1) ws.send(JSON.stringify({ start: true }));
    },
  };
  const pending = new Map<number, Input>();
  const timer = setInterval(() => {
    if (ws.readyState !== 1 || !playing || ws.bufferedAmount > 16000) return;
    const a = input();
    pending.set(++seq, a);
    pending.delete(seq - 90);
    ws.send(JSON.stringify({ ...a, seq }));
    if (room.cars[0]) {
      step(track, room.cars[0], a);
      step(track, room.cars[0], a);
    }
  }, dt * 2000);
  function connect() {
    ws = new WebSocket(url);
    ws.onmessage = (e) => {
      const packet = JSON.parse(e.data);
      if (packet.you !== undefined) {
        if (packet.track !== track.id) {
          stopped = true;
          room.status = "Select the host circuit and rejoin";
          ws.close();
          return;
        }
        you = packet.you;
        url.searchParams.set("token", packet.token);
        attempt = 0;
        seq = 0;
        pending.clear();
        return;
      }
      const cars: Car[] = packet.cars;
      const i = cars.findIndex((c) => c.id === you);
      if (i < 0) return;
      room.host = you === cars[0].id;
      const mine = cars[i],
        ack = packet.acks[i];
      playing = !!packet.start && packet.tick >= packet.start;
      if (playing)
        for (const [n, a] of pending) {
          if (n <= ack) pending.delete(n);
          else {
            step(track, mine, a);
            step(track, mine, a);
          }
        }
      const others = cars.filter((c) => c.id !== you);
      for (const c of others) {
        const old = room.cars.find((o) => o.id === c.id);
        if (old && Math.abs(c.s - old.s) < 10) {
          c.s = old.s * 0.35 + c.s * 0.65;
          c.d = old.d * 0.35 + c.d * 0.65;
        }
      }
      room.cars = [mine, ...others];
      room.status = mine.finish
        ? "Finished · " + (mine.finish - packet.start) / 60 + " s"
        : playing
          ? "Racing"
          : packet.start
            ? "Start · " + Math.ceil((packet.start - packet.tick) / 60)
            : name +
              " · " +
              cars.length +
              "/12 · " +
              (room.host ? "Start with 2 or more" : "Waiting for host");
    };
    ws.onclose = (e) => {
      playing = false;
      if (stopped || e.code >= 4000 || attempt++ >= 4) {
        clearInterval(timer);
        if (!stopped) room.status = e.reason || "Room server unavailable";
        return;
      }
      room.status = "Reconnecting…";
      setTimeout(connect, 1200);
    };
  }
  connect();
  return room;
}
