import { test, expect } from "@playwright/test";
test("form validation, deterministic seek, settings, PNG and real video export", async ({
  page,
}, info) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("./");
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({
    path: `test-results/home-${info.project.name}.png`,
    fullPage: true,
  });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.getByRole("button", { name: "Make my Wrapped" }).click();
  await page.getByRole("button", { name: "Next: add your lore" }).click();
  await expect(page.getByRole("alert")).toContainText("Enter a name");
  await page.getByPlaceholder("Name or nickname").fill("William");
  await page
    .getByRole("spinbutton", { name: "Tests passed", exact: true })
    .fill("40");
  await page.getByRole("button", { name: "Next: add your lore" }).click();
  await page.getByRole("button", { name: "Skip the extras" }).click();
  await expect(page.getByRole("button", { name: "Export film" })).toBeEnabled({
    timeout: 30000,
  });
  await page.getByRole("button", { name: "Pause", exact: true }).click();
  await page.getByRole("slider", { name: "Film timeline" }).fill("51");
  await expect(page.getByRole("slider", { name: "Film timeline" })).toHaveValue(
    "51",
  );
  await page.screenshot({
    path: `test-results/film-${info.project.name}.png`,
    fullPage: true,
  });
  const hash = await page
    .locator("canvas")
    .evaluate((c: HTMLCanvasElement) => c.toDataURL());
  await page.getByRole("slider", { name: "Film timeline" }).fill("25");
  await page.getByRole("slider", { name: "Film timeline" }).fill("51");
  expect(
    await page
      .locator("canvas")
      .evaluate((c: HTMLCanvasElement) => c.toDataURL()),
  ).toBe(hash);
  await page.getByLabel("Low-power mode").check();
  await page.getByRole("slider", { name: "Film timeline" }).fill("47");
  await page.getByRole("button", { name: "Play", exact: true }).click();
  await page.waitForTimeout(700);
  await page.getByRole("button", { name: "Pause", exact: true }).click();
  expect(
    Number(
      await page.getByRole("slider", { name: "Film timeline" }).inputValue(),
    ),
  ).toBeGreaterThan(47);
  const png = page.waitForEvent("download");
  await page.getByRole("button", { name: "Save receipt as PNG" }).click();
  await (await png).saveAs(`test-results/card-${info.project.name}.png`);
  await page.getByRole("button", { name: "Export film" }).click();
  await page.getByLabel("Resolution").selectOption("720");
  await expect(page.getByLabel("Available format")).not.toHaveValue("", {
    timeout: 10000,
  });
  console.log(
    "Formats:",
    await page.getByLabel("Available format").textContent(),
  );
  if (info.project.name === "desktop") {
    await page.getByRole("button", { name: "Render my film" }).click();
    const progressLog = setInterval(() => {
      void page
        .locator(".render-progress")
        .textContent()
        .then((t) => console.log("Export:", t))
        .catch(() => {});
    }, 10000);
    try {
      await expect(
        page
          .getByRole("button", { name: /Download (MP4|WEBM)/ })
          .or(page.getByRole("alert")),
      ).toBeVisible({ timeout: 500000 });
      await expect(page.getByRole("alert")).toHaveCount(0);
    } finally {
      clearInterval(progressLog);
    }
    const video = page.waitForEvent("download");
    await page.getByRole("button", { name: /Download (MP4|WEBM)/ }).click();
    const d = await video;
    await d.saveAs(`test-results/${d.suggestedFilename()}`);
  } else {
    await page.getByRole("button", { name: "Render my film" }).click();
    await expect(
      page.getByRole("button", { name: "Cancel render" }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Cancel render" }).click();
    await expect(
      page.getByText("Render cancelled. You can start again."),
    ).toBeVisible({ timeout: 10000 });
  }
  expect(errors).toEqual([]);
});
