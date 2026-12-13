import { test, expect } from "@playwright/test";
const id = "f2b8f56a-07b6-4c3a-a05b-bd4977936dd1";
test("shared links show a playable film without disclosing omitted statistics", async ({
  page,
}, info) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route("**/functions/v1/kurts-wrapped/**", (route) =>
    route.fulfill({
      json: {
        id,
        name: "Shared preview",
        year: 2026,
        total: 20,
        passed: 12,
        attempted: 20,
        rate: 60,
        personality: "The Professional Survivor",
        achievements: ["Full season completed"],
        music: "phonk",
      },
    }),
  );
  await page.goto(`./#id=${id}`);
  await expect(
    page.getByRole("button", { name: "Pause shared film" }),
  ).toBeEnabled({ timeout: 30000 });
  await expect(
    page.getByRole("img", {
      name: "Animated film of the student's selected shared results",
    }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Pause shared film" }).click();
  await page.getByLabel("Shared film timeline").fill("14");
  await page.screenshot({
    path: `../verification/shared-video-${info.project.name}.png`,
    fullPage: true,
  });
  await expect(page.getByText("Detentions", { exact: true })).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Replay shared Wrapped" }),
  ).toBeEnabled();
  await page.getByRole("button", { name: "Enable shared film sound" }).click();
  await expect(
    page.getByRole("button", { name: "Mute shared film sound" }),
  ).toBeVisible();
  expect(errors).toEqual([]);
});
test("the shared canvas and music contain no invented private counts", async ({
  page,
}) => {
  await page.goto("./");
  const result = await page.evaluate(async () => {
    const { PublicDirector } =
      await import("/kurts-wrapped/src/PublicDirector.ts");
    const { soundtrack } = await import("/kurts-wrapped/src/audio.ts");
    const { prepareFonts } = await import("/kurts-wrapped/src/fonts.ts");
    await prepareFonts();
    const r = {
      id: "test",
      year: 2026,
      total: 20,
      name: "Private choices",
      passed: 12,
      rate: 60,
      music: "chill" as const,
    };
    const c = document.createElement("canvas");
    c.width = 270;
    c.height = 480;
    const d = new PublicDirector(c, r, true, true);
    const seen: string[] = [];
    const text = d.text.bind(d);
    d.text = (...args: Parameters<typeof d.text>) => {
      seen.push(String(args[0]));
      text(...args);
    };
    for (const s of d.scenes) d.draw(s.start + Math.min(3, s.duration - 1));
    const scenes = d.scenes.map((s) => s.id);
    const pcm = await soundtrack(d.duration, d.scenes, false, r.music);
    d.dispose();
    return { scenes, seen, finite: pcm.every(Number.isFinite) };
  });
  expect(result.scenes).not.toContain("detention");
  expect(result.scenes).not.toContain("personality");
  expect(result.seen.join(" ")).not.toMatch(
    /DETENTIONS|Untouchable|Clean record/,
  );
  expect(result.finite).toBe(true);
});
