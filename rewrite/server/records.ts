import { DatabaseSync } from "node:sqlite";
import { boardName, validSetup, verify } from "../src/trial.ts";
import type { WebSocket } from "ws";
export function records(path: string) {
  const db = new DatabaseSync(path);
  db.exec(
    "CREATE TABLE IF NOT EXISTS laps(board TEXT, driver TEXT, ticks INTEGER, PRIMARY KEY(board,driver))",
  );
  const save = db.prepare(
    "INSERT INTO laps VALUES(?,?,?) ON CONFLICT(board,driver) DO UPDATE SET ticks=min(ticks,excluded.ticks)",
  );
  const best = db.prepare(
    "SELECT driver,ticks FROM laps WHERE board=? ORDER BY ticks,driver LIMIT 10",
  );
  return {
    close: () => db.close(),
    attach: (socket: WebSocket) => {
      socket.once("message", (data) => {
        try {
          const req = JSON.parse(data.toString());
          if (!validSetup(req)) return socket.close(4000, "Invalid conditions");
          const key = boardName(req);
          if (req.actions !== undefined) {
            if (!/^[A-Z0-9]{6}$/.test(req.driver))
              return socket.close(4000, "Invalid driver");
            const ticks = verify(req);
            if (!ticks) return socket.close(4000, "Invalid lap");
            save.run(key, req.driver, ticks);
          }
          socket.send(JSON.stringify(best.all(key)));
          socket.close();
        } catch {
          socket.close(4000, "Invalid record");
        }
      });
    },
  };
}
