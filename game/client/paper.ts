import * as THREE from "three";
import { alpha, theme } from "../../theme/theme";

const C = theme.game;
type Canvas = CanvasRenderingContext2D;
type Point = [number, number];

/** Draw in print coordinates. Only the smaller backing image goes to the GPU. */
export function paint(w: number, h: number, scale: number, base: string, draw: (g: Canvas) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  const g = canvas.getContext("2d")!;
  g.scale(canvas.width / w, canvas.height / h);
  rect(g, base, 0, 0, w, h);
  draw(g);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export function rect(g: Canvas, colour: string, x: number, y: number, w: number, h: number) {
  g.fillStyle = colour;
  g.fillRect(x, y, w, h);
}

export function polygon(g: Canvas, colour: string, ...points: Point[]) {
  g.beginPath();
  for (const [x, y] of points) g.lineTo(x, y);
  g.closePath();
  g.fillStyle = colour;
  g.fill();
}

function label(g: Canvas, text: string, colour: string, size: number, x: number, y: number) {
  g.fillStyle = colour;
  g.font = `900 ${size}px "Helvetica Neue", Arial, sans-serif`;
  g.fillText(text, x, y);
}

export function stripes(g: Canvas, ink: string, x: number, y: number, w: number, h: number, step: number) {
  g.save();
  g.beginPath();
  g.rect(x, y, w, h);
  g.clip();
  for (let i = x - h; i < x + w; i += step) {
    const end = i + step * 0.45;
    polygon(g, ink, [i, y + h], [i + h, y], [end + h, y], [end, y + h]);
  }
  g.restore();
}

/** The same four folds appear on the parcels, the boundary and in the sky. */
export function glider(g: Canvas, x: number, y: number, scale: number) {
  g.save();
  g.translate(x, y);
  g.scale(scale, scale);
  polygon(g, C.plane.wing, [0, 22], [106, 0], [36, 36]);
  polygon(g, C.plane.fold, [36, 36], [106, 0], [31, 61]);
  polygon(g, C.plane.underside, [31, 61], [106, 0], [48, 41]);
  polygon(g, C.plane.tip, [38, 40], [106, 0], [79, 62]);
  g.restore();
}

function parcel(lid: boolean) {
  return paint(384, 384, 0.5, C.crate, (g) => {
    stripes(g, alpha(C.crateLine, 0.24), 0, 0, 384, 384, 24);
    rect(g, C.plane.underside, 0, 364, 384, 20);
    rect(g, C.plane.tip, 0, 0, 384, 16);
    rect(g, C.tape, 149, 0, 86, lid ? 384 : 83);
    rect(g, alpha(C.deckInk, 0.4), 191, 0, 3, lid ? 384 : 83);
    if (lid) {
      rect(g, alpha(C.deckInk, 0.5), 0, 190, 384, 3);
      return;
    }
    rect(g, C.paper, 39, 160, 164, 143);
    glider(g, 63, 179, 1.05);
    for (let i = 0; i < 18; i++) rect(g, C.print, 57 + 7 * i, 266, 2 + (i * 7) % 5, 20);
    label(g, "↑↑", C.plane.fold, 64, 261, 306);
  });
}

function lowWall(long: boolean) {
  const w = long ? 1024 : 384;
  const h = long ? 246 : 384;
  return paint(w, h, long ? 0.5 : 0.25, C.low, (g) => {
    stripes(g, alpha(C.print, 0.18), 0, 0, w, h, 32);
    rect(g, C.rail, 0, h * 0.81, w, h * 0.19);
    rect(g, C.print, 0, h - 8, w, 8);
    rect(g, C.cap, 0, 0, w, 12);
    rect(g, C.rail, 0, 12, w, 4);
    if (!long) return;
    for (const x of [18, w - 122]) stripes(g, C.paper, x, 30, 104, 33, 28);
    for (const x of [0, w - 24]) rect(g, alpha(C.trim, 0.33), x, 0, 24, h);
    rect(g, theme.ui.chrome, 424, 45, 176, 116);
    for (const x of [452, 515]) polygon(g, C.paper, [x, 130], [x + 36, 77], [x + 60, 77], [x + 25, 130]);
  });
}

function wall(face: "yard" | "pillar" | "fence") {
  const w = face === "fence" ? 1024 : 768;
  const h = face === "fence" ? 384 : 410;
  return paint(w, h, face === "pillar" ? 0.25 : 0.5, C.boundary, (g) => {
    for (let x = 0; x < w; x += 128) rect(g, alpha(C.deckInk, 0.15), x, 0, 2, h);
    rect(g, alpha(C.trim, 0.12), 0, h * 0.78, w, h * 0.22);
    rect(g, C.trim, 0, h - 16, w, 16);
    rect(g, C.trim, 0, 0, w, 12);
    rect(g, C.stripe, 0, 13, w, 6);
    if (face === "yard") {
      polygon(g, C.plane.wing, [w * 0.64, h], [w * 0.87, 0], [w, 0], [w, h]);
      stripes(g, C.plane.underside, w * 0.78, h * 0.69, 192, h * 0.31, 25);
      label(g, "01", C.print, 230, 48, 278);
      label(g, "YARD", C.print, 56, 316, 274);
      rect(g, C.flash, 67, 89, 92, 14);
    } else if (face === "fence") {
      rect(g, C.plane.wing, 0, h * 0.66, w, 9);
      g.scale(0.57, 1);
      glider(g, 816, 112, 1.42);
    } else {
      rect(g, C.plane.wing, 0, 36, w, 65);
      rect(g, C.paper, 0, 107, w, 10);
    }
  });
}

function ramp() {
  return paint(384, 384, 0.5, C.ramp, (g) => {
    for (const x of [9, 366]) rect(g, C.paper, x, 0, 9, 384);
    for (const y of [164, 215]) {
      polygon(g, C.paper, [106, y], [192, y - 49], [278, y], [278, y + 20], [192, y - 29], [106, y + 20]);
    }
  });
}

function rim() {
  // One continuous print along the deck. Keep the lettering clear of the two ramps and the centre step.
  return paint(3072, 160, 0.5, C.rim, (g) => {
    rect(g, alpha(C.deckInk, 0.33), 0, 148, 3072, 12);
    rect(g, C.paper, 0, 0, 3072, 9);
    for (let x = 0; x < 3072; x += 128) rect(g, alpha(C.deckInk, 0.25), x, 6, 2, 154);
    for (const x of [888, 1880]) {
      stripes(g, C.deckInk, x - 132, 32, 85, 25, 24);
      label(g, "02   DECK", C.deckInk, 62, x, 103);
    }
  });
}

export const prints = {
  box: () => parcel(false),
  lid: () => parcel(true),
  long: () => lowWall(true),
  short: () => lowWall(false),
  cap: () => paint(384, 384, 0.25, C.cap, (g) => {
    for (const y of [0, 372]) rect(g, C.rail, 0, y, 384, 12);
  }),
  step: () => paint(384, 384, 0.25, C.ramp, (g) => rect(g, C.paper, 0, 0, 384, 12)),
  yard: () => wall("yard"),
  pillar: () => wall("pillar"),
  fence: () => wall("fence"),
  ramp,
  rim,
};
