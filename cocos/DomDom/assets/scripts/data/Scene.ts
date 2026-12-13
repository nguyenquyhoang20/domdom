// Night backgrounds for the hand-drawn level pictures: sky bands, stars, ground, the main sprite put in place,
// and a crescent moon where the sky has room for a whole one. No 'cc' imports: the level tools run this in Node.

import { Pix, rng } from './PixelArt';
import { Pal, SpriteImg } from './Sprite';

export type Ground = 'grass' | 'snow' | 'sand' | 'water' | 'none';

/** Colours every picture shares. Any two colours of one picture must stay ΔE ≥ 20 apart (tools/picture-test.js). */
export const NIGHT: Pal = {
    '.': '#1a2366',   // sky, top: deep blue
    ',': '#452f93',   // sky, middle: indigo
    ';': '#2470b8',   // sky, near the horizon: blue
    '*': '#ffd84a',   // star
    '@': '#fff4cc',   // moon
    '_': '#4cb060',   // grass
    '-': '#1b5636',   // dark grass
    '~': '#135a78',   // water
    '^': '#56b9e8',   // light on the waves
    '=': '#e8f0ff',   // snow
    ':': '#d9c08a',   // sand
    'k': '#0e0a1c',   // ink: outlines, eyes
};

/** Rows used as they are, with no outline: for background things (trees, clouds, tables) that should stay quiet. */
export function bare(rows: string[]): SpriteImg {
    let w = 0;
    for (const r of rows) w = Math.max(w, r.length);
    return { w, h: rows.length, cells: rows };
}

/** First row of the ground band of a plain picture of size N. */
export function groundTop(N: number): number { return N - Math.max(2, Math.round(N * 0.12)); }

/** Sky characters: a moon only goes where every cell around it is one of these. */
export const SKY = '.,;*';

/** The sky character of row y: top 38% '.', down to 68% ',', then ';'. */
function band(y: number, N: number): string { return y < N * 0.38 ? '.' : y < N * 0.68 ? ',' : ';'; }

/** Three sky bands (see band()) and `stars` stars on the upper two bands. */
export function nightSky(p: Pix, seed: number, stars: number): void {
    const N = p.N;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) p.cells[y * N + x] = band(y, N);
    const r = rng(seed);
    const free: number[] = [];
    p.cells.forEach((c, i) => { if (c === '.' || c === ',') free.push(i); });
    for (let k = 0; k < stars && free.length; k++) {
        const i = free.splice(Math.floor(r() * free.length), 1)[0];
        p.cells[i] = '*';
        // no two stars side by side: they would read as one blob
        for (const n of [i - 1, i + 1, i - N, i + N]) { const j = free.indexOf(n); if (j >= 0) free.splice(j, 1); }
    }
}

/** Fills rows top..N-1 with a ground: grass with dark tufts, snow, sand, or water with light on the waves. */
export function groundBand(p: Pix, g: Ground, top: number): void {
    const N = p.N;
    for (let y = Math.max(0, top); y < N; y++) {
        for (let x = 0; x < N; x++) {
            let ch = '';
            if (g === 'grass') ch = y > top && (x * 7 + y * 3) % 5 === 0 ? '-' : '_';
            else if (g === 'snow') ch = '=';
            else if (g === 'sand') ch = ':';
            else if (g === 'water') ch = (x + 3 * (y - top)) % 7 === 0 ? '^' : '~';
            if (ch) p.cells[y * N + x] = ch;
        }
    }
}

/**
 * Puts the main sprite in the middle of the picture. With a ground its bottom outline row sits on row groundTop;
 * without one it is centred up and down too.
 */
export function placeMain(p: Pix, img: SpriteImg, g: Ground, groundTop: number): { x: number; y: number; clipped: number } {
    const N = p.N;
    const x = Math.floor((N - img.w) / 2);
    const y = g === 'none' ? Math.floor((N - img.h) / 2) : groundTop - img.h + 1;
    return { x, y, clipped: p.stamp(img, x, y) };
}

/** Stamps img with its bottom row on row `bottom`, centred on column cx. Returns how many cells fell outside. */
export function standAt(p: Pix, img: SpriteImg, cx: number, bottom: number): number {
    return p.stamp(img, Math.round(cx - img.w / 2), bottom - img.h + 1);
}

/** A crescent moon of size x size cells with its top-left corner at (x0, y0). */
export function drawCrescent(p: Pix, x0: number, y0: number, size: number): void {
    const r = size / 2 - 0.1, cx = x0 + (size - 1) / 2, cy = y0 + (size - 1) / 2, cut = 0.55;
    for (let y = y0; y < y0 + size; y++) {
        for (let x = x0; x < x0 + size; x++) {
            if (x < 0 || y < 0 || x >= p.N || y >= p.N) continue;
            const inside = (x - cx) * (x - cx) + (y - cy) * (y - cy) <= r * r + r * 0.6;
            const bx = x - cx - cut * r, by = y - cy + cut * r * 0.6;
            if (inside && bx * bx + by * by > r * r) p.cells[y * p.N + x] = '@';
        }
    }
}

/**
 * Draws a crescent moon where a size x size square and the ring of cells around it are all sky, so the moon is
 * never half hidden. Looks from the top row down and from the right edge leftwards (top-right corner first).
 * Returns false when there is no room: then the picture has no moon.
 */
export function crescent(p: Pix, size: number): boolean {
    const N = p.N, isSky = (x: number, y: number) => x < 0 || y < 0 || x >= N || y >= N || SKY.indexOf(p.cells[y * N + x]) >= 0;
    for (let y0 = 1; y0 <= Math.floor(N / 3); y0++) {
        for (let x0 = N - 1 - size; x0 >= 1; x0--) {
            let ok = true;
            for (let y = y0 - 1; ok && y <= y0 + size; y++) for (let x = x0 - 1; ok && x <= x0 + size; x++) ok = isSky(x, y);
            if (!ok) continue;
            // stars next to the moon would read as part of it
            for (let y = y0 - 1; y <= y0 + size; y++) for (let x = x0 - 1; x <= x0 + size; x++) {
                if (x >= 0 && y >= 0 && x < N && y < N && p.cells[y * N + x] === '*') p.cells[y * N + x] = band(y, N);
            }
            drawCrescent(p, x0, y0, size);
            return true;
        }
    }
    return false;
}

/** The plain picture of a subject: sky, stars, ground, the sprite, then a moon if there is room. Returns clipped cells. */
export function plainPicture(p: Pix, ground: Ground, main: SpriteImg, seed: number): number {
    const N = p.N;
    nightSky(p, seed, Math.round(N * 0.25));
    const top = ground === 'none' ? N : groundTop(N);
    if (ground !== 'none') groundBand(p, ground, top);
    const { clipped } = placeMain(p, main, ground, top);
    crescent(p, N >= 24 ? 7 : 5);
    return clipped;
}
