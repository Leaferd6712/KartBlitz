import { test, expect } from "@playwright/test";
test.use({
  hasTouch: true,
  isMobile: true,
  viewport: { width: 740, height: 390 },
});
test("landscape touch acceleration and release", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Quick race", exact: true }).tap();
  const button = page.getByText("GO", { exact: true });
  await expect(button).toBeVisible();
  const b = (await button.boundingBox())!;
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x: b.x + b.width / 2, y: b.y + b.height / 2 }],
  });
  await expect(page.locator("output")).toHaveText(/[1-9]\d* KM\/H/, {
    timeout: 15000,
  });
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  await page.getByText("Restart", { exact: true }).tap();
  await expect(page.locator("output")).toContainText(" 0 KM/H");
});
