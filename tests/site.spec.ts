import { test, expect } from "@playwright/test";
import { PNG } from "pngjs";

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
  await page.getByRole("button", { name: "Next: personal details" }).click();
  await expect(page.getByRole("alert")).toContainText("Enter a name");
  await page.getByPlaceholder("Name or nickname").fill("William");
  await page
    .getByRole("spinbutton", { name: "Tests passed", exact: true })
    .fill("20");
  await page.getByRole("button", { name: "Next: personal details" }).click();
  await page.getByRole("button", { name: "Preview privately" }).click();
  await expect(page.getByRole("button", { name: "Export film" })).toBeEnabled({
    timeout: 30000,
  });
  await page.getByRole("button", { name: "Pause", exact: true }).click();
  await page.getByRole("slider", { name: "Film timeline" }).fill("32");
  await expect(page.getByRole("slider", { name: "Film timeline" })).toHaveValue(
    "32",
  );
  await page.screenshot({
    path: `test-results/film-${info.project.name}.png`,
    fullPage: true,
  });
  const hash = await page
    .locator("canvas")
    .evaluate((c: HTMLCanvasElement) => c.toDataURL());
  await page.getByRole("slider", { name: "Film timeline" }).fill("25");
  await page.getByRole("slider", { name: "Film timeline" }).fill("32");
  const replayed = await page
    .locator("canvas")
    .evaluate((c: HTMLCanvasElement) => c.toDataURL());
  const beforePixels = PNG.sync.read(Buffer.from(hash.split(",")[1], "base64"));
  const afterPixels = PNG.sync.read(
    Buffer.from(replayed.split(",")[1], "base64"),
  );
  let maxDelta = 0,
    changed = 0;
  for (let i = 0; i < beforePixels.data.length; i++) {
    const d = Math.abs(beforePixels.data[i] - afterPixels.data[i]);
    if (d) changed++;
    maxDelta = Math.max(maxDelta, d);
  }
  expect(maxDelta).toBeLessThanOrEqual(1);
  expect(changed / beforePixels.data.length).toBeLessThan(0.001);
  await page.locator(".film-settings > summary").click();
  await page.getByLabel("Low-power mode").check();
  await page.getByRole("slider", { name: "Film timeline" }).fill("30");
  await page.getByRole("button", { name: "Play", exact: true }).click();
  await page.waitForTimeout(700);
  await page.getByRole("button", { name: "Pause", exact: true }).click();
  expect(
    Number(
      await page.getByRole("slider", { name: "Film timeline" }).inputValue(),
    ),
  ).toBeGreaterThan(30);
  const png = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "Share & save cards", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Download share card", exact: true })
    .click();
  await (await png).saveAs(`test-results/card-${info.project.name}.png`);
  await page.getByRole("button", { name: "Close share options" }).click();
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
