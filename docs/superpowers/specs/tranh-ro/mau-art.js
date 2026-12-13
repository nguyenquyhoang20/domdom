// Hand-drawn sample pictures for the "tranh rõ" redesign (throwaway preview, not game code).
// A sprite is drawn as its left half (mirrored to the right) plus edits; ' ' = transparent.
// Layers go back to front; each layer gets a 1-dot dark outline that also cuts into the layers behind it.

const T = ' ';

function sprite({ half, rows, mirror = true, at = [0, 0], edits = [] }) {
  let full = rows || half.map(r => mirror ? r + r.split('').reverse().join('') : r);
  const w = Math.max(...full.map(r => r.length));
  full = full.map(r => r.padEnd(w, T).split(''));
  for (const [x, y, ch] of edits) { if (full[y]) full[y][x] = ch; }
  return { cells: full, at, w, h: full.length };
}

function checkHalf(name, half, width) {
  half.forEach((r, i) => { if (r.length !== width) console.error(`${name} row ${i}: ${r.length} chars, want ${width}: "${r}"`); });
}

/** Stacks sprites on an N x N transparent canvas with outlines; returns rows of chars (' ' = see-through). */
function compose(N, layers, outline = 'k') {
  const ch = Array.from({ length: N }, () => new Array(N).fill(T));
  const owner = Array.from({ length: N }, () => new Array(N).fill(-1));
  layers.forEach((sp, li) => {
    const mine = [];
    sp.cells.forEach((row, y) => row.forEach((c, x) => {
      const X = x + sp.at[0], Y = y + sp.at[1];
      if (c === T || X < 0 || Y < 0 || X >= N || Y >= N) return;
      ch[Y][X] = c; owner[Y][X] = li; mine.push([X, Y]);
    }));
    for (const [X, Y] of mine) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = X + dx, y = Y + dy;
      if (x < 0 || y < 0 || x >= N || y >= N || owner[y][x] === li) continue;
      ch[y][x] = outline; owner[y][x] = li;
    }
  });
  return ch;
}

/** Night background: sky bands, moon, stars, fireflies, grass. */
function background(N, o) {
  const g = Array.from({ length: N }, (_, y) => new Array(N).fill(y < N * 0.38 ? '.' : y < N * 0.68 ? ',' : ';'));
  if (o.moon) { const [cx, cy, r, cut = 0] = o.moon; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const inside = (x - cx) ** 2 + (y - cy) ** 2 <= r * r + r * 0.6;
    const bitten = cut > 0 && (x - cx - cut * r) ** 2 + (y - cy + cut * r * 0.6) ** 2 <= r * r;
    if (inside && !bitten) g[y][x] = 'm'; } }
  for (const [x, y] of o.stars || []) g[y][x] = '*';
  if (o.grass != null) for (let y = o.grass; y < N; y++) for (let x = 0; x < N; x++) g[y][x] = (y > o.grass && (x * 7 + y * 3) % 5 === 0) ? '-' : '_';
  if (o.hill) for (let x = 0; x < N; x++) { const top = o.grass - Math.round(o.hill * Math.sin(Math.PI * x / (N - 1))); for (let y = top; y < o.grass; y++) g[y][x] = '_'; }
  for (const [x, y, c] of o.dots || []) g[y][x] = c;
  return g;
}

function flatten(bg, fg) { return bg.map((row, y) => row.map((c, x) => fg[y][x] !== T ? fg[y][x] : c).join('')); }

// ---------------------------------------------------------------- CÁO (fox), 32 x 32
const foxHalf = [
  '  k         ',
  '  kk        ',
  '  kOo       ',
  '  oOOo      ',
  '  oOOOo  ooo',
  '  oOOOoooooo',
  ' ooOOooooooo',
  ' ooooooooooo',
  'ooooooowkooo',
  'oooooookkooo',
  'oooooookkooo',
  ' wwwoooooooo',
  'wwwwpwwwoooo',
  'wwwwwwwwwwkk',
  ' wwwwwwwwwwk',
  '   wwwwwwwwk',
  '     wwwwkkw',
  '       wwwww',
  '     oowwwww',
  '    ooowwwww',
  '   oooowwwww',
  '   ooooowwww',
  '  oooooowwww',
  '  ooooOOOwww',
  '  ooooOOOww ',
  '   ooowww   ',
];
checkHalf('fox', foxHalf, 12);
const foxTail = { rows: (() => {
  const r = Array.from({ length: 32 }, () => new Array(32).fill(T));
  const span = { 17: [28, 29, 'w'], 18: [27, 30, 'w'], 19: [27, 30, 'w'], 20: [27, 30, 'o'], 21: [26, 30, 'o'], 22: [26, 30, 'o'], 23: [26, 29, 'o'], 24: [25, 29, 'o'], 25: [25, 28, 'o'], 26: [24, 28, 'o'], 27: [23, 27, 'o'] };
  for (const y in span) { const [a, b, c] = span[y]; for (let x = a; x <= b; x++) r[y][x] = c; }
  for (const [x, y] of [[30, 21], [30, 22], [29, 23], [29, 24], [28, 25], [28, 26]]) r[y][x] = 'O';   // shade on the tail's outer edge
  return r.map(a => a.join(''));
})(), mirror: false };
function fox() {
  const N = 32;
  const body = sprite({ half: foxHalf, at: [2, 3], edits: [[15, 8, 'w'], [16, 8, 'k']] });
  const tail = sprite(foxTail);
  const fg = compose(N, [tail, body]);
  const bg = background(N, { moon: [28.5, 4.5, 3.4, 0.55], grass: 28, hill: 1,
    stars: [[20, 2], [14, 1], [2, 17], [1, 3], [7, 1], [10, 4], [30, 12]],
    dots: [[2, 24, '*'], [29, 25, '*'], [5, 20, '*']] });
  return { name: 'Cáo', N, art: flatten(bg, fg), pal: {
    '.': '#1f2c66', ',': '#2c3f8c', ';': '#3b55ad', '*': '#ffe27a', m: '#fff1bf', _: '#2f8a52', '-': '#226a3d',
    o: '#f28a2e', O: '#c45a18', w: '#fff4e2', p: '#ff8c9e', k: '#140d26' } };
}

// ---------------------------------------------------------------- CÚ MÈO (owl), 28 x 28
const owlHalf = [
  ' oo        ',
  ' ooo       ',
  ' oooo  oooo',
  ' oooooooooo',
  'ooccccccooo',
  'occcyycccoo',
  'occywkyccoo',
  'occykkyccoo',
  'occcyycccoo',
  'occccccccnn',
  'ooccccccoon',
  'ooooooooooo',
  'voooollllll',
  'voooolllllll'.slice(0, 11),
  'vooollvllvl',
  'vooollllllll'.slice(0, 11),
  'voollvllvlll'.slice(0, 11),
  'vooollllllll'.slice(0, 11),
  ' voolllvllvl'.slice(0, 11),
  '  vooolllll',
  '   ooooolll',
  '     nn nn ',
];
checkHalf('owl', owlHalf, 11);
function owl() {
  const N = 28;
  const bird = sprite({ half: owlHalf, at: [3, 4], edits: [[16, 6, 'w'], [17, 6, 'k']] });
  const branch = { rows: Array.from({ length: N }, (_, y) => {
    const r = new Array(N).fill(T);
    if (y === 25 || y === 26) for (let x = 0; x <= 24; x++) r[x] = 'r';
    if (y === 24) for (let x = 20; x <= 23; x++) r[x] = 'g';
    if (y === 23) for (let x = 22; x <= 25; x++) r[x] = 'g';
    if (y === 22) for (let x = 24; x <= 26; x++) r[x] = 'g';
    if (y === 27) for (let x = 3; x <= 6; x++) r[x] = 'g';
    return r.join('');
  }), mirror: false };
  const fg = compose(N, [sprite(branch), bird]);
  const bg = background(N, {
    stars: [[2, 2], [8, 1], [14, 2], [26, 12], [1, 14], [27, 2], [24, 17], [2, 21], [20, 1], [25, 7], [1, 8]],
    dots: [[26, 20, '*'], [3, 18, '*']] });
  return { name: 'Cú mèo', N, art: flatten(bg, fg), pal: {
    '.': '#1f2c66', ',': '#2c3f8c', ';': '#3b55ad', '*': '#ffe27a', m: '#fff1bf',
    o: '#8b5a3a', v: '#5e3a24', l: '#dcb98f', c: '#f6e6c8', y: '#ffd23f', w: '#ffffff', n: '#f39a2b',
    r: '#4a2e1e', g: '#48a860', k: '#140d26' } };
}

// ---------------------------------------------------------------- MÈO TAM THỂ (calico cat), 20 x 20
const catHalf = [
  ' o      ',
  ' oo     ',
  ' opo  ww',
  ' oppowww',
  ' ooowwww',
  'oooowwww',
  'owwwkkww',
  'wwwwkkww',
  'wwppwwww',
  'wwwwwwwp',
  ' wwwwkkw',
  '  wwwwww',
];
const catBody = [
  '  oowwwwwwwwww  ',
  '  ooowwwwwwwdd  ',
  ' oooowwwwwwddww ',
  ' ooowwwwwwwwwww ',
  '  oowwwkkwwwww  ',
];
checkHalf('cat', catHalf, 8);
function cat() {
  const N = 20;
  // calico: right ear and a patch on the right of the head are dark grey
  const edits = [[14, 0, 'd'], [13, 1, 'd'], [14, 1, 'd'], [12, 3, 'd'], [12, 4, 'd'], [13, 4, 'd'], [14, 4, 'd'], [13, 5, 'd'], [14, 5, 'd'], [15, 5, 'd'], [14, 3, 'd']];
  const head = sprite({ half: catHalf, at: [1, 1], edits });
  const body = sprite({ rows: catBody, mirror: false, at: [1, 1 + catHalf.length] });
  head.cells.push(...body.cells);   // one layer, so no outline between head and body
  const tail = { rows: Array.from({ length: N }, (_, y) => {
    const r = new Array(N).fill(T);
    const cells = { 9: [17, 18], 10: [18, 18], 11: [18, 18], 12: [18, 18], 13: [17, 18], 14: [17, 17], 15: [16, 17], 16: [15, 16], 17: [14, 15] };
    if (cells[y]) for (let x = cells[y][0]; x <= cells[y][1]; x++) r[x] = y < 11 ? 'd' : 'o';
    return r.join('');
  }), mirror: false };
  const fg = compose(N, [sprite(tail), head]);
  const bg = background(N, { grass: 18,
    stars: [[4, 0], [10, 0], [19, 2], [18, 6], [0, 13]], dots: [[1, 15, '*']] });
  return { name: 'Mèo tam thể', N, art: flatten(bg, fg), pal: {
    '.': '#1f2c66', ',': '#2c3f8c', ';': '#3b55ad', '*': '#ffe27a', m: '#fff1bf', _: '#2f8a52', '-': '#226a3d',
    w: '#fffaf0', o: '#f5a04a', d: '#4b4f5e', p: '#ff9fb4', k: '#140d26' } };
}

module.exports = { fox, owl, cat };
if (require.main === module) for (const f of [cat, owl, fox]) { const p = f(); console.log(`\n${p.name} ${p.N}x${p.N}, ${Object.keys(p.pal).length} màu`); console.log(p.art.join('\n')); }
