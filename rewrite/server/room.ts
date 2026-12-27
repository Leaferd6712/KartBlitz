import { WebSocketServer, type WebSocket } from "ws";
import { records } from "./records.ts";
import { randomUUID } from "node:crypto";
import { circuit, tracks } from "../src/track.ts";
import { car, idle, step, contacts, type Car, type Input } from "../src/sim.ts";
type Seat = {
  socket: WebSocket;
  token: string;
  car: Car;
  input: Input;
  seq: number;
  expires: number;
};
function room(id: number) {
  return {
    track: circuit(id),
    seats: new Map<number, Seat>(),
    tick: 0,
    start: 0,
    end: 0,
  };
}
export function host(port = 8789, capacity = 12, dbPath = ":memory:") {
  const boards = records(dbPath);
  const server = new WebSocketServer({
    port,
    host: "127.0.0.1",
    maxPayload: 160000,
    perMessageDeflate: false,
  });
  const rooms = new Map<string, ReturnType<typeof room>>();
  server.on("connection", (ws, req) => {
    const u = new URL(req.url!, "http://localhost"),
      name = u.pathname.slice(1);
    if (name === "records/v1") {
      boards.attach(ws);
      return;
    }
    if (!/^[a-zA-Z0-9_-]{1,16}$/.test(name))
      return ws.close(4000, "Invalid room");
    const id = Number(u.searchParams.get("track"));
    if (!Number.isInteger(id) || !tracks[id])
      return ws.close(4000, "Invalid track");
    if (!rooms.has(name) && rooms.size >= 32)
      return ws.close(4003, "Server busy");
    const r = rooms.get(name) ?? room(id);
    rooms.set(name, r);
    const old = [...r.seats.values()].find(
      (p) => p.token === u.searchParams.get("token") && p.expires,
    );
    if (!old && (r.seats.size >= capacity || r.start))
      return ws.close(4001, "Room full or started");
    let slot = 0;
    while (r.seats.has(slot)) slot++;
    const seat = old ?? {
      socket: ws,
      token: randomUUID(),
      car: car(slot),
      input: { ...idle },
      seq: 0,
      expires: 0,
    };
    seat.socket = ws;
    seat.expires = 0;
    seat.seq = 0;
    r.seats.set(seat.car.id, seat);
    ws.send(
      JSON.stringify({
        you: seat.car.id,
        token: seat.token,
        track: r.track.id,
      }),
    );
    ws.on("close", () => {
      seat.expires = Date.now() + 15000;
      seat.input = { ...idle, brake: 1 };
    });
    ws.on("message", (data) => {
      if (data.toString().length > 512) return;
      let a;
      try {
        a = JSON.parse(data.toString());
      } catch {
        return;
      }
      if (!a || typeof a !== "object") return;
      if (
        a.start &&
        seat.car.id === Math.min(...r.seats.keys()) &&
        !r.start &&
        [...r.seats.values()].filter((p) => !p.expires).length > 1
      )
        r.start = r.tick + 180;
      if (
        !Number.isSafeInteger(a.seq) ||
        a.seq <= seat.seq ||
        ![a.gas, a.brake, a.steer].every(Number.isFinite) ||
        Math.abs(a.steer) > 1 ||
        a.gas < 0 ||
        a.gas > 1 ||
        a.brake < 0 ||
        a.brake > 1
      )
        return;
      seat.seq = a.seq;
      seat.input = {
        steer: a.steer,
        gas: a.gas,
        brake: a.brake,
        boost: a.boost === true,
        zone: a.zone === true,
        pit: a.pit === true,
        wheels:
          Number.isInteger(a.wheels) && a.wheels >= 0 && a.wheels <= 15
            ? a.wheels
            : 0,
      };
    });
  });
  function advance() {
    for (const [name, r] of rooms) {
      for (const [id, p] of r.seats)
        if (p.expires && p.expires < Date.now()) r.seats.delete(id);
      if (!r.seats.size) {
        rooms.delete(name);
        continue;
      }
      r.tick++;
      const seats = [...r.seats.values()].sort((a, b) => a.car.id - b.car.id),
        cars = seats.map((p) => p.car);
      if (r.start && r.tick >= r.start) {
        for (const p of seats) {
          step(r.track, p.car, p.input);
          if (p.car.lap && !p.car.finish) p.car.finish = r.tick;
        }
        contacts(r.track, cars);
        if (!r.end && cars.every((c) => c.finish)) r.end = r.tick + 480;
        if (r.end && r.tick >= r.end) {
          r.start = 0;
          r.end = 0;
          for (const p of seats) {
            p.car = car(p.car.id);
            p.input = { ...idle };
          }
        }
      }
      if (r.tick % 2 === 0) {
        const packet = JSON.stringify({
          tick: r.tick,
          start: r.start,
          cars,
          acks: seats.map((p) => p.seq),
        });
        for (const p of seats)
          if (p.socket.readyState === 1 && p.socket.bufferedAmount < 32000)
            p.socket.send(packet);
      }
    }
  }
  // Keep 60 ticks per second even where timers round 16.67 ms to an OS quantum.
  let previous = performance.now(),
    credit = 0;
  const timer = setInterval(() => {
    const now = performance.now();
    credit += Math.min(250, now - previous) * 60;
    previous = now;
    while (credit >= 1000) {
      advance();
      credit -= 1000;
    }
  }, 8);
  server.on("close", () => {
    clearInterval(timer);
    boards.close();
  });
  return server;
}
