import type { MusicStyle } from "./music";
import { BOSS_CUES } from "./boss";
import type { Scene } from "./director";
const SR = 44100;
export function beatEnergy(t: number) {
  return Math.exp(-((t % 0.5) * 9));
}
export async function soundtrack(
  duration: number,
  scenes: Scene[],
  zero: boolean,
  style: MusicStyle = "trailer",
) {
  const samples = new Float32Array(Math.ceil(duration * SR));
  const detention = scenes.find((x) => x.id === "detention")!.start;
  const results = scenes.find((x) => x.id === "passes")!.start;
  const title = scenes.find((x) => x.id === "personality")!.start;
  const recap = scenes.find((x) => x.id === "recap")?.start ?? duration;
  const rage = scenes.find((x) => x.id === "rage");
  const roots = [41.2034, 32.7032, 49, 36.7081];
  const intervals = [
    [0, 3, 7],
    [0, 4, 7],
    [0, 4, 7],
    [0, 4, 7],
  ];
  const melody = [0, 7, 12, 10, 7, 3, 5, 7, 0, 7, 15, 12, 10, 7, 5, 3];
  const bassPattern = [1, 0.25, 0.7, 0, 1, 0.4, 0.8, 0.25];
  const delay = new Float32Array(Math.round(SR * 0.375));
  let delayIndex = 0,
    seed = 7331,
    lowNoise = 0;
  const tau = Math.PI * 2;
  for (let base = 0; base < samples.length; base += SR) {
    const second = base / SR;
    const transitions = scenes.filter(
      (x) => x.start >= second - 0.5 && x.start < second + 1,
    );
    const exits = scenes.filter(
      (x) =>
        x.start + x.duration - 0.4 >= second - 0.4 &&
        x.start + x.duration - 0.4 < second + 1,
    );
    for (let i = base; i < Math.min(samples.length, base + SR); i++) {
      const t = i / SR;
      seed ^= seed << 13;
      seed ^= seed >>> 17;
      seed ^= seed << 5;
      const noise = (seed >>> 0) / 2147483648 - 1;
      lowNoise += 0.16 * (noise - lowNoise);
      const fizz = noise - lowNoise;
      const suspense = t >= detention && t < detention + 2;
      if (suspense) {
        const u = t - detention;
        samples[i] =
          u > 1.25
            ? fizz * 0.045 * ((u - 1.25) / 0.75) +
              Math.sin(t * tau * (90 + u * 70)) * 0.02
            : 0;
        continue;
      }
      const beat = Math.floor(t * 2),
        p = t % 0.5,
        eighth = t % 0.25,
        sixteenth = t % 0.125;
      const chord = Math.floor(t / 8) % 4,
        root = roots[chord];
      const sidechain = 0.28 + 0.72 * (1 - Math.exp(-p * 16));
      const drive = t < 2 ? 0.25 : t < results ? 0.62 : t >= recap ? 0.65 : 1;
      const kick =
        (Math.sin(tau * (45 * p + 10 * (1 - Math.exp(-p * 34)))) *
          Math.exp(-p * 17) *
          0.48 +
          fizz * Math.exp(-p * 240) * 0.065) *
        drive;
      const clap =
        beat % 2
          ? fizz *
              (Math.exp(-p * 40) +
                (p > 0.012 ? Math.exp(-(p - 0.012) * 48) * 0.4 : 0) +
                (p > 0.026 ? Math.exp(-(p - 0.026) * 54) * 0.25 : 0)) *
              0.115 +
            Math.sin(p * tau * 184) * Math.exp(-p * 29) * 0.045
          : 0;
      const hat =
        fizz *
        Math.exp(-sixteenth * 95) *
        (Math.floor(t * 8) % 2 ? 0.019 : 0.032) *
        (t > 2 ? 1 : 0.3);
      const openHat = p > 0.25 ? fizz * Math.exp(-(p - 0.25) * 22) * 0.018 : 0;
      const bassHz = root * [1, 1, 2, 1, 1, 1.5, 2, 1][Math.floor(t * 4) % 8];
      const bass =
        (Math.sin(t * tau * bassHz) +
          Math.sin(t * tau * bassHz * 2) * 0.3 +
          Math.sin(t * tau * bassHz * 3) * 0.12) *
        Math.exp(-eighth * 7) *
        bassPattern[Math.floor(t * 4) % 8] *
        0.19 *
        sidechain;
      let pad = 0;
      for (const interval of intervals[chord]) {
        const hz = root * 4 * Math.pow(2, interval / 12);
        pad +=
          (Math.sin(t * tau * hz * 0.998) +
            Math.sin(t * tau * hz * 1.002) +
            Math.sin(t * tau * hz * 2) * 0.18) *
          0.012;
      }
      pad *= sidechain * Math.min(1, t / 3);
      const leadHz =
        root * 8 * Math.pow(2, melody[Math.floor(t * 4) % 16] / 12);
      const lead =
        Math.sin(
          t * tau * leadHz +
            Math.sin(t * tau * leadHz * 2) * Math.exp(-eighth * 12) * 1.3,
        ) *
        Math.exp(-eighth * 12) *
        0.072 *
        (t >= results ? 1 : 0.42);
      const echo = delay[delayIndex];
      delay[delayIndex] = lead + echo * 0.28;
      delayIndex = (delayIndex + 1) % delay.length;
      let effects = 0;
      for (const scene of transitions) {
        const u = t - scene.start;
        if (u >= 0 && u < 0.5)
          effects +=
            (Math.sin(tau * (54 * u + 8 * (1 - Math.exp(-u * 30)))) * 0.2 +
              fizz * 0.05) *
            Math.exp(-u * 12);
      }
      for (const scene of exits) {
        const w = t - (scene.start + scene.duration - 0.4);
        if (w >= 0 && w < 0.4)
          effects += fizz * 0.11 * Math.sin((w / 0.4) * Math.PI);
      }
      const drop = t - detention - 2;
      if (drop >= 0 && drop < 1.5)
        effects +=
          (Math.sin(t * tau * (zero ? 329.63 : 41.2034)) * 0.23 +
            Math.sin(t * tau * (zero ? 493.88 : 82.4068)) * 0.1) *
          Math.exp(-drop * 3);
      const at = t - title;
      if (at >= 0 && at < 1)
        effects += Math.sin(t * tau * 41.2034) * Math.exp(-at * 4) * 0.2;
      const ct = t - results;
      if (ct >= 0 && ct < 1.2)
        effects += fizz * Math.exp(-(ct % 0.08) * 100) * 0.05;
      const rt = rage ? t - rage.start : -1;
      if (rt >= 0 && rt < rage!.duration)
        effects += Math.sin(t * tau * 62) * Math.exp(-(rt % 1.25) * 13) * 0.1;
      const build = t % 8 > 7 ? fizz * 0.025 * ((t % 8) - 7) : 0;
      const fade = Math.max(0, Math.min(1, t / 0.25, (duration - t) / 1.2));
      const cowbell =
        (Math.sin(t * tau * leadHz * 0.5) * Math.sin(t * tau * leadHz * 0.741) +
          Math.sin(t * tau * leadHz * 1.48) * 0.22) *
        Math.exp(-eighth * 21) *
        0.16;
      const sub808 =
        Math.tanh(Math.sin(t * tau * bassHz) * 2.8) *
        Math.exp(-p * 4) *
        0.19 *
        sidechain;
      const phonk =
        kick * 1.15 +
        clap * 0.85 +
        hat * 1.7 +
        openHat +
        sub808 +
        cowbell +
        pad * 0.2;
      const chill =
        kick * 0.45 +
        clap * 0.35 +
        hat * 0.45 +
        bass * 0.6 +
        pad * 2.3 +
        lead * 0.45 +
        echo * 0.7;
      const arrangement =
        style === "phonk"
          ? phonk
          : style === "chill"
            ? chill
            : kick +
              clap * drive +
              hat +
              openHat +
              bass +
              pad +
              lead +
              echo * 0.32;
      samples[i] =
        Math.tanh((arrangement + effects + build) * 1.12) * fade * 0.82;
    }
    await new Promise<void>((r) => setTimeout(r, 0));
  }
  if (rage && rage.start < duration) {
    const clips = await Promise.all(
      BOSS_CUES.map(async (cue) => {
        const response = await fetch(`${import.meta.env.BASE_URL}${cue.file}`);
        if (!response.ok)
          throw new Error(
            "The voice audio could not load. Please reload and try again.",
          );
        const context = new OfflineAudioContext(1, 1, SR);
        return context.decodeAudioData(await response.arrayBuffer());
      }),
    );
    for (let k = 0; k < clips.length; k++) {
      const cue = BOSS_CUES[k],
        clip = clips[k],
        speech = clip.getChannelData(0),
        start = Math.round((rage.start + cue.offset) * SR);
      for (let j = 0; j < speech.length && start + j < samples.length; j++) {
        const edge = Math.min(
          1,
          j / (SR * 0.025),
          (speech.length - j) / (SR * 0.06),
        );
        samples[start + j] = Math.tanh(
          samples[start + j] * (1 - 0.76 * edge) + speech[j] * 0.9,
        );
      }
    }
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
