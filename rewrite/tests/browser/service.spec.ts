import { test, expect } from "@playwright/test";
import { car } from "../../src/sim.ts";
import { circuit } from "../../src/track.ts";
import { boxAt } from "../../src/pits.ts";
test("six-car pit stop sends each tyre change and releases after four clicks", async ({
  page,
}, info) => {
  const t = circuit(0);
  const cars = Array.from({ length: 6 }, (_, i) => car(i));
  const driver = cars[5];
  Object.assign(driver, {
    s: t.length + boxAt(5),
    d: -17.5,
    pitLine: t.length,
    inLane: true,
    pit: 0.01,
  });
  const masks = new Set<number>();
  await page.routeWebSocket("**/sprint?track=0", (ws) => {
    ws.onMessage((message) => masks.add(JSON.parse(String(message)).wheels));
    ws.send(JSON.stringify({ you: 5, token: "driver", track: 0 }));
    ws.send(
      JSON.stringify({ cars, acks: cars.map(() => 0), tick: 300, start: 120 }),
    );
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Online" }).click();
  await page.getByLabel("Server").fill("ws://127.0.0.1:4193");
  await page.getByText("Join room").click();
  const box = page.locator("#stop0");
  await expect(box).toContainText("Team 3");
  await page.screenshot({ path: info.outputPath("pit.png") });
  for (const [index, label] of [
    "Front left",
    "Front right",
    "Rear left",
    "Rear right",
  ].entries()) {
    await box.getByRole("button", { name: label }).click();
    await expect.poll(() => masks.has((1 << (index + 1)) - 1)).toBe(true);
    if (index < 3) await expect(box).toContainText("Change all four");
  }
  await expect(box).toContainText("Pit exit");
});
