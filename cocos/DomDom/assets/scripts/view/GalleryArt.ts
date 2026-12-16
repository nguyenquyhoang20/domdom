import { ImageAsset, Rect, Size, SpriteFrame, Texture2D, Vec2 } from 'cc';
import { isNightColour, pictureColours } from '../core/Gallery';
import { LEVELS } from '../data/Levels';

/**
 * Finished pictures for "Bộ sưu tập", drawn with the 2D canvas into one texture per page (one draw call for all of them).
 * Each lit bead looks like the game's: a soft halo under it, a round body lighter at the top left, a small shine.
 * Night-sky colours get the body only, as in PictureView. The caller destroys the sheet when it is gone from screen.
 */
export interface PictureSheet {
    frames: SpriteFrame[];
    destroy(): void;
}

function mix(c: string, to: number, k: number): string {
    const v = (i: number) => Math.round(parseInt(c.slice(i, i + 2), 16) * (1 - k) + to * k);
    return `rgb(${v(1)},${v(3)},${v(5)})`;
}
function rgba(c: string, a: number): string {
    const v = (i: number) => parseInt(c.slice(i, i + 2), 16);
    return `rgba(${v(1)},${v(3)},${v(5)},${a})`;
}
function canvas(w: number, h: number): HTMLCanvasElement {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
}

/** Halo and bead of one colour at one cell size, drawn once and stamped on every dot of that colour. */
function stamps(colour: string, cell: number): { halo: HTMLCanvasElement | null; bead: HTMLCanvasElement } {
    const night = isNightColour(colour);
    let halo: HTMLCanvasElement | null = null;
    if (!night) {
        const s = Math.ceil(cell * 2.2), m = s / 2;
        halo = canvas(s, s);
        const g = halo.getContext('2d');
        if (g) {
            const grd = g.createRadialGradient(m, m, 0, m, m, m);
            grd.addColorStop(0, rgba(colour, 0.42));
            grd.addColorStop(1, rgba(colour, 0));
            g.fillStyle = grd;
            g.fillRect(0, 0, s, s);
        }
    }
    const s = Math.ceil(cell), m = s / 2, r = cell * 0.45;
    const bead = canvas(s, s), g = bead.getContext('2d');
    if (!g) return { halo, bead };
    const grd = g.createRadialGradient(m - r * 0.35, m - r * 0.35, r * 0.1, m, m, r);
    grd.addColorStop(0, mix(colour, 255, night ? 0.12 : 0.38));
    grd.addColorStop(0.55, mix(colour, 0, 0));
    grd.addColorStop(1, mix(colour, 0, 0.35));
    g.fillStyle = grd;
    g.beginPath(); g.arc(m, m, r, 0, Math.PI * 2); g.fill();
    if (!night) {
        g.fillStyle = 'rgba(255,255,255,0.55)';
        g.beginPath(); g.arc(m - r * 0.36, m - r * 0.38, r * 0.26, 0, Math.PI * 2); g.fill();
    }
    return { halo, bead };
}

/** Level i's finished picture in the square (x, y, s) of g. */
function drawPicture(g: CanvasRenderingContext2D, level: number, x: number, y: number, s: number) {
    const lv = LEVELS[level], { w, h, colours } = pictureColours(lv.art, lv.pal);
    const cell = s / Math.max(w, h), ox = x + (s - cell * w) / 2, oy = y + (s - cell * h) / 2;
    g.fillStyle = '#070b1f';
    g.fillRect(x, y, s, s);
    const made: { [c: string]: ReturnType<typeof stamps> } = {};
    const get = (c: string) => made[c] || (made[c] = stamps(c, cell));
    g.save();
    g.beginPath(); g.rect(x, y, s, s); g.clip();
    for (let k = 0; k < colours.length; k++) {                     // halos under every bead
        const st = get(colours[k]);
        if (st.halo) g.drawImage(st.halo, ox + (k % w + 0.5) * cell - st.halo.width / 2, oy + (Math.floor(k / w) + 0.5) * cell - st.halo.height / 2);
    }
    for (let k = 0; k < colours.length; k++) {
        const b = get(colours[k]).bead;
        g.drawImage(b, ox + (k % w + 0.5) * cell - b.width / 2, oy + (Math.floor(k / w) + 0.5) * cell - b.height / 2);
    }
    g.restore();
    // give the stamp canvases back now (iOS Safari limits the canvas memory of a page)
    for (const c in made) { const st = made[c]; st.bead.width = st.bead.height = 0; if (st.halo) st.halo.width = st.halo.height = 0; }
}

/** A picture not won yet: a dark tile with a question mark. */
function drawLocked(g: CanvasRenderingContext2D, x: number, y: number, s: number) {
    const r = s * 0.12, i = s * 0.04;
    g.fillStyle = '#151b3f';
    g.strokeStyle = '#2c3574';
    g.lineWidth = s * 0.025;
    g.beginPath();
    g.moveTo(x + i + r, y + i);
    g.arcTo(x + s - i, y + i, x + s - i, y + s - i, r);
    g.arcTo(x + s - i, y + s - i, x + i, y + s - i, r);
    g.arcTo(x + i, y + s - i, x + i, y + i, r);
    g.arcTo(x + i, y + i, x + s - i, y + i, r);
    g.closePath();
    g.fill(); g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.22)';
    g.font = `bold ${Math.round(s * 0.5)}px sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('?', x + s / 2, y + s * 0.53);
}

/** Pictures (level, or -1 for one not won yet) in a grid of `cols` columns, `tile` px each, as one texture. */
export function pictureSheet(levels: number[], tile: number, cols: number): PictureSheet {
    const rows = Math.max(1, Math.ceil(levels.length / cols));
    const cv = canvas(cols * tile, rows * tile), g = cv.getContext('2d');
    // no 2D context (out of canvas memory): the tiles stay empty rather than the popup breaking
    if (g) levels.forEach((lv, j) => {
        const x = (j % cols) * tile, y = Math.floor(j / cols) * tile;
        if (lv >= 0) drawPicture(g, lv, x, y, tile); else drawLocked(g, x, y, tile);
    });
    const img = new ImageAsset(cv), tex = new Texture2D();
    tex.image = img;
    tex.setFilters(Texture2D.Filter.LINEAR, Texture2D.Filter.LINEAR);
    tex.setWrapMode(Texture2D.WrapMode.CLAMP_TO_EDGE, Texture2D.WrapMode.CLAMP_TO_EDGE);   // not a power of two
    const frames = levels.map((_, j) => {
        const sf = new SpriteFrame();
        sf.reset({ texture: tex, rect: new Rect((j % cols) * tile, Math.floor(j / cols) * tile, tile, tile), originalSize: new Size(tile, tile), offset: new Vec2(0, 0) });
        sf.packable = false;            // keep it out of the dynamic atlas: no 2048² copy for a picture shown for a moment
        return sf;
    });
    let gone = false;
    return {
        frames,
        destroy() {
            if (gone) return;
            gone = true;
            frames.forEach(f => f.destroy());
            tex.destroy();
            img.destroy();
            cv.width = cv.height = 0;       // the canvas memory is freed now, not whenever the garbage collector runs
        },
    };
}
