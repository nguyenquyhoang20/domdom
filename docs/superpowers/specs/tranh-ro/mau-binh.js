// Jar + palette sample sheet (throwaway preview, not game code). node jars.js <out.png>
// Row 1: calico cat with the approved palette | with the new far-apart palette | new palette, half lit.
// Row 2: the cabinet of jars in the game today (screenshot) | the proposed jars, same scale and layout.
const zlib = require('zlib'), fs = require('fs'), path = require('path');
const art = require('./art.js');
const out = process.argv[2];
const GAP = 24, PANEL = 400, CAB_W = 615, CAB_H = 605;
const W = Math.max(3 * PANEL + 4 * GAP, 2 * CAB_W + 3 * GAP), H = PANEL + CAB_H + 3 * GAP;
const img = new Float32Array(W * H * 3);
const BG = [0x12, 0x0d, 0x08];
for (let i = 0; i < W * H; i++) img.set(BG, i * 3);
const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const WHITE = [255, 255, 255], NIGHT = hex('#0b1030');
const luma = c => c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11;

function blend(x, y, c, a) { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= W || y >= H || a <= 0) return; const i = (y * W + x) * 3; a = Math.min(1, a); for (let k = 0; k < 3; k++) img[i + k] += (c[k] - img[i + k]) * a; }
function rect(x0, y0, w, h, c, a = 1) { for (let y = Math.round(y0); y < Math.round(y0 + h); y++) for (let x = Math.round(x0); x < Math.round(x0 + w); x++) blend(x, y, c, a); }
/** Anti-aliased fill of any shape given as inside(x, y) (4x4 samples per pixel), within a bounding box; col may be a function of (x, y). */
function fill(x0, y0, x1, y1, inside, col, a = 1) {
  for (let y = Math.floor(y0); y <= Math.ceil(y1); y++) for (let x = Math.floor(x0); x <= Math.ceil(x1); x++) {
    let n = 0; for (let sy = 0; sy < 4; sy++) for (let sx = 0; sx < 4; sx++) if (inside(x + (sx + 0.5) / 4, y + (sy + 0.5) / 4)) n++;
    if (n) blend(x, y, typeof col === 'function' ? col(x + 0.5, y + 0.5) : col, a * n / 16);
  }
}
function disc(cx, cy, r, c, a = 1, soft = false) {
  if (soft) { for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) { const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy) / r; if (d < 1) blend(x, y, c, a * (1 - d) * (1 - d)); } return; }
  fill(cx - r, cy - r, cx + r, cy + r, (x, y) => Math.hypot(x - cx, y - cy) <= r, c, a);
}
/** Rounded rectangle test. */
const rrect = (x0, y0, x1, y1, r) => (x, y) => {
  if (x < x0 || x > x1 || y < y0 || y > y1) return false;
  const cx = x < x0 + r ? x0 + r : x > x1 - r ? x1 - r : x, cy = y < y0 + r ? y0 + r : y > y1 - r ? y1 - r : y;
  return Math.hypot(x - cx, y - cy) <= r;
};
function ring(inside, x0, y0, x1, y1, w, c, a) {   // outline of a shape: inside but not inside-shrunk (approximated by 8 offsets)
  const o = [[w, 0], [-w, 0], [0, w], [0, -w], [w * 0.7, w * 0.7], [-w * 0.7, w * 0.7], [w * 0.7, -w * 0.7], [-w * 0.7, -w * 0.7]];
  fill(x0, y0, x1, y1, (x, y) => inside(x, y) && o.some(([dx, dy]) => !inside(x + dx, y + dy)), c, a);
}

// ------------------------------------------------------------------ 3x5 digits for the count badges
const DIG = ['01110100011001110101110011000101110', '00100011000010000100001000010001110', '01110100010000100010001000100011111', '11111000100010000010000011000101110', '00010001100101010010111110001000010', '11111100001111000001000011000101110', '00110010001000011110100011000101110', '11111000010001000100010000100001000', '01110100011000101110100011000101110', '01110100011000101111000010001001100'];
function number(cx, cy, n, px, c) {
  const s = String(n), w = s.length * 6 * px - px;
  [...s].forEach((d, i) => { const g = DIG[+d]; for (let k = 0; k < 35; k++) if (g[k] === '1') rect(cx - w / 2 + i * 6 * px + (k % 5) * px, cy - 3.5 * px + Math.floor(k / 5) * px, px, px, c); });
}

// ------------------------------------------------------------------ picture panel (approved bead look)
function picture(ox, oy, pic, litRows = Infinity) {
  rect(ox, oy, PANEL, PANEL, [0x6b, 0x45, 0x2a]);
  const B = 14, inner = PANEL - 2 * B; rect(ox + B, oy + B, inner, inner, NIGHT);
  const N = pic.art.length, c = inner / N, at = (x, y) => [ox + B + (x + 0.5) * c, oy + B + (y + 0.5) * c];
  const cells = [];
  pic.art.forEach((r, y) => { for (let x = 0; x < N; x++) cells.push({ x, y, col: hex(pic.pal[r[x]] || '#ff00ff'), lit: y >= N - litRows }); });
  for (const p of cells) if (p.lit && luma(p.col) >= 80) { const [x, y] = at(p.x, p.y); disc(x, y, c * 0.85, p.col, 0.28, true); }
  for (const p of cells) {
    const [x, y] = at(p.x, p.y);
    if (!p.lit) { disc(x, y, c * 0.36, mix(p.col, NIGHT, 0.5)); continue; }
    disc(x, y, c * 0.49, p.col);
    if (luma(p.col) >= 80) disc(x - c * 0.14, y - c * 0.15, c * 0.17, mix(p.col, WHITE, 0.5), 0.55);
  }
}

// ------------------------------------------------------------------ the proposed jar
// cx, by = centre x and bottom y of the cell; s = cell size. reach = can be tapped now.
function jar(cx, by, s, colHex, count, reach, layout = 0) {
  const col = hex(colHex), dk = luma(col) < 80;
  const jw = s * 0.88, jh = jw * 1.2, top = by - jh, L = cx - jw / 2;
  const U = u => cx + u * jw, V = v => top + v * jh;
  if (reach) disc(cx, V(0.62), s * 0.66, col, 0.55, true);                       // the jar glows in its colour
  const body = rrect(U(-0.47), V(0.2), U(0.47), V(1), jw * 0.17);
  const neck = rrect(U(-0.31), V(0.11), U(0.31), V(0.26), jw * 0.05);
  const glass = (x, y) => body(x, y) || neck(x, y);
  // inside: the jar is filled with the colour itself (darker at the top), so even a far jar says its colour
  const tT = reach ? 0.45 : 0.74, tB = reach ? 0.18 : 0.6;
  fill(L, V(0.1), L + jw, by, glass, (x, y) => mix(col, NIGHT, tT + (tB - tT) * (y - V(0.1)) / (jh * 0.9)));
  if (reach) fill(L, V(0.1), L + jw, by, glass, col, 0.0);
  if (reach) { const g = (x, y) => body(x, y); for (let y = Math.floor(V(0.3)); y <= by; y++) for (let x = Math.floor(L); x <= L + jw; x++) if (g(x + 0.5, y + 0.5)) { const d = Math.hypot((x - cx) / (jw * 0.5), (y - V(0.72)) / (jh * 0.42)); if (d < 1) blend(x, y, mix(col, WHITE, 0.15), 0.55 * (1 - d)); } }
  // the fireflies: a pile of glowing beads, drawn exactly like the lit beads of the picture
  const piles = [
    [[-0.27, 0.86], [-0.01, 0.87], [0.25, 0.86], [-0.15, 0.68], [0.12, 0.69], [-0.01, 0.51], [0.3, 0.58], [-0.3, 0.47]],
    [[-0.25, 0.87], [0.03, 0.86], [0.28, 0.85], [-0.12, 0.69], [0.16, 0.67], [-0.33, 0.61], [0.05, 0.5], [0.27, 0.46]],
  ][layout % 2];
  const r = jw * 0.125;
  for (const [u, v] of piles) {
    const x = U(u), y = V(v);
    if (reach) {
      if (!dk) disc(x, y, r * 1.9, col, 0.35, true);
      disc(x, y, r, col);
      if (dk) ring(disc_(x, y, r), x - r, y - r, x + r, y + r, 1.4, mix(col, WHITE, 0.45), 0.9);
      disc(x - r * 0.33, y - r * 0.35, r * 0.36, mix(col, WHITE, dk ? 0.4 : 0.6), 0.8);
    } else {
      disc(x, y, r, mix(col, NIGHT, 0.45));
      if (dk) ring(disc_(x, y, r), x - r, y - r, x + r, y + r, 1.2, mix(col, WHITE, 0.25), 0.8);
    }
  }
  // glass: dark rim, a long highlight on the left, a small one top right
  ring(glass, L, V(0.1), L + jw, by, 1.8, [6, 10, 32], 0.8);
  fill(U(-0.38), V(0.3), U(-0.28), V(0.86), rrect(U(-0.38), V(0.3), U(-0.28), V(0.86), jw * 0.05), WHITE, reach ? 0.33 : 0.08);
  disc(U(0.3), V(0.32), jw * 0.045, WHITE, reach ? 0.5 : 0.2);
  // cork lid
  const lid = rrect(U(-0.37), V(0), U(0.37), V(0.14), jw * 0.05);
  fill(U(-0.37), V(0), U(0.37), V(0.14), lid, (x, y) => mix(hex('#e0aa62'), hex('#94622e'), (y - V(0)) / (jh * 0.14)).map(v => reach ? v : v * 0.5));
  rect(U(-0.36), V(0.065), jw * 0.72, 1.4, [0x6a, 0x40, 0x1c], 0.7);
  ring(lid, U(-0.37), V(0), U(0.37), V(0.14), 1.4, [40, 22, 8], 0.8);
  // count badge (same place as in the game)
  const bw = s * 0.42, bh = s * 0.3, bx = cx + s * 0.29, byy = by - s / 2 + s * 0.33;
  const pill = rrect(bx - bw / 2, byy - bh / 2, bx + bw / 2, byy + bh / 2, bh / 2);
  fill(bx - bw / 2, byy - bh / 2, bx + bw / 2, byy + bh / 2, pill, reach ? [236, 240, 252] : [150, 155, 175]);
  number(bx, byy, count, 2, hex('#1b2550'));
}
const disc_ = (cx, cy, r) => (x, y) => Math.hypot(x - cx, y - cy) <= r;

function cabinet(ox, oy, pal, rows) {
  const s = 71, gap = 2, plank = 9, cols = 8, pitch = s + plank, gw = cols * s + (cols - 1) * gap;
  rect(ox, oy, CAB_W, CAB_H, [0x5e, 0x3c, 0x22]);
  rect(ox + 12, oy + 12, CAB_W - 24, CAB_H - 24, [0x1c, 0x12, 0x0b]);
  const x0 = ox + (CAB_W - gw) / 2, y0 = oy + 22;
  rows.forEach((row, r) => {
    const by = y0 + r * pitch + s;
    rect(ox + 16, by, CAB_W - 32, plank, [0x7a, 0x52, 0x33]);
    rect(ox + 16, by, CAB_W - 32, 2, [0xa0, 0x72, 0x48]);
    row.forEach(([ch, n], k) => jar(x0 + k * (s + gap) + s / 2, by, s, pal[ch], n, r === 0, k + r));
  });
}

// ------------------------------------------------------------------ PNG in/out
function readPng(file) {
  const b = fs.readFileSync(file); let p = 8, w = 0, h = 0, ct = 0; const idat = [];
  while (p < b.length) { const len = b.readUInt32BE(p), t = b.toString('ascii', p + 4, p + 8), d = b.slice(p + 8, p + 8 + len);
    if (t === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); ct = d[9]; } if (t === 'IDAT') idat.push(d); p += 12 + len; }
  const bpp = ct === 6 ? 4 : 3, raw = zlib.inflateSync(Buffer.concat(idat)), stride = w * bpp, px = Buffer.alloc(h * stride);
  for (let y = 0; y < h; y++) { const f = raw[y * (stride + 1)]; for (let x = 0; x < stride; x++) {
    const a = x >= bpp ? px[y * stride + x - bpp] : 0, u = y ? px[(y - 1) * stride + x] : 0, c = x >= bpp && y ? px[(y - 1) * stride + x - bpp] : 0;
    let v = raw[y * (stride + 1) + 1 + x];
    if (f === 1) v += a; else if (f === 2) v += u; else if (f === 3) v += (a + u) >> 1;
    else if (f === 4) { const q = a + u - c, pa = Math.abs(q - a), pb = Math.abs(q - u), pc = Math.abs(q - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? u : c; }
    px[y * stride + x] = v & 255; } }
  return { w, h, get: (x, y) => [px[y * stride + x * bpp], px[y * stride + x * bpp + 1], px[y * stride + x * bpp + 2]] };
}
function paste(ox, oy, pic) { for (let y = 0; y < pic.h; y++) for (let x = 0; x < pic.w; x++) blend(ox + x, oy + y, pic.get(x, y), 1); }
function writePng(file) {
  const buf = Buffer.alloc(W * H * 3); for (let i = 0; i < buf.length; i++) buf[i] = Math.max(0, Math.min(255, Math.round(img[i])));
  const raw = Buffer.alloc((W * 3 + 1) * H); for (let y = 0; y < H; y++) { raw[y * (W * 3 + 1)] = 0; buf.copy(raw, y * (W * 3 + 1) + 1, y * W * 3, (y + 1) * W * 3); }
  const crcT = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; crcT[n] = c >>> 0; }
  const crc = b => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 2;
  fs.writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
}

// ------------------------------------------------------------------ the sheet
const NEW = { '.': '#1a2366', ',': '#452f93', ';': '#2470b8', '*': '#ffd84a', m: '#fff4cc', _: '#4cb060', '-': '#1b5636',
  k: '#0e0a1c', w: '#ffffff', o: '#f59a3c', d: '#626878', p: '#ff94b0' };
const cat = art.cat(), catNew = Object.assign({}, cat, { pal: NEW });
const px = (W - 3 * PANEL - 2 * GAP) / 2;
picture(px, GAP, cat);
picture(px + PANEL + GAP, GAP, catNew);
picture(px + 2 * (PANEL + GAP), GAP, catNew, Math.round(cat.N * 0.45));
const cy = 2 * GAP + PANEL, cx0 = (W - 2 * CAB_W - GAP) / 2;
paste(cx0, cy, readPng(path.join(__dirname, 'tu-hien-tai.png')));
const R = s => s.split(' ').map(t => [t[0], +t.slice(1)]);
cabinet(cx0 + CAB_W + GAP, cy, NEW, [
  R('.7 o8 ,9 w8 ;7 k7 _7 p8'),
  R('o7 .7 d4 ,7 w8 ;7 m7 -7'),
  R('k8 _7 o8 *7 .7 p8 ,7 d7'),
  R('w7 -7 ;8 o7 k7 .7 _7 ,7'),
  R('d5 m8 p7 .7 ;7 w7 o7 k7'),
  R('_7 ,7 -7 k7 o7 .7 d7 *7'),
  R('.7 p7 w7 ;7 _7 k7 ,7 o7'),
]);
writePng(out);
console.log('ok', W + 'x' + H);
