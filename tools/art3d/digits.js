// Đom Đóm – the digits 0-9 as sprites (digit_0 ... digit_9), so the numbers on jars, vine tags and pads batch with the
// atlas instead of each being a label with its own texture. Our own rounded monoline digits: a thick white stroke with
// round ends, a thin soft bevel (lighter on top, a lavender side under it) and a thin dark outline baked in. White so the
// game tints them with Sprite.color. Every digit is 64 px tall at scale 1 with the same top and baseline; the width
// fits each digit, with about 3 px clear on each side.
import { cv, lin } from './studio.js';

const H = 64, PAD = 3, OUT = 2, SIDE = 1.5;           // px at scale 1: clear edge, dark outline, depth of the side
const SW = 0.26;                                       // stroke width, in units of the skeleton height
const U = (H - 2 * PAD - 2 * OUT - SIDE) / (1 + SW);   // px per skeleton unit at scale 1
const TAU = Math.PI * 2;

/** Centre lines of each digit in a box [0, w] x [0, 1] (y down). */
const GLYPHS = {
    0: { w: 0.62, draw: g => { g.roundRect(0, 0, 0.62, 1, 0.31); } },
    1: { w: 0.26, draw: g => { g.moveTo(0, 0.2); g.lineTo(0.26, 0); g.lineTo(0.26, 1); } },
    2: { w: 0.62, draw: g => { g.arc(0.31, 0.31, 0.31, Math.PI * 0.97, Math.PI * 2.22); g.lineTo(0, 1); g.lineTo(0.62, 1); } },
    3: { w: 0.58, draw: g => { g.arc(0.29, 0.24, 0.24, Math.PI * 1.12, Math.PI * 2.5); g.arc(0.3, 0.74, 0.26, -Math.PI * 0.5, Math.PI * 0.9); } },
    4: { w: 0.66, draw: g => { g.moveTo(0.48, 1); g.lineTo(0.48, 0); g.lineTo(0, 0.7); g.lineTo(0.66, 0.7); } },
    5: { w: 0.62, draw: g => { g.moveTo(0.58, 0); g.lineTo(0.06, 0); g.lineTo(0.03, 0.45); g.arc(0.3, 0.68, 0.32, Math.PI * 1.27, Math.PI * 2.85); } },
    6: { w: 0.62, draw: g => { g.moveTo(0.5, 0); g.quadraticCurveTo(0.01, 0.14, 0, 0.66); g.moveTo(0.62, 0.69); g.arc(0.31, 0.69, 0.31, 0, TAU); } },
    7: { w: 0.62, draw: g => { g.moveTo(0, 0); g.lineTo(0.62, 0); g.quadraticCurveTo(0.3, 0.42, 0.22, 1); } },
    8: { w: 0.6, draw: g => { g.moveTo(0.55, 0.25); g.arc(0.3, 0.25, 0.25, 0, TAU); g.moveTo(0.6, 0.73); g.arc(0.3, 0.73, 0.28, 0, TAU); } },
    9: { w: 0.62, draw: g => { g.moveTo(0.12, 1); g.quadraticCurveTo(0.61, 0.86, 0.62, 0.34); g.moveTo(0.62, 0.31); g.arc(0.31, 0.31, 0.31, 0, TAU); } },
};

/** Width of digit n at scale 1 (whole pixels). */
export function digitWidth(n) { return Math.ceil((GLYPHS[n].w + SW) * U + 2 * OUT + 2 * PAD); }

export function digit(n, k = 1) {
    const G = GLYPHS[n], W = digitWidth(n), c = cv(W * k, H * k), g = c.getContext('2d');
    const u = U * k, x0 = (W * k - G.w * u) / 2, y0 = (PAD + OUT) * k + SW * u / 2;
    const path = (dy = 0) => { g.beginPath(); g.save(); g.translate(x0, y0 + dy); g.scale(u, u); G.draw(g); g.restore(); };
    g.lineCap = 'round'; g.lineJoin = 'round';
    // dark outline round the face and the side under it
    g.strokeStyle = '#0e0a26'; g.lineWidth = SW * u + 2 * OUT * k;
    for (const dy of [0, SIDE * k * 0.5, SIDE * k]) { path(dy); g.stroke(); }
    g.globalCompositeOperation = 'destination-in'; g.fillStyle = 'rgba(0,0,0,0.75)'; g.fillRect(0, 0, W * k, H * k);
    g.globalCompositeOperation = 'source-over';
    // the side, lower down
    g.strokeStyle = '#c3c7e4'; g.lineWidth = SW * u;
    for (const dy of [SIDE * k * 0.5, SIDE * k]) { path(dy); g.stroke(); }
    // the face: white, a little shaded towards the bottom of each stroke row
    const f = cv(W * k, H * k), fg = f.getContext('2d');
    fg.lineCap = 'round'; fg.lineJoin = 'round'; fg.strokeStyle = '#fff'; fg.lineWidth = SW * u;
    fg.beginPath(); fg.save(); fg.translate(x0, y0); fg.scale(u, u); G.draw(fg); fg.restore(); fg.stroke();
    fg.globalCompositeOperation = 'source-atop';
    fg.fillStyle = lin(fg, 0, PAD * k, 0, (H - PAD) * k, [[0, '#ffffff'], [0.5, '#f6f7fd'], [1, '#dcdff1']]);
    fg.fillRect(0, 0, W * k, H * k);
    g.drawImage(f, 0, 0);
    return c;
}

export const DIGITS = Object.fromEntries([0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => [`digit_${n}`, [digitWidth(n), H, null, k => digit(n, k)]]));
