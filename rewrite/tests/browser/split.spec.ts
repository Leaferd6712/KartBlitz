import { test, expect } from "@playwright/test";
test("two independent drivers", async ({ page }) => {
  await page.goto("/");
  await page.getByText("Split screen", { exact: true }).click();
  await page.keyboard.down("ArrowUp");
  await expect(page.locator("aside")).toHaveText(/[1-9]\d* KM\/H/, {
    timeout: 15000,
  });
  await expect(page.locator("output")).toContainText(" 0 KM/H");
});
