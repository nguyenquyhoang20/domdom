import { Pix, rng } from './PixelArt';

// The level pictures, drawn with the painter in PixelArt.ts. Every subject has a plain version (one object on the
// night sky) and a "scene" version with more around it (moon, water, plants…), used for the later, bigger levels.
// d (0..1) is the detail level of the picture's tier: it adds lighter sky bands and more stars.
//
// Palette characters shared by all pictures (subjects use letters):
//   . , ;  night sky, from dark (top) to lighter (horizon)    *  star
//   _ -    grass, darker grass                                ~ ^  water, lighter waves

export type Pal = { [ch: string]: string };

export interface Subject {
    vi: string; en: string;          // plain version
    vi2: string; en2: string;        // scene version
    draw(p: Pix, d: number, scene: boolean, seed: number): Pal;
}

export const SHARED: Pal = {
    '.': '#1b2550', ',': '#26327c', ';': '#344496', '*': '#ffe27a',
    '_': '#2e7d4f', '-': '#1f5a38', '~': '#1f4f8f', '^': '#3f7cd0',
};
const SKY = '.,;*';
const PI = Math.PI;

/** Night sky with lighter bands towards the horizon and a few stars (more of both on detailed pictures). */
function sky(p: Pix, d: number, seed: number, starsTop = 0.55) {
    if (d >= 0.3) p.rect(',', 0, 0.5, 1, 1);
    if (d >= 0.65) p.rect(';', 0, 0.78, 1, 1);
    const n = Math.round(p.N * (0.12 + 0.25 * d));
    const r = rng(seed), N = p.N;
    for (let k = 0, tries = 0; k < n && tries < 400; tries++) {
        const x = Math.floor(r() * N), y = Math.floor(r() * N * starsTop), i = y * N + x;
        if (p.cells[i] !== '.') continue;
        p.cells[i] = '*';
        k++;
    }
}

function water(p: Pix, top: number, d: number) {
    p.rect('~', 0, top, 1, 1);
    if (d >= 0.4) p.paint('^', (u, v) => v > top + 0.04 && Math.sin(u * 30 + v * 90) > 0.82, '~');
}

/** A small 5-petal flower. */
function flower(p: Pix, cx: number, cy: number, r: number, petal: string, mid: string) {
    for (let k = 0; k < 5; k++) {
        const a = -PI / 2 + (k * 2 * PI) / 5;
        p.disc(petal, cx + Math.cos(a) * r, cy + Math.sin(a) * r, r * 0.75);
    }
    p.disc(mid, cx, cy, r * 0.6);
}

/** A triangle pine tree. */
function pine(p: Pix, cx: number, base: number, h: number, ch: string, trunk: string) {
    p.rect(trunk, cx - h * 0.06, base - h * 0.18, cx + h * 0.06, base);
    p.poly(ch, [cx, base - h, cx + h * 0.34, base - h * 0.15, cx - h * 0.34, base - h * 0.15]);
}

function heart(p: Pix, ch: string, cx: number, cy: number, s: number) {
    p.paint(ch, (u, v) => {
        const x = ((u - cx) / s) * 1.25, y = ((cy - v) / s) * 1.25 + 0.15, a = x * x + y * y - 1;
        return a * a * a - x * x * y * y * y <= 0;
    });
}

/** A wavy vertical strand (tentacles, seaweed) from (x, y0) down to y1. */
function strand(p: Pix, ch: string, x: number, y0: number, y1: number, amp: number, freq: number, w: number, phase = 0) {
    p.paint(ch, (u, v) => v >= y0 && v <= y1 && Math.abs(u - (x + amp * Math.sin(v * freq + phase))) <= Math.max(w, p.cell * 0.55));
}

export const SUBJECTS: { [key: string]: Subject } = {
    star: {
        vi: 'Ngôi sao', en: 'Star', vi2: 'Sao băng', en2: 'Shooting star',
        draw(p, d, scene, seed) {
            sky(p, d, seed);
            if (scene) { p.line('t', 0.06, 0.08, 0.42, 0.44, 0.08); p.line('u', 0.03, 0.03, 0.3, 0.3, 0.04); }
            p.star('y', 0.55, 0.57, 0.41, 0.17);
            p.star('o', 0.55, 0.59, 0.2, 0.085);
            return { y: '#ffd23f', o: '#ff9f2e', t: '#8fd0ff', u: '#d7f0ff' };
        },
    },
    heart: {
        vi: 'Trái tim', en: 'Heart', vi2: 'Tim lấp lánh', en2: 'Sparkling hearts',
        draw(p, d, scene, seed) {
            sky(p, d, seed);
            heart(p, 'r', 0.5, 0.5, 0.36);
            p.oval('p', 0.35, 0.37, 0.07, 0.05, -0.6);
            if (scene) { heart(p, 'k', 0.15, 0.17, 0.1); heart(p, 'k', 0.86, 0.84, 0.09); heart(p, 'q', 0.86, 0.16, 0.08); heart(p, 'q', 0.13, 0.84, 0.07); }
            return { r: '#ff4f6d', p: '#ffa3b8', k: '#ffb3c7', q: '#c77dff' };
        },
    },
    mushroom: {
        vi: 'Nấm đỏ', en: 'Red mushroom', vi2: 'Rừng nấm', en2: 'Mushroom grove',
        draw(p, d, scene, seed) {
            sky(p, d, seed);
            p.rect('_', 0, 0.86, 1, 1);
            const m = (cx: number, base: number, w: number, h: number, cap: string) => {
                const capY = base - h * 0.45;
                p.rect('w', cx - w * 0.2, base - h * 0.5, cx + w * 0.2, base);
                p.paint(cap, (u, v) => v <= capY && ((u - cx) / (w / 2)) ** 2 + ((v - capY) / (h * 0.55)) ** 2 <= 1);
                p.disc('w', cx - w * 0.2, base - h * 0.72, w * 0.09, cap);
                p.disc('w', cx + w * 0.2, base - h * 0.64, w * 0.08, cap);
                p.disc('w', cx + w * 0.02, base - h * 0.9, w * 0.07, cap);
            };
            m(0.5, 0.87, 0.74, 0.72, 'r');
            if (scene) { m(0.14, 0.89, 0.26, 0.32, 'b'); m(0.86, 0.89, 0.28, 0.38, 'b'); p.scatter('y', 4, seed + 1, '.,'); }
            return { r: '#e8453c', w: '#fff1dc', b: '#5ad1e6', y: '#e9ff70' };
        },
    },
    kite: {
        vi: 'Cánh diều', en: 'Kite', vi2: 'Thả diều', en2: 'Kite flying',
        draw(p, d, scene, seed) {
            sky(p, d, seed);
            if (scene) { p.oval('c', 0.2, 0.75, 0.22, 0.07); p.oval('c', 0.78, 0.62, 0.2, 0.06); p.wave('_', 0.86, 1, 0.03, 1.5); }
            p.poly('r', [0.5, 0.08, 0.76, 0.38, 0.5, 0.72, 0.24, 0.38]);
            p.poly('y', [0.5, 0.08, 0.76, 0.38, 0.5, 0.38]);
            p.poly('y', [0.5, 0.38, 0.24, 0.38, 0.5, 0.72]);
            if (p.N >= 20) { p.line('k', 0.5, 0.08, 0.5, 0.72, 0); p.line('k', 0.24, 0.38, 0.76, 0.38, 0); }
            p.path('k', [0.5, 0.72, 0.44, 0.8, 0.52, 0.88, 0.46, 0.97], 0);
            p.poly('b', [0.42, 0.78, 0.5, 0.8, 0.42, 0.84]); p.poly('b', [0.56, 0.86, 0.48, 0.88, 0.56, 0.92]);
            return { r: '#ff5a5f', y: '#ffd23f', k: '#c9b49a', b: '#5ab0ff', c: '#3a4aa0' };
        },
    },
    apple: {
        vi: 'Quả táo', en: 'Apple', vi2: 'Giỏ táo', en2: 'Apple basket',
        draw(p, d, scene, seed) {
            sky(p, d, seed);
            const apple = (cx: number, cy: number, s: number) => {
                p.disc('r', cx - s * 0.32, cy, s); p.disc('r', cx + s * 0.32, cy, s);
                p.oval('p', cx - s * 0.55, cy - s * 0.35, s * 0.18, s * 0.28, 0.4);
                p.line('d', cx, cy - s * 0.85, cx + s * 0.1, cy - s * 1.3, s * 0.14);
                p.oval('g', cx + s * 0.42, cy - s * 1.15, s * 0.32, s * 0.14, -0.5);
            };
            if (!scene) apple(0.5, 0.56, 0.3);
            else {
                apple(0.33, 0.45, 0.16); apple(0.67, 0.45, 0.16); apple(0.5, 0.36, 0.16);
                p.poly('d', [0.12, 0.55, 0.88, 0.55, 0.78, 0.92, 0.22, 0.92]);
                p.paint('e', (u, v) => (Math.floor(u * p.N) + Math.floor(v * p.N)) % 2 === 0, 'd');
                p.rect('e', 0.1, 0.53, 0.9, 0.59);
            }
            return { r: '#e8453c', p: '#ff8a80', d: '#8a5a40', g: '#4caf50', e: '#b58b6a' };
        },
    },
    candle: {
        vi: 'Ngọn nến', en: 'Candle', vi2: 'Ba ngọn nến', en2: 'Three candles',
        draw(p, d, scene, seed) {
            sky(p, d, seed);
            const c = (cx: number, top: number, s: number) => {
                p.disc('h', cx, top - s * 0.2, s * 0.24);
                p.oval('o', cx, top - s * 0.17, s * 0.07, s * 0.14);
                p.oval('y', cx, top - s * 0.13, s * 0.04, s * 0.08);
                p.rect('c', cx - s * 0.1, top, cx + s * 0.1, 0.86);
                p.oval('c', cx - s * 0.08, top + s * 0.04, s * 0.03, s * 0.07);
            };
            if (!scene) c(0.5, 0.42, 1);
            else { c(0.25, 0.52, 0.75); c(0.5, 0.36, 0.85); c(0.75, 0.58, 0.7); }
            p.oval('g', 0.5, 0.88, scene ? 0.44 : 0.22, 0.05);
            return { o: '#ff9f43', y: '#fff1a8', c: '#f5e6d0', g: '#ffc94a', h: '#33408f' };
        },
    },
    goldfish: {
        vi: 'Cá vàng', en: 'Goldfish', vi2: 'Bể cá', en2: 'Fish bowl',
        draw(p, d, scene, seed) {
            let s = 1, ox = 0, oy = 0;
            if (scene) {
                sky(p, d, seed);
                p.disc('~', 0.5, 0.55, 0.42);
                p.rect('.', 0, 0, 1, 0.24, '~');
                p.rect('n', 0.08, 0.86, 0.92, 1, '~');
                strand(p, 'g', 0.25, 0.62, 0.9, 0.03, 20, 0.02); strand(p, 'g', 0.72, 0.68, 0.9, 0.03, 18, 0.02, 1);
                s = 0.7; ox = 0.15; oy = 0.17;
            } else {
                p.rect('~', 0, 0, 1, 1);
            }
            const X = (x: number) => ox + x * s, Y = (y: number) => oy + y * s;
            p.poly('t', [X(0.66), Y(0.5), X(0.92), Y(0.28), X(0.84), Y(0.5), X(0.92), Y(0.72)]);
            p.poly('t', [X(0.36), Y(0.36), X(0.5), Y(0.2), X(0.58), Y(0.36)]);
            p.oval('o', X(0.44), Y(0.5), 0.28 * s, 0.18 * s);
            p.oval('y', X(0.42), Y(0.58), 0.17 * s, 0.07 * s);
            p.disc('k', X(0.26), Y(0.46), 0.04 * s);
            p.ring('b', X(0.18), Y(0.24), 0.025 * s, 0.05 * s, '~'); p.ring('b', X(0.1), Y(0.12), 0.02 * s, 0.04 * s, '~');
            return { o: '#ff8c2e', t: '#ffb35c', y: '#ffd28a', k: '#1a1030', b: '#bfe9ff', g: '#3fae6a', n: '#e6c37a' };
        },
    },
    lotus: {
        vi: 'Hoa sen', en: 'Lotus', vi2: 'Đầm sen', en2: 'Lotus pond',
        draw(p, d, scene, seed) {
            sky(p, d, seed);
            water(p, 0.7, d);
            p.oval('g', 0.22, 0.8, 0.2, 0.06); p.oval('g', 0.8, 0.86, 0.17, 0.05);
            const lotus = (cx: number, cy: number, s: number) => {
                for (const a of [-1.1, -0.55, 0, 0.55, 1.1]) p.oval('p', cx + Math.sin(a) * 0.15 * s, cy - Math.cos(a) * 0.15 * s, 0.075 * s, 0.19 * s, a);
                for (const a of [-0.45, 0, 0.45]) p.oval('q', cx + Math.sin(a) * 0.08 * s, cy - Math.cos(a) * 0.08 * s, 0.045 * s, 0.11 * s, a);
                p.disc('y', cx, cy + 0.02 * s, 0.045 * s);
            };
            lotus(0.5, 0.62, 1.1);
            if (scene) { lotus(0.18, 0.7, 0.55); lotus(0.84, 0.74, 0.5); p.oval('g', 0.5, 0.92, 0.25, 0.05); }
            return { p: '#ff7aa8', q: '#ffc2d8', y: '#ffd23f', g: '#3fae6a' };
        },
    },
    pine: {
        vi: 'Cây thông', en: 'Pine tree', vi2: 'Đêm tuyết', en2: 'Snowy night',
        draw(p, d, scene, seed) {
            sky(p, d, seed);
            p.rect(scene ? 'w' : '_', 0, 0.88, 1, 1);
            p.rect('d', 0.45, 0.78, 0.55, 0.9);
            p.poly('g', [0.5, 0.1, 0.72, 0.42, 0.28, 0.42]);
            p.poly('g', [0.5, 0.25, 0.8, 0.62, 0.2, 0.62]);
            p.poly('g', [0.5, 0.42, 0.88, 0.82, 0.12, 0.82]);
            p.paint('h', u => u > 0.5, 'g');
            p.star('y', 0.5, 0.11, 0.08, 0.035);
            if (scene) {
                p.line('w', 0.3, 0.42, 0.7, 0.42, 0.03); p.line('w', 0.22, 0.62, 0.78, 0.62, 0.03); p.line('w', 0.14, 0.82, 0.86, 0.82, 0.03);
                for (const [x, y, c] of [[0.42, 0.34, 'r'], [0.58, 0.52, 'b'], [0.38, 0.56, 'y'], [0.62, 0.72, 'r'], [0.32, 0.75, 'b']] as Array<[number, number, string]>) p.disc(c, x, y, 0.035);
                p.scatter('w', Math.round(p.N * 0.8), seed + 3, '.,');
            }
            return { g: '#2e8b57', h: '#226b45', d: '#6d4c41', y: '#ffd23f', w: '#eaf4ff', r: '#ff5a5f', b: '#5ab0ff' };
        },
    },
    ladybug: {
        vi: 'Bọ rùa', en: 'Ladybug', vi2: 'Bọ rùa trên lá', en2: 'Ladybug on a leaf',
        draw(p, d, scene, seed) {
            sky(p, d, seed);
            if (scene) {
                p.oval('g', 0.5, 0.6, 0.48, 0.3, -0.35);
                p.line('h', 0.12, 0.75, 0.9, 0.45, 0.025);
                p.disc('b', 0.18, 0.5, 0.04); p.disc('b', 0.82, 0.78, 0.035);
            }
            p.line('k', 0.45, 0.24, 0.36, 0.1, 0); p.line('k', 0.55, 0.24, 0.64, 0.1, 0);
            p.oval('k', 0.5, 0.28, 0.15, 0.1);
            p.oval('r', 0.5, 0.57, 0.28, 0.3);
            p.line('k', 0.5, 0.3, 0.5, 0.86, 0.025);
            for (const [x, y, r] of [[0.38, 0.47, 0.06], [0.62, 0.47, 0.06], [0.36, 0.67, 0.055], [0.64, 0.67, 0.055], [0.5, 0.78, 0.04]]) p.disc('k', x, y, r, 'r');
            p.disc('w', 0.44, 0.26, 0.025, 'k'); p.disc('w', 0.56, 0.26, 0.025, 'k');
            return { r: '#e8453c', k: '#1f1a2e', w: '#ffffff', g: '#4caf50', h: '#2e7d32', b: '#bfe9ff' };
        },
    },
    rabbit: {
        vi: 'Thỏ ngọc', en: 'Moon rabbit', vi2: 'Cung trăng', en2: 'Moon palace',
        draw(p, d, scene, seed) {
            sky(p, d, seed, 1);
            p.disc('m', 0.5, 0.5, 0.4);
            p.disc('n', 0.7, 0.32, 0.05, 'm'); p.disc('n', 0.3, 0.7, 0.04, 'm'); p.disc('n', 0.74, 0.66, 0.06, 'm');
            p.oval('r', 0.56, 0.62, 0.14, 0.1);
            p.disc('r', 0.42, 0.52, 0.075);
            p.oval('r', 0.39, 0.38, 0.03, 0.09, -0.25); p.oval('r', 0.45, 0.37, 0.03, 0.09, 0.15);
            p.disc('r', 0.7, 0.66, 0.035);
            if (scene) { p.oval('c', 0.2, 0.86, 0.22, 0.07); p.oval('c', 0.72, 0.9, 0.28, 0.06); p.oval('c', 0.9, 0.2, 0.12, 0.04); }
            return { m: '#fff3b0', n: '#f0d77a', r: '#a9b6e6', c: '#4a58b0' };
        },
    },
    mooncake: {
        vi: 'Bánh trung thu', en: 'Mooncake', vi2: 'Đêm trung thu', en2: 'Mid-autumn night',
        draw(p, d, scene, seed) {
            sky(p, d, seed);
            const cy = scene ? 0.6 : 0.52, s = scene ? 0.8 : 1;
            if (scene) { p.oval('w', 0.5, 0.86, 0.44, 0.08); p.disc('m', 0.82, 0.16, 0.1); }
            for (let k = 0; k < 12; k++) {
                const a = (k * PI) / 6;
                p.disc('b', 0.5 + Math.cos(a) * 0.33 * s, cy + Math.sin(a) * 0.33 * s, 0.085 * s);
            }
            p.disc('b', 0.5, cy, 0.36 * s);
            p.ring('c', 0.5, cy, 0.22 * s, 0.27 * s);
            p.star('c', 0.5, cy, 0.13 * s, 0.06 * s, 8);
            return { b: '#d9902f', c: '#a8611a', w: '#e8e3d9', m: '#fff3b0' };
        },
    },
    lantern: {
        vi: 'Đèn ông sao', en: 'Star lantern', vi2: 'Rước đèn', en2: 'Lantern parade',
        draw(p, d, scene, seed) {
            sky(p, d, seed);
            const l = (cx: number, cy: number, s: number, outer: string) => {
                p.line('d', cx, cy + 0.2 * s, cx, cy + 0.56 * s, 0.035 * s);
                p.star(outer, cx, cy, 0.38 * s, 0.16 * s);
                p.star('y', cx, cy + 0.02 * s, 0.2 * s, 0.085 * s);
            };
            l(0.5, scene ? 0.36 : 0.42, scene ? 0.85 : 1, 'r');
            if (scene) { l(0.17, 0.66, 0.42, 'b'); l(0.83, 0.68, 0.42, 'g'); }
            return { r: '#ff4f4f', y: '#ffd23f', d: '#a8805a', b: '#5ab0ff', g: '#6fcf97' };
        },
    },
    bell: {
        vi: 'Chuông vàng', en: 'Golden bell', vi2: 'Đôi chuông', en2: 'Twin bells',
        draw(p, d, scene, seed) {
            sky(p, d, seed);
            const b = (cx: number, top: number, s: number) => {
                p.disc('y', cx, top + 0.1 * s, 0.14 * s);
                p.paint('y', (u, v) => v > top + 0.1 * s && v < top + 0.48 * s && Math.abs(u - cx) < 0.13 * s + (v - top - 0.1 * s) * 0.42);
                p.rect('o', cx - 0.3 * s, top + 0.46 * s, cx + 0.3 * s, top + 0.52 * s);
                p.disc('o', cx, top + 0.57 * s, 0.05 * s);
                p.line('w', cx - 0.07 * s, top + 0.12 * s, cx - 0.12 * s, top + 0.4 * s, 0.03 * s);
            };
            if (!scene) { b(0.5, 0.2, 1); p.poly('r', [0.5, 0.2, 0.36, 0.12, 0.36, 0.26]); p.poly('r', [0.5, 0.2, 0.64, 0.12, 0.64, 0.26]); }
            else {
                b(0.33, 0.3, 0.75); b(0.67, 0.3, 0.75);
                p.poly('r', [0.5, 0.22, 0.38, 0.14, 0.38, 0.28]); p.poly('r', [0.5, 0.22, 0.62, 0.14, 0.62, 0.28]);
                p.oval('g', 0.42, 0.18, 0.08, 0.035, 0.4); p.oval('g', 0.58, 0.18, 0.08, 0.035, -0.4);
            }
            return { y: '#ffd23f', o: '#e0a020', w: '#fff6c9', r: '#e8453c', g: '#3fae6a' };
        },
    },
    firefly: {
        vi: 'Đom đóm', en: 'Firefly', vi2: 'Đàn đom đóm', en2: 'Firefly swarm',
        draw(p, d, scene, seed) {
            sky(p, d, seed);
            if (scene) {
                const r = rng(seed + 7);
                for (let k = 0; k < 7; k++) { const x = 0.1 + r() * 0.8, y = 0.62 + r() * 0.3; p.disc('h', x, y, 0.045); p.disc('y', x, y, 0.02); }
                p.wave('_', 0.92, 1, 0.02, 3);
            }
            p.oval('h', 0.66, 0.5, 0.25, 0.2, 0.35);
            p.oval('y', 0.66, 0.5, 0.16, 0.12, 0.35);
            p.oval('b', 0.46, 0.43, 0.11, 0.08, 0.2);
            p.disc('k', 0.32, 0.38, 0.075);
            p.oval('w', 0.48, 0.28, 0.16, 0.07, -0.5); p.oval('w', 0.56, 0.31, 0.15, 0.06, -0.2);
            p.line('k', 0.28, 0.33, 0.18, 0.16, 0); p.line('k', 0.3, 0.32, 0.26, 0.13, 0);
            p.line('k', 0.42, 0.5, 0.38, 0.62, 0); p.line('k', 0.5, 0.5, 0.5, 0.63, 0);
            return { k: '#3b2b4a', b: '#7a5a48', y: '#ffe14d', h: '#b8e86a', w: '#cfe8ff' };
        },
    },
    frog: {
        vi: 'Chú ếch', en: 'Frog', vi2: 'Ếch trên lá sen', en2: 'Frog on a lily pad',
        draw(p, d, scene, seed) {
            sky(p, d, seed);
            water(p, 0.76, d);
            p.oval('l', 0.5, 0.84, 0.38, 0.08);
            p.disc('g', 0.33, 0.43, 0.1); p.disc('g', 0.67, 0.43, 0.1);
            p.oval('g', 0.5, 0.62, 0.3, 0.2);
            p.oval('y', 0.5, 0.7, 0.18, 0.1);
            p.disc('w', 0.33, 0.43, 0.065); p.disc('w', 0.67, 0.43, 0.065);
            p.disc('k', 0.34, 0.44, 0.035); p.disc('k', 0.66, 0.44, 0.035);
            p.paint('k', (u, v) => Math.abs(u - 0.5) < 0.17 && Math.abs(v - (0.58 + (u - 0.5) * (u - 0.5) * 1.3)) < 0.016);
            p.disc('p', 0.3, 0.6, 0.035); p.disc('p', 0.7, 0.6, 0.035);
            if (scene) { flower(p, 0.82, 0.8, 0.035, 'p', 'y'); p.oval('l', 0.14, 0.92, 0.12, 0.04); p.line('q', 0.15, 0.2, 0.3, 0.16, 0.03); p.oval('c', 0.2, 0.15, 0.05, 0.02, 0.5); }
            return { g: '#4caf50', y: '#c5e1a5', w: '#ffffff', k: '#1a1030', l: '#2e7d32', p: '#ff9fb5', q: '#5ad1e6', c: '#bff4ff' };
        },
    },
    sailboat: {
        vi: 'Thuyền buồm', en: 'Sailboat', vi2: 'Thuyền dưới trăng', en2: 'Boat under the moon',
        draw(p, d, scene, seed) {
            sky(p, d, seed);
            if (scene) p.disc('m', 0.2, 0.2, 0.1);
            water(p, 0.72, d);
            if (scene) { p.rect('m', 0.16, 0.8, 0.24, 0.83, '~^'); p.rect('m', 0.14, 0.88, 0.26, 0.9, '~^'); }
            p.poly('d', [0.2, 0.66, 0.8, 0.66, 0.7, 0.77, 0.3, 0.77]);
            p.line('n', 0.5, 0.16, 0.5, 0.66, 0.03);
            p.poly('w', [0.53, 0.18, 0.53, 0.62, 0.8, 0.62]);
            p.poly('v', [0.47, 0.27, 0.47, 0.62, 0.26, 0.62]);
            p.poly('r', [0.5, 0.12, 0.62, 0.15, 0.5, 0.18]);
            return { d: '#8a5a40', n: '#5d4037', w: '#f5f0e6', v: '#ffd28a', r: '#ff5a5f', m: '#fff3b0' };
        },
    },
    mountains: {
        vi: 'Núi trăng', en: 'Moon mountains', vi2: 'Hồ trên núi', en2: 'Mountain lake',
        draw(p, d, scene, seed) {
            sky(p, d, seed);
            p.disc('m', 0.74, 0.2, 0.1);
            const base = scene ? 0.68 : 0.76;
            p.poly('a', [0, base, 0.3, 0.3, 0.64, base]);
            p.poly('b', [0.36, base, 0.68, 0.24, 1, base]);
            p.poly('w', [0.3, 0.3, 0.23, 0.4, 0.28, 0.38, 0.32, 0.42, 0.37, 0.39]);
            p.poly('w', [0.68, 0.24, 0.6, 0.35, 0.66, 0.33, 0.7, 0.37, 0.76, 0.34]);
            if (!scene) p.rect('_', 0, base, 1, 1);
            else {
                water(p, base, d);
                p.oval('m', 0.74, base + 0.12, 0.08, 0.025);
                for (const x of [0.06, 0.16, 0.86, 0.95]) pine(p, x, base + 0.02, 0.16, 'g', 'g');
            }
            return { a: '#3b4a8c', b: '#5263b0', w: '#eaf4ff', m: '#fff3b0', g: '#226b45' };
        },
    },
    butterfly: {
        vi: 'Con bướm', en: 'Butterfly', vi2: 'Bướm và hoa', en2: 'Butterfly and flowers',
        draw(p, d, scene, seed) {
            sky(p, d, seed);
            const cy = scene ? 0.42 : 0.5;
            p.oval('p', 0.32, cy - 0.12, 0.2, 0.15, -0.5); p.oval('p', 0.68, cy - 0.12, 0.2, 0.15, 0.5);
            p.oval('q', 0.36, cy + 0.14, 0.13, 0.11, 0.4); p.oval('q', 0.64, cy + 0.14, 0.13, 0.11, -0.4);
            p.disc('y', 0.27, cy - 0.16, 0.05, 'p'); p.disc('y', 0.73, cy - 0.16, 0.05, 'p');
            p.line('k', 0.5, cy - 0.2, 0.5, cy + 0.25, 0.06);
            p.line('k', 0.5, cy - 0.2, 0.42, cy - 0.36, 0); p.line('k', 0.5, cy - 0.2, 0.58, cy - 0.36, 0);
            if (scene) {
                p.line('g', 0.15, 0.82, 0.15, 1, 0.03); p.line('g', 0.85, 0.85, 0.85, 1, 0.03); p.line('g', 0.5, 0.86, 0.5, 1, 0.03);
                flower(p, 0.15, 0.8, 0.05, 'r', 'y'); flower(p, 0.85, 0.83, 0.05, 'r', 'y'); flower(p, 0.5, 0.86, 0.04, 'q', 'y');
            }
            return { p: '#7c5cff', q: '#b39dff', y: '#ffd23f', k: '#f0e6ff', r: '#ff7aa8', g: '#3fae6a' };
        },
    },
    snowman: {
        vi: 'Người tuyết', en: 'Snowman', vi2: 'Đêm đông', en2: 'Winter night',
        draw(p, d, scene, seed) {
            sky(p, d, seed);
            p.rect('i', 0, 0.86, 1, 1);
            if (scene) { pine(p, 0.12, 0.88, 0.4, 'g', 'd'); pine(p, 0.88, 0.88, 0.34, 'g', 'd'); p.scatter('w', Math.round(p.N * 0.9), seed + 5, '.,'); }
            p.line('d', 0.36, 0.46, 0.18, 0.36, 0.025); p.line('d', 0.64, 0.46, 0.82, 0.34, 0.025);
            p.disc('w', 0.5, 0.72, 0.2); p.disc('w', 0.5, 0.46, 0.15); p.disc('w', 0.5, 0.26, 0.11);
            p.rect('k', 0.4, 0.08, 0.6, 0.18); p.rect('k', 0.35, 0.17, 0.65, 0.2);
            p.disc('k', 0.46, 0.25, 0.02); p.disc('k', 0.54, 0.25, 0.02);
            p.poly('o', [0.5, 0.27, 0.5, 0.31, 0.62, 0.3]);
            p.rect('r', 0.38, 0.35, 0.62, 0.39); p.rect('r', 0.53, 0.35, 0.58, 0.48);
            p.disc('k', 0.5, 0.45, 0.02); p.disc('k', 0.5, 0.53, 0.02);
            return { w: '#f5f9ff', i: '#c4d8f2', k: '#2b2b3a', o: '#ff9f43', r: '#e8453c', d: '#6d4c41', g: '#2e8b57' };
        },
    },
    umbrella: {
        vi: 'Chiếc ô', en: 'Umbrella', vi2: 'Mưa đêm', en2: 'Rainy night',
        draw(p, d, scene, seed) {
            sky(p, d, seed);
            if (scene) {
                p.paint('b', (u, v) => (Math.floor(u * p.N) * 3 + Math.floor(v * p.N)) % 7 === 0 && Math.floor(u * p.N) % 2 === 0, SKY);
                p.oval('~', 0.5, 0.92, 0.36, 0.05);
            }
            p.paint('r', (u, v) => v <= 0.45 && ((u - 0.5) / 0.4) ** 2 + ((v - 0.45) / 0.3) ** 2 <= 1);
            p.paint('y', u => Math.floor((u - 0.1) / 0.2) % 2 === 1, 'r');
            p.line('k', 0.5, 0.12, 0.5, 0.84, 0.03);
            p.paint('k', (u, v) => v > 0.84 && Math.abs(Math.sqrt((u - 0.44) ** 2 + (v - 0.84) ** 2) - 0.055) < 0.018);
            return { r: '#ff5a5f', y: '#ffd23f', k: '#c9b49a', b: '#6fa8ff' };
        },
    },
    owl: {
        vi: 'Cú mèo', en: 'Owl', vi2: 'Cú trên cành', en2: 'Owl on a branch',
        draw(p, d, scene, seed) {
            sky(p, d, seed);
            if (scene) p.disc('m', 0.84, 0.16, 0.1);
            p.line('d', 0, 0.87, 1, 0.81, 0.07);
            if (scene) { p.oval('g', 0.12, 0.8, 0.07, 0.03, -0.4); p.oval('g', 0.86, 0.77, 0.07, 0.03, 0.4); p.oval('g', 0.94, 0.86, 0.06, 0.03, -0.3); }
            p.poly('b', [0.27, 0.34, 0.3, 0.14, 0.43, 0.3]); p.poly('b', [0.73, 0.34, 0.7, 0.14, 0.57, 0.3]);
            p.oval('b', 0.5, 0.56, 0.27, 0.32);
            p.oval('c', 0.5, 0.67, 0.17, 0.19);
            p.disc('w', 0.39, 0.44, 0.1); p.disc('w', 0.61, 0.44, 0.1);
            p.disc('y', 0.39, 0.44, 0.06); p.disc('y', 0.61, 0.44, 0.06);
            p.disc('k', 0.39, 0.44, 0.03); p.disc('k', 0.61, 0.44, 0.03);
            p.poly('o', [0.46, 0.52, 0.54, 0.52, 0.5, 0.6]);
            p.rect('o', 0.4, 0.84, 0.45, 0.87); p.rect('o', 0.55, 0.84, 0.6, 0.87);
            return { b: '#8d6e63', c: '#d7b899', w: '#fff6e0', y: '#ffd23f', k: '#1a1030', o: '#ff9f43', d: '#5d4037', m: '#fff3b0', g: '#3fae6a' };
        },
    },
    penguin: {
        vi: 'Chim cánh cụt', en: 'Penguin', vi2: 'Xứ băng', en2: 'Ice land',
        draw(p, d, scene, seed) {
            sky(p, d, seed);
            if (scene) { p.poly('j', [0, 0.86, 0.12, 0.5, 0.28, 0.86]); p.poly('i', [0.7, 0.86, 0.86, 0.42, 1, 0.6, 1, 0.86]); p.scatter('w', Math.round(p.N * 0.6), seed + 2, '.,'); }
            p.rect('i', 0, 0.86, 1, 1);
            const pg = (cx: number, cy: number, s: number) => {
                p.oval('k', cx - 0.24 * s, cy + 0.03 * s, 0.06 * s, 0.16 * s, 0.3); p.oval('k', cx + 0.24 * s, cy + 0.03 * s, 0.06 * s, 0.16 * s, -0.3);
                p.oval('k', cx, cy, 0.25 * s, 0.33 * s);
                p.oval('w', cx, cy + 0.06 * s, 0.17 * s, 0.25 * s);
                p.disc('w', cx - 0.08 * s, cy - 0.17 * s, 0.05 * s); p.disc('w', cx + 0.08 * s, cy - 0.17 * s, 0.05 * s);
                p.disc('k', cx - 0.08 * s, cy - 0.17 * s, 0.025 * s); p.disc('k', cx + 0.08 * s, cy - 0.17 * s, 0.025 * s);
                p.poly('o', [cx - 0.05 * s, cy - 0.1 * s, cx + 0.05 * s, cy - 0.1 * s, cx, cy - 0.03 * s]);
                p.oval('o', cx - 0.09 * s, cy + 0.33 * s, 0.07 * s, 0.03 * s); p.oval('o', cx + 0.09 * s, cy + 0.33 * s, 0.07 * s, 0.03 * s);
            };
            pg(scene ? 0.42 : 0.5, 0.54, 1);
            if (scene) pg(0.7, 0.72, 0.42);
            return { k: '#33334a', w: '#f5f5f5', o: '#ff9f43', i: '#cfe8ff', j: '#9fc8f0' };
        },
    },
    whale: {
        vi: 'Cá voi', en: 'Whale', vi2: 'Cá voi và trăng', en2: 'Whale and moon',
        draw(p, d, scene, seed) {
            sky(p, d, seed);
            if (scene) p.disc('m', 0.82, 0.18, 0.1);
            water(p, 0.62, d);
            p.poly('b', [0.72, 0.56, 0.95, 0.38, 0.9, 0.54, 0.98, 0.62]);
            p.oval('b', 0.45, 0.6, 0.32, 0.16);
            p.oval('w', 0.45, 0.68, 0.24, 0.07);
            p.disc('k', 0.27, 0.56, 0.025);
            p.line('c', 0.3, 0.44, 0.25, 0.24, 0); p.line('c', 0.3, 0.44, 0.36, 0.25, 0); p.line('c', 0.3, 0.44, 0.3, 0.2, 0);
            return { b: '#3f6fd8', w: '#cfe3ff', k: '#0f1530', c: '#9fe8ff', m: '#fff3b0' };
        },
    },
    balloon: {
        vi: 'Khinh khí cầu', en: 'Hot-air balloon', vi2: 'Bay trên mây', en2: 'Above the clouds',
        draw(p, d, scene, seed) {
            sky(p, d, seed);
            const b = (cx: number, cy: number, s: number, main: string) => {
                p.oval(main, cx, cy, 0.3 * s, 0.3 * s);
                p.poly(main, [cx - 0.26 * s, cy + 0.08 * s, cx + 0.26 * s, cy + 0.08 * s, cx + 0.08 * s, cy + 0.3 * s, cx - 0.08 * s, cy + 0.3 * s]);
                p.paint('y', u => Math.floor((u - cx + 0.3 * s) / (0.12 * s)) % 2 === 1, main);
                p.line('k', cx - 0.08 * s, cy + 0.3 * s, cx - 0.06 * s, cy + 0.4 * s, 0); p.line('k', cx + 0.08 * s, cy + 0.3 * s, cx + 0.06 * s, cy + 0.4 * s, 0);
                p.rect('d', cx - 0.08 * s, cy + 0.4 * s, cx + 0.08 * s, cy + 0.5 * s);
            };
            if (scene) { p.oval('c', 0.2, 0.84, 0.25, 0.08); p.oval('c', 0.7, 0.9, 0.32, 0.08); p.oval('c', 0.85, 0.78, 0.15, 0.05); }
            b(scene ? 0.42 : 0.5, 0.36, scene ? 0.9 : 1, 'r');
            if (scene) b(0.82, 0.24, 0.35, 'b');
            return { r: '#ff5a5f', y: '#ffd23f', k: '#c9b49a', d: '#8a5a40', c: '#3a4aa0', b: '#5ab0ff' };
        },
    },
    rocket: {
        vi: 'Tên lửa', en: 'Rocket', vi2: 'Bay vào vũ trụ', en2: 'Into space',
        draw(p, d, scene, seed) {
            sky(p, d, seed, 1);
            if (scene) { p.disc('q', 0.18, 0.22, 0.08); p.oval('a', 0.18, 0.22, 0.15, 0.03, -0.3, SKY); p.disc('m', 0.86, 0.8, 0.12); }
            p.poly('o', [0.42, 0.74, 0.58, 0.74, 0.5, 0.98]);
            p.poly('y', [0.46, 0.74, 0.54, 0.74, 0.5, 0.9]);
            p.poly('r', [0.39, 0.56, 0.26, 0.8, 0.41, 0.73]); p.poly('r', [0.61, 0.56, 0.74, 0.8, 0.59, 0.73]);
            p.oval('w', 0.5, 0.45, 0.13, 0.31);
            p.paint('r', (u, v) => v < 0.25, 'w');
            p.ring('g', 0.5, 0.42, 0.06, 0.09, 'w');
            p.disc('b', 0.5, 0.42, 0.06);
            return { w: '#eef2ff', r: '#ff5a5f', b: '#5ab0ff', g: '#9aa4c0', o: '#ff9f43', y: '#ffe14d', q: '#e0a85a', a: '#d9c27a', m: '#c9d1e8' };
        },
    },
    panda: {
        vi: 'Gấu trúc', en: 'Panda', vi2: 'Gấu trúc và tre', en2: 'Panda and bamboo',
        draw(p, d, scene, seed) {
            sky(p, d, seed);
            if (scene) {
                for (const x of [0.08, 0.92]) { p.line('g', x, 0, x, 1, 0.06); for (let y = 0.15; y < 1; y += 0.22) p.rect('h', x - 0.04, y, x + 0.04, y + 0.02); }
                p.oval('h', 0.16, 0.3, 0.08, 0.03, 0.5); p.oval('h', 0.84, 0.55, 0.08, 0.03, -0.5);
            }
            p.disc('k', 0.29, 0.28, 0.1); p.disc('k', 0.71, 0.28, 0.1);
            p.oval('w', 0.5, 0.53, 0.32, 0.28);
            p.oval('k', 0.38, 0.5, 0.08, 0.1, 0.5); p.oval('k', 0.62, 0.5, 0.08, 0.1, -0.5);
            p.disc('w', 0.39, 0.48, 0.025); p.disc('w', 0.61, 0.48, 0.025);
            p.oval('k', 0.5, 0.62, 0.05, 0.03);
            p.paint('k', (u, v) => Math.abs(u - 0.5) < 0.07 && Math.abs(v - (0.69 - Math.abs(u - 0.5) * 0.5)) < 0.014);
            p.disc('p', 0.3, 0.62, 0.04); p.disc('p', 0.7, 0.62, 0.04);
            return { k: '#2b2b3a', w: '#f5f5f5', p: '#ffb3c7', g: '#6fcf97', h: '#3fae6a' };
        },
    },
    campfire: {
        vi: 'Lửa trại', en: 'Campfire', vi2: 'Cắm trại', en2: 'Camping',
        draw(p, d, scene, seed) {
            sky(p, d, seed);
            p.rect('_', 0, 0.82, 1, 1);
            const x = scene ? 0.64 : 0.5, s = scene ? 0.8 : 1;
            if (scene) {
                p.poly('t', [0.02, 0.84, 0.21, 0.48, 0.4, 0.84]); p.poly('n', [0.21, 0.84, 0.21, 0.6, 0.28, 0.84]);
                pine(p, 0.94, 0.84, 0.4, '-', 'd');
            }
            p.line('d', x - 0.25 * s, 0.88, x + 0.25 * s, 0.76, 0.07 * s); p.line('d', x - 0.25 * s, 0.76, x + 0.25 * s, 0.88, 0.07 * s);
            p.poly('r', [x - 0.2 * s, 0.8, x, 0.8 - 0.55 * s, x + 0.2 * s, 0.8]);
            p.poly('o', [x - 0.14 * s, 0.8, x, 0.8 - 0.4 * s, x + 0.14 * s, 0.8]);
            p.poly('y', [x - 0.08 * s, 0.8, x, 0.8 - 0.25 * s, x + 0.08 * s, 0.8]);
            return { d: '#6d4c41', r: '#ff4f3a', o: '#ff9f43', y: '#ffe14d', t: '#4a7bd0', n: '#2c4f8f' };
        },
    },
    jellyfish: {
        vi: 'Con sứa', en: 'Jellyfish', vi2: 'Biển sâu', en2: 'Deep sea',
        draw(p, d, scene, seed) {
            if (scene) { p.rect(',', 0, 0.5, 1, 1); p.scatter('b', Math.round(p.N * 0.5), seed, '.,'); strand(p, 'g', 0.1, 0.7, 1, 0.03, 16, 0.025); strand(p, 'g', 0.9, 0.65, 1, 0.03, 14, 0.025, 2); }
            const j = (cx: number, cy: number, s: number, bell: string, tent: string) => {
                for (let k = 0; k < 5; k++) strand(p, tent, cx - 0.18 * s + k * 0.09 * s, cy, cy + 0.42 * s, 0.025 * s, 22 / s, 0.012 * s, k);
                p.paint(bell, (u, v) => v <= cy && ((u - cx) / (0.3 * s)) ** 2 + ((v - cy) / (0.28 * s)) ** 2 <= 1);
                p.paint(tent, (u, v) => v <= cy - 0.06 * s && ((u - cx) / (0.18 * s)) ** 2 + ((v - cy + 0.06 * s) / (0.16 * s)) ** 2 <= 1);
            };
            j(scene ? 0.42 : 0.5, scene ? 0.4 : 0.42, 1, 'p', 'q');
            if (scene) j(0.8, 0.28, 0.45, 'c', 'e');
            return { p: '#c77dff', q: '#e7c6ff', b: '#9fd8ff', g: '#2e8b57', c: '#5ad1e6', e: '#b9f1ff' };
        },
    },
    turtle: {
        vi: 'Rùa con', en: 'Little turtle', vi2: 'Rùa biển', en2: 'Sea turtle',
        draw(p, d, scene, seed) {
            if (scene) { p.rect('~', 0, 0, 1, 1); p.scatter('b', Math.round(p.N * 0.6), seed, '~'); p.rect('n', 0, 0.9, 1, 1); strand(p, '_', 0.08, 0.6, 0.9, 0.03, 14, 0.025); strand(p, '_', 0.92, 0.66, 0.9, 0.03, 12, 0.025, 1.5); }
            else { sky(p, d, seed); p.rect('_', 0, 0.84, 1, 1); }
            const fl = scene ? 0.12 : 0.07;
            p.oval('s', 0.3, 0.7, fl, fl * 0.6, scene ? 0.6 : 0); p.oval('s', 0.7, 0.7, fl, fl * 0.6, scene ? -0.6 : 0);
            p.oval('s', 0.3, 0.42, fl, fl * 0.6, scene ? -0.6 : 0); p.oval('s', 0.7, 0.42, fl, fl * 0.6, scene ? 0.6 : 0);
            p.disc('s', 0.86, 0.56, 0.08);
            p.disc('k', 0.89, 0.53, 0.018);
            p.oval('h', 0.5, 0.56, 0.31, 0.21);
            p.oval('g', 0.5, 0.56, 0.26, 0.17);
            p.paint('h', (u, v) => (Math.floor(u * 7) + Math.floor(v * 7)) % 2 === 0, 'g');
            return { g: '#4caf50', h: '#2e7d32', s: '#a5d6a7', k: '#1a1030', b: '#bfe9ff', n: '#e6c37a' };
        },
    },
    saturn: {
        vi: 'Sao Thổ', en: 'Saturn', vi2: 'Sao Thổ và các mặt trăng', en2: 'Saturn and its moons',
        draw(p, d, scene, seed) {
            sky(p, d, seed, 1);
            const tilt = -0.35, c = Math.cos(tilt), s = Math.sin(tilt);
            const ringAt = (u: number, v: number) => {
                const dx = u - 0.5, dy = v - 0.5, a = dx * c + dy * s, b = -dx * s + dy * c;
                const out = (a * a) / 0.2116 + (b * b) / 0.0121 <= 1, inn = (a * a) / 0.09 + (b * b) / 0.0036 <= 1;
                return { on: out && !inn, front: b > 0 };
            };
            p.paint('a', (u, v) => ringAt(u, v).on);
            p.disc('p', 0.5, 0.5, 0.24);
            p.paint('q', (u, v) => Math.floor((v - 0.26) * 14) % 2 === 0, 'p');
            p.paint('a', (u, v) => { const r = ringAt(u, v); return r.on && r.front; });
            if (scene) { p.disc('m', 0.16, 0.18, 0.06); p.disc('n', 0.84, 0.82, 0.05); p.disc('m', 0.86, 0.2, 0.035); }
            return { a: '#d9c27a', p: '#e0a85a', q: '#c4864a', m: '#cfd8ff', n: '#ffb199' };
        },
    },
    clouds: {
        vi: 'Trăng và mây', en: 'Moon and clouds', vi2: 'Đêm nhiều mây', en2: 'Cloudy night',
        draw(p, d, scene, seed) {
            sky(p, d, seed);
            p.disc('m', 0.6, 0.38, 0.25);
            p.disc('n', 0.52, 0.3, 0.05, 'm'); p.disc('n', 0.7, 0.45, 0.04, 'm');
            const cloud = (cx: number, cy: number, s: number, ch: string, sh: string) => {
                p.oval(ch, cx, cy, 0.22 * s, 0.08 * s); p.disc(ch, cx - 0.06 * s, cy - 0.05 * s, 0.08 * s); p.disc(ch, cx + 0.07 * s, cy - 0.06 * s, 0.1 * s);
                p.paint(sh, (u, v) => v > cy + 0.02 * s, ch);
            };
            cloud(0.36, 0.64, 1, 'c', 'e');
            cloud(0.72, 0.72, 0.9, 'c', 'e');
            if (scene) { cloud(0.16, 0.3, 0.6, 'f', 'g'); cloud(0.86, 0.14, 0.5, 'f', 'g'); cloud(0.3, 0.9, 0.8, 'f', 'g'); }
            return { m: '#fff3b0', n: '#f0d77a', c: '#d6dcff', e: '#a3aee6', f: '#7f8cd6', g: '#6170c0' };
        },
    },
    fox: {
        vi: 'Cáo nhỏ', en: 'Little fox', vi2: 'Cáo trong rừng', en2: 'Fox in the woods',
        draw(p, d, scene, seed) {
            sky(p, d, seed);
            if (scene) { p.rect('d', 0.02, 0, 0.12, 1); p.rect('d', 0.86, 0, 0.96, 1); p.rect('_', 0, 0.9, 1, 1); p.oval('g', 0.07, 0.2, 0.12, 0.06); p.oval('g', 0.91, 0.3, 0.12, 0.06); }
            p.poly('o', [0.2, 0.14, 0.24, 0.46, 0.42, 0.34]); p.poly('o', [0.8, 0.14, 0.76, 0.46, 0.58, 0.34]);
            p.poly('k', [0.23, 0.22, 0.26, 0.4, 0.36, 0.34]); p.poly('k', [0.77, 0.22, 0.74, 0.4, 0.64, 0.34]);
            p.oval('o', 0.5, 0.48, 0.32, 0.2);
            p.poly('o', [0.2, 0.5, 0.8, 0.5, 0.5, 0.86]);
            p.poly('w', [0.2, 0.54, 0.5, 0.6, 0.8, 0.54, 0.5, 0.86]);
            p.oval('k', 0.38, 0.46, 0.035, 0.05); p.oval('k', 0.62, 0.46, 0.035, 0.05);
            p.disc('k', 0.5, 0.82, 0.04);
            return { o: '#ff8c2e', w: '#fff4e0', k: '#2b1d3a', d: '#5d4037', g: '#2e7d4f' };
        },
    },
    gem: {
        vi: 'Viên ngọc', en: 'Gem', vi2: 'Kho báu', en2: 'Treasure',
        draw(p, d, scene, seed) {
            sky(p, d, seed);
            const s = scene ? 0.7 : 1, oy = scene ? -0.04 : 0;
            const X = (x: number) => 0.5 + (x - 0.5) * s, Y = (y: number) => 0.3 + (y - 0.3) * s + oy;
            if (scene) {
                p.rect('n', 0.18, 0.66, 0.82, 0.92); p.rect('y', 0.18, 0.72, 0.82, 0.75); p.rect('y', 0.47, 0.72, 0.53, 0.82);
                p.oval('y', 0.5, 0.64, 0.3, 0.05);
            }
            p.poly('b', [X(0.25), Y(0.35), X(0.35), Y(0.22), X(0.65), Y(0.22), X(0.75), Y(0.35)]);
            p.poly('c', [X(0.25), Y(0.35), X(0.75), Y(0.35), X(0.5), Y(0.82)]);
            p.poly('d', [X(0.5), Y(0.35), X(0.62), Y(0.35), X(0.5), Y(0.82)]);
            p.poly('e', [X(0.38), Y(0.35), X(0.5), Y(0.35), X(0.5), Y(0.82)]);
            p.poly('w', [X(0.4), Y(0.22), X(0.5), Y(0.35), X(0.6), Y(0.22)]);
            p.star('w', 0.84, 0.18, 0.06, 0.02, 4, 0); p.star('w', 0.16, 0.5, 0.045, 0.015, 4, 0);
            return { b: '#7fe0ff', c: '#3fb5e8', d: '#2a8bc4', e: '#5ccaf0', w: '#ffffff', n: '#8a5a40', y: '#ffd23f' };
        },
    },
    snail: {
        vi: 'Ốc sên', en: 'Snail', vi2: 'Ốc sên sau mưa', en2: 'Snail after rain',
        draw(p, d, scene, seed) {
            sky(p, d, seed);
            p.rect('_', 0, 0.84, 1, 1);
            if (scene) { p.oval('~', 0.25, 0.9, 0.18, 0.03); p.disc('b', 0.8, 0.3, 0.025); p.disc('b', 0.2, 0.25, 0.02); p.disc('b', 0.6, 0.15, 0.02); }
            p.poly('s', [0.1, 0.84, 0.88, 0.84, 0.86, 0.76, 0.3, 0.74, 0.2, 0.62, 0.1, 0.66]);
            p.line('s', 0.16, 0.64, 0.12, 0.44, 0.03); p.line('s', 0.22, 0.63, 0.24, 0.44, 0.03);
            p.disc('k', 0.12, 0.43, 0.03); p.disc('k', 0.24, 0.43, 0.03);
            p.paint('a', (u, v) => {
                const dx = u - 0.56, dy = v - 0.52, r = Math.sqrt(dx * dx + dy * dy);
                if (r > 0.25) return false;
                const ang = Math.atan2(dy, dx) / (2 * PI);
                return Math.floor(r * 18 - ang * 1.5 + 10) % 2 === 0;
            });
            p.paint('c', (u, v) => (u - 0.56) ** 2 + (v - 0.52) ** 2 <= 0.0625, SKY + 's');
            return { s: '#d7b899', a: '#c0504d', c: '#ff9f43', k: '#2b1d3a', b: '#bfe9ff' };
        },
    },
    bloom: {
        vi: 'Hoa quỳnh', en: 'Night bloom', vi2: 'Vườn đêm', en2: 'Night garden',
        draw(p, d, scene, seed) {
            sky(p, d, seed);
            const f = (cx: number, cy: number, s: number) => {
                p.path('g', [cx, 1, cx - 0.02, cy + 0.35 * s, cx + 0.05 * s, cy + 0.2 * s], 0.035 * s);
                p.oval('g', cx - 0.12 * s, cy + 0.42 * s, 0.12 * s, 0.04 * s, -0.5);
                for (let k = 0; k < 8; k++) { const a = (k * PI) / 4; p.oval('w', cx + Math.cos(a) * 0.16 * s, cy + Math.sin(a) * 0.16 * s, 0.07 * s, 0.17 * s, a + PI / 2); }
                for (let k = 0; k < 6; k++) { const a = (k * PI) / 3 + 0.3; p.oval('v', cx + Math.cos(a) * 0.08 * s, cy + Math.sin(a) * 0.08 * s, 0.04 * s, 0.09 * s, a + PI / 2); }
                p.disc('y', cx, cy, 0.045 * s);
            };
            f(scene ? 0.4 : 0.5, scene ? 0.38 : 0.42, 1);
            if (scene) { f(0.82, 0.62, 0.5); f(0.14, 0.7, 0.42); p.scatter('h', 6, seed + 9, '.,'); }
            return { w: '#fdfdfd', v: '#f3e7c9', y: '#ffd23f', g: '#3fae6a', h: '#e9ff70' };
        },
    },
    blossom: {
        vi: 'Cành đào', en: 'Peach blossom', vi2: 'Hoa đào nở', en2: 'Blossom night',
        draw(p, d, scene, seed) {
            sky(p, d, seed);
            p.path('d', [0, 0.86, 0.35, 0.62, 0.62, 0.46, 1, 0.2], 0.05);
            p.path('d', [0.35, 0.62, 0.42, 0.32], 0.03); p.path('d', [0.62, 0.46, 0.8, 0.6], 0.03);
            const spots = [[0.2, 0.7], [0.42, 0.3], [0.5, 0.5], [0.72, 0.36], [0.8, 0.6], [0.9, 0.22], [0.36, 0.45]];
            for (const [x, y] of spots) flower(p, x, y, 0.04, 'p', 'y');
            if (scene) { for (const [x, y] of [[0.12, 0.8], [0.6, 0.28], [0.95, 0.35], [0.28, 0.58]]) flower(p, x, y, 0.035, 'q', 'y'); p.scatter('q', Math.round(p.N * 0.5), seed + 4, '.,'); }
            return { d: '#6d4c41', p: '#ff9fc4', q: '#ffd0e2', y: '#ffd23f' };
        },
    },
    windmill: {
        vi: 'Cối xay gió', en: 'Windmill', vi2: 'Cánh đồng đêm', en2: 'Night fields',
        draw(p, d, scene, seed) {
            sky(p, d, seed);
            p.wave('_', 0.8, 1, 0.03, 1.2);
            if (scene) p.paint('-', (u, v) => v > 0.86 && Math.floor(v * p.N) % 2 === 0, '_');
            p.poly('w', [0.42, 0.38, 0.58, 0.38, 0.64, 0.86, 0.36, 0.86]);
            p.poly('r', [0.38, 0.39, 0.62, 0.39, 0.5, 0.28]);
            p.rect('d', 0.46, 0.74, 0.54, 0.86);
            p.disc('y', 0.5, 0.55, 0.03);
            for (let k = 0; k < 4; k++) { const a = PI / 4 + (k * PI) / 2; p.line('b', 0.5, 0.36, 0.5 + Math.cos(a) * 0.33, 0.36 + Math.sin(a) * 0.33, 0.07); }
            p.disc('k', 0.5, 0.36, 0.035);
            if (scene) { p.line('d', 0, 0.84, 0.3, 0.84, 0); p.line('d', 0.7, 0.84, 1, 0.84, 0); for (const x of [0.05, 0.15, 0.25, 0.75, 0.85, 0.95]) p.line('d', x, 0.8, x, 0.88, 0); }
            return { w: '#e9d8b4', r: '#c0504d', d: '#8a5a40', b: '#cfd8ff', k: '#3e2723', y: '#ffe14d' };
        },
    },
    lighthouse: {
        vi: 'Hải đăng', en: 'Lighthouse', vi2: 'Đêm bên biển', en2: 'Night by the sea',
        draw(p, d, scene, seed) {
            sky(p, d, seed);
            p.poly('l', [0.43, 0.23, 0, 0.08, 0, 0.34], SKY); p.poly('l', [0.57, 0.23, 1, 0.1, 1, 0.36], SKY);
            water(p, 0.78, d);
            p.oval('k', 0.5, 0.82, 0.3, 0.08);
            p.poly('w', [0.42, 0.3, 0.58, 0.3, 0.64, 0.8, 0.36, 0.8]);
            p.paint('r', (u, v) => Math.floor(v * 10) % 2 === 0 && v > 0.35, 'w');
            p.rect('y', 0.43, 0.2, 0.57, 0.3);
            p.poly('r', [0.4, 0.21, 0.6, 0.21, 0.5, 0.12]);
            if (scene) { p.poly('n', [0.74, 0.88, 0.94, 0.88, 0.9, 0.93, 0.78, 0.93]); p.poly('w', [0.84, 0.88, 0.84, 0.76, 0.91, 0.88]); }
            return { w: '#f5f0e6', r: '#e8453c', y: '#ffe14d', l: '#4b54a8', k: '#4a4f66', n: '#8a5a40' };
        },
    },
    bicycle: {
        vi: 'Xe đạp', en: 'Bicycle', vi2: 'Đạp xe dưới trăng', en2: 'Moonlight ride',
        draw(p, d, scene, seed) {
            sky(p, d, seed);
            if (scene) { p.disc('m', 0.5, 0.36, 0.3); p.rect('-', 0, 0.86, 1, 1); }
            p.ring('k', 0.27, 0.68, 0.14, 0.18); p.ring('k', 0.73, 0.68, 0.14, 0.18);
            p.line('g', 0.13, 0.68, 0.41, 0.68, 0); p.line('g', 0.27, 0.54, 0.27, 0.82, 0); p.line('g', 0.59, 0.68, 0.87, 0.68, 0); p.line('g', 0.73, 0.54, 0.73, 0.82, 0);
            p.path('r', [0.27, 0.68, 0.46, 0.68, 0.64, 0.46, 0.4, 0.46, 0.27, 0.68], 0.035);
            p.line('r', 0.46, 0.68, 0.38, 0.4, 0.035); p.line('r', 0.64, 0.46, 0.73, 0.68, 0.035);
            p.line('n', 0.32, 0.38, 0.44, 0.38, 0.04); p.line('n', 0.6, 0.36, 0.7, 0.33, 0.035);
            if (scene) p.rect('d', 0.66, 0.42, 0.8, 0.5);
            return { k: '#cfd8ff', g: '#7f8ab0', r: '#ff5a5f', n: '#3e2723', d: '#8a5a40', m: '#fff3b0' };
        },
    },
    koi: {
        vi: 'Cá Koi', en: 'Koi', vi2: 'Hồ cá Koi', en2: 'Koi pond',
        draw(p, d, scene, seed) {
            p.rect('~', 0, 0, 1, 1);
            if (scene) { p.oval('l', 0.15, 0.15, 0.13, 0.08); p.oval('l', 0.85, 0.86, 0.14, 0.08); flower(p, 0.18, 0.14, 0.03, 'p', 'y'); p.ring('^', 0.82, 0.2, 0.06, 0.08); p.ring('^', 0.2, 0.82, 0.05, 0.07); }
            const fish = (cx: number, cy: number, ang: number, body: string, spot: string) => {
                const c = Math.cos(ang), s = Math.sin(ang);
                const P = (a: number, b: number) => [cx + a * c - b * s, cy + a * s + b * c];
                p.poly(body, [...P(-0.2, 0), ...P(-0.36, -0.1), ...P(-0.32, 0), ...P(-0.36, 0.1)]);
                p.oval(body, cx, cy, 0.22, 0.1, ang);
                const [x1, y1] = P(0.06, -0.01), [x2, y2] = P(-0.08, 0.02);
                p.disc(spot, x1, y1, 0.045, body); p.disc(spot, x2, y2, 0.035, body);
                const [ex, ey] = P(0.15, -0.03);
                p.disc('k', ex, ey, 0.015);
            };
            fish(0.44, 0.32, 0.2, 'w', 'r');
            fish(0.56, 0.68, 0.2 + PI, 'o', 'w');
            return { w: '#f8f4ec', r: '#e8453c', o: '#ff9f2e', k: '#1a1030', l: '#2e7d32', p: '#ff9fc4', y: '#ffd23f' };
        },
    },
    octopus: {
        vi: 'Bạch tuộc', en: 'Octopus', vi2: 'Rạn san hô', en2: 'Coral reef',
        draw(p, d, scene, seed) {
            p.rect('~', 0, 0, 1, 1);
            if (scene) {
                p.rect('n', 0, 0.88, 1, 1);
                p.path('c', [0.08, 0.9, 0.08, 0.7, 0.03, 0.62], 0.04); p.path('c', [0.08, 0.76, 0.15, 0.66], 0.035);
                p.path('e', [0.92, 0.9, 0.92, 0.66, 0.97, 0.58], 0.04); p.path('e', [0.92, 0.74, 0.85, 0.64], 0.035);
                p.scatter('b', Math.round(p.N * 0.5), seed, '~');
            }
            for (let k = 0; k < 6; k++) strand(p, 'r', 0.3 + k * 0.08, 0.5, 0.86, 0.03, 18, 0.025, k * 1.3);
            p.oval('r', 0.5, 0.38, 0.24, 0.22);
            p.disc('s', 0.42, 0.24, 0.035, 'r'); p.disc('s', 0.6, 0.28, 0.03, 'r');
            p.disc('w', 0.42, 0.42, 0.055); p.disc('w', 0.58, 0.42, 0.055);
            p.disc('k', 0.43, 0.43, 0.028); p.disc('k', 0.57, 0.43, 0.028);
            return { r: '#ff7a59', s: '#ffb199', w: '#ffffff', k: '#1a1030', n: '#e6c37a', c: '#ff7aa8', e: '#c77dff', b: '#bfe9ff' };
        },
    },
    rainbow: {
        vi: 'Cầu vồng', en: 'Rainbow', vi2: 'Cầu vồng đêm', en2: 'Moonbow',
        draw(p, d, scene, seed) {
            sky(p, d, seed);
            const cy = 0.76, cols = ['r', 'o', 'y', 'g', 'b', 'v'];
            cols.forEach((c, k) => p.paint(c, (u, v) => { const r = Math.sqrt((u - 0.5) ** 2 + (v - cy) ** 2); return v <= cy && r <= 0.44 - k * 0.055 && r > 0.44 - (k + 1) * 0.055; }));
            if (scene) { water(p, cy, d); p.wave('_', cy - 0.04, cy + 0.02, 0.02, 2); }
            else p.rect('_', 0, cy, 1, 1);
            p.oval('c', 0.12, cy - 0.02, 0.12, 0.06); p.oval('c', 0.88, cy - 0.02, 0.12, 0.06);
            return { r: '#ff5a5f', o: '#ff9f43', y: '#ffd23f', g: '#6fcf97', b: '#5ab0ff', v: '#9b7cff', c: '#e8ecff' };
        },
    },
    cat: {
        vi: 'Mèo ngủ', en: 'Sleeping cat', vi2: 'Mèo bên cửa sổ', en2: 'Cat at the window',
        draw(p, d, scene, seed) {
            if (scene) {
                p.rect('q', 0, 0, 1, 1);
                p.rect('.', 0.12, 0.08, 0.88, 0.62);
                p.rect(',', 0.12, 0.4, 0.88, 0.62);
                p.disc('m', 0.7, 0.24, 0.09);
                p.scatter('*', 5, seed, '.');
                p.rect('w', 0.48, 0.08, 0.52, 0.62); p.rect('w', 0.12, 0.33, 0.88, 0.36);
                p.paint('w', (u, v) => (u >= 0.08 && u < 0.92 && v >= 0.04 && v < 0.66) && !(u >= 0.12 && u < 0.88 && v >= 0.08 && v < 0.62));
                p.rect('n', 0, 0.84, 1, 1);
            } else {
                sky(p, d, seed);
            }
            p.oval('u', 0.52, 0.8, 0.4, 0.08);
            p.path('o', [0.8, 0.74, 0.9, 0.62, 0.84, 0.5], 0.06);
            p.oval('o', 0.52, 0.7, 0.32, 0.15);
            p.poly('o', [0.18, 0.52, 0.2, 0.4, 0.27, 0.5]); p.poly('o', [0.34, 0.5, 0.39, 0.4, 0.42, 0.53]);
            p.disc('o', 0.3, 0.62, 0.13);
            p.paint('p', (u, v) => Math.floor(u * 9) % 2 === 0 && v < 0.7, 'o');
            p.line('k', 0.23, 0.62, 0.27, 0.63, 0); p.line('k', 0.33, 0.63, 0.37, 0.62, 0);
            p.disc('z', 0.3, 0.67, 0.015);
            return { o: '#ff9f43', p: '#d9772a', k: '#2b1d3a', u: '#7c5cff', w: '#e9d8b4', q: '#3a2f5a', m: '#fff3b0', n: '#6d4c41', z: '#ff7aa8' };
        },
    },
    city: {
        vi: 'Phố đêm', en: 'Night city', vi2: 'Thành phố lên đèn', en2: 'City lights',
        draw(p, d, scene, seed) {
            sky(p, d, seed, 0.3);
            p.disc('m', 0.8, 0.16, 0.08);
            const bottom = scene ? 0.78 : 1;
            const blds: Array<[number, number, number, string]> = [
                [0, 0.48, 0.2, 'a'], [0.17, 0.32, 0.34, 'b'], [0.32, 0.56, 0.47, 'a'], [0.45, 0.24, 0.62, 'b'], [0.6, 0.42, 0.78, 'a'], [0.76, 0.52, 1, 'b'],
            ];
            for (const [x0, top, x1, c] of blds) p.rect(c, x0, top, x1, bottom);
            p.line('a', 0.535, 0.24, 0.535, 0.12, 0);
            p.paint('y', (u, v) => Math.floor(u * p.N) % 2 === 1 && Math.floor(v * p.N) % 3 === 1, 'ab');
            if (scene) {
                water(p, bottom, d);
                p.paint('y', (u, v) => v > bottom + 0.03 && Math.floor(u * p.N) % 3 === 1 && Math.floor(v * p.N) % 2 === 0, '~^');
            }
            return { a: '#2f3a6b', b: '#45528f', y: '#ffe14d', m: '#fff3b0' };
        },
    },
    tree: {
        vi: 'Cây cổ thụ', en: 'Old tree', vi2: 'Cây đom đóm', en2: 'Firefly tree',
        draw(p, d, scene, seed) {
            sky(p, d, seed);
            p.rect('_', 0, 0.9, 1, 1);
            p.poly('d', [0.4, 0.92, 0.6, 0.92, 0.55, 0.55, 0.45, 0.55]);
            p.line('d', 0.47, 0.62, 0.3, 0.48, 0.04); p.line('d', 0.53, 0.6, 0.72, 0.46, 0.04);
            for (const [x, y, r] of [[0.5, 0.34, 0.24], [0.28, 0.42, 0.16], [0.72, 0.42, 0.16], [0.38, 0.22, 0.15], [0.63, 0.22, 0.15]]) p.disc('g', x, y, r);
            for (const [x, y, r] of [[0.42, 0.26, 0.08], [0.62, 0.32, 0.07], [0.26, 0.38, 0.06], [0.74, 0.4, 0.05]]) p.disc('h', x, y, r, 'g');
            if (scene) { p.scatter('y', Math.round(p.N * 0.7), seed + 6, 'gh'); p.scatter('y', 6, seed + 8, '.,'); }
            return { d: '#5d4037', g: '#2e7d4f', h: '#3fae6a', y: '#ffe14d' };
        },
    },
    pagoda: {
        vi: 'Ngôi chùa', en: 'Pagoda', vi2: 'Chùa dưới trăng', en2: 'Temple by moonlight',
        draw(p, d, scene, seed) {
            sky(p, d, seed);
            if (scene) { p.disc('m', 0.82, 0.18, 0.1); pine(p, 0.07, 0.92, 0.42, '-', 'd'); pine(p, 0.93, 0.92, 0.36, '-', 'd'); p.rect('_', 0, 0.92, 1, 1); }
            p.rect('s', 0.15, 0.86, 0.85, 0.92);
            p.rect('w', 0.3, 0.62, 0.7, 0.86);
            p.poly('r', [0.08, 0.6, 0.92, 0.6, 0.78, 0.53, 0.22, 0.53]);
            p.rect('w', 0.36, 0.42, 0.64, 0.53);
            p.poly('r', [0.16, 0.41, 0.84, 0.41, 0.72, 0.34, 0.28, 0.34]);
            p.rect('w', 0.42, 0.26, 0.58, 0.34);
            p.poly('r', [0.26, 0.25, 0.74, 0.25, 0.6, 0.18, 0.4, 0.18]);
            p.line('y', 0.5, 0.06, 0.5, 0.18, 0.025);
            p.rect('d', 0.45, 0.72, 0.55, 0.86);
            p.rect('y', 0.34, 0.68, 0.4, 0.74); p.rect('y', 0.6, 0.68, 0.66, 0.74); p.rect('y', 0.46, 0.45, 0.54, 0.5);
            if (scene) { p.line('k', 0.2, 0.6, 0.2, 0.66, 0); p.disc('o', 0.2, 0.68, 0.025); p.line('k', 0.8, 0.6, 0.8, 0.66, 0); p.disc('o', 0.8, 0.68, 0.025); }
            return { s: '#8a8c9c', w: '#e9d8b4', r: '#c0504d', y: '#ffd35c', d: '#6d4c41', m: '#fff3b0', k: '#3e2723', o: '#ff7a3a' };
        },
    },
    castle: {
        vi: 'Lâu đài', en: 'Castle', vi2: 'Lâu đài cổ tích', en2: 'Fairytale castle',
        draw(p, d, scene, seed) {
            sky(p, d, seed);
            if (scene) p.disc('m', 0.86, 0.14, 0.08);
            const bottom = scene ? 0.82 : 0.9;
            p.rect('g', 0.15, 0.5, 0.85, bottom);
            p.rect('g', 0.06, 0.35, 0.26, bottom); p.rect('g', 0.74, 0.35, 0.94, bottom);
            p.rect('h', 0.38, 0.25, 0.62, bottom);
            p.poly('r', [0.04, 0.35, 0.28, 0.35, 0.16, 0.16]); p.poly('r', [0.72, 0.35, 0.96, 0.35, 0.84, 0.16]); p.poly('r', [0.36, 0.25, 0.64, 0.25, 0.5, 0.06]);
            p.paint('.', (u, v) => v >= 0.5 && v < 0.54 && Math.floor(u * p.N) % 2 === 0 && u > 0.26 && u < 0.74, 'g');
            p.paint('d', (u, v) => u > 0.44 && u < 0.56 && v > 0.66 && v < bottom && (v > 0.7 || Math.abs(u - 0.5) < 0.04), 'h');
            for (const [x, y] of [[0.16, 0.45], [0.84, 0.45], [0.5, 0.36], [0.3, 0.62], [0.7, 0.62]]) p.rect('y', x - 0.025, y - 0.03, x + 0.025, y + 0.03);
            p.line('k', 0.5, 0.06, 0.5, 0.0, 0); p.poly('y', [0.5, 0.0, 0.58, 0.02, 0.5, 0.05]);
            if (scene) { water(p, bottom, d); p.rect('d', 0.43, bottom, 0.57, bottom + 0.06); p.rect('_', 0, 0.93, 1, 1); }
            else p.rect('_', 0, bottom, 1, 1);
            return { g: '#9aa4c0', h: '#b4bdd6', r: '#5a6fd8', d: '#6d4c41', y: '#ffe14d', k: '#3e2723', m: '#fff3b0' };
        },
    },
};

/** Order of the plain pictures (roughly simple to complex), then of the scene pictures. */
export const PLAIN_ORDER = [
    'star', 'heart', 'mushroom', 'kite', 'apple', 'candle', 'goldfish', 'lotus', 'pine', 'ladybug',
    'rabbit', 'mooncake', 'lantern', 'bell', 'firefly', 'frog', 'sailboat', 'mountains', 'butterfly', 'snowman',
    'umbrella', 'owl', 'penguin', 'whale', 'balloon', 'rocket', 'panda', 'jellyfish', 'campfire', 'turtle',
    'saturn', 'clouds', 'fox', 'gem', 'snail', 'bloom', 'blossom', 'windmill', 'lighthouse', 'bicycle',
    'koi', 'octopus', 'rainbow', 'cat', 'city', 'tree', 'pagoda', 'castle',
];
export const SCENE_ORDER = [
    'star', 'heart', 'kite', 'apple', 'mushroom', 'candle', 'ladybug', 'lotus', 'goldfish', 'pine',
    'mooncake', 'bell', 'rabbit', 'frog', 'lantern', 'firefly', 'butterfly', 'umbrella', 'snowman', 'sailboat',
    'mountains', 'penguin', 'owl', 'balloon', 'whale', 'rocket', 'panda', 'campfire', 'jellyfish', 'turtle',
    'clouds', 'saturn', 'gem', 'fox', 'snail', 'bloom', 'windmill', 'blossom', 'bicycle', 'lighthouse',
    'octopus', 'koi', 'rainbow', 'cat', 'tree', 'city', 'pagoda', 'castle',
];
