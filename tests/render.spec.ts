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
      { ...emptyStudent, name: "Perfect", passed: 20, detentions: 0 },
      {
        ...emptyStudent,
        name: "A very long nickname in the frame",
        passed: 0,
        detentions: 99999,
        passStreak: 0,
        failStreak: 20,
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
    sheet.width = 1215;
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
test("opening beats stay large and readable after fast and reverse seeks", async ({
  page,
}) => {
  await page.goto("./");
  const shots = await page.evaluate(async () => {
    await document.fonts.ready;
    const { Director } = await import("/kurts-wrapped/src/director.ts");
    const { emptyStudent } = await import("/kurts-wrapped/src/data.ts");
    const canvas = document.createElement("canvas");
    canvas.width = 540;
    canvas.height = 960;
    const d = new Director(
      canvas,
      { ...emptyStudent, name: "Test" },
      true,
      false,
    );
    let calls: { word: string; scale: number }[] = [];
    d.text = new Proxy(d.text, {
      apply(target, self, args) {
        const m = d.ctx.getTransform();
        calls.push({ word: args[0], scale: Math.hypot(m.a, m.b) });
        return Reflect.apply(target, self, args);
      },
    });
    const result = [
      { time: 1, word: "20" },
      { time: 5, word: "ONE" },
      { time: 3, word: "52" },
    ].map((x) => {
      calls = [];
      d.draw(x.time);
      return { expected: x.word, actual: calls.find((c) => c.word === x.word) };
    });
    d.dispose();
    return result;
  });
  for (const shot of shots) {
    expect(shot.actual?.word).toBe(shot.expected);
    expect(shot.actual!.scale).toBeGreaterThan(0.8);
  }
});
