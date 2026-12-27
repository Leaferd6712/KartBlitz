import { test, expect } from "@playwright/test";
test("classic paddock, live garage, race HUD and pit request", async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");
  await expect(page.locator(".stage canvas")).toBeVisible();
  await page.screenshot({ path: info.outputPath("paddock.png") });
  await page.getByRole("button", { name: "Garage" }).click();
  await page.getByRole("button", { name: "Upgrades" }).click();
  await page.getByRole("button", { name: "Paints" }).click();
  await page.getByRole("button", { name: "body #ff405f" }).click();
  await page.screenshot({ path: info.outputPath("garage.png") });
  await page.getByText("Save & return").click();
  await page.getByRole("button", { name: "Quick race" }).click();
  await expect(page.locator(".rank")).toContainText("LAP 1");
  await page.screenshot({ path: info.outputPath("race.png") });
  await page.keyboard.down("p");
  await expect(page.locator("#stop0")).toContainText("Pit entry");
  await page.keyboard.up("p");
});
