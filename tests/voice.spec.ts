import { test, expect } from "@playwright/test";
test("soundtrack needs no speech assets", async ({ page }) => {
  await page.goto("./");
  const result = await page.evaluate(async () => {
    const { soundtrack } = await import("/kurts-wrapped/src/audio.ts");
    const { scenesFor } = await import("/kurts-wrapped/src/director.ts");
    const { emptyStudent } = await import("/kurts-wrapped/src/data.ts");
    const fetch = window.fetch;
    window.fetch = () => {
      throw new Error("Unexpected speech request");
    };
    try {
      const pcm = await soundtrack(
        31,
        scenesFor({ ...emptyStudent, rageMode: true }),
        false,
      );
      return pcm.length === 31 * 44100;
    } finally {
      window.fetch = fetch;
    }
  });
  expect(result).toBe(true);
});
