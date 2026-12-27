import { test, expect } from "@playwright/test";
import { once } from "node:events";
import { host } from "../../server/room.ts";
test("two browsers join and race on the same circuit", async ({ browser }) => {
  const service = host(0);
  await once(service, "listening");
  const port = (service.address() as { port: number }).port;
  const pages = await Promise.all(
    [0, 1].map(() =>
      browser.newPage({ viewport: { width: 640, height: 400 } }),
    ),
  );
  try {
    for (const p of pages) {
      await p.goto("/");
      await p.getByRole("button", { name: "Online" }).click();
      await p.getByLabel("Server").fill("ws://127.0.0.1:" + port);
      await p.getByText("Join room").click();
      await expect(p.locator("output")).toContainText("/12", {
        timeout: 15000,
      });
    }
    await expect(pages[0].locator("output")).toContainText("2/12");
    await pages[0].getByText("Start grid").click();
    await pages[0].keyboard.down("w");
    await expect(pages[1].locator("output")).toContainText("Racing", {
      timeout: 15000,
    });
    await expect(pages[0].locator("output")).toHaveText(/[1-9]\d* KM\/H/, {
      timeout: 15000,
    });
  } finally {
    await Promise.all(pages.map((p) => p.close()));
    for (const s of service.clients) s.terminate();
    service.close();
  }
});
