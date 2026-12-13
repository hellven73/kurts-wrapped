import { WEEKS, PERFECT } from "./config";
import { rareIdentity } from "./data";
import gsap from "gsap";
import * as THREE from "three";
import {
  achievements,
  TOTAL_TESTS,
  detentionsPerScheduledTest,
  captions,
  shortName,
  personalNotes,
  details,
  formatRate,
  personality,
  rate,
  type Student,
} from "./data";
export type Scene = {
  id: string;
  label: string;
  start: number;
  duration: number;
};
export function scenesFor(s: Student): Scene[] {
  let start = 0;
  return [
    ["intro", "Cold open", 6],
    ["name", "You’re up", 4],
    ...(s.passed === TOTAL_TESTS
      ? [["perfect", "The perfect season", 15]]
      : [["passes", "Your test run", 7]]),
    ["rate", "Did it math?", 6],

    ["detention", "The plot twist", 7],
    ...(details(s).length
      ? [
          [
            "details",
            "The memories",
            Math.max(5, Math.ceil(details(s).length / 3) * 4.5),
          ],
        ]
      : []),
    ["personality", "Your build", 7],
    ["recap", "Your tests", 7],
    ...(s.passed >= TOTAL_TESTS - 1
      ? [["ending", "After the credits", 7]]
      : []),
  ].map(([id, label, duration]) => {
    const r = {
      id: id as string,
      label: label as string,
      start,
      duration: duration as number,
    };
    start += duration as number;
    return r;
  });
}
export const clamp = (x: number) => Math.max(0, Math.min(1, x));
const ease = (x: number) => 1 - Math.pow(1 - clamp(x), 4);
const fract = (x: number) => x - Math.floor(x);
const rnd = (n: number) => fract(Math.sin(n * 78.233 + 12.9898) * 43758.5453);
export class Director {
  emblem(x: number, y: number, r: number, color: string, u: number) {
    const c = this.ctx;
    c.save();
    c.translate(x, y);
    c.strokeStyle = color;
    c.lineWidth = 2;
    c.rotate(this.reduced ? 0 : u * 0.12);
    c.strokeRect(-r, -r, r * 2, r * 2);
    c.rotate(Math.PI / 4);
    c.strokeRect(-r * 0.72, -r * 0.72, r * 1.44, r * 1.44);
    c.restore();
  }
  perfectScene(u: number) {
    const c = this.ctx,
      s = this.student,
      id = rareIdentity(s)!;
    c.fillStyle = "#090c0b";
    c.fillRect(0, 0, 540, 960);
    if (u < 4) {
      this.text(String(TOTAL_TESTS - 1), 270, 455, 300, "#e8e5dc");
      this.label(u < 2 ? "ONE MORE." : "WAIT FOR IT.", 670, "#a3a29a");
      this.ring(270, 440, 205 + Math.min(u, 2) * 4, "#ffffff22", 1);
    } else if (u < 9) {
      const v = u - 4;
      c.save();
      c.translate(270, 450);
      c.scale(
        this.reduced ? 1 : 1 + 0.06 * Math.sin(v * 2) * Math.exp(-v),
        this.reduced ? 1 : 1 + 0.06 * Math.sin(v * 2) * Math.exp(-v),
      );
      this.text(
        v < 2 ? String(TOTAL_TESTS) : PERFECT,
        0,
        0,
        v < 2 ? 300 : 210,
        id.color,
      );
      c.restore();
      this.text("PERFECT SCORE.", 270, 625, 67);
      for (let i = 0; i < 6; i++)
        this.ring(
          270,
          450,
          Math.min(700, Math.max(0, v * 110 - i * 35)),
          id.color + "44",
          2,
        );
    } else if (u < 12) {
      this.text(
        id.kind === "orbit" ? "THE" : "THE FINAL",
        270,
        330,
        85,
        id.color,
      );
      this.text(
        id.kind === "orbit" ? "UNTOUCHABLE" : "BOSS.",
        270,
        470,
        id.kind === "orbit" ? 95 : 180,
        id.color,
      );
      this.emblem(270, 680, 70, id.color, u);
    } else {
      this.emblem(270, 330, 110, id.color, u);
      this.text(PERFECT, 270, 340, 100, id.color);
      this.label(id.emblem, 530, id.color);
      this.text(s.name.toUpperCase(), 270, 640, 70);
      this.label("A PERFECT SEASON. YOURS TO KEEP.", 770, id.color);
    }
  }
  rareScene(u: number) {
    const c = this.ctx,
      id = rareIdentity(this.student)!;
    c.fillStyle = id.ink;
    c.fillRect(0, 0, 540, 960);
    c.strokeStyle = id.color;
    c.lineWidth = 2;
    const motion = this.reduced ? 1 : ease(u / 1.5);
    if (id.kind === "orbit") {
      for (let i = 0; i < 5; i++)
        this.ring(
          270,
          415,
          100 + i * 34 + Math.sin(this.reduced ? 0 : u) * 8,
          id.color + "55",
          2,
        );
    }
    if (id.kind === "monolith") {
      for (let i = 0; i < 7; i++) {
        c.fillStyle = id.color + (i % 2 ? "28" : "12");
        c.fillRect(40 + i * 70, 100 + (1 - motion) * i * 45, 40, 680);
      }
    }
    if (id.kind === "missing") {
      for (let i = 0; i < TOTAL_TESTS; i++) {
        c.globalAlpha = i === TOTAL_TESTS - 1 ? 0.15 : 0.75;
        c.strokeRect(62 + (i % 5) * 85, 150 + Math.floor(i / 5) * 85, 65, 65);
      }
      c.globalAlpha = 1;
    }
    if (id.kind === "split") {
      c.fillStyle = id.color + "35";
      c.fillRect(270, 0, 270, 960);
      this.text("½", 270, 325, 260, id.color);
    }
    if (id.kind === "lock") {
      for (let i = 0; i < 4; i++) {
        const inset = 40 + i * 30;
        c.strokeRect(inset, 120 + inset, 540 - inset * 2, 580 - inset * 2);
      }
      this.text("↗", 270, 350, 170, id.color);
    }
    this.label("YOUR YEAR. A DIFFERENT CLASS.", 105, id.color);
    const words = personality(this.student)
      .title.toUpperCase()
      .replace("THE ", "")
      .split(" ");
    words.forEach((w, i) => {
      const shift = this.reduced ? 0 : (1 - ease((u - i * 0.12) * 2)) * 450;
      const font =
        id.kind === "orbit" || id.kind === "split"
          ? "Space Grotesk Variable"
          : id.kind === "missing"
            ? "Caveat"
            : "Bebas Neue";
      if (id.kind === "monolith")
        for (let z = 7; z > 0; z--)
          this.text(
            w,
            270 + z + shift * (i % 2 ? 1 : -1),
            540 + i * 90 + z,
            105,
            "#684c24",
          );
      this.text(
        w,
        270 + shift * (i % 2 ? 1 : -1),
        540 + i * 90,
        font === "Space Grotesk Variable" ? 73 : 105,
        id.color,
        "center",
        font,
      );
    });
    this.paragraph(id.message, 270, 780, 22, id.color);
    this.label(id.emblem, 880, id.color);
  }
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  student: Student;
  scenes: Scene[];
  duration: number;
  low: boolean;
  reduced: boolean;
  tl: gsap.core.Timeline;
  states: { enter: number; exit: number; turn: number }[] = [];
  three?: {
    renderer: THREE.WebGLRenderer;
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    knot: THREE.Mesh;
    halo: THREE.Mesh;
  };
  constructor(
    canvas: HTMLCanvasElement,
    s: Student,
    low = false,
    reduced = false,
  ) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d", { alpha: false })!;
    this.student = s;
    this.scenes = scenesFor(s);
    this.duration = this.scenes.reduce((a, b) => a + b.duration, 0);
    this.low = low;
    this.reduced = reduced;
    this.tl = gsap.timeline({ paused: true });
    for (const scene of this.scenes) {
      const state = { enter: 0, exit: 0, turn: 0 };
      this.states.push(state);
      this.tl
        .fromTo(
          state,
          { enter: 0 },
          {
            enter: 1,
            duration: 0.65,
            ease: "expo.out",
            immediateRender: false,
          },
          scene.start,
        )
        .fromTo(
          state,
          { turn: 0 },
          {
            turn: 1,
            duration: scene.duration,
            ease: "none",
            immediateRender: false,
          },
          scene.start,
        )
        .fromTo(
          state,
          { exit: 0 },
          { exit: 1, duration: 0.4, ease: "power4.in", immediateRender: false },
          scene.start + scene.duration - 0.4,
        );
    }
    if (!low) {
      try {
        const renderer = new THREE.WebGLRenderer({
          alpha: true,
          antialias: true,
          preserveDrawingBuffer: true,
        });
        renderer.setSize(540, 650);
        renderer.setPixelRatio(1);
        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(42, 540 / 650, 0.1, 100);
        camera.position.z = 6.8;
        const knot = new THREE.Mesh(
          new THREE.TorusKnotGeometry(1.25, 0.34, 100, 14, 2, 3),
          new THREE.MeshPhysicalMaterial({
            color: 0xa471ff,
            metalness: 0.83,
            roughness: 0.22,
            clearcoat: 1,
          }),
        );
        scene.add(knot);
        const halo = new THREE.Mesh(
          new THREE.IcosahedronGeometry(2.1, 1),
          new THREE.MeshBasicMaterial({
            color: 0xc6fa49,
            wireframe: true,
            transparent: true,
            opacity: 0.3,
          }),
        );
        scene.add(halo);
        const a = new THREE.PointLight(0xc5ff5a, 40);
        a.position.set(3, 3, 4);
        const b = new THREE.PointLight(0x9b46ff, 65);
        b.position.set(-3, -2, 3);
        scene.add(a, b, new THREE.AmbientLight(0xffffff, 0.9));
        this.three = { renderer, scene, camera, knot, halo };
      } catch {
        this.low = true;
      }
    }
  }
  async warmup() {
    if (this.three) {
      const { renderer, scene, camera } = this.three;
      try {
        await renderer.compileAsync(scene, camera);
        renderer.render(scene, camera);
      } catch {
        this.releaseGraphics();
        this.low = true;
      }
    }
    for (const time of [0, 0.8, 2.8, 0]) {
      this.draw(time);
      await new Promise<void>((r) => requestAnimationFrame(() => r()));
    }
  }
  sceneAt(t: number) {
    return (
      this.scenes.find((s) => t < s.start + s.duration) ||
      this.scenes[this.scenes.length - 1]
    );
  }
  text(
    str: string,
    x: number,
    y: number,
    size: number,
    color = "#f8f6ef",
    align: CanvasTextAlign = "center",
    family = "Bebas Neue",
    max = 460,
  ) {
    const c = this.ctx;
    c.textAlign = align;
    c.textBaseline = "middle";
    c.fillStyle = color;
    c.font = `${family === "Bebas Neue" || family === "Caveat" ? 400 : 600} ${size}px "${family}"`;
    const m = c.measureText(str).width;
    if (m > max)
      c.font = `${family === "Bebas Neue" || family === "Caveat" ? 400 : 600} ${(size * max) / m}px "${family}"`;
    c.fillText(str, x, y);
  }
  paragraph(
    str: string,
    x: number,
    y: number,
    size = 22,
    color = "#f8f6ef",
    max = 430,
  ) {
    const c = this.ctx;
    c.font = `500 ${size}px "Space Grotesk Variable"`;
    const words = str.split(/\s+/);
    let line = "",
      lines: string[] = [];
    for (const w of words) {
      if (c.measureText(line + " " + w).width > max && line) {
        lines.push(line);
        line = w;
      } else line += (line ? " " : "") + w;
    }
    if (line) lines.push(line);
    lines.forEach((l, i) =>
      this.text(
        l,
        x,
        y + i * size * 1.35,
        size,
        color,
        "center",
        "Space Grotesk Variable",
        max,
      ),
    );
    return lines.length * size * 1.35;
  }
  handNote(
    str: string,
    x: number,
    y: number,
    max = 430,
    size = 28,
    color = "#f7dfab",
    angle = -0.045,
    maxLines = 2,
  ) {
    const c = this.ctx;
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.font = `400 ${size}px "Caveat"`;
    const words = str.split(/\s+/),
      lines: string[] = [];
    let line = "";
    for (const word of words) {
      if (c.measureText((line ? line + " " : "") + word).width > max && line) {
        lines.push(line);
        line = word;
      } else line += (line ? " " : "") + word;
    }
    if (line) lines.push(line);
    const shown =
      lines.length > maxLines
        ? [...lines.slice(0, maxLines - 1), lines.slice(maxLines - 1).join(" ")]
        : lines;
    shown.forEach((text, i) =>
      this.text(text, 0, i * size * 1.15, size, color, "center", "Caveat", max),
    );
    if (shown.length === 1) {
      const width = Math.min(max, c.measureText(shown[0]).width);
      c.strokeStyle = color + "55";
      c.lineWidth = 1.3;
      c.beginPath();
      c.moveTo(-width * 0.43, size * 0.55);
      c.quadraticCurveTo(0, size * 0.43, width * 0.45, size * 0.58);
      c.stroke();
    }
    c.restore();
  }
  label(str: string, y: number, color = "#f8f6ef") {
    this.text(
      str.toUpperCase(),
      270,
      y,
      13,
      color,
      "center",
      "Space Grotesk Variable",
    );
  }
  ring(x: number, y: number, r: number, col: string, width = 2) {
    const c = this.ctx;
    c.strokeStyle = col;
    c.lineWidth = width;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.stroke();
  }
  mesh(t: number, y = 410, scale = 1) {
    const c = this.ctx;
    if (this.three) {
      const { renderer, scene, camera, knot, halo } = this.three;
      knot.rotation.set(t * 0.21, t * 0.36, t * 0.09);
      halo.rotation.set(-t * 0.12, t * 0.15, 0.2);
      renderer.render(scene, camera);
      c.drawImage(
        renderer.domElement,
        270 - 270 * scale,
        y - 325 * scale,
        540 * scale,
        650 * scale,
      );
    } else {
      c.save();
      c.translate(270, y);
      for (let i = 0; i < 12; i++) {
        c.save();
        c.rotate((i * Math.PI) / 12 + (this.reduced ? 0 : t * 0.16));
        c.scale(1, 0.55);
        this.ring(0, 0, 145 * scale, "#c4fa47", 3);
        c.restore();
      }
      c.restore();
    }
  }
  background(t: number, id: string) {
    const c = this.ctx;
    let bg = "#141019",
      accent = "#8242f5";
    if (id === "passes") {
      bg = "#bded49";
      accent = "#e1ff88";
    }
    if (id === "rate") {
      bg = (rate(this.student) ?? 0) >= 75 ? "#6528df" : "#ec6c2e";
      accent = "#c181ff";
    }
    if (id === "detention") {
      bg = this.student.detentions === 0 ? "#0a2821" : "#211013";
      accent = this.student.detentions === 0 ? "#63e8a0" : "#ed493a";
    }
    if (id === "recap") {
      bg = "#c7f34c";
      accent = "#edff94";
    }
    if (id === "personality") {
      bg = "#211139";
      accent = "#a955ff";
    }
    c.fillStyle = bg;
    c.fillRect(0, 0, 540, 960);
    const g = c.createRadialGradient(
      270 + Math.sin(t * 0.3) * 160,
      320 + Math.cos(t * 0.2) * 150,
      0,
      270,
      450,
      620,
    );
    g.addColorStop(0, accent + "a0");
    g.addColorStop(1, bg + "00");
    c.fillStyle = g;
    c.fillRect(0, 0, 540, 960);
    c.save();
    c.globalAlpha = 0.12;
    c.strokeStyle = id === "passes" || id === "recap" ? "#141414" : "#ffffff";
    c.lineWidth = 0.7;
    const offset = this.reduced ? 0 : (t * 12) % 64;
    for (let i = -5; i < 16; i++) {
      c.beginPath();
      c.moveTo(i * 64 + offset, 0);
      c.lineTo(i * 64 - 240 + offset, 960);
      c.stroke();
      c.beginPath();
      c.moveTo(0, i * 96 + offset);
      c.lineTo(540, i * 96 + offset - 100);
      c.stroke();
    }
    c.restore();
    if (!this.reduced) {
      c.save();
      c.globalAlpha = 0.07;
      for (let i = 0; i < 4; i++) {
        c.strokeStyle = i % 2 ? "#fff" : "#c5f74e";
        c.lineWidth = 35 + i * 20;
        c.beginPath();
        c.moveTo(-100, 250 + i * 150);
        c.bezierCurveTo(
          180 + Math.sin(t * 0.3 + i) * 220,
          -100,
          250 + Math.cos(t * 0.2 + i) * 220,
          1200,
          650,
          500 + i * 130,
        );
        c.stroke();
      }
      c.restore();
    }
  }
  particles(t: number, color: string, burst = false) {
    const c = this.ctx;
    if (this.reduced) return;
    const n = this.low ? 22 : 65;
    c.fillStyle = color;
    for (let i = 0; i < n; i++) {
      const life = fract(t * (burst ? 0.22 : 0.06) + rnd(i + 8));
      const angle = rnd(i + 10) * Math.PI * 2;
      const r = life * 700;
      const x = burst ? 270 + Math.cos(angle) * r : rnd(i + 2) * 540;
      const y = burst
        ? 440 + Math.sin(angle) * r
        : fract(rnd(i + 3) + t * 0.025) * 960;
      c.globalAlpha = (1 - life) * 0.7;
      c.save();
      c.translate(x, y);
      c.rotate(i + t);
      c.fillRect(-2, -2, 2 + rnd(i) * 5, 2 + rnd(i) * 5);
      c.restore();
    }
    c.globalAlpha = 1;
  }
  tape(
    label: string,
    t: number,
    y: number,
    ink: string,
    bg: string,
    angle = 0,
  ) {
    const c = this.ctx;
    c.save();
    c.translate(270, y);
    c.rotate(angle);
    c.fillStyle = bg;
    c.fillRect(-420, -24, 840, 48);
    c.font = '400 28px "Bebas Neue"';
    const text = label + "  ✳  ";
    const width = c.measureText(text).width;
    const offset = this.reduced ? 0 : (t * 115) % width;
    for (let x = -420 - offset; x < 440; x += width)
      this.text(text, x, 0, 28, ink, "left", "Bebas Neue", 1000);
    c.restore();
  }
  speedLines(u: number, col: string) {
    const c = this.ctx;
    const power = Math.max(Math.exp(-u * 3), Math.exp(-(u % 2) * 14) * 0.3);
    c.save();
    c.strokeStyle = col;
    c.lineWidth = 1.5;
    c.globalAlpha = power * 0.35;
    for (let i = 0; i < (this.low ? 14 : 28); i++) {
      const angle = rnd(i + 70) * Math.PI * 2;
      const depth = fract(u * 1.7 + rnd(i + 90));
      const r = 160 + depth * 430;
      c.beginPath();
      c.moveTo(270 + Math.cos(angle) * r, 440 + Math.sin(angle) * r * 1.7);
      c.lineTo(
        270 + Math.cos(angle) * (r + 30 + depth * 110),
        440 + Math.sin(angle) * (r + 30 + depth * 110) * 1.7,
      );
      c.stroke();
    }
    c.restore();
  }
  shockwave(u: number, col: string) {
    if (u > 1.2) return;
    const c = this.ctx;
    c.save();
    c.globalAlpha = (1 - clamp(u / 1.2)) * 0.5;
    this.ring(270, 440, 60 + ease(u / 1.2) * 570, col, 3);
    this.ring(270, 440, 45 + ease(u / 1.2) * 490, col, 1);
    c.restore();
  }
  draw(t: number) {
    t = Math.max(0, Math.min(this.duration - 0.001, t));
    this.tl.seek(t, false);
    const scene = this.sceneAt(t),
      u = t - scene.start,
      c = this.ctx,
      s = this.student,
      dark = ["passes", "recap"].includes(scene.id),
      ink = dark ? "#171713" : "#f7f5ed",
      accent = dark ? "#5930c9" : "#c7fa4c";
    const mt = this.reduced ? 0 : t;
    c.resetTransform();
    c.clearRect(0, 0, this.canvas.width, this.canvas.height);
    c.save();
    c.scale(this.canvas.width / 540, this.canvas.height / 960);
    this.background(mt, scene.id);
    const state = this.states[this.scenes.indexOf(scene)];
    const exit = this.reduced ? 0 : state.exit;
    const en = this.reduced ? 1 : state.enter;
    c.save();
    if (!this.reduced) {
      const settle = ease(u * 2.4);
      const hit = Math.exp(-(u % 2) * 11);
      const opening = scene.id === "intro";
      const zoom = opening
        ? 1.03 + 0.07 * (1 - ease(u / 1.2)) + hit * 0.004
        : 1 +
          (1 - settle) * 0.5 +
          hit * 0.018 +
          Math.min(u / scene.duration, 1) * 0.035;
      c.translate(270, 440);
      c.rotate(
        (1 - settle) *
          (scene.id === "intro"
            ? 0
            : this.scenes.indexOf(scene) % 2
              ? 0.065
              : -0.065) +
          Math.sin(u * 0.6) * 0.006,
      );
      c.scale(zoom + exit * 0.5, zoom + exit * 0.5);
      c.translate(-270, -440 - exit * 80);
    }
    if (!this.reduced) {
      c.save();
      c.globalAlpha = 0.12;
      const symbols = ["∑", "π", "÷", "√", "∞", "×", "θ", "+"];
      symbols.forEach((symbol, i) => {
        const angle = mt * 0.13 + i * 0.83;
        this.text(
          symbol,
          270 + Math.cos(angle) * (180 + i * 13),
          440 + Math.sin(angle * 0.9) * (280 + i * 12),
          26 + (i % 3) * 15,
          ink,
        );
      });
      c.restore();
      c.save();
      c.globalAlpha = 0.1 * Math.exp(-(mt % 0.5) * 8);
      this.ring(270, 440, 230 + Math.exp(-(mt % 0.5) * 8) * 30, accent, 2);
      c.restore();
    }
    if (!this.reduced) {
      this.speedLines(u, accent);
      this.shockwave(u, accent);
    }
    this.label("KURT’S  /  WRAPPED 2026", 50, ink);
    this.text(
      `${String(this.scenes.indexOf(scene) + 1).padStart(2, "0")} — ${String(this.scenes.length).padStart(2, "0")}`,
      485,
      914,
      12,
      ink,
      "right",
      "Space Grotesk Variable",
      120,
    );
    if (scene.id === "intro") {
      const k = Math.min(2, Math.floor(u / 2));
      const local = u - k * 2;
      const intro = [
        [String(TOTAL_TESTS), "TESTS."],
        [String(WEEKS), "WEEKS."],
        ["ONE", "UNFORGETTABLE YEAR."],
      ][k];
      this.mesh(mt, 420, 1.2);
      c.save();
      const arrival = ease(local / 0.8);
      c.translate(270, 450 + (this.reduced ? 0 : (1 - arrival) * 55));
      if (!this.reduced) {
        c.rotate(
          (1 - arrival) * (k % 2 ? 0.07 : -0.07) + Math.sin(mt * 0.7) * 0.012,
        );
        c.scale(0.78 + 0.22 * arrival, 0.78 + 0.22 * arrival);
      }
      this.text(
        intro[0],
        0,
        0,
        k === 2 ? 190 : 290,
        "#c7fa4c",
        "center",
        "Bebas Neue",
        490,
      );
      this.text(
        intro[1],
        0,
        140,
        k === 2 ? 35 : 75,
        "#fff",
        "center",
        "Bebas Neue",
        460,
      );
      c.restore();
      this.label(
        `${TOTAL_TESTS} tests. ${WEEKS} weeks. Questionable sanity.`,
        790,
      );
      this.particles(mt, "#c6f64d");
      if (!this.reduced)
        this.tape(
          "THE YEAR WAS PERSONAL",
          mt,
          865,
          "#c7fa4c",
          "#16101e",
          -0.04,
        );
    } else if (scene.id === "name") {
      c.save();
      c.translate(270, 340);
      c.rotate(this.reduced ? -0.08 : -0.08 + Math.sin(mt) * 0.04);
      c.fillStyle = "#c6fa4a";
      c.fillRect(-320, -55, 640, 110);
      this.text(
        "HEY, YOU. YOU MADE IT.",
        0,
        0,
        63,
        "#171713",
        "center",
        "Bebas Neue",
        520,
      );
      c.restore();
      c.save();
      c.beginPath();
      c.rect(25, 430, 490, 180 * en);
      c.clip();
      this.text(s.name.toUpperCase(), 270, 520 + (1 - en) * 140, 120, ink);
      c.restore();
      this.paragraph("this was your 2026.", 270, 625, 30);
      this.handNote(personalNotes(s).greeting, 270, 682, 435, 30);
      this.mesh(mt, 870, 0.55);
      this.label("2026 WAS A WHOLE SIDE QUEST.", 180, accent);
      if (!this.reduced)
        this.tape(
          s.name.toUpperCase() + " / 2026",
          mt,
          760,
          "#d0a8ff",
          "#211039",
          0.06,
        );
    } else if (scene.id === "passes") {
      c.save();
      c.translate(270, 390);
      c.rotate(this.reduced ? 0 : (1 - en) * 0.45 - 0.06 + u * 0.035);
      for (let i = 0; i < 5; i++) {
        c.strokeStyle = "#171713";
        c.globalAlpha = 0.08 + i * 0.025;
        c.lineWidth = 1.5;
        c.strokeRect(-190 - i * 17, -190 - i * 17, 380 + i * 34, 380 + i * 34);
      }
      c.restore();
      c.globalAlpha = 1;
      this.label("LET’S SEE WHAT YOU COOKED.", 180, ink);
      let count = Math.round(s.passed * ease(u / 1.2));
      if (!this.reduced && u < 1.2) {
        c.save();
        c.globalAlpha = 0.1;
        c.filter = "blur(7px)";
        this.text(
          String(count).padStart(2, "0"),
          270,
          380 + (1 - en) * 130,
          310,
          ink,
        );
        c.restore();
      }
      this.text(
        String(count).padStart(2, "0"),
        270,
        410 + (1 - en) * 130,
        310,
        ink,
      );
      this.text("TESTS PASSED", 270, 595, 67, ink);
      this.label(
        `OUT OF ${s.attempted} ATTEMPTED · ${TOTAL_TESTS - s.attempted} NOT ATTEMPTED`,
        670,
        ink,
      );
      this.handNote(personalNotes(s).passing, 270, 708, 435, 26, ink, -0.03, 1);
      this.paragraph(captions(s), 270, 752, 22, ink);
      this.particles(mt, "#5930c9", true);
      if (u > 1.5) {
        for (let i = 0; i < TOTAL_TESTS; i++) {
          const seen = this.reduced ? 1 : ease((u - 1.5 - i * 0.012) * 3);
          c.save();
          c.globalAlpha = (i < s.attempted ? 0.65 : 0.15) * seen;
          c.fillStyle = i < s.passed ? "#171713" : "#6636a1";
          const x = 171 + (i % 10) * 22,
            y = 792 + Math.floor(i / 10) * 10;
          c.fillRect(x, y + 20 * (1 - seen), 14, 4);
          c.restore();
        }
      }
      if (u > 2.5) {
        const x = this.reduced ? 1 : ease((u - 2.5) * 3);
        c.save();
        c.translate(540 * (1 - x), 0);
        this.tape(
          "PASSED / " + s.passed + " / YOUR YEAR",
          mt,
          845,
          "#c7fa4c",
          "#171713",
          -0.06,
        );
        c.restore();
      }
    } else if (scene.id === "rate") {
      const p = rate(s);
      const prog = ((p ?? 0) / 100) * ease(u / 1.5);
      c.save();
      c.translate(270, 420);
      c.rotate(-Math.PI / 2 + (this.reduced ? 0 : Math.sin(u * 0.8) * 0.045));
      c.strokeStyle = "#ffffff20";
      c.lineWidth = 44;
      c.beginPath();
      c.arc(0, 0, 182, 0, Math.PI * 2);
      c.stroke();
      c.strokeStyle = "#c7fa4c";
      c.lineCap = "round";
      if (prog > 0) {
        c.beginPath();
        c.arc(0, 0, 182, 0, Math.PI * 2 * prog);
        c.stroke();
      }
      c.restore();
      this.text(`${Math.round(p * ease(u / 1.5))}%`, 270, 420, 135, ink);
      this.label(`OF ${TOTAL_TESTS} SCHEDULED TESTS PASSED`, 670);
      this.paragraph(
        p === null
          ? "No attempts. Still in the lobby."
          : p >= 75
            ? "Okay, academic weapon behaviour."
            : "We take those. Next year we lock in.",
        270,
        730,
        25,
      );
      this.label(
        `${s.attempted - s.passed} NOT PASSED  /  ${s.attempted} ATTEMPTED`,
        800,
      );
      this.handNote(personalNotes(s).margin, 270, 850, 420, 27);
      this.particles(mt, "#fff");
      if (!this.reduced) {
        const phase = (u % 2) / 2;
        this.ring(
          270,
          420,
          205 + phase * 75,
          "#f4dcff" +
            Math.round((1 - phase) * 90)
              .toString(16)
              .padStart(2, "0"),
          1.5,
        );
      }
    } else if (scene.id === "detention") {
      const zero = s.detentions === 0;
      const drop = 2;
      const v = u - drop;
      if (u < drop) {
        c.fillStyle = "#0e0d10";
        c.fillRect(0, 90, 540, 790);
        this.paragraph("HOLD UP.", 270, 370, 38, "#f5efe7", 440);
        const n = Math.max(1, 2 - Math.floor(u));
        this.text(String(n).padStart(2, "0"), 270, 565, 100, "#c7fa4c");
        if (!this.reduced) {
          c.save();
          c.globalAlpha = 0.2;
          this.ring(270, 565, 75 + (u % 1) * 90, "#b797ff", 2);
          c.restore();
        }
        this.label("ABOUT THOSE DETENTIONS…", 760, "#b1a6b6");
      } else {
        if (!this.reduced && v < 1.2) {
          this.shockwave(v, zero ? "#c7fa4c" : "#ff765e");
          this.speedLines(v, zero ? "#c7fa4c" : "#ff765e");
        }
        if (!this.reduced && v < 0.5)
          c.translate(
            Math.sin(v * 80) * 7 * (1 - v * 2),
            Math.cos(v * 65) * 5 * (1 - v * 2),
          );
        this.label(
          zero ? "ZERO? ACTUAL AURA." : "THE DETENTION LORE.",
          205,
          zero ? "#b9ff9b" : "#ff9687",
        );
        this.text(
          zero ? "0" : String(Math.round(s.detentions * ease(v / 0.75))),
          270,
          425,
          zero ? 320 : 270,
          zero ? "#c7fa4c" : "#ff765e",
        );
        this.text("DETENTIONS", 270, 600, 80);
        this.paragraph(
          zero
            ? "Zero detentions. Aura untouched."
            : s.detentions >= 20
              ? "Bro bought the season pass."
              : "Bonus maths content. Very exclusive.",
          270,
          710,
          24,
        );
        this.label(
          `${detentionsPerScheduledTest(s).toFixed(2)} PER SCHEDULED TEST`,
          820,
        );
        this.particles(v, zero ? "#baff77" : "#ff7865", true);
        if (!this.reduced)
          this.tape(
            zero ? "AURA: UNTOUCHED" : "PLOT TWIST DETECTED",
            mt,
            875,
            zero ? "#172a18" : "#241011",
            zero ? "#c7fa4c" : "#ff765e",
            zero ? -0.05 : 0.05,
          );
        if (zero) {
          for (let i = 0; i < 3; i++)
            this.ring(
              270,
              425,
              195 + i * 35 + Math.sin(mt) * 5,
              "#9aff7b30",
              2,
            );
        }
      }
    } else if (scene.id === "details") {
      const items = details(s),
        groups = Math.ceil(items.length / 3),
        idx = Math.min(groups - 1, Math.floor(u / (scene.duration / groups))),
        slice = items.slice(idx * 3, idx * 3 + 3),
        loc = u % (scene.duration / groups);
      this.text("THE LITTLE", 270, 180, 100, accent);
      this.text("THINGS.", 270, 270, 100);
      slice.forEach((item, i) => {
        const y = 420 + i * 155;
        const a = this.reduced ? 1 : ease((loc - i * 0.16) * 2);
        c.save();
        c.translate((1 - a) * (i % 2 ? 600 : -600), 0);
        c.fillStyle = "#ffffff28";
        c.fillRect(45, y - 46, 450, 1);
        this.label(item.label, y - 15, "#b4a8c5");
        if (
          [
            "Core memory",
            "A note to future you",
            "Biggest achievement",
          ].includes(item.label)
        )
          this.handNote(
            item.value,
            270,
            y + 25,
            425,
            29,
            "#f8e6c5",
            i % 2 ? 0.025 : -0.025,
            3,
          );
        else this.paragraph(item.value, 270, y + 25, 26, "#f7f5ed", 435);
        c.restore();
      });
      this.label(`${idx + 1} / ${groups}  ·  THE LORE IS CANON`, 900, accent);
    } else if (scene.id === "perfect") {
      this.perfectScene(u);
    } else if (scene.id === "ending") {
      c.fillStyle = "#0d1010";
      c.fillRect(0, 0, 540, 960);
      const lines =
        s.passed === TOTAL_TESTS
          ? s.detentions === 0
            ? [
                "Every test.",
                "Not a single detention.",
                "You didn’t survive Kurt’s.",
                "You completed it.",
              ]
            : [
                `${TOTAL_TESTS} tests.`,
                `${TOTAL_TESTS} passes.`,
                "Nothing left to prove.",
              ]
          : [
              `${TOTAL_TESTS - 1} out of ${TOTAL_TESTS}.`,
              "Somewhere, one test",
              "is still celebrating.",
            ];
      const n = Math.min(
        lines.length,
        Math.floor(Math.max(0, u - 0.5) / 1.1) + 1,
      );
      lines
        .slice(0, n)
        .forEach((line, i) =>
          this.text(
            line,
            270,
            300 + i * 75,
            39,
            "#f1eee4",
            "center",
            "Space Grotesk Variable",
            470,
          ),
        );
      if (u > 4.8) {
        this.emblem(270, 760, 60, rareIdentity(s)?.color ?? "#c7fa4c", u);
        this.label(rareIdentity(s)?.emblem ?? "ONE MARK AWAY", 870);
      }
    } else if (scene.id === "personality") {
      if (rareIdentity(s)) {
        this.rareScene(u);
      } else {
        if (!this.reduced) {
          c.save();
          c.globalAlpha = 0.08;
          this.text(
            "YOUR BUILD",
            270 + Math.sin(mt * 0.4) * 100,
            330,
            180,
            "#c7fa4c",
            "center",
            "Bebas Neue",
            700,
          );
          c.restore();
        }
        this.mesh(
          mt * 1.5,
          390,
          1.15 + (!this.reduced ? Math.sin(u * 0.5) * 0.12 : 0),
        );
        this.label("YOUR 2026 BUILD JUST DROPPED.", 160, accent);
        const words = personality(s)
          .title.toUpperCase()
          .replace("THE ", "")
          .split(" ");
        c.save();
        c.translate(270, 490 + (1 - en) * 250);
        c.transform(
          this.reduced ? 1 : 0.93 + Math.sin(mt * 0.8) * 0.07,
          this.reduced ? 0 : Math.sin(mt * 0.5) * 0.045,
          -0.06,
          1,
          0,
          0,
        );
        words.forEach((w, i) => {
          c.save();
          const arrive = this.reduced ? 1 : ease((u - i * 0.09) * 2.8);
          c.translate((1 - arrive) * (i % 2 ? 700 : -700), 0);
          for (let layer = 12; layer > 0; layer--)
            this.text(
              w,
              layer * 0.7,
              i * 100 + layer * 0.9,
              110,
              layer > 7 ? "#432063" : "#69409a",
            );
          this.text(w, 0, i * 100, 110, i % 2 ? "#f5f2ee" : "#c7fa4c");
          c.restore();
        });
        c.restore();
        this.paragraph(
          rareIdentity(s)?.message ?? personality(s).rule,
          270,
          790,
          19,
          "#d8c9ef",
        );
        this.particles(mt, "#e4adff", true);
        if (!this.reduced)
          this.tape(
            "BUILD REVEALED / " + personality(s).title.toUpperCase(),
            mt,
            880,
            "#1d1028",
            "#c7fa4c",
            -0.045,
          );
      }
    } else if (scene.id === "recap") {
      c.save();
      if (!this.reduced) {
        const reveal = ease(u * 2);
        c.translate(0, (1 - reveal) * 650);
        c.rotate((1 - reveal) * 0.18);
      }
      this.card(t);
      c.restore();
    }
    c.restore();
    if (exit > 0 && scene.id !== "recap") {
      c.save();
      const i = this.scenes.indexOf(scene);
      c.fillStyle = i % 2 ? "#c7fa4c" : "#9a58f7";
      if (scene.id === "rate") {
        c.fillStyle = "#111014";
        c.fillRect(0, 960 * (1 - exit), 540, 960);
        this.text("HOLD UP.", 270, 1100 - exit * 620, 150, "#c7fa4c");
      } else if (i % 3 === 0) {
        c.beginPath();
        c.arc(270, 440, exit * 800, 0, Math.PI * 2);
        c.fill();
      } else if (i % 3 === 1) {
        for (let j = 0; j < 5; j++) {
          const v = clamp(exit * 1.5 - j * 0.12);
          c.fillRect(j * 108, j % 2 ? -960 * (1 - v) : 960 * (1 - v), 110, 960);
        }
      } else {
        c.translate(540 * (1 - exit), 0);
        c.beginPath();
        c.moveTo(110, 0);
        c.lineTo(650, 0);
        c.lineTo(540, 960);
        c.lineTo(0, 960);
        c.closePath();
        c.fill();
      }
      c.restore();
    }
    if (!this.reduced) {
      const lens = c.createRadialGradient(270, 440, 200, 270, 440, 650);
      lens.addColorStop(0, "#00000000");
      lens.addColorStop(1, "#00000045");
      c.fillStyle = lens;
      c.fillRect(0, 0, 540, 960);
    }
    c.restore();
  }
  card(t = 0) {
    const c = this.ctx,
      s = this.student;
    this.text("YOUR", 270, 145, 92, "#171713");
    this.text("TESTS.", 270, 230, 110, "#171713");
    this.handNote(
      "a little piece of your 2026",
      270,
      278,
      400,
      27,
      "#3c3330",
      -0.025,
      1,
    );
    c.save();
    c.translate(270, 540);
    c.rotate(this.reduced ? -0.025 : -0.025 + Math.sin(t * 0.5) * 0.008);
    c.fillStyle = "#171713";
    c.fillRect(-227, -235, 454, 515);
    for (let i = 0; i < 23; i++) {
      c.beginPath();
      c.moveTo(-227 + i * 20, 280);
      c.lineTo(-217 + i * 20, 294);
      c.lineTo(-207 + i * 20, 280);
      c.fill();
    }
    this.text(
      s.name.toUpperCase(),
      0,
      -172,
      55,
      "#c7fa4c",
      "center",
      "Bebas Neue",
      400,
    );
    c.fillStyle = "#ffffff25";
    c.fillRect(-190, -119, 380, 1);
    [
      [String(s.passed), `PASSED / ${TOTAL_TESTS}`],
      [formatRate(s), "PASS RATE"],
      [String(s.detentions), "DETENTIONS"],
    ].forEach(([a, b], i) => {
      const x = -134 + i * 134;
      this.text(a, x, -52, 54, "#f5f2ed", "center", "Bebas Neue", 124);
      this.text(
        b,
        x,
        -7,
        10,
        "#aaa39b",
        "center",
        "Space Grotesk Variable",
        130,
      );
    });
    this.paragraph(personality(s).title, 0, 62, 25, "#c7fa4c", 390);
    achievements(s)
      .slice(0, s.message ? 2 : 3)
      .forEach((a, i) =>
        this.text(
          "✦ " + a,
          0,
          132 + i * 31,
          16,
          "#e5e1d7",
          "center",
          "Space Grotesk Variable",
          390,
        ),
      );
    this.handNote(
      personalNotes(s).closing,
      0,
      s.message ? 208 : 242,
      380,
      s.message ? 23 : 25,
      "#f8dfb2",
      -0.025,
      s.message ? 3 : 1,
    );
    c.restore();
    this.text(
      "You came. You calculated. You survived.",
      270,
      879,
      19,
      "#171713",
      "center",
      "Space Grotesk Variable",
    );
    this.text(
      "KURT’S WRAPPED 2026",
      270,
      919,
      18,
      "#171713",
      "center",
      "Space Grotesk Variable",
    );
  }
  drawCard() {
    const c = this.ctx;
    c.resetTransform();
    c.clearRect(0, 0, this.canvas.width, this.canvas.height);
    c.save();
    c.scale(this.canvas.width / 540, this.canvas.height / 960);
    this.background(0, "recap");
    this.card();
    c.restore();
  }
  releaseGraphics() {
    if (this.three) {
      this.three.knot.geometry.dispose();
      (this.three.knot.material as THREE.Material).dispose();
      this.three.halo.geometry.dispose();
      (this.three.halo.material as THREE.Material).dispose();
      this.three.renderer.dispose();
      this.three.renderer.forceContextLoss();
      this.three = undefined;
    }
  }
  dispose() {
    this.tl.kill();
    this.releaseGraphics();
  }
}
