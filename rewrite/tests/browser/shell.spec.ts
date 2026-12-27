import { test, expect } from "@playwright/test";
test("self-contained preview identifies the build", async ({ page }) => {
  const external: string[] = [];
  page.on("request", (r) => {
    if (!r.url().startsWith("http://127.0.0.1:4193/")) external.push(r.url());
  });
  await page.goto("/");
  await expect(page.locator("#revision")).toHaveText(/LOCAL|[a-f0-9]{8}/);
  await expect(page.locator("h1")).toContainText("KARTBLITZ");
  expect(external).toEqual([]);
});
test("drive and restart", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Time trial", exact: true }).click();
  await page.keyboard.down("w");
  await expect(page.locator("output").first()).toHaveText(/[1-9]\d* KM\/H/, {
    timeout: 15000,
  });
  await page.keyboard.up("w");
  await page.keyboard.press("r");
  await expect(page.locator("output").first()).toContainText(" 0 KM/H");
});
