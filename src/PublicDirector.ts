import { Director, clamp, type Scene } from "./director";
import { emptyStudent } from "./data";
import { TOTAL_TESTS, YEAR, WEEKS } from "./config";
import type { Published } from "./social";
const ease = (v: number) => 1 - Math.pow(1 - clamp(v), 4);
export class PublicDirector extends Director {
  result: Published;
  recapImage?: ImageBitmap;
  constructor(
    canvas: HTMLCanvasElement,
    result: Published,
    low = false,
    reduced = false,
  ) {
    super(canvas, { ...emptyStudent, name: "Shared result" }, low, reduced);
    this.result = result;
    const items: [string, string, number][] = [
      ["intro", "The year", 6],
      ...(result.name
        ? [["name", "Your introduction", 4] as [string, string, number]]
        : []),
      ...(result.passed !== undefined
        ? [
            [
              result.passed === TOTAL_TESTS ? "perfect" : "passes",
              "Tests passed",
              result.passed === TOTAL_TESTS ? 15 : 7,
            ] as [string, string, number],
          ]
        : []),
      ...(result.rate !== undefined
        ? [["rate", "Pass percentage", 6] as [string, string, number]]
        : []),
      ...(result.detentions !== undefined
        ? [["detention", "Detentions", 7] as [string, string, number]]
        : []),
      ...(result.personality
        ? [["personality", "Personality", 7] as [string, string, number]]
        : []),
      ...(result.achievements?.length
        ? [["achievements", "Achievements", 5] as [string, string, number]]
        : []),
      ["recap", "Your year", 7],
      ...(result.passed !== undefined && result.passed >= TOTAL_TESTS - 1
        ? [["ending", "After the credits", 7] as [string, string, number]]
        : []),
    ];
    let start = 0;
    this.scenes = items.map(([id, label, duration]) => {
      const scene = { id, label, duration, start };
      start += duration;
      return scene;
    });
    this.duration = start;
  }
  draw(t: number) {
    const c = this.ctx,
      r = this.result,
      scene =
        this.scenes.find((s) => t >= s.start && t < s.start + s.duration) ??
        this.scenes.at(-1)!;
    const u = clamp((t - scene.start) / scene.duration) * scene.duration,
      mt = this.reduced ? 0 : t,
      a = this.reduced ? 1 : ease(u / 0.8);
    c.save();
    c.setTransform(
      this.canvas.width / 540,
      0,
      0,
      this.canvas.height / 960,
      0,
      0,
    );
    this.background(mt, "intro");
    this.label(`KURT’S / WRAPPED ${YEAR}`, 70, "#d3c4e0");
    const kinetic = (
      str: string,
      y: number,
      size: number,
      color = "#c7fa4c",
      direction = 1,
    ) => {
      c.save();
      c.translate(270 + (this.reduced ? 0 : (1 - a) * direction * 560), y);
      if (!this.reduced) {
        c.rotate((1 - a) * direction * 0.12);
        c.scale(0.86 + 0.14 * a, 0.86 + 0.14 * a);
      }
      this.text(str, 0, 0, size, color);
      c.restore();
    };
    if (scene.id === "intro") {
      const k = Math.min(2, Math.floor(u / 2));
      const line = [
        [String(TOTAL_TESTS), "TESTS."],
        [String(WEEKS), "WEEKS."],
        ["ONE", "UNFORGETTABLE YEAR."],
      ][k];
      this.mesh(mt, 420, 1.05);
      kinetic(line[0], 445, k === 2 ? 190 : 270);
      this.text(line[1], 270, 585, k === 2 ? 32 : 67);
      this.label("THE YEAR, IN YOUR NUMBERS.", 790);
      this.particles(mt, "#c7fa4c");
    } else if (scene.id === "name") {
      this.mesh(mt, 340, 0.85);
      this.label("THIS ONE IS YOURS.", 165);
      kinetic(r.name!.toUpperCase(), 555, 110, "#fff", -1);
      this.handNote(`This was your ${YEAR}.`, 270, 665, 430, 35);
    } else if (scene.id === "passes") {
      c.fillStyle = "#c7fa4c";
      c.fillRect(0, 100, 540, 670);
      for (let i = 0; i < 5; i++) {
        c.save();
        c.translate(270, 410);
        c.rotate(this.reduced ? 0 : mt * 0.07 + i * 0.18);
        c.strokeStyle = "#26350c40";
        c.strokeRect(-150 - i * 20, -150 - i * 20, 300 + i * 40, 300 + i * 40);
        c.restore();
      }
      kinetic(
        String(Math.round(r.passed! * ease(u / 1.2))).padStart(2, "0"),
        445,
        300,
        "#17200c",
      );
      this.text("TESTS PASSED", 270, 610, 65, "#17200c");
      this.label(`OUT OF ${TOTAL_TESTS} SCHEDULED TESTS`, 710, "#17200c");
      this.handNote("Every one of those counts.", 270, 840, 430, 31);
    } else if (scene.id === "perfect") {
      c.fillStyle = "#0b0e0c";
      c.fillRect(0, 95, 540, 865);
      const v = u - 4;
      if (u < 4) {
        this.text(String(TOTAL_TESTS - 1), 270, 450, 290, "#eeeae0");
        this.label(u < 2 ? "ONE MORE." : "WAIT FOR IT.", 680);
      } else if (u < 9) {
        for (let i = 0; i < 6; i++)
          this.ring(270, 440, Math.max(0, v * 105 - i * 32), "#c7fa4c60", 2);
        kinetic(
          v < 2 ? String(TOTAL_TESTS) : `${TOTAL_TESTS}/${TOTAL_TESTS}`,
          450,
          v < 2 ? 290 : 200,
        );
        this.text("PERFECT SCORE.", 270, 630, 67);
      } else {
        const title = r.personality ?? "A perfect season";
        title
          .toUpperCase()
          .split(" ")
          .forEach((w, i) => this.text(w, 270, 300 + i * 90, 90));
        this.emblem(270, 740, 65, "#c7fa4c", mt);
      }
    } else if (scene.id === "rate") {
      this.mesh(mt, 450, 0.8);
      const p = r.rate!;
      c.lineWidth = 28;
      c.strokeStyle = "#ffffff25";
      c.beginPath();
      c.arc(270, 425, 180, 0, Math.PI * 2);
      c.stroke();
      c.strokeStyle = "#c7fa4c";
      c.beginPath();
      c.arc(
        270,
        425,
        180,
        -Math.PI / 2,
        -Math.PI / 2 +
          ((Math.PI * 2 * p) / 100) * (this.reduced ? 1 : ease(u / 1.5)),
      );
      c.stroke();
      kinetic(
        `${Math.round(p * (this.reduced ? 1 : ease(u / 1.5)))}%`,
        440,
        140,
      );
      this.label(`OF ${TOTAL_TESTS} SCHEDULED TESTS PASSED`, 700);
      this.handNote("One part of your story.", 270, 815, 430, 31);
    } else if (scene.id === "detention") {
      if (u < 2) {
        kinetic("ONE MORE", 390, 95, "#fff");
        this.text("THING…", 270, 500, 115, "#ffad84");
      } else {
        const zero = r.detentions === 0;
        kinetic(String(r.detentions), 460, 280, zero ? "#bafab5" : "#ff946e");
        this.text("DETENTIONS", 270, 635, 70);
        this.label(zero ? "A CLEAN RECORD." : "PART OF THE YEAR.", 780);
        this.particles(mt, zero ? "#bafab5" : "#ff946e", true);
      }
    } else if (scene.id === "personality") {
      this.mesh(mt, 360, 1.1);
      this.label("YOUR ACADEMIC PERSONALITY", 170);
      r.personality!.toUpperCase()
        .replace(/^THE /, "")
        .split(" ")
        .forEach((w, i) =>
          kinetic(
            w,
            500 + i * 100,
            105,
            i % 2 ? "#fff" : "#c7fa4c",
            i % 2 ? -1 : 1,
          ),
        );
      this.particles(mt, "#d4b4ff", true);
    } else if (scene.id === "achievements") {
      this.text("THE HIGHLIGHTS.", 270, 205, 75);
      this.emblem(270, 355, 75, "#c7fa4c", mt);
      r.achievements!.slice(0, 5).forEach((line, i) =>
        this.paragraph(line, 270, 500 + i * 70, 26, "#fff", 450),
      );
    } else if (scene.id === "recap") {
      if (this.recapImage) {
        c.save();
        c.translate(270, 480 + (1 - a) * 500);
        if (!this.reduced) c.rotate((1 - a) * 0.1);
        c.drawImage(this.recapImage, -245, -435, 490, 870);
        c.restore();
      } else {
        this.text("YOUR YEAR.", 270, 250, 110);
        if (r.name) this.text(r.name, 270, 420, 85);
        this.label("YOU CAME. YOU CALCULATED. YOU SURVIVED.", 760);
      }
    } else {
      c.fillStyle = "#0b1010";
      c.fillRect(0, 100, 540, 860);
      const lines =
        r.passed === TOTAL_TESTS
          ? r.detentions === 0
            ? ["Every test.", "Not a single detention.", "You completed it."]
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
      lines.forEach((line, i) => {
        if (u > i * 0.9)
          this.text(
            line,
            270,
            310 + i * 90,
            40,
            "#f5f0e4",
            "center",
            "Space Grotesk Variable",
            470,
          );
      });
      if (u > 4) this.emblem(270, 740, 65, "#c7fa4c", mt);
    }
    if (!this.reduced && scene !== this.scenes.at(-1)) {
      const fade = Math.max(0, (u - scene.duration + 0.35) / 0.35);
      if (fade > 0) {
        c.fillStyle = "#0b0d0f";
        c.fillRect(540 * (1 - fade), 0, 540, 960);
      }
    }
    this.label("SHARED WRAPPED · SELECTED RESULTS ONLY", 925, "#c7bcd0");
    c.restore();
  }
  dispose() {
    this.recapImage?.close();
    super.dispose();
  }
}
