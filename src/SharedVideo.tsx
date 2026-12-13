import { useEffect, useRef, useState } from "react";
import {
  Play,
  Pause,
  RotateCcw,
  SkipForward,
  Volume2,
  VolumeX,
  Maximize,
} from "lucide-react";
import { PublicDirector } from "./PublicDirector";
import { SoundPlayer, soundtrack } from "./audio";
import { shareCard } from "./shareCard";
import { prepareFonts } from "./fonts";
import type { Published } from "./social";
const stamp = (t: number) =>
  `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
export function SharedVideo({ result }: { result: Published }) {
  const canvas = useRef<HTMLCanvasElement>(null),
    stage = useRef<HTMLDivElement>(null),
    director = useRef<PublicDirector | null>(null),
    audio = useRef(new SoundPlayer()),
    pcm = useRef<Float32Array | null>(null),
    clock = useRef(0),
    position = useRef(0),
    playingRef = useRef(false),
    base = useRef(0);
  const [ready, setReady] = useState(false),
    [playing, setPlaying] = useState(false),
    [time, setTime] = useState(0),
    [duration, setDuration] = useState(1),
    [muted, setMuted] = useState(true),
    [volume, setVolume] = useState(0.65),
    [error, setError] = useState("");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const pause = () => {
    playingRef.current = false;
    setPlaying(false);
    audio.current.stop();
  };
  const seek = (t: number) => {
    const next = Math.max(0, Math.min(duration, t));
    position.current = next;
    base.current = next;
    clock.current = performance.now();
    director.current?.draw(next);
    setTime(next);
    if (playingRef.current && audio.current.buffer)
      void audio.current.play(next);
  };
  const play = async () => {
    if (!ready) return;
    const target = position.current >= duration ? 0 : position.current;
    seek(target);
    if (audio.current.buffer) await audio.current.play(target);
    base.current = target;
    clock.current = performance.now();
    playingRef.current = true;
    setPlaying(true);
  };
  const sound = async () => {
    try {
      if (!pcm.current) return;
      if (!audio.current.buffer) await audio.current.init(pcm.current);
      const next = !muted;
      audio.current.setVolume(volume, next);
      setMuted(next);
      if (playingRef.current) await audio.current.play(position.current);
    } catch {
      setError("Tap sound again to enable audio.");
    }
  };
  useEffect(() => {
    let disposed = false,
      raf = 0;
    setReady(false);
    const initialise = async () => {
      await prepareFonts();
      if (disposed) return;
      const d = new PublicDirector(
        canvas.current!,
        result,
        innerWidth < 600,
        reduced,
      );
      director.current = d;
      setDuration(d.duration);
      const [samples, card] = await Promise.all([
        soundtrack(d.duration, d.scenes, result.detentions === 0, result.music),
        shareCard(result, "portrait", "poster"),
        d.warmup(),
      ]);
      if (disposed) return;
      pcm.current = samples;
      const image = await createImageBitmap(card);
      if (disposed) {
        image.close();
        return;
      }
      d.recapImage = image;
      setReady(true);
      clock.current = performance.now();
      base.current = 0;
      position.current = 0;
      playingRef.current = true;
      setPlaying(true);
      let last = 0,
        lastFrame = -Infinity;
      const frame = (now: number) => {
        if (disposed) return;
        if (playingRef.current) {
          const t =
            audio.current.source && audio.current.ctx?.state === "running"
              ? audio.current.time()
              : base.current + (now - clock.current) / 1000;
          position.current = Math.min(d.duration, t);
          const fps = d.low ? 30 : 60;
          if (now - lastFrame >= 1000 / fps - 1) {
            d.draw(position.current);
            lastFrame = now;
          }
          if (now - last > 80) {
            setTime(position.current);
            last = now;
          }
          if (t >= d.duration) {
            playingRef.current = false;
            setPlaying(false);
            audio.current.stop();
          }
        }
        raf = requestAnimationFrame(frame);
      };
      raf = requestAnimationFrame(frame);
    };
    void initialise().catch((e) => setError(e.message));
    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      playingRef.current = false;
      audio.current.dispose();
      director.current?.dispose();
      director.current = null;
    };
  }, [result]);
  useEffect(() => {
    audio.current.setVolume(volume, muted);
  }, [volume, muted]);
  useEffect(() => {
    const hidden = () => {
      if (document.hidden) pause();
    };
    document.addEventListener("visibilitychange", hidden);
    return () => document.removeEventListener("visibilitychange", hidden);
  }, []);
  return (
    <section className="shared-video" aria-label="Shared video player">
      <div className="shared-video-stage" ref={stage}>
        <canvas
          ref={canvas}
          width={540}
          height={960}
          role="img"
          aria-label="Animated film of the student's selected shared results"
        />
        {!ready && (
          <div className="shared-video-loading" role="status">
            Preparing the shared film…
          </div>
        )}
        <button
          className="shared-fullscreen"
          aria-label="Fullscreen shared film"
          onClick={() => {
            if (stage.current?.requestFullscreen)
              void stage.current
                .requestFullscreen()
                .catch(() => setError("Fullscreen is unavailable here."));
            else setError("Fullscreen is unavailable here.");
          }}
        >
          <Maximize size={17} />
        </button>
      </div>
      <div className="shared-video-progress">
        <input
          aria-label="Shared film timeline"
          type="range"
          min={0}
          max={duration}
          step={0.1}
          value={time}
          disabled={!ready}
          onChange={(e) => seek(Number(e.target.value))}
        />
        <span>
          {stamp(time)} / {stamp(duration)}
        </span>
      </div>
      <div className="shared-video-controls">
        <button
          aria-label={playing ? "Pause shared film" : "Play shared film"}
          disabled={!ready}
          onClick={() => (playing ? pause() : void play())}
        >
          {playing ? <Pause size={20} /> : <Play size={20} />}
        </button>
        <button
          aria-label="Replay shared Wrapped"
          disabled={!ready}
          onClick={() => {
            seek(0);
            void play();
          }}
        >
          <RotateCcw size={18} />
        </button>
        <button
          aria-label="Next shared scene"
          disabled={!ready}
          onClick={() => {
            const next = director.current?.scenes.find(
              (s) => s.start > position.current + 0.1,
            );
            seek(next?.start ?? duration);
          }}
        >
          <SkipForward size={19} />
        </button>
        <button
          className="shared-sound"
          disabled={!ready}
          aria-label={
            muted ? "Enable shared film sound" : "Mute shared film sound"
          }
          onClick={() => void sound()}
        >
          {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
          <span>{muted ? "Sound on" : "Mute"}</span>
        </button>
        <input
          type="range"
          aria-label="Shared film volume"
          min={0}
          max={1}
          step={0.05}
          value={volume}
          onChange={(e) => setVolume(Number(e.target.value))}
        />
      </div>
      {error && (
        <p role="alert" className="shared-video-error">
          {error}
        </p>
      )}
    </section>
  );
}
