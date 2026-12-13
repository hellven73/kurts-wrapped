import { prepareFonts } from "./fonts";
import { TOTAL_TESTS, YEAR } from "./config";
import type { Published } from "./social";
export type CardFormat = "square" | "portrait" | "landscape";
export type CardDesign = "poster" | "type";
export const CARD_SIZES = {
  square: [1080, 1080],
  portrait: [1080, 1920],
  landscape: [1200, 630],
} as const;
export async function shareCard(
  r: Omit<Published, "id">,
  format: CardFormat,
  design: CardDesign,
): Promise<Blob> {
  await prepareFonts();
  const [w, h] = CARD_SIZES[format],
    c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const x = c.getContext("2d")!;
  const palettes: Record<string, [string, string]> = {
    "The Untouchable": ["#082c24", "#d8ffe7"],
    "The Final Boss": ["#29170b", "#e6b96b"],
    "The Almost Perfect": ["#281019", "#ff775b"],
    "The Anomaly": ["#0c2034", "#87e3ff"],
    "The Locked-In Legend": ["#18220b", "#cbfa4a"],
  };
  const [bg, ink] = palettes[r.personality ?? ""] ?? ["#1b1423", "#ccf64c"];
  const landscape = format === "landscape",
    m = landscape ? 58 : 76;
  x.fillStyle = design === "type" ? ink : bg;
  x.fillRect(0, 0, w, h);
  x.fillStyle = design === "type" ? bg : ink;
  const fg = x.fillStyle as string;
  const text = (
    s: string,
    px: number,
    py: number,
    size: number,
    font = "Bebas Neue",
    max = w - m * 2,
  ) => {
    x.font = `${font === "Bebas Neue" ? 400 : 500} ${size}px "${font}"`;
    x.fillText(s, px, py, max);
  };
  const line = (y: number) => {
    x.globalAlpha = 0.35;
    x.fillRect(m, y, w - m * 2, 1);
    x.globalAlpha = 1;
  };
  text(
    `KURT’S / WRAPPED ${YEAR}`,
    m,
    m,
    landscape ? 23 : 29,
    "Space Grotesk Variable",
  );
  line(m + 27);
  x.save();
  x.globalAlpha = 0.12;
  x.translate(w * 0.76, h * 0.42);
  x.strokeStyle = fg;
  x.lineWidth = 2;
  if (r.personality === "The Untouchable") {
    for (let i = 0; i < 6; i++) {
      x.beginPath();
      x.arc(0, 0, w * (0.12 + i * 0.045), 0, Math.PI * 2);
      x.stroke();
    }
  } else if (r.personality === "The Almost Perfect") {
    for (let i = 0; i < TOTAL_TESTS; i++)
      if (i !== TOTAL_TESTS - 1)
        x.fillRect(
          (i % 5) * w * 0.06 - w * 0.2,
          Math.floor(i / 5) * w * 0.06 - w * 0.2,
          w * 0.04,
          w * 0.04,
        );
  } else if (r.personality === "The Anomaly") {
    x.fillRect(0, -h * 0.5, w * 0.5, h);
    x.beginPath();
    x.arc(0, 0, w * 0.22, 0, Math.PI * 2);
    x.stroke();
  } else if (r.personality === "The Final Boss") {
    for (let i = 0; i < 7; i++)
      x.fillRect(i * w * 0.07 - w * 0.25, -h * 0.4, w * 0.035, h * 0.9);
  } else {
    for (let i = 0; i < 5; i++) {
      x.rotate(Math.PI / 7);
      x.strokeRect(-w * 0.3, -w * 0.3, w * 0.6, w * 0.6);
    }
  }
  x.restore();
  if (r.name)
    text(
      r.name.toUpperCase(),
      m,
      m + 85,
      landscape ? 32 : 48,
      "Space Grotesk Variable",
    );
  const score =
    r.passed === undefined ? "YOUR YEAR" : `${r.passed}/${TOTAL_TESTS}`;
  text(
    score,
    m,
    landscape ? 380 : format === "portrait" ? 690 : 490,
    landscape ? 260 : 320,
  );
  if (r.passed !== undefined)
    text(
      "TESTS PASSED",
      m,
      landscape ? 423 : format === "portrait" ? 755 : 550,
      landscape ? 24 : 32,
      "Space Grotesk Variable",
    );
  const base = landscape ? 478 : format === "portrait" ? 1060 : 700;
  if (r.rate !== undefined)
    text(
      `${Number(r.rate.toFixed(1))}% PASS RATE`,
      m,
      base,
      landscape ? 27 : 37,
      "Space Grotesk Variable",
    );
  if (r.detentions !== undefined)
    text(
      `${r.detentions} DETENTIONS`,
      landscape ? w * 0.49 : m,
      landscape ? base : base + 58,
      landscape ? 27 : 33,
      "Space Grotesk Variable",
    );
  if (r.personality) {
    const words = r.personality.toUpperCase();
    text(
      words,
      landscape ? w * 0.49 : m,
      landscape ? 240 : base + 150,
      landscape ? 57 : 85,
      "Bebas Neue",
      landscape ? w * 0.46 : w - m * 2,
    );
  }
  if (r.achievements?.length) {
    const y = landscape ? base + 47 : base + 225;
    text(
      r.achievements.slice(0, 2).join(" / "),
      m,
      y,
      landscape ? 19 : 25,
      "Space Grotesk Variable",
    );
  }
  line(h - 104);
  text(
    "hellven73.github.io/kurts-wrapped",
    m,
    h - 55,
    landscape ? 20 : 25,
    "Space Grotesk Variable",
  );
  text(
    "UNOFFICIAL · SELF-REPORTED",
    w * 0.61,
    h - 55,
    landscape ? 13 : 16,
    "Space Grotesk Variable",
    w * 0.33,
  );
  return new Promise((resolve, reject) =>
    c.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("PNG export failed."))),
      "image/png",
    ),
  );
}
