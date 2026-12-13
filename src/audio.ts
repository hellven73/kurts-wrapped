import type { Scene } from "./director";
const SR = 44100;
export function beatEnergy(t: number) {
  return Math.exp(-((t % 0.5) * 9));
}
export async function soundtrack(
  duration: number,
  scenes: Scene[],
  zero: boolean,
) {
  const samples = new Float32Array(Math.ceil(duration * SR));
  const detention = scenes.find((x) => x.id === "detention")!.start;
  const results = scenes.find((x) => x.id === "passes")!.start;
  const title = scenes.find((x) => x.id === "personality")!.start;
  const rage = scenes.find((x) => x.id === "rage");
  const notes = [55, 55, 65.406, 73.416, 55, 82.407, 73.416, 65.406];
  for (let base = 0; base < samples.length; base += SR) {
    for (let i = base; i < Math.min(samples.length, base + SR); i++) {
      const t = i / SR;
      const suspense = t >= detention && t < detention + 2;
      if (suspense) {
        const u = t - detention;
        samples[i] =
          u > 1.25
            ? Math.sin(t * 2 * Math.PI * (90 + u * 80)) *
              0.035 *
              ((u - 1.25) / 0.75)
            : 0;
        continue;
      }
      const beat = Math.floor(t * 2),
        phase = t % 0.5,
        sub = t % 0.25;
      const freq = notes[Math.floor(beat / 4) % notes.length];
      const kick =
        Math.sin(2 * Math.PI * (46 * phase + 8 * (1 - Math.exp(-phase * 30)))) *
        Math.exp(-phase * 15) *
        0.5;
      const noise = (Math.sin(i * 12.9898) * 43758.5453) % 1;
      const snare = beat % 2 ? noise * Math.exp(-phase * 26) * 0.18 : 0;
      const hat = noise * Math.exp(-sub * 80) * 0.055;
      const bass =
        Math.sin(t * 2 * Math.PI * freq) * Math.exp(-phase * 7) * 0.15;
      const arpFreq = freq * [4, 6, 8, 12][Math.floor(t * 4) % 4];
      const arp =
        (Math.sin(t * 2 * Math.PI * arpFreq) +
          Math.sin(t * 4 * Math.PI * arpFreq) * 0.25) *
        Math.exp(-(t % 0.25) * 11) *
        0.07;
      const pad =
        Math.sin(t * 2 * Math.PI * freq * 2) * 0.035 +
        Math.sin(t * 2 * Math.PI * freq * 3) * 0.025;
      const fade = Math.min(1, t / 2, (duration - t) / 2);
      let impact = 0;
      for (const sc of scenes) {
        const u = t - sc.start;
        if (u >= 0 && u < 0.5)
          impact +=
            Math.sin(2 * Math.PI * (75 * u + 14 * (1 - Math.exp(-u * 15)))) *
            Math.exp(-u * 12) *
            0.15;
      }
      const drop = t - detention - 2;
      if (drop >= 0 && drop < 2)
        impact +=
          Math.sin(t * 2 * Math.PI * (zero ? 440 : 38)) *
          Math.exp(-drop * 3) *
          0.32;
      const ct = t - results;
      const counter =
        ct >= 0 && ct < 1.2 ? noise * Math.exp(-(ct % 0.08) * 110) * 0.055 : 0;
      const at = t - title;
      const achievement =
        at >= 0 && at < 1.5
          ? Math.sin(
              t *
                2 *
                Math.PI *
                [523.25, 659.25, 783.99, 1046.5][
                  Math.min(3, Math.floor(at / 0.25))
                ],
            ) *
            Math.exp(-(at % 0.25) * 13) *
            0.12
          : 0;
      let whoosh = 0;
      for (const scene of scenes) {
        const w = t - (scene.start + scene.duration - 0.4);
        if (w >= 0 && w < 0.4)
          whoosh += noise * 0.12 * Math.sin((w / 0.4) * Math.PI);
      }
      const riser = t % 4 > 3.5 ? noise * 0.018 * ((t % 4) - 3.5) * 2 : 0;
      const braam =
        at >= 0 && at < 1
          ? Math.sin(t * Math.PI * 2 * 41.2) * Math.exp(-at * 4) * 0.22
          : 0;
      const rt = rage ? t - rage.start : -1;
      const rageHit =
        rt >= 0 && rt < rage!.duration
          ? (Math.sin(t * 2 * Math.PI * 62) +
              Math.sin(t * 2 * Math.PI * 91) * 0.35) *
            Math.exp(-(rt % 1.25) * 13) *
            0.16
          : 0;
      const build = Math.min(1, 0.55 + t / 9);
      samples[i] =
        Math.tanh(
          ((kick + snare + hat + bass + arp + pad) * build +
            impact +
            counter +
            achievement +
            whoosh +
            riser +
            braam +
            rageHit) *
            1.2,
        ) *
        fade *
        0.8;
    }
    await new Promise<void>((r) => setTimeout(r, 0));
  }
  return samples;
}
export class SoundPlayer {
  ctx?: AudioContext;
  gain?: GainNode;
  buffer?: AudioBuffer;
  source?: AudioBufferSourceNode;
  started = 0;
  offset = 0;
  volume = 0.65;
  muted = false;
  async init(pcm: Float32Array) {
    this.ctx ??= new AudioContext({ sampleRate: SR });
    this.gain ??= this.ctx.createGain();
    this.gain.connect(this.ctx.destination);
    this.buffer = this.ctx.createBuffer(1, pcm.length, SR);
    this.buffer.copyToChannel(new Float32Array(pcm), 0);
    this.setVolume(this.volume, this.muted);
    await this.ctx.resume();
  }
  async play(offset: number) {
    if (!this.ctx || !this.buffer) return;
    await this.ctx.resume();
    this.stop();
    this.source = this.ctx.createBufferSource();
    this.source.buffer = this.buffer;
    this.source.connect(this.gain!);
    this.started = this.ctx.currentTime + 0.06;
    this.offset = offset;
    this.source.start(
      this.started,
      Math.min(offset, this.buffer.duration - 0.001),
    );
  }
  time() {
    return this.ctx
      ? Math.max(this.offset, this.offset + this.ctx.currentTime - this.started)
      : this.offset;
  }
  stop() {
    try {
      this.source?.stop();
    } catch {}
    this.source?.disconnect();
    this.source = undefined;
  }
  setVolume(v: number, m: boolean) {
    this.volume = v;
    this.muted = m;
    if (this.gain && this.ctx)
      this.gain.gain.setTargetAtTime(m ? 0 : v, this.ctx.currentTime, 0.02);
  }
  dispose() {
    this.stop();
    void this.ctx?.close();
  }
}
