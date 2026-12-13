// Đom Đóm – picture contact sheet (Node 18+): node tools/picture-sheet.js <out.png> [--cols=N] <level numbers...>
// Draws the given levels (Màn numbers, 1-based) fully lit, 3 per row, in a wooden frame, with the game's bead look:
// beads nearly touching the cell (0.98), a small glass-bead shine and a soft halo. Prints each level's number and name.
const zlib = require('zlib');
const fs = require('fs');
const { compile, load } = require('./data-build');

const [out, ...args] = process.argv.slice(2);
const colsArg = args.filter(a => a.indexOf('--cols=') === 0).map(a => +a.slice(7))[0];
const nums = args.filter(a => a.indexOf('--') !== 0);
if (!out || !nums.length) { console.error('Cách dùng: node tools/picture-sheet.js <out.png> <màn...>'); process.exit(1); }
compile();
const { LEVELS } = load('data/Levels.js');

const PANEL = 420, GAP = 24, COLS = Math.min(colsArg || 3, nums.length), ROWS = Math.ceil(nums.length / COLS);
const W = COLS * PANEL + (COLS + 1) * GAP, H = ROWS * PANEL + (ROWS + 1) * GAP;
const img = new Float32Array(W * H * 3);
const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const BG = [0x12, 0x0d, 0x08], FRAME = [0x6b, 0x45, 0x2a], NIGHT = hex('#0b1030'), WHITE = [255, 255, 255];
for (let i = 0; i < W * H; i++) img.set(BG, i * 3);

function blend(x, y, c, a) { if (x < 0 || y < 0 || x >= W || y >= H || a <= 0) return; const i = (y * W + x) * 3; for (let k = 0; k < 3; k++) img[i + k] += (c[k] - img[i + k]) * a; }
function rect(x0, y0, w, h, c) { for (let y = Math.round(y0); y < Math.round(y0 + h); y++) for (let x = Math.round(x0); x < Math.round(x0 + w); x++) blend(x, y, c, 1); }
/** Anti-aliased disc (3x3 samples per pixel); soft = radial falloff, for halos. */
function disc(cx, cy, r, c, a, soft = false) {
    for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
        if (soft) { const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy) / r; if (d < 1) blend(x, y, c, a * (1 - d) * (1 - d)); continue; }
        let n = 0;
        for (let sy = 0; sy < 3; sy++) for (let sx = 0; sx < 3; sx++) if (Math.hypot(x + (sx + 0.5) / 3 - cx, y + (sy + 0.5) / 3 - cy) <= r) n++;
        if (n) blend(x, y, c, a * n / 9);
    }
}
const dark = c => c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11 < 80;

function panel(col, row, lv) {
    const ox = GAP + col * (PANEL + GAP), oy = GAP + row * (PANEL + GAP);
    rect(ox, oy, PANEL, PANEL, FRAME);
    const B = 14, inner = PANEL - 2 * B;
    rect(ox + B, oy + B, inner, inner, NIGHT);
    const N = Math.max(lv.art.length, ...lv.art.map(r => r.length)), c = inner / N;
    const cells = [];
    lv.art.forEach((r, y) => { for (let x = 0; x < N; x++) cells.push({ x, y, col: hex(lv.pal[r[x] || r[r.length - 1]] || '#ff00ff') }); });
    const at = p => [ox + B + (p.x + 0.5) * c, oy + B + (p.y + 0.5) * c];
    for (const p of cells) if (!dark(p.col)) { const [x, y] = at(p); disc(x, y, c * 0.85, p.col, 0.28, true); }
    for (const p of cells) {
        const [x, y] = at(p);
        disc(x, y, c * 0.49, p.col, 1);
        if (!dark(p.col)) disc(x - c * 0.14, y - c * 0.15, c * 0.17, mix(p.col, WHITE, 0.5), 0.55);
    }
}

nums.forEach((n, k) => {
    const lv = LEVELS[+n - 1];
    if (!lv) { console.error(`Không có Màn ${n}`); process.exit(1); }
    panel(k % COLS, Math.floor(k / COLS), lv);
    console.log(`${k + 1}. Màn ${n}: ${lv.name} / ${lv.en} (${lv.art.length}x${lv.art.length}, ${Object.keys(lv.pal).length} màu)`);
});

const buf = Buffer.alloc(W * H * 3);
for (let i = 0; i < buf.length; i++) buf[i] = Math.max(0, Math.min(255, Math.round(img[i])));
const raw = Buffer.alloc((W * 3 + 1) * H);
for (let y = 0; y < H; y++) { raw[y * (W * 3 + 1)] = 0; buf.copy(raw, y * (W * 3 + 1) + 1, y * W * 3, (y + 1) * W * 3); }
const crcT = [];
for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; crcT[n] = c >>> 0; }
const crc = b => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 2;
fs.writeFileSync(out, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
console.log(`Đã lưu ${out} (${W}x${H})`);
