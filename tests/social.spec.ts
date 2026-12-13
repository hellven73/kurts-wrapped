import { test, expect } from "@playwright/test";
import { writeFile } from "node:fs/promises";
test("privacy-safe cards export all formats and rare timelines use corrected totals", async ({
  page,
}) => {
  await page.goto("./");
  const result = await page.evaluate(async () => {
    const { publicResult, defaultVisibility } =
      await import("/kurts-wrapped/src/social.ts");
    const { emptyStudent, personality } =
      await import("/kurts-wrapped/src/data.ts");
    const { shareCard, CARD_SIZES } =
      await import("/kurts-wrapped/src/shareCard.ts");
    const { Director } = await import("/kurts-wrapped/src/director.ts");
    const s = {
      ...emptyStudent,
      name: "William",
      passed: 20,
      detentions: 0,
      topic: "PRIVATE TOPIC",
      message: "PRIVATE MESSAGE",
    };
    const data = publicResult(s, defaultVisibility);
    if ("detentions" in data || JSON.stringify(data).includes("PRIVATE"))
      throw new Error("Privacy leak");
    const cards = [];
    for (const format of ["square", "portrait", "landscape"] as const) {
      const blob = await shareCard(data, format, "poster");
      const image = await createImageBitmap(blob);
      cards.push([format, image.width, image.height, ...CARD_SIZES[format]]);
      image.close();
    }
    const canvas = document.createElement("canvas");
    canvas.width = 270;
    canvas.height = 480;
    const d = new Director(canvas, s, true, true);
    const perfect = d.scenes.find((x) => x.id === "perfect")!;
    const texts: string[] = [];
    const text = d.text.bind(d);
    d.text = (...a: Parameters<typeof d.text>) => {
      texts.push(String(a[0]));
      text(...a);
    };
    d.draw(perfect.start + 2.5);
    const has19 = texts.includes("19");
    texts.length = 0;
    d.draw(perfect.start + 5);
    const has20 = texts.includes("20");
    d.draw(perfect.start + 7);
    const hasRatio = texts.includes("20/20");
    d.draw(d.duration - 2);
    d.dispose();
    return {
      cards,
      has19,
      has20,
      hasRatio,
      title: personality(s).title,
      hasOrdinaryReveal: d.scenes.some((x) => x.id === "passes"),
    };
  });
  for (const [, w, h, expectedW, expectedH] of result.cards) {
    expect(w).toBe(expectedW);
    expect(h).toBe(expectedH);
  }
  expect(result.has19 && result.has20 && result.hasRatio).toBe(true);
  expect(result.title).toBe("The Untouchable");
  expect(result.hasOrdinaryReveal).toBe(false);
});
test("share studio respects opt-outs and has no leaderboard", async ({
  page,
}) => {
  await page.goto("./");
  await page.getByRole("button", { name: "Make my Wrapped" }).click();
  await page.getByPlaceholder("Name or nickname").fill("Privacy test");
  await page.getByRole("button", { name: "Next: personal details" }).click();
  await page.getByRole("button", { name: "Preview privately" }).click();
  await expect(
    page.getByRole("button", { name: "Share & save cards", exact: true }),
  ).toBeEnabled({ timeout: 30000 });
  await page
    .getByRole("button", { name: "Share & save cards", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Download share card", exact: true }),
  ).toBeEnabled({ timeout: 30000 });
  await expect(
    page.getByRole("checkbox", { name: "Detentions", exact: true }),
  ).not.toBeChecked();
  await expect(page.getByRole("button", { name: /leaderboard/i })).toHaveCount(
    0,
  );
  await page.getByLabel("Card format").selectOption("landscape");
  await page.getByLabel("Card design").selectOption("type");
  await page.waitForTimeout(700);

  await page.screenshot({
    path: "../verification/social-studio.png",
    fullPage: true,
  });
  const file = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "Download share card", exact: true })
    .click();
  expect((await file).suggestedFilename()).toContain("landscape");
  await page.getByText("Publish a result link", { exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Publish selected result" }),
  ).toBeEnabled();
});
test("branded social cover has no invented result", async ({ page }) => {
  await page.goto("./");
  const bytes = await page.evaluate(async () => {
    const { shareCard } = await import("/kurts-wrapped/src/shareCard.ts");
    const { YEAR, TOTAL_TESTS } = await import("/kurts-wrapped/src/config.ts");
    const b = await shareCard(
      { year: YEAR, total: TOTAL_TESTS, name: "Your year. By the numbers." },
      "landscape",
      "poster",
    );
    return Array.from(new Uint8Array(await b.arrayBuffer()));
  });
  await writeFile("../verification/og-cover.png", Buffer.from(bytes));
});
