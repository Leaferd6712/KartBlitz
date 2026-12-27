import { test, expect } from "@playwright/test";
for (const n of [12, 22])
  test("render starting field " + n, async ({ page }, info) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });
    await page.setViewportSize({ width: 800, height: 450 });
    await page.goto("/?grid=" + n);
    await expect(page.locator("output")).toHaveText(/· ([5-9]|\d{2,}) FRAMES/, {
      timeout: 45000,
    });
    await page.screenshot({ path: info.outputPath("grid.png") });
    console.log(await page.locator("output").textContent());
    expect(errors).toEqual([]);
  });
