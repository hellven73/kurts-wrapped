import { test, expect } from "@playwright/test";
test("three music arrangements are distinct and deterministic", async ({
  page,
}) => {
  await page.goto("./");
  const r = await page.evaluate(async () => {
    const { soundtrack } = await import("/kurts-wrapped/src/audio.ts");
    const { scenesFor } = await import("/kurts-wrapped/src/director.ts");
    const { emptyStudent } = await import("/kurts-wrapped/src/data.ts");
    const scenes = scenesFor(emptyStudent);
    const a = await soundtrack(2, scenes, true, "trailer"),
      b = await soundtrack(2, scenes, true, "phonk"),
      c = await soundtrack(2, scenes, true, "chill"),
      d = await soundtrack(2, scenes, true, "phonk");
    return {
      distinct: a.some((x, i) => x !== b[i]) && b.some((x, i) => x !== c[i]),
      deterministic: b.every((x, i) => x === d[i]),
      finite: [a, b, c].every((x) =>
        x.every((y) => Number.isFinite(y) && Math.abs(y) <= 1),
      ),
    };
  });
  expect(r).toEqual({ distinct: true, deterministic: true, finite: true });
});
test("music can change during playback without resetting the film", async ({
  page,
}) => {
  await page.goto("./");
  await page.getByRole("button", { name: "Make my Wrapped" }).click();
  await page.getByPlaceholder("Name or nickname").fill("Music test");
  await page.getByRole("button", { name: "Phonk", exact: true }).click();
  await page.getByRole("button", { name: "Next: personal details" }).click();
  await page.getByRole("button", { name: "Preview privately" }).click();
  const music = page.getByRole("button", { name: "Phonk", exact: true });
  await expect(music).toBeEnabled({ timeout: 30000 });
  await expect(music).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Pause", exact: true }).click();
  await page.getByRole("slider", { name: "Film timeline" }).fill("12");
  await page.getByRole("button", { name: "Chill", exact: true }).click();
  await expect(music).toBeEnabled({ timeout: 30000 });
  await expect(
    page.getByRole("button", { name: "Chill", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("slider", { name: "Film timeline" })).toHaveValue(
    "12",
  );
});
