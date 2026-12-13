import { prepareFonts } from "./fonts";
import { TOTAL_TESTS, YEAR } from "./config";
import type { Published } from "./social";
export type CardFormat = "square" | "portrait" | "landscape";
import { CARD_PALETTES, type CardDesign, type CardPalette } from "./cardStyles";
export type { CardDesign } from "./cardStyles";
export const CARD_SIZES = {
  square: [1080, 1080],
  portrait: [1080, 1920],
  landscape: [1200, 630],
} as const;
export async function shareCard(
  r: Omit<Published, "id">,
  format: CardFormat,
  design: CardDesign,
  palette: CardPalette = "auto",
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
  const chosen =
    CARD_PALETTES.find((p) => p.id === palette) ?? CARD_PALETTES[0];
  const [bg, ink] =
    palette === "auto"
      ? (palettes[r.personality ?? ""] ?? [chosen.bg, chosen.ink])
      : [chosen.bg, chosen.ink];
  const accent = chosen.accent;
  const landscape = format === "landscape",
    m = landscape ? 58 : 76;
  const light = design === "type" || design === "notebook";
  x.fillStyle = light ? ink : bg;
  x.fillRect(0, 0, w, h);
  x.fillStyle = light ? bg : ink;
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
    x.save();
    if (!landscape && py > m + 28 && py < h - 130) {
      if (design === "ticket") {
        x.textAlign = "center";
        px = w / 2;
      }
      if (design === "split") {
        x.textAlign = "right";
        px = w - m;
      }
    }
    x.fillText(s, px, py, max);
    x.restore();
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
  x.strokeStyle = fg;
  x.fillStyle = accent;
  x.lineWidth = 2;
  if (design === "orbit") {
    x.globalAlpha = 0.4;
    for (let i = 0; i < 8; i++) {
      x.beginPath();
      x.ellipse(
        w * 0.85,
        h * 0.46,
        w * (0.2 + i * 0.04),
        h * 0.35,
        -0.5,
        0,
        Math.PI * 2,
      );
      x.stroke();
    }
  } else if (design === "split") {
    x.globalAlpha = 0.24;
    x.beginPath();
    x.moveTo(w * 0.7, 0);
    x.lineTo(w, 0);
    x.lineTo(w, h);
    x.lineTo(w * 0.22, h);
    x.closePath();
    x.fill();
  } else if (design === "ticket") {
    x.globalAlpha = 0.4;
    x.setLineDash([8, 14]);
    x.strokeRect(28, 28, w - 56, h - 56);
    x.beginPath();
    x.moveTo(0, h - 130);
    x.lineTo(w, h - 130);
    x.stroke();
    x.setLineDash([]);
    for (let i = 0; i < 42; i++)
      x.fillRect(w * 0.65 + i * 6, h - 95, (i % 3) + 1, 30);
  } else if (design === "notebook") {
    x.strokeStyle = bg;
    x.globalAlpha = 0.1;
    for (let y = 40; y < h; y += 56) {
      x.beginPath();
      x.moveTo(0, y);
      x.lineTo(w, y);
      x.stroke();
    }
    x.globalAlpha = 0.4;
    x.beginPath();
    x.moveTo(m - 20, 0);
    x.lineTo(m - 20, h);
    x.stroke();
  } else if (design === "wave") {
    const gradient = x.createLinearGradient(0, 0, w, h);
    gradient.addColorStop(0, accent);
    gradient.addColorStop(1, bg);
    x.fillStyle = gradient;
    x.globalAlpha = 0.65;
    for (let i = 0; i < 5; i++) {
      x.beginPath();
      x.moveTo(w, h * 0.1 + i * h * 0.12);
      x.bezierCurveTo(-w * 0.3, h * 0.15, w * 1.4, h * 0.8, 0, h);
      x.lineTo(w, h);
      x.closePath();
      x.fill();
    }
  } else if (design === "grid") {
    x.globalAlpha = 0.17;
    for (let i = 0; i < w; i += 60)
      for (let j = 0; j < h; j += 60) x.fillRect(i, j, 3, 3);
    x.strokeRect(w * 0.6, h * 0.23, w * 0.3, h * 0.32);
  } else if (design === "type") {
    x.fillStyle = bg;
    x.globalAlpha = 0.07;
    x.font = "400 " + w * 0.7 + 'px "Bebas Neue"';
    x.translate(w * 0.7, h * 0.7);
    x.rotate(-Math.PI / 2);
    x.fillText(String(YEAR), 0, 0);
  } else {
    x.globalAlpha = 0.14;
    x.translate(w * 0.83, h * 0.43);
    for (let i = 0; i < 6; i++) {
      x.rotate(Math.PI / 9);
      x.strokeRect(-w * 0.3, -w * 0.3, w * 0.6, w * 0.6);
    }
  }
  x.restore();
  x.fillStyle = fg;
  if (format === "portrait") {
    const label = (
      s: string,
      y: number,
      size: number,
      font = "Space Grotesk Variable",
      colour = fg,
    ) => {
      x.fillStyle = colour;
      x.font = `400 ${size}px "${font}"`;
      x.fillText(s, m, y, w - m * 2);
    };
    x.fillStyle = light ? ink : bg;
    x.fillRect(0, 0, w, h);
    label("KURT’S WRAPPED " + YEAR, 205, 29);
    if (r.name) label(r.name, 320, 74, "Caveat");
    x.save();
    x.translate(w * 0.5, 800);
    x.rotate(-0.11);
    x.fillStyle = accent;
    x.globalAlpha = 0.2;
    x.fillRect(-w, -310, w * 2, 500);
    x.globalAlpha = 1;
    x.fillStyle = fg;
    x.font = '400 690px "Bebas Neue"';
    x.textAlign = "center";
    x.fillText(
      r.passed === undefined ? String(YEAR) : String(r.passed),
      0,
      160,
      920,
    );
    x.restore();
    if (r.passed !== undefined)
      label("/ " + TOTAL_TESTS + " tests passed", 1105, 48, "Caveat");
    let y = 1260;
    if (r.personality) {
      const words = r.personality.replace(/^The /, "").toUpperCase().split(" ");
      const lines: string[] = [];
      let current = "";
      x.font = '400 100px "Bebas Neue"';
      for (const word of words) {
        const next = current ? current + " " + word : word;
        if (x.measureText(next).width > w - m * 2 && current) {
          lines.push(current);
          current = word;
        } else current = next;
      }
      if (current) lines.push(current);
      for (const line of lines) {
        label(line, y, 100, "Bebas Neue");
        y += 100;
      }
    }
    const details = [
      ...(r.rate === undefined
        ? []
        : [Number(r.rate.toFixed(1)) + "% pass rate"]),
      ...(r.detentions === undefined ? [] : [r.detentions + " detentions"]),
    ];
    if (details.length) {
      label(details.join("  /  "), y + 30, 30);
      y += 65;
    }
    if (r.achievements?.length)
      label(r.achievements.slice(0, 2).join(" / "), y + 30, 25);
    label("Make your Wrapped at:", 1665, 27);
    label("hellven73.github.io/kurts-wrapped", 1720, 33);
    return new Promise((resolve, reject) =>
      c.toBlob(
        (b) => (b ? resolve(b) : reject(new Error("PNG export failed."))),
        "image/png",
      ),
    );
  }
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
    landscape ? 380 : 490,
    design === "split" ? (landscape ? 220 : 285) : landscape ? 260 : 320,
    design === "notebook"
      ? "Caveat"
      : design === "grid"
        ? "Space Grotesk Variable"
        : "Bebas Neue",
  );
  if (r.passed !== undefined)
    text(
      "TESTS PASSED",
      m,
      landscape ? 423 : 550,
      landscape ? 24 : 32,
      "Space Grotesk Variable",
    );
  const base = landscape ? 478 : 700;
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
    "Make your Wrapped at: hellven73.github.io/kurts-wrapped",
    m,
    h - 55,
    landscape ? 22 : 26,
    "Space Grotesk Variable",
  );
  return new Promise((resolve, reject) =>
    c.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("PNG export failed."))),
      "image/png",
    ),
  );
}
