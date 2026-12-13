// Comparison sheet: node render.js <out.png> <levelsJs> <oldLevelNumbers...>
// Row 1: current pictures, finished, drawn like the game today (small beads, big halo).
// Row 2: new hand-drawn pictures, finished, with the proposed bead look (beads nearly touching, soft halo).
// Row 3: new pictures while playing (bottom part lit, the rest asleep but still readable).
const zlib = require('zlib'), fs = require('fs'), path = require('path');
const art = require('./art.js');
const [out, levelsJs, ...nums] = process.argv.slice(2);
const { LEVELS } = require(path.resolve(levelsJs));
const PANEL = 420, GAP = 24, COLS = 3, ROWS = 3, W = COLS * PANEL + (COLS + 1) * GAP, H = ROWS * PANEL + (ROWS + 1) * GAP;
const img = new Float32Array(W * H * 3);
const BG = [0x12, 0x0d, 0x08], FRAME = [0x6b, 0x45, 0x2a], INNER = [0x0b, 0x10, 0x30];
for (let i = 0; i < W * H; i++) img.set(BG, i * 3);
const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const WHITE = [255, 255, 255], NIGHT = hex('#0b1030');

function blend(x, y, c, a) { if (x < 0 || y < 0 || x >= W || y >= H || a <= 0) return; const i = (y * W + x) * 3; for (let k = 0; k < 3; k++) img[i + k] += (c[k] - img[i + k]) * a; }
function rect(x0, y0, w, h, c) { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) blend(x, y, c, 1); }
/** Anti-aliased disc (3x3 samples per pixel); soft = radial falloff for halos. */
function disc(cx, cy, r, c, a, soft = false) {
  for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
    if (soft) { const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy) / r; if (d < 1) blend(x, y, c, a * (1 - d) * (1 - d)); continue; }
    let n = 0; for (let sy = 0; sy < 3; sy++) for (let sx = 0; sx < 3; sx++) if (Math.hypot(x + (sx + 0.5) / 3 - cx, y + (sy + 0.5) / 3 - cy) <= r) n++;
    if (n) blend(x, y, c, a * n / 9);
  }
}
const dark = c => c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11 < 80;

/** style 'old' | 'new'; litRows = how many bottom rows are lit (Infinity = all). */
function panel(col, row, pic, style, litRows = Infinity) {
  const ox = GAP + col * (PANEL + GAP), oy = GAP + row * (PANEL + GAP);
  rect(ox, oy, PANEL, PANEL, FRAME);
  const B = 14, inner = PANEL - 2 * B; rect(ox + B, oy + B, inner, inner, INNER);
  const N = Math.max(pic.art.length, ...pic.art.map(r => r.length)), c = inner / N;
  const cells = [];
  pic.art.forEach((r, y) => { for (let x = 0; x < N; x++) { const ch = r[x] || r[r.length - 1]; cells.push({ x, y, col: hex(pic.pal[ch] || '#ff00ff'), lit: y >= N - litRows }); } });
  const at = p => [ox + B + (p.x + 0.5) * c, oy + B + (p.y + 0.5) * c];
  // halos first, under every bead
  for (const p of cells) if (p.lit) { const [x, y] = at(p); if (style === 'old') disc(x, y, c * 1.05, p.col, 150 / 255, true); else disc(x, y, c * 0.85, p.col, 0.28, true); }
  for (const p of cells) {
    const [x, y] = at(p);
    if (!p.lit) {
      if (style === 'old') disc(x, y, c * 0.21, mix(p.col, NIGHT, 0.62), 220 / 255);
      else disc(x, y, c * 0.36, mix(p.col, NIGHT, 0.5), 1);
      continue;
    }
    if (style === 'old') {
      disc(x, y, c * 0.4, mix(p.col, WHITE, 0.12), 1);
      const dk = dark(p.col); disc(x, y, c * 0.21, mix(p.col, WHITE, dk ? 0.35 : 0.75), (dk ? 110 : 220) / 255);
    } else {
      disc(x, y, c * 0.49, p.col, 1);
      disc(x - c * 0.14, y - c * 0.15, c * 0.17, mix(p.col, WHITE, 0.5), 0.55);   // a little shine, like a glass bead
    }
  }
}

const olds = nums.map(n => { const l = LEVELS[+n - 1]; return { name: l.name, art: l.art, pal: l.pal }; });
const news = [art.cat(), art.owl(), art.fox()];
olds.forEach((p, i) => panel(i, 0, p, 'old'));
news.forEach((p, i) => panel(i, 1, p, 'new'));
news.forEach((p, i) => panel(i, 2, p, 'new', Math.round(p.N * 0.45)));

const buf = Buffer.alloc(W * H * 3); for (let i = 0; i < buf.length; i++) buf[i] = Math.max(0, Math.min(255, Math.round(img[i])));
const raw = Buffer.alloc((W * 3 + 1) * H); for (let y = 0; y < H; y++) { raw[y * (W * 3 + 1)] = 0; buf.copy(raw, y * (W * 3 + 1) + 1, y * W * 3, (y + 1) * W * 3); }
const crcT = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; crcT[n] = c >>> 0; }
const crc = b => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 2;
fs.writeFileSync(out, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
console.log('ok', W + 'x' + H, olds.map(o => o.name).join(', '), '|', news.map(n => n.name + ' ' + n.N).join(', '));
