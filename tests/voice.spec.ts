import { test, expect } from "@playwright/test";
import { writeFile } from "node:fs/promises";
test("local Singaporean voice is mixed into deterministic export audio", async ({
  page,
}) => {
  await page.goto("./");
  const result = await page.evaluate(async () => {
    const { soundtrack } = await import("/kurts-wrapped/src/audio.ts");
    const { scenesFor } = await import("/kurts-wrapped/src/director.ts");
    const { emptyStudent } = await import("/kurts-wrapped/src/data.ts");
    const scenes = scenesFor({
      ...emptyStudent,
      name: "William",
      rageMode: true,
    });
    const pcm = await soundtrack(31, scenes, false);
    const start = scenes.find((x) => x.id === "rage")!.start;
    const voice = pcm.slice(start * 44100, (start + 7) * 44100);
    const bytes = new Uint8Array(44 + voice.length * 2),
      view = new DataView(bytes.buffer);
    const str = (p: number, s: string) =>
      [...s].forEach((c, i) => view.setUint8(p + i, c.charCodeAt(0)));
    str(0, "RIFF");
    view.setUint32(4, bytes.length - 8, true);
    str(8, "WAVEfmt ");
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, 44100, true);
    view.setUint32(28, 88200, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    str(36, "data");
    view.setUint32(40, voice.length * 2, true);
    voice.forEach((v, i) =>
      view.setInt16(
        44 + i * 2,
        Math.max(-32767, Math.min(32767, v * 32767)),
        true,
      ),
    );
    return {
      bytes: Array.from(bytes),
      peak: Math.max(...Array.from(voice.slice(0, 40000)).map(Math.abs)),
      start,
    };
  });
  expect(result.peak).toBeGreaterThan(0.2);
  await writeFile("../verification/voice-mix.wav", Buffer.from(result.bytes));
});
