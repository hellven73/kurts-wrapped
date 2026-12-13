import { test, expect } from "@playwright/test";
import { writeFile, mkdir } from "node:fs/promises";
test("1080 by 1920 WebCodecs render has animated video and an audio track", async ({
  page,
}) => {
  await page.goto("./");
  const result = await page.evaluate(async () => {
    await document.fonts.ready;
    const { Director } = await import("/kurts-wrapped/src/director.ts");
    const { emptyStudent } = await import("/kurts-wrapped/src/data.ts");
    const { soundtrack } = await import("/kurts-wrapped/src/audio.ts");
    const { formats } = await import("/kurts-wrapped/src/export.ts");
    const f = (await formats(1080, 1920)).find((x) => x.id !== "record")!;
    if (!f)
      throw new Error("No full HD WebCodecs encoder in this test browser");
    const mp4 = f.id === "mp4",
      mod = mp4
        ? await import("/kurts-wrapped/node_modules/mp4-muxer/build/mp4-muxer.mjs")
        : await import("/kurts-wrapped/node_modules/webm-muxer/build/webm-muxer.mjs");
    const target = new mod.ArrayBufferTarget();
    const muxer = new (mod.Muxer as any)(
      mp4
        ? {
            target,
            video: { codec: "avc", width: 1080, height: 1920 },
            audio: { codec: "aac", sampleRate: 44100, numberOfChannels: 1 },
            fastStart: "in-memory",
            firstTimestampBehavior: "offset",
          }
        : {
            target,
            video: { codec: "V_VP9", width: 1080, height: 1920, frameRate: 30 },
            audio: { codec: "A_OPUS", sampleRate: 44100, numberOfChannels: 1 },
            firstTimestampBehavior: "offset",
          },
    );
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1920;
    const director = new Director(
      canvas,
      { ...emptyStudent, name: "Full HD", passed: 40 },
      false,
      false,
    );
    const pcm = await soundtrack(2, director.scenes, true);
    let error: Error | undefined,
      videoChunks = 0,
      audioChunks = 0;
    const ve = new VideoEncoder({
      output: (c, m) => {
        videoChunks++;
        muxer.addVideoChunk(c, m);
      },
      error: (e) => {
        error = e;
      },
    });
    const ae = new AudioEncoder({
      output: (c, m) => {
        audioChunks++;
        muxer.addAudioChunk(c, m);
      },
      error: (e) => {
        error = e;
      },
    });
    ve.configure({
      codec: f.video!,
      width: 1080,
      height: 1920,
      framerate: 30,
      bitrate: 8000000,
      hardwareAcceleration: "no-preference",
      ...(mp4 ? { avc: { format: "avc" as const } } : {}),
    });
    ae.configure({
      codec: f.audio!,
      sampleRate: 44100,
      numberOfChannels: 1,
      bitrate: 128000,
    });
    let pos = 0;
    try {
      for (let i = 0; i < 60; i++) {
        director.draw(i / 30);
        const frame = new VideoFrame(canvas, {
          timestamp: Math.round((i / 30) * 1e6),
          duration: Math.round(1e6 / 30),
        });
        ve.encode(frame, { keyFrame: i === 0 });
        frame.close();
        const end = Math.min(pcm.length, Math.ceil(((i + 1) / 30) * 44100));
        while (pos < end) {
          const next = Math.min(pcm.length, pos + 1024);
          const data = new AudioData({
            format: "f32",
            sampleRate: 44100,
            numberOfChannels: 1,
            numberOfFrames: next - pos,
            timestamp: Math.round((pos / 44100) * 1e6),
            data: new Float32Array(pcm.slice(pos, next)),
          });
          ae.encode(data);
          data.close();
          pos = next;
        }
        while (ve.encodeQueueSize > 8 || ae.encodeQueueSize > 30) {
          if (error) throw error;
          await new Promise((r) => setTimeout(r, 0));
        }
        if (i % 4 === 0) await new Promise((r) => setTimeout(r, 0));
      }
      await ve.flush();
      await ae.flush();
      if (error) throw error;
      muxer.finalize();
      const bytes = new Uint8Array(target.buffer);
      let binary = "";
      for (let i = 0; i < bytes.length; i += 8192)
        binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
      return {
        base64: btoa(binary),
        extension: f.id,
        videoChunks,
        audioChunks,
      };
    } finally {
      if (ve.state !== "closed") ve.close();
      if (ae.state !== "closed") ae.close();
      director.dispose();
    }
  });
  expect(result.videoChunks).toBe(60);
  expect(result.audioChunks).toBeGreaterThan(20);
  await mkdir("../verification", { recursive: true });
  await writeFile(
    `../verification/fullhd-sample.${result.extension}`,
    Buffer.from(result.base64, "base64"),
  );
});
