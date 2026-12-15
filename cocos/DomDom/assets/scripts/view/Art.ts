import { resources, director, ImageAsset, JsonAsset, SpriteFrame, Texture2D, Rect, Size, Vec2, Sprite, Node, Color, UITransform } from 'cc';

// Pictures of the game: assets/resources/art/atlas.png + atlas_map.json (all sprites) and bg.jpg (night meadow), each
// also twice as sharp (atlas_hd, bg_hd) for phones that can hold it. Drawn by tools/art3d (3D shapes rendered in the
// browser, SAVE() in its page). Grey/white sprites are tinted with Sprite.color.

interface FrameDef { x: number; y: number; w: number; h: number; slice?: number[]; }
interface AtlasMap { size: number[]; scale?: number; frames: { [n: string]: FrameDef }; }

const frames: { [name: string]: SpriteFrame } = {};
/** Texture pixels per design pixel of the loaded atlas (2 for atlas_hd). 9-sliced sprites are drawn at this size, then scaled down. */
let atlasScale = 1;
/** The sharp pictures were asked for but this device cannot hold them (or they are missing). */
let hdBlocked = false;
/** Largest texture side the device takes (0 = unknown). */
function maxTexture(): number {
    try { return director.root!.device.capabilities.maxTextureSize || 0; } catch (e) { return 0; }
}

function toTexture(img: ImageAsset): Texture2D {
    const tex = new Texture2D();
    tex.image = img;
    tex.setFilters(Texture2D.Filter.LINEAR, Texture2D.Filter.LINEAR);
    // the sheets are not powers of two: no repeat (needed by WebGL 1)
    tex.setWrapMode(Texture2D.WrapMode.CLAMP_TO_EDGE, Texture2D.WrapMode.CLAMP_TO_EDGE);
    return tex;
}

/**
 * Loads the atlas and the background, then calls done (also when something is missing, so the game still starts).
 * hd: the sharp pictures (falls back to the normal ones when the device cannot hold the sheet or it is missing).
 */
export function loadArt(done: () => void, hd = true) {
    const sfx = hd ? '_hd' : '';
    resources.load('art/atlas' + sfx + '_map', JsonAsset, (err, j) => {
        const map = !err && j ? j.json as AtlasMap : null;
        const max = maxTexture();
        if (hd && (!map || (max > 0 && Math.max(map.size[0], map.size[1]) > max))) { hdBlocked = true; loadArt(done, false); return; }
        if (!map) console.error('art/atlas_map', err);
        let left = 2;
        let atlas: ImageAsset | null = null;
        const finish = () => {
            if (--left > 0) return;
            if (atlas && map) {
                atlasScale = map.scale || 1;
                const tex = toTexture(atlas);
                for (const name in map.frames) {
                    const f = map.frames[name], sf = new SpriteFrame();
                    const s = f.slice || [0, 0, 0, 0];
                    sf.reset({
                        texture: tex, rect: new Rect(f.x, f.y, f.w, f.h), originalSize: new Size(f.w, f.h), offset: new Vec2(0, 0),
                        borderLeft: s[0], borderTop: s[1], borderRight: s[2], borderBottom: s[3],
                    });
                    frames[name] = sf;
                }
            }
            done();
        };
        resources.load('art/atlas' + sfx, ImageAsset, (e, a) => { if (e) console.error('art/atlas' + sfx, e); else atlas = a; finish(); });
        resources.load('art/bg' + sfx, ImageAsset, (e, a) => {
            if (e) console.error('art/bg' + sfx, e);
            else { const sf = new SpriteFrame(); sf.texture = toTexture(a); frames['bg'] = sf; }
            finish();
        });
    });
}

export function hasArt(name: string): boolean { return !!frames[name]; }

/** True when the sharp pictures (atlas_hd) are the ones loaded. */
export function artIsHd(): boolean { return atlasScale > 1; }

/** True when the sharp pictures were asked for at launch but this device could not take them. */
export function artHdBlocked(): boolean { return hdBlocked; }

/** Width / height of a picture (0 when it is missing). */
export function artAspect(name: string): number {
    const f = frames[name];
    if (!f) return 0;
    const r = f.rect;
    return r.height ? r.width / r.height : 0;
}

/** A node with a sprite of the given picture, w x h design pixels. 9-sliced pictures stretch without blurring their edges. */
export function spr(parent: Node, name: string, w: number, h: number, x = 0, y = 0, color?: Color): Sprite {
    const n = new Node(name);
    n.layer = parent.layer;
    parent.addChild(n);
    n.addComponent(UITransform);
    const s = n.addComponent(Sprite);
    s.sizeMode = Sprite.SizeMode.CUSTOM;
    const f = frames[name];
    if (f) {
        if (f.insetLeft || f.insetTop || f.insetRight || f.insetBottom) s.type = Sprite.Type.SLICED;
        s.spriteFrame = f;
    }
    sizeSpr(s, w, h);
    n.setPosition(x, y, 0);
    if (color) s.color = color;
    return s;
}

/**
 * Sets a sprite's size in design pixels. A 9-sliced sprite of a sharp atlas keeps its borders as wide as on the
 * normal atlas: its node is made atlasScale times larger, then scaled down by as much.
 */
export function sizeSpr(s: Sprite, w: number, h: number) {
    const k = s.type === Sprite.Type.SLICED ? atlasScale : 1;
    s.node.getComponent(UITransform)!.setContentSize(w * k, h * k);
    if (k !== 1) s.node.setScale(1 / k, 1 / k, 1);
}
