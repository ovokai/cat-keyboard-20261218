// Deny Everything: The Cat on the Keyboard
// Procedural 1024x1024 PNG, zero dependencies, 2x supersampled.
import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync, chmodSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const S = 2;                 // supersample factor
const W = 1024 * S, H = 1024 * S;
const px = new Float32Array(W * H * 3);

type Col = [number, number, number];
const C = (r: number, g: number, b: number): Col => [r, g, b];

function blend(x: number, y: number, c: Col, a: number) {
  if (x < 0 || y < 0 || x >= W || y >= H || a <= 0) return;
  const i = (y * W + x) * 3;
  px[i]     = px[i]     * (1 - a) + c[0] * a;
  px[i + 1] = px[i + 1] * (1 - a) + c[1] * a;
  px[i + 2] = px[i + 2] * (1 - a) + c[2] * a;
}
// all coords below are in 1024-space, scaled internally
function bbox(x0: number, y0: number, x1: number, y1: number,
              fn: (x: number, y: number) => void) {
  const ax = Math.max(0, Math.floor(x0 * S)), bx = Math.min(W - 1, Math.ceil(x1 * S));
  const ay = Math.max(0, Math.floor(y0 * S)), by = Math.min(H - 1, Math.ceil(y1 * S));
  for (let y = ay; y <= by; y++)
    for (let x = ax; x <= bx; x++) fn(x / S, y / S);
}
function ellipse(cx: number, cy: number, rx: number, ry: number, rot: number, c: Col, a = 1) {
  const r = Math.max(rx, ry) + 2, cs = Math.cos(-rot), sn = Math.sin(-rot);
  bbox(cx - r, cy - r, cx + r, cy + r, (x, y) => {
    const dx = x - cx, dy = y - cy;
    const u = (dx * cs - dy * sn) / rx, v = (dx * sn + dy * cs) / ry;
    if (u * u + v * v <= 1) blend(Math.round(x * S), Math.round(y * S), c, a);
  });
}
function capsule(x1: number, y1: number, x2: number, y2: number, r: number, c: Col, a = 1) {
  const dx = x2 - x1, dy = y2 - y1, len2 = dx * dx + dy * dy || 1;
  bbox(Math.min(x1, x2) - r - 2, Math.min(y1, y2) - r - 2,
       Math.max(x1, x2) + r + 2, Math.max(y1, y2) + r + 2, (x, y) => {
    let t = ((x - x1) * dx + (y - y1) * dy) / len2;
    t = Math.max(0, Math.min(1, t));
    const ex = x - (x1 + dx * t), ey = y - (y1 + dy * t);
    if (ex * ex + ey * ey <= r * r) blend(Math.round(x * S), Math.round(y * S), c, a);
  });
}
function poly(pts: [number, number][], c: Col, a = 1) {
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  bbox(Math.min(...xs) - 2, Math.min(...ys) - 2, Math.max(...xs) + 2, Math.max(...ys) + 2, (x, y) => {
    let inside = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, yi] = pts[i], [xj, yj] = pts[j];
      if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
    }
    if (inside) blend(Math.round(x * S), Math.round(y * S), c, a);
  });
}
function rrect(x: number, y: number, w: number, h: number, r: number, c: Col, a = 1) {
  bbox(x - 2, y - 2, x + w + 2, y + h + 2, (pxx, pyy) => {
    const qx = Math.max(x + r - pxx, pxx - (x + w - r), 0);
    const qy = Math.max(y + r - pyy, pyy - (y + h - r), 0);
    if (qx * qx + qy * qy <= r * r && pxx >= x && pxx <= x + w && pyy >= y && pyy <= y + h)
      blend(Math.round(pxx * S), Math.round(pyy * S), c, a);
  });
}
function squiggle(x: number, y: number, len: number, amp: number, c: Col, thick: number, a = 1) {
  let prev: [number, number] = [x, y];
  const steps = Math.floor(len / 14);
  for (let i = 1; i <= steps; i++) {
    const nx = x + (len * i) / steps;
    const ny = y + Math.sin(i * 2.4) * amp + ((i * 37) % 5 - 2) * 2;
    capsule(prev[0], prev[1], nx, ny, thick, c, a);
    prev = [nx, ny];
  }
}

// ---------- background: dim room, warm desk ----------
for (let y = 0; y < H; y++) {
  const t = y / H;
  const c: Col = t < 0.72
    ? [26 + 30 * t, 30 + 26 * t, 58 + 30 * t]
    : [74, 52, 40];
  for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 3;
    px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2];
  }
}
// desk surface shading
ellipse(512, 1010, 760, 300, 0, C(96, 66, 46), 0.55);
ellipse(512, 780, 640, 130, 0, C(120, 84, 56), 0.35);

// ---------- glowing monitor behind ----------
ellipse(512, 330, 470, 320, 0, C(70, 190, 220), 0.20);      // halo
ellipse(512, 330, 400, 260, 0, C(90, 210, 235), 0.18);
rrect(96, 58, 832, 520, 34, C(18, 22, 34));                   // bezel
rrect(124, 86, 776, 464, 22, C(168, 232, 245));               // screen
rrect(124, 86, 776, 464, 22, C(120, 205, 235), 0.35);
// gibberish squiggles the cat "typed" (no readable text)
const ink = C(28, 84, 120), ink2 = C(190, 70, 90);
squiggle(170, 150, 420, 10, ink, 7, 0.85);
squiggle(170, 205, 640, 11, ink, 7, 0.8);
squiggle(170, 260, 300, 9, ink2, 7, 0.85);
squiggle(560, 262, 280, 10, ink, 7, 0.8);
squiggle(170, 430, 250, 10, ink, 7, 0.75);
squiggle(660, 430, 190, 9, ink2, 7, 0.8);
squiggle(170, 485, 330, 10, ink, 7, 0.7);
squiggle(620, 488, 220, 10, ink, 7, 0.7);
// blinking cursor block + a stray key-smash burst
rrect(848, 470, 26, 40, 4, C(28, 84, 120), 0.9);
for (const [x, y] of [[205, 330], [845, 160], [800, 350]] as [number, number][]) {
  capsule(x - 16, y, x + 16, y, 5, ink2, 0.8);
  capsule(x, y - 16, x, y + 16, 5, ink2, 0.8);
}
// monitor stand (mostly hidden by cat)
poly([[452, 578], [572, 578], [612, 668], [412, 668]], C(24, 28, 40));

// ---------- keyboard in the foreground (perspective trapezoid) ----------
poly([[18, 1024], [1006, 1024], [896, 724], [128, 724]], C(30, 32, 44));
poly([[44, 1006], [980, 1006], [880, 744], [144, 744]], C(46, 50, 68));
// key rows, wider/taller toward the viewer
const keyCols = [C(226, 230, 240), C(205, 214, 230), C(190, 200, 222)];
for (let row = 0; row < 4; row++) {
  const t = row / 3;
  const y = 782 + row * 58;
  const inset = 196 - row * 26;
  const n = 11;
  const span = 1024 - inset * 2;
  const kw = span / n;
  for (let k = 0; k < n; k++) {
    const pressed = (row === 1 && k >= 6 && k <= 8) || (row === 2 && k === 7);
    const c = pressed ? C(255, 196, 84) : keyCols[(k + row) % 3];
    rrect(inset + k * kw + 5, y + (pressed ? 6 : 0), kw - 10, 40 + t * 8, 9, c);
    // key legend dot
    ellipse(inset + k * kw + kw / 2, y + 20 + (pressed ? 6 : 0), 7, 5, 0, C(90, 100, 125), 0.8);
  }
}
// spacebar
rrect(330, 972, 364, 40, 12, C(216, 222, 236));

// ---------- the cat: orange tabby, sitting ON the keyboard ----------
const fur = C(243, 149, 55), furD = C(214, 112, 34), cream = C(255, 232, 196);
const pink = C(248, 150, 158), dark = C(52, 34, 26);

// tail curling around the right side, tip flicking up
capsule(700, 860, 852, 830, 42, fur);
capsule(852, 830, 888, 712, 38, fur);
ellipse(888, 700, 40, 52, 0.3, fur);
capsule(862, 742, 912, 724, 13, furD);           // tail stripes
capsule(848, 800, 896, 786, 13, furD);
ellipse(888, 664, 30, 26, 0.3, cream);          // tail tip

// body: big sitting pear shape
ellipse(512, 700, 252, 238, 0, fur);
ellipse(512, 756, 168, 168, 0, cream);          // belly
capsule(462, 724, 562, 724, 9, C(238, 205, 160), 0.8);   // belly creases
capsule(472, 778, 552, 778, 9, C(238, 205, 160), 0.8);
// haunches
ellipse(292, 838, 104, 92, 0.4, fur);
ellipse(732, 838, 104, 92, -0.4, fur);
capsule(238, 796, 322, 856, 15, furD, 0.85);    // haunch stripes
capsule(786, 796, 702, 856, 15, furD, 0.85);
// back feet peeking out on the keys
ellipse(268, 926, 78, 40, 0.15, cream);
ellipse(806, 932, 74, 38, -0.15, cream);
for (const fx of [232, 268, 304]) capsule(fx, 902, fx, 928, 5, furD, 0.7);
for (const fx of [772, 806, 840]) capsule(fx, 908, fx, 934, 5, furD, 0.7);

// left foreleg raised in a "wasn't me" denial wave
capsule(348, 668, 238, 540, 52, fur);
ellipse(228, 512, 62, 72, -0.35, cream);        // raised paw pad side
ellipse(228, 528, 30, 34, -0.35, pink);         // main pad
for (const [tx, ty] of [[186, 472], [224, 456], [262, 472]] as [number, number][])
  ellipse(tx, ty, 17, 20, 0, pink);             // toe beans

// right foreleg planted firmly ON the keys (the evidence), clear of the foot
ellipse(652, 918, 118, 28, 0, C(255, 196, 84), 0.55);   // pressed-key glow
capsule(640, 680, 648, 836, 54, fur);
capsule(606, 752, 664, 738, 14, furD, 0.85);    // leg stripe
ellipse(652, 876, 80, 54, 0.05, fur);           // planted paw, orange on top
ellipse(652, 896, 66, 34, 0.05, cream);
for (const fx of [610, 646, 682]) capsule(fx, 852, fx + 4, 890, 6, furD, 0.8);
// impact starburst where the guilty paw meets the keys
for (const [x1, y1, x2, y2] of [[566, 896, 530, 880], [574, 928, 536, 936],
                                [738, 896, 774, 878], [734, 930, 770, 940]] as number[][])
  capsule(x1, y1, x2, y2, 6, C(255, 214, 110), 0.95);

// ---------- head: the denial face ----------
const hx = 512, hy = 412;
// ears
poly([[hx - 196, hy - 96], [hx - 228, hy - 268], [hx - 62, hy - 196]], fur);
poly([[hx + 196, hy - 96], [hx + 228, hy - 268], [hx + 62, hy - 196]], fur);
poly([[hx - 178, hy - 128], [hx - 196, hy - 228], [hx - 96, hy - 182]], pink);
poly([[hx + 178, hy - 128], [hx + 196, hy - 228], [hx + 96, hy - 182]], pink);
ellipse(hx, hy, 238, 208, 0, fur);
// forehead tabby stripes
for (const dx of [-84, 0, 84]) capsule(hx + dx, hy - 200, hx + dx * 0.85, hy - 158, 13, furD, 0.9);
capsule(hx - 214, hy - 40, hx - 158, hy - 22, 13, furD, 0.8);   // cheek stripes
capsule(hx + 214, hy - 40, hx + 158, hy - 22, 13, furD, 0.8);
capsule(hx - 206, hy + 34, hx - 154, hy + 40, 13, furD, 0.8);
capsule(hx + 206, hy + 34, hx + 154, hy + 40, 13, furD, 0.8);
// muzzle
ellipse(hx, hy + 96, 128, 92, 0, cream);
// wide innocent eyes, glancing sideways away from the keyboard
for (const sgn of [-1, 1]) {
  const ex = hx + sgn * 102, ey = hy - 34;
  ellipse(ex, ey, 56, 66, 0, C(255, 255, 255));
  ellipse(ex + 26, ey + 6, 34, 44, 0, C(64, 150, 96));        // iris, looking right
  ellipse(ex + 30, ey + 6, 17, 30, 0, C(20, 24, 22));         // pupil
  ellipse(ex + 40, ey - 14, 11, 13, 0, C(255, 255, 255));     // highlight
  ellipse(ex + 16, ey + 24, 6, 7, 0, C(255, 255, 255), 0.9);
  // raised "who, me?" brows: thin, high, gently arched
  capsule(ex - 40, ey - 104, ex - 4, ey - 122, 8, furD);
  capsule(ex - 4, ey - 122, ex + 36, ey - 108, 8, furD);
}
// nose + flat guilty mouth
poly([[hx - 26, hy + 62], [hx + 26, hy + 62], [hx, hy + 92]], pink);
capsule(hx, hy + 92, hx, hy + 112, 6, dark);
capsule(hx - 42, hy + 128, hx + 42, hy + 128, 8, dark);       // flat denial line
// whiskers, splayed
for (const sgn of [-1, 1]) {
  const reach = sgn < 0 ? 196 : 252;   // left whiskers stop short of the raised paw
  capsule(hx + sgn * 92, hy + 84, hx + sgn * reach, hy + 56, 5, C(255, 246, 230), 0.95);
  capsule(hx + sgn * 96, hy + 106, hx + sgn * (reach + 6), hy + 108, 5, C(255, 246, 230), 0.95);
  capsule(hx + sgn * 92, hy + 128, hx + sgn * (reach - 8), hy + 162, 5, C(255, 246, 230), 0.95);
}
// sweat drop of guilt, deep blue so it reads against the bright screen
ellipse(hx + 268, hy - 132, 23, 34, 0.25, C(38, 130, 205));
poly([[hx + 254, hy - 152], [hx + 282, hy - 152], [hx + 268, hy - 196]], C(38, 130, 205));
ellipse(hx + 259, hy - 122, 7, 12, 0.25, C(255, 255, 255), 0.95);

// soft vignette
for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) {
  const dx = x / W - 0.5, dy = y / H - 0.5;
  const d = Math.sqrt(dx * dx + dy * dy);
  if (d > 0.52) {
    const a = Math.min(0.34, (d - 0.52) * 0.9);
    blend(x, y, C(8, 8, 18), a); blend(x + 1, y, C(8, 8, 18), a);
    blend(x, y + 1, C(8, 8, 18), a); blend(x + 1, y + 1, C(8, 8, 18), a);
  }
}

// ---------- downsample 2x -> 1024 and encode PNG ----------
const out = new Uint8Array(1024 * 1024 * 3);
for (let y = 0; y < 1024; y++) for (let x = 0; x < 1024; x++) {
  const o = (y * 1024 + x) * 3;
  for (let ch = 0; ch < 3; ch++) {
    const a = px[((2 * y) * W + 2 * x) * 3 + ch], b = px[((2 * y) * W + 2 * x + 1) * 3 + ch];
    const c2 = px[((2 * y + 1) * W + 2 * x) * 3 + ch], d = px[((2 * y + 1) * W + 2 * x + 1) * 3 + ch];
    out[o + ch] = Math.round((a + b + c2 + d) / 4);
  }
}
const crcTable = new Int32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  crcTable[n] = c;
}
function crc32(buf: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Uint8Array): Uint8Array {
  const len = new Uint8Array(4);
  new DataView(len.buffer).setUint32(0, data.length);
  const body = new Uint8Array(4 + data.length);
  for (let i = 0; i < 4; i++) body[i] = type.charCodeAt(i);
  body.set(data, 4);
  const crc = new Uint8Array(4);
  new DataView(crc.buffer).setUint32(0, crc32(body));
  const all = new Uint8Array(4 + body.length + 4);
  all.set(len, 0); all.set(body, 4); all.set(crc, 4 + body.length);
  return all;
}
const ihdr = new Uint8Array(13);
const dv = new DataView(ihdr.buffer);
dv.setUint32(0, 1024); dv.setUint32(4, 1024);
ihdr[8] = 8; ihdr[9] = 2; // 8-bit RGB
const raw = new Uint8Array(1024 * (1 + 1024 * 3));
for (let y = 0; y < 1024; y++) {
  raw[y * (1 + 3072)] = 0;
  raw.set(out.subarray(y * 3072, (y + 1) * 3072), y * (1 + 3072) + 1);
}
const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  Buffer.from(chunk("IHDR", ihdr)),
  Buffer.from(chunk("IDAT", deflateSync(raw, { level: 9 }))),
  Buffer.from(chunk("IEND", new Uint8Array(0))),
]);

const outDir = process.env.MAKEFUN_OUTPUT_DIR
  || join(dirname(fileURLToPath(import.meta.url)), "output");
mkdirSync(outDir, { recursive: true });
const outPath = join(outDir, "entry.png");
writeFileSync(outPath, png);
chmodSync(outPath, 0o644);
console.log(`wrote ${outPath} (${png.length} bytes, 1024x1024)`);
