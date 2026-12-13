import { test, expect } from "@playwright/test";
test("phone player fits the viewport, scene jumping and parody opt-out work", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "mobile");
  await page.goto("./");
  await page.getByRole("button", { name: "Make my Wrapped" }).click();
  await page.getByPlaceholder("Name or nickname").fill("Phone test");
  await expect(page.getByLabel(/Kurt rage mode/)).toBeChecked();
  await page.getByRole("button", { name: "Next: personal details" }).click();
  await page.getByRole("button", { name: "Skip the extras" }).click();
  await expect(
    page.getByRole("button", { name: "Save film", exact: true }),
  ).toBeEnabled({ timeout: 30000 });
  await page.getByRole("button", { name: "Pause", exact: true }).click();
  const bounds = await page.evaluate(() => {
    const canvas = document
      .querySelector(".player-stage")!
      .getBoundingClientRect();
    const actions = document
      .querySelector(".mobile-film-actions")!
      .getBoundingClientRect();
    return {
      top: canvas.top,
      bottom: actions.bottom,
      height: innerHeight,
      width: document.documentElement.scrollWidth,
      viewport: innerWidth,
      stageWidth: canvas.width,
      stageHeight: canvas.height,
    };
  });
  expect(bounds.top).toBeGreaterThanOrEqual(0);
  expect(bounds.bottom).toBeLessThanOrEqual(bounds.height);
  expect(bounds.width).toBeLessThanOrEqual(bounds.viewport);
  expect(
    Math.abs(bounds.stageWidth / bounds.stageHeight - 9 / 16),
  ).toBeLessThan(0.003);
  await page.getByLabel("Jump to scene").selectOption("rage");
  await page.getByRole("slider", { name: "Film timeline" }).fill("24");
  await page.screenshot({
    path: "../verification/mobile-rage-player.png",
    fullPage: true,
  });
  await page.getByRole("button", { name: "Save film", exact: true }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByRole("button", { name: "Close export" }).click();
  await page.getByRole("button", { name: "Edit my numbers" }).click();
  await page.getByLabel(/Kurt rage mode/).uncheck();
  await page.getByRole("button", { name: "Next: personal details" }).click();
  await page.getByRole("button", { name: "Skip the extras" }).click();
  await expect(
    page.getByRole("button", { name: "Save film", exact: true }),
  ).toBeEnabled({ timeout: 30000 });
  await expect(
    page.getByLabel("Jump to scene").locator('option[value="rage"]'),
  ).toHaveCount(0);
});
test("small phone keeps touch controls and a readable form within the screen", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "mobile");
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("./");
  await page.getByRole("button", { name: "Make my Wrapped" }).click();
  await page.getByPlaceholder("Name or nickname").fill("Small phone");
  await expect(
    page.getByRole("spinbutton", { name: "Tests passed", exact: true }),
  ).toHaveAttribute("max", "20");
  await page.getByRole("button", { name: "Next: personal details" }).click();
  await page.getByRole("button", { name: "Skip the extras" }).click();
  await expect(
    page.getByRole("button", { name: "Save film", exact: true }),
  ).toBeEnabled({ timeout: 30000 });
  const bounds = await page.evaluate(() => ({
    width: document.documentElement.scrollWidth,
    viewport: innerWidth,
    bottom: document
      .querySelector(".mobile-film-actions")!
      .getBoundingClientRect().bottom,
    height: innerHeight,
  }));
  expect(bounds.width).toBeLessThanOrEqual(bounds.viewport);
  expect(bounds.bottom).toBeLessThanOrEqual(bounds.height);
});
