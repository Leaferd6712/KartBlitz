import { test, expect } from "@playwright/test";
test("high preset renders the showroom floor and the track", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  page.on("pageerror", (e) => errors.push(e.message));
  await page.setViewportSize({ width: 640, height: 400 });
  await page.goto("/");
  await page.getByText("Settings", { exact: true }).click();
  await page.getByLabel("Graphics").selectOption("2");
  await expect(page.locator("h1")).toBeVisible({ timeout: 20000 });
  await page.getByText("Quick race", { exact: true }).click();
  await expect(page.locator("output")).toContainText("LAP 1", {
    timeout: 20000,
  });
  expect(errors).toEqual([]);
});
