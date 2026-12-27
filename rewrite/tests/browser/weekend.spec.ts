import { test, expect } from "@playwright/test";
test("garage, circuit selection, 22-car custom race and return", async ({
  page,
}, info) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await page.getByText("Garage", { exact: true }).click();
  await page.getByLabel("Number").fill("92");
  await page.getByText("Save & return").click();
  await page.getByRole("combobox", { name: "Circuit" }).selectOption("3");
  await expect(page.locator(".circuit")).toContainText("Neon City");
  await page.getByText("Custom race").click();
  await page.getByLabel("Grid").selectOption("22");
  await page.getByLabel("Conditions").selectOption("1");
  await page.getByText("Start race").click();
  await expect(page.locator("output")).toContainText("/22");
  await page.keyboard.press("Escape");
  await expect(page.locator("output")).toContainText("PAUSED");
  await page.getByText("Exit", { exact: true }).click();
  await expect(page.locator("h1")).toBeVisible();
  await page.screenshot({ path: info.outputPath("menu.png") });
  await page.getByText("Garage", { exact: true }).click();
  await expect(page.getByLabel("Number")).toHaveValue("92");
  expect(errors).toEqual([]);
});
