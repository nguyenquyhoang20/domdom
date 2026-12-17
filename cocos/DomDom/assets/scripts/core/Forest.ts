// Khu rừng sáng dần: where the title screen's forest lights and the 8 decorations sit. Pure (no 'cc'), checked by
// tools/picture-test.js. Places are in bg.jpg pixels (720 x 1560, row 0 at the top), so they stay on the trees and the
// grass however tall the phone is; the title's logo and buttons are placed from the screen centre instead, so every
// place is chosen clear of them on all heights from 1280 to 1600.

export interface Rect { x0: number; y0: number; x1: number; y1: number; }
export interface Spot { x: number; y: number; }
export interface Decor { id: string; vi: string; en: string; price: number; x: number; y: number; w: number; h: number; }

const BG_W = 720, BG_H = 1560;
/** The background's scale: 1, or larger on screens taller than the picture (view/Background.ts). */
export const bgScale = (H: number) => Math.max(1, H / BG_H);
/** Screen y of picture row `row` (same placement as view/Background.ts). */
export function bgToScreenY(row: number, H: number): number {
    const k = bgScale(H);
    return H / 2 + (BG_H * k - H) * 0.15 - row * k;
}
export function bgToScreenX(x: number, H: number): number { return (x - BG_W / 2) * bgScale(H); }

/** The round "Trang trí" button, top left of the title screen (y = H/2 − 90), with its name under it (labelDy). */
/** The first lights are in the tree tops; the rest light up the night sky. */
export const CANOPY_LIGHTS = 40;

export const DECOR_BUTTON = { x: -290, size: 92, labelDy: -70 };
const box = (cx: number, cy: number, w: number, h: number): Rect => ({ x0: cx - w / 2, y0: cy - h / 2, x1: cx + w / 2, y1: cy + h / 2 });

/** Screen areas of the title screen's mascot, logo, subtitle, buttons, footer and the "Trang trí" button. */
export function uiZones(H: number): Rect[] {
    const foot = Math.min(-470, -H / 2 + 70);
    return [
        { x0: -165, y0: 85, x1: 165, y1: 415 },          // the King mascot and its glow
        { x0: -280, y0: -56, x1: 280, y1: 116 },         // logo
        { x0: -210, y0: -80, x1: 210, y1: -44 },         // "Thắp sáng bức tranh đêm"
        { x0: -200, y0: -286, x1: 200, y1: -174 },       // "Chơi"
        { x0: -327, y0: -412, x1: 327, y1: -332 },       // Nhiệm vụ · Bộ sưu tập · Cài đặt
        { x0: -200, y0: foot - 50, x1: 200, y1: foot + 20 },     // privacy link and version
        { x0: DECOR_BUTTON.x - 66, y0: H / 2 - 90 + DECOR_BUTTON.labelDy - 20, x1: DECOR_BUTTON.x + 66, y1: H / 2 - 90 + DECOR_BUTTON.size / 2 },   // button and its name
    ];
}

/** The 8 decorations, cheapest first; x, y = centre in picture pixels. Their places are fixed (no moving, no selling). */
export const DECORS: Decor[] = [
    { id: 'lanterns', vi: 'Dây đèn lồng', en: 'Lantern string', price: 100, x: 105, y: 520, w: 150, h: 60 },
    { id: 'mushrooms', vi: 'Vòng nấm phát sáng', en: 'Mushroom ring', price: 150, x: 640, y: 945, w: 120, h: 70 },
    { id: 'lamp', vi: 'Cột đèn đom đóm', en: 'Firefly lamp post', price: 200, x: 46, y: 755, w: 56, h: 130 },
    { id: 'swing', vi: 'Xích đu trên cây', en: 'Tree swing', price: 250, x: 676, y: 740, w: 56, h: 130 },
    { id: 'bridge', vi: 'Cầu gỗ nhỏ', en: 'Little wooden bridge', price: 300, x: 640, y: 1252, w: 130, h: 60 },
    { id: 'pond', vi: 'Ao sen', en: 'Lotus pond', price: 400, x: 82, y: 1255, w: 130, h: 70 },
    { id: 'house', vi: 'Nhà gỗ nhỏ', en: 'Little wooden house', price: 500, x: 600, y: 515, w: 110, h: 90 },
    { id: 'peach', vi: 'Cây đào nở hoa', en: 'Peach blossom tree', price: 600, x: 80, y: 935, w: 130, h: 140 },
];

export function decorRect(d: Decor, H: number): Rect {
    const k = bgScale(H);
    return box(bgToScreenX(d.x, H), bgToScreenY(d.y, H), d.w * k, d.h * k);
}

/** The bright core of a light (its glow may spill over softly). */
const LIGHT = 24;
export function lightRect(p: Spot, H: number): Rect { return box(bgToScreenX(p.x, H), bgToScreenY(p.y, H), LIGHT, LIGHT); }

const CHECK_H = [1280, 1320, 1360, 1400, 1440, 1480, 1520, 1560, 1600];
const touches = (a: Rect, b: Rect) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;

/**
 * 100 light places, one per level won, the same for everyone: random tries with a fixed seed, kept when clear of the
 * moon, the title's words and buttons, the decorations and the other lights, on every phone height. The first 40 are in
 * the tree tops (rows 450 and below), so the forest itself lights up first; the rest go up into the night sky.
 */
function makeLights(): Spot[] {
    let seed = 20261217;
    const rand = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
    const zones = CHECK_H.map(H => ({ H, rects: uiZones(H).concat(DECORS.map(d => decorRect(d, H))) }));
    const clear = (p: Spot) => Math.hypot(p.x - 560, p.y - 180) >= 110 && zones.every(({ H, rects }) => {
        const r = lightRect(p, H);
        return r.x0 >= -360 && r.x1 <= 360 && r.y0 >= -H / 2 && r.y1 <= H / 2 && !rects.some(z => touches(r, z));
    });
    const pick = (y0: number, y1: number, want: number, gap: number, placed: Spot[]): Spot[] => {
        const out: Spot[] = [];
        for (let tries = 0; tries < 60000 && out.length < want; tries++) {
            const p = { x: Math.round(20 + rand() * 680), y: Math.round(y0 + rand() * (y1 - y0)) };
            if (clear(p) && placed.concat(out).every(q => Math.hypot(p.x - q.x, p.y - q.y) >= gap)) out.push(p);
        }
        return out;
    };
    const trees = pick(450, 860, CANOPY_LIGHTS, 26, []);
    const sky = pick(150, 860, 100 - trees.length, 28, trees);
    return trees.concat(sky);
}

export const FOREST_LIGHTS: Spot[] = makeLights();
