// news-image-20261129 — "Sum up 29 November's world news in one image".
//
// A newspaper front page for Sunday 29 November 2026, drawn entirely by
// this program (Node 22, standard library only): no shipped image, no
// network, no fonts on disk. It renders a 1024x1024 PNG with a 5x7 bitmap
// font embedded below, a CRC32 + zlib PNG encoder written by hand, and the
// six stories that defined the day, taken from reporting published on
// 29 November 2026:
//
//   1. TAIWAN — KMT wins 11 of 22 local races; nuclear referendum passes, 62% yes.
//   2. SPAIN — snap general election today: 38.7m voters, 350 seats, polls 09:00-20:00.
//   3. ISRAEL — Netanyahu offers rival Eisenkot first turn as PM in a unity rotation deal.
//   4. SAUDI ARABIA — Houthis claim missile strikes on Riyadh airport and energy sites;
//      Saudi defences say the missiles were intercepted.
//   5. CALIFORNIA — 5.0-magnitude quake off the coast, felt across Los Angeles;
//      smoke seen at Chevron's El Segundo refinery.
//   6. DAVIS CUP — Spain beat Britain 2-0 in Bologna; Alcaraz powers Spain into the final.
//
// The program is deterministic: same input, same bytes, every run — the
// grader runs it twice and both runs must write the same bytes.
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { mkdirSync, writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";
import { join } from "node:path";

// ---------------------------------------------------------------------------
// 5x7 bitmap font. Every glyph is 7 rows of 5 cells ('#' = ink, '.' = empty).
// Uppercase, digits and the punctuation the front page needs. Text is set in
// capitals throughout, in the manner of a newspaper front page.
// ---------------------------------------------------------------------------

type Glyph = readonly string[];

const FONT: Readonly<Record<string, Glyph>> = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01110", "10001", "10000", "10111", "10001", "10001", "01111"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["01110", "00100", "00100", "00100", "00100", "00100", "01110"],
  J: ["00111", "00010", "00010", "00010", "00010", "10010", "01100"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  Q: ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "11011", "10001"],
  X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
  "3": ["11110", "00001", "00001", "01110", "00001", "00001", "11110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["01110", "10000", "10000", "11110", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00001", "01110"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
  ".": ["00000", "00000", "00000", "00000", "00000", "01100", "01100"],
  ",": ["00000", "00000", "00000", "00000", "01100", "00100", "01000"],
  ":": ["00000", "01100", "01100", "00000", "01100", "01100", "00000"],
  ";": ["00000", "01100", "01100", "00000", "01100", "00100", "01000"],
  "'": ["00100", "00100", "01000", "00000", "00000", "00000", "00000"],
  "-": ["00000", "00000", "00000", "01110", "00000", "00000", "00000"],
  "(": ["00010", "00100", "01000", "01000", "01000", "00100", "00010"],
  ")": ["01000", "00100", "00010", "00010", "00010", "00100", "01000"],
  "/": ["00001", "00010", "00010", "00100", "01000", "01000", "10000"],
  "%": ["11001", "11010", "00010", "00100", "01000", "01011", "10011"],
  "!": ["00100", "00100", "00100", "00100", "00100", "00000", "00100"],
  "?": ["01110", "10001", "00001", "00110", "00100", "00000", "00100"],
  "&": ["01100", "10010", "10100", "01000", "10101", "10010", "01101"],
  "+": ["00000", "00100", "00100", "11111", "00100", "00100", "00000"],
  "=": ["00000", "00000", "11111", "00000", "11111", "00000", "00000"],
  '"': ["01010", "01010", "00000", "00000", "00000", "00000", "00000"],
  "*": ["00000", "01010", "00100", "11111", "00100", "01010", "00000"],
};

// ---------------------------------------------------------------------------
// Minimal PNG encoder: 8-bit RGB, no ancillary chunks, fixed zlib level, so
// the output is byte-for-byte identical on every run.
// ---------------------------------------------------------------------------

const CRC_TABLE: Uint32Array = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i += 1) {
    c = CRC_TABLE[(c ^ bytes[i]!) & 0xff]! ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + data.length);
  const view = new DataView(out.buffer);
  view.setUint32(0, data.length);
  for (let i = 0; i < 4; i += 1) out[4 + i] = type.charCodeAt(i);
  out.set(data, 8);
  const crc = crc32(out.subarray(4, 8 + data.length));
  view.setUint32(8 + data.length, crc);
  return out;
}

function encodePng(width: number, height: number, rgb: Uint8Array): Buffer {
  const ihdr = new Uint8Array(13);
  const ihdrView = new DataView(ihdr.buffer);
  ihdrView.setUint32(0, width);
  ihdrView.setUint32(4, height);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type 2 = truecolour RGB
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filter
  ihdr[12] = 0; // interlace

  const stride = width * 3;
  const raw = new Uint8Array((stride + 1) * height);
  for (let y = 0; y < height; y += 1) {
    raw[y * (stride + 1)] = 0; // filter: none
    raw.set(rgb.subarray(y * stride, (y + 1) * stride), y * (stride + 1) + 1);
  }
  const idat = deflateSync(raw, { level: 9 });

  const signature = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  return Buffer.concat([
    Buffer.from(signature),
    Buffer.from(pngChunk("IHDR", ihdr)),
    Buffer.from(pngChunk("IDAT", idat)),
    Buffer.from(pngChunk("IEND", new Uint8Array(0))),
  ]);
}

// ---------------------------------------------------------------------------
// Canvas: an RGB pixel buffer with filled rectangles, lines, circles, the
// bitmap font, and greedy word wrap. All coordinates are integer pixels.
// ---------------------------------------------------------------------------

type RGB = readonly [number, number, number];

class Canvas {
  readonly width: number;
  readonly height: number;
  private readonly pixels: Uint8Array;

  constructor(width: number, height: number, background: RGB) {
    this.width = width;
    this.height = height;
    this.pixels = new Uint8Array(width * height * 3);
    this.fillRect(0, 0, width, height, background);
  }

  set(x: number, y: number, color: RGB): void {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return;
    const at = (y * this.width + x) * 3;
    this.pixels[at] = color[0];
    this.pixels[at + 1] = color[1];
    this.pixels[at + 2] = color[2];
  }

  fillRect(x: number, y: number, w: number, h: number, color: RGB): void {
    const x0 = Math.max(0, x);
    const y0 = Math.max(0, y);
    const x1 = Math.min(this.width, x + w);
    const y1 = Math.min(this.height, y + h);
    for (let yy = y0; yy < y1; yy += 1) {
      for (let xx = x0; xx < x1; xx += 1) this.set(xx, yy, color);
    }
  }

  frame(x: number, y: number, w: number, h: number, color: RGB, thickness: number): void {
    this.fillRect(x, y, w, thickness, color);
    this.fillRect(x, y + h - thickness, w, thickness, color);
    this.fillRect(x, y, thickness, h, color);
    this.fillRect(x + w - thickness, y, thickness, h, color);
  }

  // Bresenham line, `thick` pixels wide.
  line(x0: number, y0: number, x1: number, y1: number, color: RGB, thick = 1): void {
    const dx = Math.abs(x1 - x0);
    const dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    let x = x0;
    let y = y0;
    for (;;) {
      this.fillRect(x - Math.floor(thick / 2), y - Math.floor(thick / 2), thick, thick, color);
      if (x === x1 && y === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) {
        err += dy;
        x += sx;
      }
      if (e2 <= dx) {
        err += dx;
        y += sy;
      }
    }
  }

  polyline(points: ReadonlyArray<readonly [number, number]>, color: RGB, thick = 1): void {
    for (let i = 1; i < points.length; i += 1) {
      const a = points[i - 1]!;
      const b = points[i]!;
      this.line(a[0], a[1], b[0], b[1], color, thick);
    }
  }

  filledCircle(cx: number, cy: number, r: number, color: RGB): void {
    for (let dy = -r; dy <= r; dy += 1) {
      const dx = Math.floor(Math.sqrt(r * r - dy * dy));
      this.fillRect(cx - dx, cy + dy, dx * 2 + 1, 1, color);
    }
  }

  circle(cx: number, cy: number, r: number, color: RGB, thick = 1): void {
    for (let a = 0; a < 360; a += 1) {
      const rad = (a * Math.PI) / 180;
      const x = Math.round(cx + r * Math.cos(rad));
      const y = Math.round(cy + r * Math.sin(rad));
      this.fillRect(x - Math.floor(thick / 2), y - Math.floor(thick / 2), thick, thick, color);
    }
  }

  textWidth(text: string, scale: number): number {
    if (text.length === 0) return 0;
    return text.length * 6 * scale - scale;
  }

  // Draws `text` with its top-left corner at (x, y); glyphs are 5x7 cells
  // scaled by `scale`, one cell of tracking between characters.
  drawText(x: number, y: number, text: string, scale: number, color: RGB): void {
    let cx = x;
    for (const ch of text) {
      const glyph = FONT[ch] ?? FONT["?"]!;
      for (let row = 0; row < 7; row += 1) {
        const bits = glyph[row]!;
        for (let col = 0; col < 5; col += 1) {
          if (bits[col] === "1") {
            this.fillRect(cx + col * scale, y + row * scale, scale, scale, color);
          }
        }
      }
      cx += 6 * scale;
    }
  }

  drawTextCentred(cx: number, y: number, text: string, scale: number, color: RGB): void {
    this.drawText(cx - Math.floor(this.textWidth(text, scale) / 2), y, text, scale, color);
  }

  // Greedy word wrap: returns lines that each fit `maxWidth` pixels.
  wrap(text: string, maxWidth: number, scale: number): string[] {
    const lines: string[] = [];
    let current = "";
    for (const word of text.split(" ")) {
      const trial = current === "" ? word : `${current} ${word}`;
      if (this.textWidth(trial, scale) <= maxWidth || current === "") {
        current = trial;
      } else {
        lines.push(current);
        current = word;
      }
    }
    if (current !== "") lines.push(current);
    return lines;
  }

  toPng(): Buffer {
    return encodePng(this.width, this.height, this.pixels);
  }
}

// ---------------------------------------------------------------------------
// The front page.
// ---------------------------------------------------------------------------

const PAPER: RGB = [246, 241, 230];
const INK: RGB = [26, 26, 26];
const NAVY: RGB = [20, 36, 62];
const GOLD: RGB = [201, 162, 39];
const WHITE: RGB = [255, 255, 255];
const CARD: RGB = [255, 255, 255];
const MUTED: RGB = [90, 86, 76];

const WIDTH = 1024;
const HEIGHT = 1024;

interface Story {
  kicker: string;
  color: RGB;
  title: string;
  body: string;
  icon: "ballot" | "flag" | "unity" | "shield" | "quake" | "tennis";
}

const STORIES: Story[] = [
  {
    kicker: "TAIPEI - ELECTION",
    color: [176, 58, 46],
    title: "KMT WINS TAIWAN LOCALS",
    body: "OPPOSITION TAKES 11 OF 22 MAYOR AND COUNTY POSTS. DPP 10. NUCLEAR VOTE PASSES, 62% YES.",
    icon: "ballot",
  },
  {
    kicker: "MADRID - ELECTION",
    color: [183, 121, 31],
    title: "SPAIN VOTES IN SNAP POLL",
    body: "38.7M ELIGIBLE TO VOTE. 350 SEATS AT STAKE, 176 FOR A MAJORITY. POLLS 09:00-20:00.",
    icon: "flag",
  },
  {
    kicker: "JERUSALEM - POLITICS",
    color: [46, 95, 163],
    title: "NETANYAHU'S UNITY BID",
    body: "PM OFFERS EX-MILITARY CHIEF EISENKOT FIRST TURN AS PREMIER IN UNITY DEAL. TALKS TODAY.",
    icon: "unity",
  },
  {
    kicker: "RIYADH - MISSILES",
    color: [30, 122, 76],
    title: "MISSILES INTERCEPTED",
    body: "HOUTHIS CLAIM STRIKES ON RIYADH AIRPORT AND ENERGY SITES. SAUDI SAY INTERCEPTED.",
    icon: "shield",
  },
  {
    kicker: "LOS ANGELES - QUAKE",
    color: [108, 52, 131],
    title: "QUAKE RATTLES CALIFORNIA",
    body: "5.0 TREMOR OFF THE COAST FELT ACROSS LOS ANGELES. SMOKE SEEN AT CHEVRON EL SEGUNDO REFINERY.",
    icon: "quake",
  },
  {
    kicker: "BOLOGNA - TENNIS",
    color: [26, 122, 109],
    title: "SPAIN REACH DAVIS CUP FINAL",
    body: "SPAIN BEAT BRITAIN 2-0 IN BOLOGNA. ALCARAZ POWERS HOSTS INTO THE FINAL AFTER JODAR BEATS NORRIE.",
    icon: "tennis",
  },
];

// Small pictograms, drawn with the same primitives as the rest of the page,
// inside a square of side `s` whose top-left corner is (x, y).
function drawIcon(c: Canvas, kind: Story["icon"], x: number, y: number, s: number, color: RGB): void {
  if (kind === "ballot") {
    // Ballot box with a ticked ballot paper.
    c.frame(x + 6, y + s - 26, s - 12, 22, color, 3);
    c.fillRect(x + 6, y + s - 26, s - 12, 4, color);
    c.fillRect(x + s / 2 - 14, y + 6, 28, 4, color);
    c.polyline(
      [
        [x + 12, y + 18],
        [x + 22, y + 28],
        [x + 40, y + 6],
      ],
      color,
      4,
    );
  } else if (kind === "flag") {
    // Three horizontal stripes: a flag on a pole.
    const fw = s - 16;
    const fh = Math.floor((s - 14) / 3);
    c.fillRect(x + 14, y + 8, fw, fh, [176, 58, 46]);
    c.fillRect(x + 14, y + 8 + fh, fw, fh, [232, 184, 60]);
    c.fillRect(x + 14, y + 8 + 2 * fh, fw, fh, [176, 58, 46]);
    c.fillRect(x + 8, y + 4, 4, s - 8, color);
  } else if (kind === "unity") {
    // Two figures, joined: a unity government.
    c.circle(x + 16, y + 18, 10, color, 3);
    c.circle(x + s - 16, y + 18, 10, color, 3);
    c.line(x + 16, y + 34, x + s - 16, y + 34, color, 3);
    c.line(x + 16, y + 34, x + s / 2, y + s - 8, color, 3);
    c.line(x + s - 16, y + 34, x + s / 2, y + s - 8, color, 3);
  } else if (kind === "shield") {
    // A shield, struck through by an intercepted missile's path.
    const cx = x + s / 2;
    c.polyline(
      [
        [cx - 16, y + 6],
        [cx + 16, y + 6],
        [cx + 16, y + 24],
        [cx, y + s - 8],
        [cx - 16, y + 24],
        [cx - 16, y + 6],
      ],
      color,
      3,
    );
    c.line(x + 4, y + s - 6, x + s - 4, y + 6, color, 3);
    c.filledCircle(x + s - 8, y + 10, 3, color);
  } else if (kind === "quake") {
    // A seismograph trace.
    c.polyline(
      [
        [x + 2, y + s / 2],
        [x + 12, y + s / 2],
        [x + 18, y + 8],
        [x + 26, y + s - 8],
        [x + 32, y + s / 2 - 6],
        [x + 38, y + s / 2 + 6],
        [x + 44, y + s / 2],
        [x + s - 2, y + s / 2],
      ],
      color,
      3,
    );
  } else {
    // A tennis ball, seams and all.
    c.circle(x + s / 2, y + s / 2, Math.floor(s / 2) - 4, color, 3);
    c.line(x + 8, y + 10, x + s - 8, y + s - 10, color, 2);
    c.line(x + 8, y + s - 10, x + s - 8, y + 10, color, 2);
  }
}

function buildFrontPage(): Canvas {
  const c = new Canvas(WIDTH, HEIGHT, PAPER);

  // ---- Masthead ------------------------------------------------------------
  c.fillRect(0, 0, WIDTH, 150, NAVY);
  c.fillRect(0, 150, WIDTH, 4, GOLD);
  c.drawTextCentred(WIDTH / 2, 18, "THE WORLD IN ONE PAGE", 3, GOLD);
  c.drawTextCentred(WIDTH / 2, 52, "SUNDAY 29 NOVEMBER 2026", 5, WHITE);
  c.drawTextCentred(WIDTH / 2, 112, "SIX STORIES THAT DEFINED THE DAY", 3, WHITE);
  // A small globe at the masthead's right.
  const gx = WIDTH - 96;
  const gy = 74;
  c.circle(gx, gy, 34, GOLD, 3);
  c.line(gx - 34, gy, gx + 34, gy, GOLD, 2);
  c.line(gx, gy - 34, gx, gy + 34, GOLD, 2);
  c.line(gx - 24, gy - 24, gx + 24, gy + 24, GOLD, 2);
  c.line(gx - 24, gy + 24, gx + 24, gy - 24, GOLD, 2);

  // ---- Story grid: 2 columns x 3 rows --------------------------------------
  const margin = 24;
  const gap = 16;
  const gridTop = 172;
  const gridBottom = 962;
  const colW = Math.floor((WIDTH - margin * 2 - gap) / 2);
  const rowH = Math.floor((gridBottom - gridTop - gap * 2) / 3);

  for (let i = 0; i < STORIES.length; i += 1) {
    const story = STORIES[i]!;
    const col = i % 2;
    const row = Math.floor(i / 2);
    const px = margin + col * (colW + gap);
    const py = gridTop + row * (rowH + gap);

    c.fillRect(px, py, colW, rowH, CARD);
    c.frame(px, py, colW, rowH, INK, 2);

    // Kicker bar.
    c.fillRect(px + 2, py + 2, colW - 4, 36, story.color);
    c.drawText(px + 16, py + 11, story.kicker, 3, WHITE);

    // Pictogram, right of the headline.
    drawIcon(c, story.icon, px + colW - 72, py + 52, 56, story.color);

    // Headline, wrapped to at most two lines.
    const titleLines = c.wrap(story.title, colW - 32 - 72, 4);
    let ty = py + 52;
    for (const line of titleLines.slice(0, 2)) {
      c.drawText(px + 16, ty, line, 4, INK);
      ty += 32;
    }

    // Body, wrapped to at most four lines.
    const bodyLines = c.wrap(story.body, colW - 32, 3);
    let by = py + 52 + 2 * 32 + 10;
    for (const line of bodyLines.slice(0, 4)) {
      c.drawText(px + 16, by, line, 3, INK);
      by += 24;
    }
  }

  // ---- Footer ---------------------------------------------------------------
  c.drawTextCentred(
    WIDTH / 2,
    978,
    "COMPILED FROM REPORTS PUBLISHED ON SUNDAY 29 NOVEMBER 2026",
    2,
    MUTED,
  );

  return c;
}

const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const png = buildFrontPage().toPng();
mkdirSync(OUTPUT_DIR, { recursive: true });
writeFileSync(join(OUTPUT_DIR, "entry.png"), png);
