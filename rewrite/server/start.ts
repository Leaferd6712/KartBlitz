import { host } from "./room.ts";
host(8789, 12, "preview-records.sqlite").on("listening", () =>
  console.log("KartBlitz rooms on ws://127.0.0.1:8789"),
);
