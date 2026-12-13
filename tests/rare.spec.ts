import { test, expect } from "@playwright/test";
import { writeFile } from "node:fs/promises";
test("rare reveals and endings render deterministically with reduced motion", async ({
  page,
}, info) => {
  await page.goto("./");
  const result = await page.evaluate(async () => {
    const { Director } = await import("/kurts-wrapped/src/director.ts");
    const { emptyStudent } = await import("/kurts-wrapped/src/data.ts");
    const { prepareFonts } = await import("/kurts-wrapped/src/fonts.ts");
    await prepareFonts();
    const sheet = document.createElement("canvas");
    sheet.width = 135 * 7;
    sheet.height = 480;
    const x = sheet.getContext("2d")!;
    let deterministic = true;
    for (const [i, [passed, detentions]] of [
      [20, 0],
      [20, 3],
      [19, 0],
      [10, 0],
      [18, 0],
    ].entries()) {
      const c = document.createElement("canvas");
      c.width = 270;
      c.height = 480;
      const d = new Director(
        c,
        { ...emptyStudent, name: "William", passed, detentions },
        true,
        true,
      );
      const scene = d.scenes.find((s) => s.id === "personality")!;
      d.draw(scene.start + 3);
      const hash = c.toDataURL();
      x.drawImage(c, i * 135, 0, 135, 240);
      d.draw(0);
      d.draw(scene.start + 3);
      if (hash !== c.toDataURL()) deterministic = false;
      if (d.scenes.some((x) => x.id === "ending")) {
        d.draw(d.duration - 1);
        x.drawImage(c, i * 135, 240, 135, 240);
      }
      if (passed === 20 && detentions === 0) {
        const perfect = d.scenes.find((s) => s.id === "perfect")!;
        d.draw(perfect.start + 2);
        x.drawImage(c, 675, 0, 135, 240);
        d.draw(perfect.start + 7);
        x.drawImage(c, 810, 0, 135, 240);
      }
      d.dispose();
    }
    return { data: sheet.toDataURL().split(",")[1], deterministic };
  });
  expect(result.deterministic).toBe(true);
  await writeFile(
    `../verification/rare-reveals-${info.project.name}.png`,
    Buffer.from(result.data, "base64"),
  );
});
test("seven logo taps in the closing scene unlock a harmless hidden achievement", async ({
  page,
}) => {
  await page.goto("./");
  await page.getByRole("button", { name: "Make my Wrapped" }).click();
  await page.getByPlaceholder("Name or nickname").fill("Secret test");
  await page.getByRole("button", { name: "Next: personal details" }).click();
  await page.getByRole("button", { name: "Preview privately" }).click();
  await expect(
    page.getByRole("button", { name: "Pause", exact: true }),
  ).toBeEnabled({ timeout: 30000 });
  await page.getByRole("button", { name: "Pause", exact: true }).click();
  await page.getByRole("slider", { name: "Film timeline" }).fill("44");
  for (let i = 0; i < 7; i++) await page.locator(".home-button").click();
  await expect(page.locator(".glitch-reveal")).toBeVisible();
  await expect(
    page.getByText("SIGNAL FOUND · The Glitch", { exact: true }),
  ).toHaveCount(1);
});
