import { prepareFonts } from "./fonts";
import { Director } from "./director";
import type { Student } from "./data";
import { soundtrack } from "./audio";
export type ExportFormat = {
  id: "mp4" | "webm" | "record";
  label: string;
  video?: string;
  audio?: string;
  mime?: string;
};
export async function formats(
  width: number,
  height: number,
): Promise<ExportFormat[]> {
  const found: ExportFormat[] = [];
  if (
    typeof VideoEncoder !== "undefined" &&
    typeof AudioEncoder !== "undefined"
  ) {
    for (const f of [
      {
        id: "mp4",
        label: "MP4 · H.264 + AAC",
        video: "avc1.640033",
        audio: "mp4a.40.2",
      },
      {
        id: "webm",
        label: "WebM · VP9 + Opus",
        video: "vp09.00.10.08",
        audio: "opus",
      },
    ] as ExportFormat[]) {
      try {
        const v = await VideoEncoder.isConfigSupported({
          codec: f.video!,
          width,
          height,
          bitrate: 6000000,
          framerate: 30,
        });
        const a = await AudioEncoder.isConfigSupported({
          codec: f.audio!,
          sampleRate: 44100,
          numberOfChannels: 1,
          bitrate: 128000,
        });
        if (v.supported && a.supported) found.push(f);
      } catch {}
    }
  }
  if (
    typeof MediaRecorder !== "undefined" &&
    "captureStream" in HTMLCanvasElement.prototype
  ) {
    for (const mime of [
      "video/webm;codecs=vp8,opus",
      "video/mp4;codecs=avc1.42E01E,mp4a.40.2",
    ])
      if (MediaRecorder.isTypeSupported(mime)) {
        found.push({
          id: "record",
          label: `${mime.includes("mp4") ? "MP4" : "WebM"} · real-time render`,
          mime,
        });
        break;
      }
  }
  return found;
}
const tick = () => new Promise<void>((r) => setTimeout(r, 0));
export async function renderVideo(
  s: Student,
  width: number,
  low: boolean,
  reduced: boolean,
  format: ExportFormat,
  onProgress: (n: number, label: string) => void,
  signal: AbortSignal,
) {
  await prepareFonts();
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = (width * 16) / 9;
  const director = new Director(canvas, s, low, reduced);
  let ve: VideoEncoder | undefined, ae: AudioEncoder | undefined;
  try {
    onProgress(0, "Composing your original soundtrack…");
    const pcm = await soundtrack(
      director.duration,
      director.scenes,
      s.detentions === 0,
      s.music,
    );
    if (signal.aborted) throw new DOMException("Cancelled", "AbortError");
    if (format.id === "record") {
      await director.warmup();
      return await record(director, pcm, format, onProgress, signal);
    }
    let error: Error | undefined;
    const fail = (e: DOMException) => {
      error = e;
    };
    const mp4 = format.id === "mp4";
    const mod = mp4 ? await import("mp4-muxer") : await import("webm-muxer");
    const target = new mod.ArrayBufferTarget();
    const options = mp4
      ? {
          target,
          video: { codec: "avc", width: canvas.width, height: canvas.height },
          audio: { codec: "aac", sampleRate: 44100, numberOfChannels: 1 },
          fastStart: "in-memory",
          firstTimestampBehavior: "offset",
        }
      : {
          target,
          video: {
            codec: "V_VP9",
            width: canvas.width,
            height: canvas.height,
            frameRate: 30,
          },
          audio: { codec: "A_OPUS", sampleRate: 44100, numberOfChannels: 1 },
          firstTimestampBehavior: "offset",
        };
    const muxer = new (mod.Muxer as any)(options);
    ve = new VideoEncoder({
      output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
      error: fail,
    });
    ae = new AudioEncoder({
      output: (chunk, meta) => muxer.addAudioChunk(chunk, meta),
      error: fail,
    });
    ve.configure({
      codec: format.video!,
      width: canvas.width,
      height: canvas.height,
      framerate: 30,
      bitrate: width >= 1080 ? 8000000 : 3500000,
      hardwareAcceleration: "no-preference",
      ...(mp4 ? { avc: { format: "avc" as const } } : {}),
    });
    ae.configure({
      codec: format.audio!,
      sampleRate: 44100,
      numberOfChannels: 1,
      bitrate: 128000,
    });
    const frames = Math.ceil(director.duration * 30);
    let audioPos = 0;
    for (let i = 0; i < frames; i++) {
      if (signal.aborted) throw new DOMException("Cancelled", "AbortError");
      if (error) throw error;
      director.draw(i / 30);
      const frame = new VideoFrame(canvas, {
        timestamp: Math.round((i / 30) * 1e6),
        duration: Math.round(1e6 / 30),
      });
      ve.encode(frame, { keyFrame: i % 60 === 0 });
      frame.close();
      const audioEnd = Math.min(pcm.length, Math.ceil(((i + 1) / 30) * 44100));
      while (audioPos < audioEnd) {
        const end = Math.min(pcm.length, audioPos + 1024);
        const data = new AudioData({
          format: "f32",
          sampleRate: 44100,
          numberOfChannels: 1,
          numberOfFrames: end - audioPos,
          timestamp: Math.round((audioPos / 44100) * 1e6),
          data: new Float32Array(pcm.slice(audioPos, end)),
        });
        ae.encode(data);
        data.close();
        audioPos = end;
      }
      if (i % 8 === 0 || ve.encodeQueueSize > 12) {
        onProgress(
          ((i + 1) / frames) * 0.97,
          `Rendering frame ${i + 1} of ${frames}`,
        );
        await tick();
        while (ve.encodeQueueSize > 12 || ae.encodeQueueSize > 30) {
          if (error) throw error;
          if (signal.aborted) throw new DOMException("Cancelled", "AbortError");
          await tick();
        }
      }
    }
    await Promise.all([ve.flush(), ae.flush()]);
    if (error) throw error;
    onProgress(0.99, "Finalising video and audio…");
    muxer.finalize();
    onProgress(1, "Your film is ready.");
    return {
      blob: new Blob([target.buffer], {
        type: mp4 ? "video/mp4" : "video/webm",
      }),
      ext: mp4 ? "mp4" : "webm",
    };
  } finally {
    if (ve && ve.state !== "closed") ve.close();
    if (ae && ae.state !== "closed") ae.close();
    director.dispose();
  }
}
async function record(
  d: Director,
  pcm: Float32Array,
  f: ExportFormat,
  onProgress: (n: number, l: string) => void,
  signal: AbortSignal,
) {
  const ctx = new AudioContext({ sampleRate: 44100 });
  await ctx.resume();
  const buffer = ctx.createBuffer(1, pcm.length, 44100);
  buffer.copyToChannel(new Float32Array(pcm), 0);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const dest = ctx.createMediaStreamDestination();
  source.connect(dest);
  const video = d.canvas.captureStream(30);
  const stream = new MediaStream([
    ...video.getVideoTracks(),
    ...dest.stream.getAudioTracks(),
  ]);
  const recorder = new MediaRecorder(stream, {
    mimeType: f.mime,
    videoBitsPerSecond: 6000000,
  });
  const chunks: Blob[] = [];
  let raf = 0;
  try {
    return await new Promise<{ blob: Blob; ext: string }>((resolve, reject) => {
      let cancelled = false;
      const cancel = () => {
        cancelled = true;
        if (recorder.state !== "inactive") recorder.stop();
      };
      signal.addEventListener("abort", cancel, { once: true });
      recorder.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data);
      };
      recorder.onerror = () =>
        reject(
          new Error(
            "The browser stopped the video encoder. Try another browser or a lower resolution.",
          ),
        );
      recorder.onstop = () => {
        signal.removeEventListener("abort", cancel);
        if (cancelled) reject(new DOMException("Cancelled", "AbortError"));
        else
          resolve({
            blob: new Blob(chunks, { type: f.mime }),
            ext: f.mime?.includes("mp4") ? "mp4" : "webm",
          });
      };
      d.draw(0);
      recorder.start(1000);
      const start = ctx.currentTime + 0.1;
      source.start(start);
      const step = () => {
        const t = Math.max(0, ctx.currentTime - start);
        d.draw(Math.min(t, d.duration - 0.001));
        onProgress(
          Math.min(1, t / d.duration),
          `Rendering in real time · ${Math.floor(t)} / ${d.duration}s`,
        );
        if (t >= d.duration) {
          recorder.stop();
          return;
        }
        raf = requestAnimationFrame(step);
      };
      step();
    });
  } finally {
    cancelAnimationFrame(raf);
    try {
      source.stop();
    } catch {}
    stream.getTracks().forEach((t) => t.stop());
    await ctx.close();
  }
}
export function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
export async function cardBlob(s: Student) {
  await prepareFonts();
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1920;
  const d = new Director(canvas, s, true, true);
  d.drawCard();
  const blob = await new Promise<Blob>((r, j) =>
    canvas.toBlob(
      (b) => (b ? r(b) : j(new Error("PNG export failed."))),
      "image/png",
    ),
  );
  d.dispose();
  return blob;
}
