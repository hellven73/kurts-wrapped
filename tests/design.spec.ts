import { test, expect } from "@playwright/test";
test("editorial landing and entry layouts fit the screen", async ({
  page,
}, info) => {
  await page.goto("./");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "YOUR YEAR.",
  );
  await page.waitForTimeout(900);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: `../verification/editorial-home-${info.project.name}.png`,
    fullPage: true,
  });
  await page.getByRole("button", { name: "Make my Wrapped" }).click();
  await expect(page.getByPlaceholder("Name or nickname")).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.waitForTimeout(600);
  await page.screenshot({
    path: `../verification/editorial-entry-${info.project.name}.png`,
    fullPage: true,
  });
});
