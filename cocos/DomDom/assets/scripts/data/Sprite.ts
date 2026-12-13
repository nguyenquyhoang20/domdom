// Hand-drawn sprites for the level pictures. A sprite is drawn as rows of characters (one character = one dot,
// ' ' = see-through). Symmetric things are drawn as their left half only: each row is mirrored to the right.
// A sprite is made of layers, back to front; every layer gets a 1-dot dark outline on its 4 sides (not the
// corners), and that outline also cuts into the layers behind it, so parts stay readable.
// No 'cc' imports here: the level tools compile this file in Node.

/** Colours of a picture: character -> '#rrggbb'. */
export type Pal = { [ch: string]: string };

export interface SpriteLayer {
    /** Left half of each row; the row is completed with its mirror image ('ab' -> 'abba'). */
    half?: string[];
    /** Full rows, used as they are. */
    rows?: string[];
    /** Top-left corner of the layer inside the sprite (default [0, 0]). */
    at?: [number, number];
    /** [x, y, ch] changes in layer coordinates, applied after mirroring (e.g. to put both eye shines top-left). */
    edits?: Array<[number, number, string]>;
    /** No outline of its own (thin things: antennae, whiskers, a string); it is still cut by the outlines of later layers. */
    bare?: boolean;
}

/** Layers, back to front. */
export type SpriteDef = SpriteLayer[];

export interface SpriteImg {
    /** Width and height, outline ring included (1 dot on every side). */
    w: number;
    h: number;
    /** h rows of w characters; ' ' = see-through. */
    cells: string[];
}

const CLEAR = ' ';

function layerRows(l: SpriteLayer): string[][] {
    const src = l.rows || (l.half || []).map(r => r + r.split('').reverse().join(''));
    const rows = src.map(r => r.split(''));
    for (const [x, y, ch] of l.edits || []) {
        const row = rows[y];
        if (!row) continue;
        while (row.length <= x) row.push(CLEAR);
        row[x] = ch;
    }
    return rows;
}

/** Stacks the layers and outlines each one with `ink`. The result has a 1-dot margin so no outline is lost. */
export function buildSprite(def: SpriteDef, ink = 'k'): SpriteImg {
    const layers = def.map(l => ({ rows: layerRows(l), at: l.at || [0, 0], bare: !!l.bare }));
    let w = 0, h = 0;
    for (const l of layers) {
        h = Math.max(h, l.at[1] + l.rows.length);
        for (const r of l.rows) w = Math.max(w, l.at[0] + r.length);
    }
    w += 2; h += 2;
    const ch: string[][] = [], owner: number[][] = [];
    for (let y = 0; y < h; y++) {
        ch.push(new Array(w).fill(CLEAR));
        owner.push(new Array(w).fill(-1));
    }
    layers.forEach((l, li) => {
        const mine: Array<[number, number]> = [];
        l.rows.forEach((row, y) => row.forEach((c, x) => {
            if (c === CLEAR) return;
            const X = x + l.at[0] + 1, Y = y + l.at[1] + 1;
            ch[Y][X] = c; owner[Y][X] = li; mine.push([X, Y]);
        }));
        if (l.bare) return;
        for (const [X, Y] of mine) {
            for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
                const x = X + dx, y = Y + dy;
                if (owner[y][x] === li) continue;
                ch[y][x] = ink; owner[y][x] = li;
            }
        }
    });
    return { w, h, cells: ch.map(r => r.join('')) };
}
