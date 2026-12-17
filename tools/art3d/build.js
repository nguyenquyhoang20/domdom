// Đom Đóm – builds every picture of the game at scale 1 and 2 and saves them into the Cocos project:
//   atlas.png + atlas_map.json, bg.jpg            (scale 1: "Thấp" graphics, small phones)
//   atlas_hd.png + atlas_hd_map.json, bg_hd.jpg   (scale 2: "Cao" graphics)
// Open tools/art3d/index.html through tools/serve.ps1 (-SaveDir cocos/DomDom/assets/resources/art), run SAVE().
// Sprites not redrawn in 3D (only the soft effects: glow, ring, spark, core, band) are taken from legacy/atlas.png.
import { THREE, cv, stage, front, shoot, halo, toPx, disc, rad, lin } from './studio.js';
import { firefly, crown } from './firefly.js';
import * as P from './pieces.js';
import { background } from './scenery.js';
import { BOOSTS } from './boosts.js';
import { EXTRAS } from './extras.js';
import { LAST } from './last.js';
import { DIGITS } from './digits.js';
import { FOREST } from './forest.js';

// ------------------------------------------------------------------ the firefly pictures
const KING_VIEW = { size: 5.0, cy: 0.12 };
function fireflyShot(o, w, h, k, view = KING_VIEW, keep = null) {
    const s = stage({ span: 3.5 });
    const f = firefly(o); s.add(f);
    const cam = front(w, h, view.size, view.cy, { fov: 22, tilt: 0.1, yaw: o.yaw || 0 });
    if (keep) {
        // layers: hidden parts still hide what is behind them (depth only, no colour)
        f.traverse(m => {
            if (!m.isMesh || keep(m)) return;
            m.material = m.material.clone(); m.material.colorWrite = false;
        });
    }
    const c = shoot(s, cam, w * k, h * k);
    return { c, at: toPx(cam, w * k, h * k, f.userData.lanternAt) };
}
/** The full mascot with its lantern glow (title screen, popups, icon). */
export function mascot(o, w, h, k, view) {
    const { c, at } = fireflyShot(o, w, h, k, view);
    const g = c.getContext('2d');
    const r = Math.min(w * k * 0.3, (h * k - at[1]) * 0.98);         // the glow must fade out inside the picture
    halo(g, at[0], at[1], r, 'rgba(255,236,110,A)', 0.55, 'destination-over');
    halo(g, at[0], at[1], w * k * 0.1, 'rgba(255,250,200,A)', 0.3);
    return c;
}
const isWing = m => m.name === 'wing';
const isLantern = m => m.name.startsWith('lantern');
const king = { lanternWhite: true, crown: true, mood: 'happy' };
// the little fireflies that fly from the jars to the picture: wide wings, lantern tinted with the jar's colour
const flier = { lanternWhite: true, mood: 'happy', flap: 0.15, wingScale: 1.45, flier: true };
const FLY_VIEW = { size: 5.6, cy: 0.05 };

/** Soft comet tail behind a flying firefly (white, tinted in the game): bright at the top, fading downwards. */
function trail(k) {
    const W = 32 * k, H = 128 * k, c = cv(W, H), g = c.getContext('2d');
    const body = lin(g, 0, 0, 0, H, [[0, 'rgba(255,255,255,0.95)'], [0.25, 'rgba(255,255,255,0.55)'], [1, 'rgba(255,255,255,0)']]);
    g.save(); g.beginPath(); g.moveTo(W / 2, 0);
    g.bezierCurveTo(W * 1.02, H * 0.08, W * 0.7, H * 0.6, W / 2, H); g.bezierCurveTo(W * 0.3, H * 0.6, -W * 0.02, H * 0.08, W / 2, 0);
    g.fillStyle = body; g.filter = `blur(${2 * k}px)`; g.fill(); g.restore();
    disc(g, W / 2, W * 0.45, W * 0.45, rad(g, W / 2, W * 0.45, 0, W * 0.45, [[0, 'rgba(255,255,255,0.9)'], [1, 'rgba(255,255,255,0)']]));
    return c;
}

/** Crown alone (meter, crown badges). */
function crownShot(w, h, k) {
    const s = stage({ span: 2, env: 0.8 });
    const c = crown(); c.position.set(0, 0, 0); c.rotation.set(0.25, 0, 0); s.add(c);
    const cam = front(w, h, 1.45, 0.28, { fov: 22, tilt: 0.2 });
    return shoot(s, cam, w * k, h * k);
}

// ------------------------------------------------------------------ the list: name -> size at scale 1, 9-slice, builder
const SPRITES = {
    frame: [200, 200, [64, 64, 64, 64], P.frame],
    cabinet: [192, 192, [62, 62, 62, 62], P.cabinet],
    shelf: [120, 104, [30, 30, 30, 30], P.shelf],
    slot: [96, 96, null, P.slot],
    plank: [128, 26, [16, 0, 16, 0], P.plank],
    jar_fill: [150, 180, null, P.jarFill],
    jar_beads: [150, 180, null, k => P.jarBeads(0, k)],
    jar_beads2: [150, 180, null, k => P.jarBeads(1, k)],
    jar_shine: [150, 180, null, k => P.jarShine(0, k)],
    jar_shine2: [150, 180, null, k => P.jarShine(1, k)],
    jar_rims: [150, 180, null, k => P.jarRims(0, k)],
    jar_rims2: [150, 180, null, k => P.jarRims(1, k)],
    jar_glass: [150, 180, null, P.jarGlass],
    dot: [48, 48, null, P.dot],
    coin: [64, 64, null, P.coin],
    btn: [96, 66, [30, 22, 30, 30], P.btn],
    btn_gloss: [96, 66, [30, 22, 30, 30], P.btnGloss],
    orb: [128, 128, null, P.orb],
    orb_gloss: [128, 128, null, P.orbGloss],
    panel: [84, 58, [28, 27, 28, 27], P.panel],
    crown: [96, 76, null, k => crownShot(96, 76, k)],
    // the King in layers (same framing): wings, lantern belly (white, tinted in the game), everything else
    king_wings: [192, 192, null, k => fireflyShot(king, 192, 192, k, KING_VIEW, isWing).c],
    king_abdomen: [192, 192, null, k => fireflyShot(king, 192, 192, k, KING_VIEW, isLantern).c],
    king_top: [192, 192, null, k => fireflyShot(king, 192, 192, k, KING_VIEW, m => !isWing(m) && !isLantern(m)).c],
    // the flying firefly in layers: wings (flap in the game), body, lantern (tinted)
    ff_wings: [64, 64, null, k => fireflyShot(flier, 64, 64, k, FLY_VIEW, isWing).c],
    ff_tail: [64, 64, null, k => fireflyShot(flier, 64, 64, k, FLY_VIEW, isLantern).c],
    ff_body: [64, 64, null, k => fireflyShot(flier, 64, 64, k, FLY_VIEW, m => !isWing(m) && !isLantern(m)).c],
    trail: [32, 128, null, trail],
    // icons of the help bag (boost_bag, boost_hint, ... see boosts.js)
    ...Object.fromEntries(Object.entries(BOOSTS).map(([n, f]) => [n, [96, 96, null, f]])),
    // the small pictures redrawn after the first set (same names and sizes as the old 2D ones), and the digits 0-9
    ...EXTRAS,
    ...LAST,
    ...DIGITS,
    // the title screen's forest: the 8 decorations, the badges' medal, the icons of "Trang trí" and "Trang chủ"
    ...FOREST,
    // the mascot in full colour
    mascot_king: [256, 256, null, k => mascot({ crown: true, mood: 'happy' }, 256, 256, k)],
    mascot_joy: [256, 256, null, k => mascot({ mood: 'joy', cheer: true }, 256, 256, k)],
    mascot_sad: [256, 256, null, k => mascot({ mood: 'sad', eyeY: -0.08 }, 256, 256, k)],
    mascot_wow: [256, 256, null, k => mascot({ mood: 'wow' }, 256, 256, k)],
};

// ------------------------------------------------------------------ old 2D sprites (until redrawn)
let legacy = null;
async function loadLegacy() {
    if (legacy) return legacy;
    const map = await (await fetch('legacy/atlas_map.json')).json();
    const img = new Image(); img.src = 'legacy/atlas.png'; await img.decode();
    legacy = { map, img };
    return legacy;
}
function legacySprite(name, k) {
    const f = legacy.map.frames[name], c = cv(f.w * k, f.h * k), g = c.getContext('2d');
    g.imageSmoothingQuality = 'high';
    g.drawImage(legacy.img, f.x, f.y, f.w, f.h, 0, 0, f.w * k, f.h * k);
    return c;
}

/** Renders every sprite at scale k: { name: { canvas, slice } }. */
export async function renderAll(k) {
    await loadLegacy();
    const out = {};
    for (const name in legacy.map.frames) {
        if (SPRITES[name]) continue;
        const f = legacy.map.frames[name];
        out[name] = { canvas: legacySprite(name, k), slice: f.slice ? f.slice.map(v => v * k) : undefined };
    }
    for (const name in SPRITES) {
        const [w, h, slice, build] = SPRITES[name];
        const c = build(k);
        if (c.width !== w * k || c.height !== h * k) throw new Error(`${name}: ${c.width}x${c.height}, expected ${w * k}x${h * k}`);
        out[name] = { canvas: c, slice: slice ? slice.map(v => v * k) : undefined };
    }
    return out;
}

/** Packs sprites in rows, tallest first, into a sheet W wide. */
export function pack(sprites, W, k) {
    const names = Object.keys(sprites).sort((a, b) => sprites[b].canvas.height - sprites[a].canvas.height || sprites[b].canvas.width - sprites[a].canvas.width);
    const PAD = 2 * k, frames = {};
    let x = PAD, y = PAD, rowH = 0;
    for (const n of names) {
        const { width: w, height: h } = sprites[n].canvas;
        if (x + w + PAD > W) { x = PAD; y += rowH + PAD; rowH = 0; }
        frames[n] = { x, y, w, h };
        if (sprites[n].slice) frames[n].slice = sprites[n].slice;
        x += w + PAD; rowH = Math.max(rowH, h);
    }
    const H = Math.ceil((y + rowH + PAD) / 32) * 32;          // any height: the game clamps the texture (no repeat, no mipmaps)
    const a = cv(W, H), c = a.getContext('2d');
    for (const n of names) c.drawImage(sprites[n].canvas, frames[n].x, frames[n].y);
    return { atlas: a, map: { size: [W, H], scale: k, frames } };
}

export { background };
