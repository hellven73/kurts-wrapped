import { test, expect } from "@playwright/test";
test("twenty-test film warms graphics and fonts before the first audio frame", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("./");
  await expect(
    page.getByText("20 tests. 52 weeks. Questionable sanity.", { exact: true }),
  ).toBeVisible();
  await page.evaluate(async () => {
    const { Director } = await import("/kurts-wrapped/src/director.ts");
    const { SoundPlayer } = await import("/kurts-wrapped/src/audio.ts");
    const state = { warm: false, playWasWarm: false, firstFrame: -1, delay: 0 };
    (window as any).startupCheck = state;
    const warm = Director.prototype.warmup;
    Director.prototype.warmup = async function () {
      await warm.call(this);
      state.warm = true;
    };
    const draw = Director.prototype.draw;
    Director.prototype.draw = function (t: number) {
      if (state.playWasWarm && state.firstFrame < 0) state.firstFrame = t;
      return draw.call(this, t);
    };
    const play = SoundPlayer.prototype.play;
    SoundPlayer.prototype.play = async function (t: number) {
      await play.call(this, t);
      state.playWasWarm = state.warm;
      state.delay = this.started - this.ctx!.currentTime;
    };
  });
  await page.getByRole("button", { name: "Watch an example" }).click();
  await expect(
    page.getByRole("button", { name: "Export film", exact: true }),
  ).toBeEnabled({ timeout: 30000 });
  await page.getByRole("button", { name: "Pause", exact: true }).click();
  const state = await page.evaluate(() => ({
    ...(window as any).startupCheck,
    fontReady:
      document.fonts.check('400 200px "Bebas Neue"', "20 TESTS") &&
      document.fonts.check('600 32px "Space Grotesk Variable"'),
  }));
  expect(state.warm).toBe(true);
  expect(state.playWasWarm).toBe(true);
  expect(state.firstFrame).toBeGreaterThanOrEqual(0);
  expect(state.firstFrame).toBeLessThan(0.05);
  expect(state.delay).toBeGreaterThan(0);
  expect(state.fontReady).toBe(true);
  expect(errors).toEqual([]);
});
