import { test, expect } from "@playwright/test";
import { writeFile, mkdir } from "node:fs/promises";
test("all cinematic compositions render with extreme and long optional statistics", async ({
  page,
}, info) => {
  await page.goto("./");
  const result = await page.evaluate(async () => {
    await document.fonts.ready;
    const { Director } = await import("/kurts-wrapped/src/director.ts");
    const { emptyStudent } = await import("/kurts-wrapped/src/data.ts");
    const variants = [
      { ...emptyStudent, name: "Zero", passed: 0, detentions: 0 },
      { ...emptyStudent, name: "Perfect", passed: 40, detentions: 0 },
      {
        ...emptyStudent,
        name: "A very long nickname in the frame",
        passed: 0,
        detentions: 99999,
        passStreak: 0,
        failStreak: 40,
        teacher:
          "A favourite teacher whose name takes up a considerable amount of room",
        topic:
          "Trigonometry and the mysterious disappearance of the hypotenuse",
        achievement:
          "Finally understood everything we needed to know before the final exam",
        funny:
          "Someone asked whether we could solve the problem with main character energy",
        message:
          "You came. You calculated. You survived. Now take a well-earned break.",
        custom: [
          {
            label: "A custom statistic with a label",
            value: "A detailed answer that still fits in the shot",
          },
          { label: "Plot twists", value: "A lot" },
          { label: "Calculators", value: "1" },
          { label: "Late buses", value: "Too many" },
        ],
      },
      {
        ...emptyStudent,
        name: "No attempts",
        attempted: 0,
        passed: 0,
        detentions: 7,
      },
    ];
    const sheet = document.createElement("canvas");
    sheet.width = 1080;
    sheet.height = variants.length * 480;
    const c = sheet.getContext("2d")!;
    let deterministic = true;
    for (let row = 0; row < variants.length; row++) {
      const canvas = document.createElement("canvas");
      canvas.width = 540;
      canvas.height = 960;
      const d = new Director(canvas, variants[row], true, false);
      for (let i = 0; i < d.scenes.length; i++) {
        const scene = d.scenes[i];
        const t = scene.start + (scene.id === "detention" ? 5 : 2);
        d.draw(t);
        const hash = canvas.toDataURL();
        d.draw(1);
        d.draw(t);
        if (hash !== canvas.toDataURL()) deterministic = false;
        c.drawImage(canvas, i * 135, row * 480, 135, 240);
        if (scene.id === "details") {
          for (let j = 0; j < 4; j++) {
            d.draw(scene.start + j * (scene.duration / 4) + 1.2);
            c.drawImage(canvas, j * 270, row * 480 + 240, 135, 240);
          }
        }
      }
      d.dispose();
    }
    return { image: sheet.toDataURL().split(",")[1], deterministic };
  });
  expect(result.deterministic).toBe(true);
  await mkdir("test-results", { recursive: true });
  await writeFile(
    `test-results/compositions-${info.project.name}.png`,
    Buffer.from(result.image, "base64"),
  );
});
