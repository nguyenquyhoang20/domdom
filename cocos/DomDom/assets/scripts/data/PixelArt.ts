// A tiny pixel-art painter for the level pictures. A picture is an N x N grid of characters (one character = one
// dot to light up, its colour comes from the level's palette). Shapes are given in picture fractions (0..1, y going
// down), so the same drawing works at any size: small pictures lose the fine details, big ones keep them.
// A cell takes a shape's character when the cell's centre is inside the shape; later shapes paint over earlier ones.

import { SpriteImg } from './Sprite';

/** Deterministic random numbers, so a picture comes out the same every time. */
export function rng(seed: number): () => number {
    let a = seed >>> 0;
    return () => {
        a = (a + 0x6d2b79f5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

export class Pix {
    readonly cells: string[];

    constructor(readonly N: number, bg = '.') {
        this.cells = new Array(N * N);
        for (let i = 0; i < this.cells.length; i++) this.cells[i] = bg;
    }

    /** One cell's width as a picture fraction (to keep thin lines at least that wide). */
    get cell(): number { return 1 / this.N; }

    /** Paints every cell whose centre (u, v) passes test; `on` limits it to cells that currently hold one of these characters. */
    paint(ch: string, test: (u: number, v: number) => boolean, on?: string): this {
        const N = this.N;
        for (let y = 0; y < N; y++) {
            for (let x = 0; x < N; x++) {
                const i = y * N + x;
                if (on && on.indexOf(this.cells[i]) < 0) continue;
                if (test((x + 0.5) / N, (y + 0.5) / N)) this.cells[i] = ch;
            }
        }
        return this;
    }

    rect(ch: string, x0: number, y0: number, x1: number, y1: number, on?: string): this {
        return this.paint(ch, (u, v) => u >= x0 && u < x1 && v >= y0 && v < y1, on);
    }

    disc(ch: string, cx: number, cy: number, r: number, on?: string): this {
        return this.paint(ch, (u, v) => (u - cx) * (u - cx) + (v - cy) * (v - cy) <= r * r, on);
    }

    /** Ellipse, turned by rot radians. */
    oval(ch: string, cx: number, cy: number, rx: number, ry: number, rot = 0, on?: string): this {
        const c = Math.cos(rot), s = Math.sin(rot);
        return this.paint(ch, (u, v) => {
            const dx = u - cx, dy = v - cy, a = dx * c + dy * s, b = -dx * s + dy * c;
            return (a * a) / (rx * rx) + (b * b) / (ry * ry) <= 1;
        }, on);
    }

    ring(ch: string, cx: number, cy: number, r0: number, r1: number, on?: string): this {
        return this.paint(ch, (u, v) => {
            const d = (u - cx) * (u - cx) + (v - cy) * (v - cy);
            return d >= r0 * r0 && d <= r1 * r1;
        }, on);
    }

    /** Polygon from a flat list [x0, y0, x1, y1, …]. */
    poly(ch: string, pts: number[], on?: string): this {
        return this.paint(ch, (u, v) => inPoly(pts, u, v), on);
    }

    /** A thick line with round ends; w is its width (at least one cell). */
    line(ch: string, x0: number, y0: number, x1: number, y1: number, w = 0, on?: string): this {
        const r = Math.max(w, this.cell * 1.05) / 2;
        return this.paint(ch, (u, v) => segDist(u, v, x0, y0, x1, y1) <= r, on);
    }

    /** A line through several points. */
    path(ch: string, pts: number[], w = 0, on?: string): this {
        for (let i = 0; i + 3 < pts.length; i += 2) this.line(ch, pts[i], pts[i + 1], pts[i + 2], pts[i + 3], w, on);
        return this;
    }

    /** A star with n points; ro/ri = outer and inner radius. */
    star(ch: string, cx: number, cy: number, ro: number, ri: number, n = 5, rot = -Math.PI / 2, on?: string): this {
        const pts: number[] = [];
        for (let i = 0; i < n * 2; i++) {
            const r = i % 2 ? ri : ro, a = rot + (i * Math.PI) / n;
            pts.push(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
        }
        return this.poly(ch, pts, on);
    }

    /** A wavy horizontal band (water, hills): between y0 and y1, the top edge moving by amp with `waves` bumps. */
    wave(ch: string, y0: number, y1: number, amp: number, waves: number, phase = 0, on?: string): this {
        return this.paint(ch, (u, v) => v <= y1 && v >= y0 + amp * Math.sin((u * waves + phase) * Math.PI * 2), on);
    }

    /** Sprinkles n single dots of ch on random cells that hold one of the characters in `on`. */
    scatter(ch: string, n: number, seed: number, on: string): this {
        const r = rng(seed), free: number[] = [];
        this.cells.forEach((c, i) => { if (on.indexOf(c) >= 0) free.push(i); });
        for (let k = 0; k < n && free.length; k++) this.cells[free.splice(Math.floor(r() * free.length), 1)[0]] = ch;
        return this;
    }

    /** Copies every non-see-through cell of a sprite with its top-left corner at (x, y); returns how many fell outside. */
    stamp(img: SpriteImg, x: number, y: number): number {
        let clipped = 0;
        img.cells.forEach((row, sy) => {
            for (let sx = 0; sx < row.length; sx++) {
                const c = row[sx], X = x + sx, Y = y + sy;
                if (c === ' ') continue;
                if (X < 0 || Y < 0 || X >= this.N || Y >= this.N) clipped++;
                else this.cells[Y * this.N + X] = c;
            }
        });
        return clipped;
    }

    /** Mirror image (left becomes right). */
    flip(): this {
        const N = this.N;
        for (let y = 0; y < N; y++) {
            for (let x = 0; x < N / 2; x++) {
                const a = y * N + x, b = y * N + N - 1 - x, t = this.cells[a];
                this.cells[a] = this.cells[b];
                this.cells[b] = t;
            }
        }
        return this;
    }

    rows(): string[] {
        const out: string[] = [];
        for (let y = 0; y < this.N; y++) out.push(this.cells.slice(y * this.N, (y + 1) * this.N).join(''));
        return out;
    }
}

function inPoly(pts: number[], u: number, v: number): boolean {
    let inside = false;
    for (let i = 0, j = pts.length - 2; i < pts.length; j = i, i += 2) {
        const xi = pts[i], yi = pts[i + 1], xj = pts[j], yj = pts[j + 1];
        if ((yi > v) !== (yj > v) && u < ((xj - xi) * (v - yi)) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
}

function segDist(u: number, v: number, x0: number, y0: number, x1: number, y1: number): number {
    const dx = x1 - x0, dy = y1 - y0, len = dx * dx + dy * dy;
    const t = len ? Math.max(0, Math.min(1, ((u - x0) * dx + (v - y0) * dy) / len)) : 0;
    const px = x0 + t * dx - u, py = y0 + t * dy - v;
    return Math.sqrt(px * px + py * py);
}
