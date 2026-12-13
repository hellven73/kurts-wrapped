import { test, expect } from "@playwright/test";
import { writeFile } from "node:fs/promises";
test("Status preset exports a private portrait with the website invitation", async ({
  page,
}) => {
  await page.goto("./");
  const result = await page.evaluate(async () => {
    const { shareCard } = await import("/kurts-wrapped/src/shareCard.ts");
    const { publicResult, defaultVisibility } =
      await import("/kurts-wrapped/src/social.ts");
    const { emptyStudent } = await import("/kurts-wrapped/src/data.ts");
    const labels: string[] = [];
    const original = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (text, ...args) {
      labels.push(text);
      return original.call(this, text, ...args);
    };
    try {
      const b = await shareCard(
        publicResult(
          { ...emptyStudent, name: "William", passed: 19, detentions: 4 },
          defaultVisibility,
        ),
        "portrait",
        "wave",
        "cobalt",
      );
      const img = await createImageBitmap(b);
      return {
        bytes: Array.from(new Uint8Array(await b.arrayBuffer())),
        width: img.width,
        height: img.height,
        labels,
      };
    } finally {
      CanvasRenderingContext2D.prototype.fillText = original;
    }
  });
  expect(result.width).toBe(1080);
  expect(result.height).toBe(1920);
  expect(result.labels).toContain("Make your Wrapped at:");
  expect(result.labels.some((x) => /detention/i.test(x))).toBe(false);
  expect(result.labels.some((x) => /SELF-REPORTED/.test(x))).toBe(false);
  await writeFile(
    "../verification/whatsapp-status.png",
    Buffer.from(result.bytes),
  );
  await page.getByRole("button", { name: "Make my Wrapped" }).click();
  await page.getByPlaceholder("Name or nickname").fill("William");
  await page.getByRole("button", { name: "Next: personal details" }).click();
  await page.getByRole("button", { name: "Preview privately" }).click();
  await page
    .getByRole("button", { name: "Share & save cards", exact: true })
    .click();
  await page
    .getByRole("button", { name: "WhatsApp Status Full-screen · 9:16" })
    .click();
  await expect(page.getByLabel("Card format")).toHaveValue("portrait");
  await expect(
    page.getByRole("button", { name: "Download share card", exact: true }),
  ).toBeEnabled();
});
