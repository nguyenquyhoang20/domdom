import { resources, ImageAsset, JsonAsset, SpriteFrame, Texture2D, Rect, Size, Vec2, Sprite, Node, Color, UITransform } from 'cc';

// Pictures of the game: assets/resources/art/atlas.png + atlas_map.json (all sprites) and bg.jpg (night forest).
// They are drawn by tools/art (open it in a browser, run SAVE()). Grey/white sprites are tinted with Sprite.color.

interface FrameDef { x: number; y: number; w: number; h: number; slice?: number[]; }

const frames: { [name: string]: SpriteFrame } = {};

function toTexture(img: ImageAsset): Texture2D {
    const tex = new Texture2D();
    tex.image = img;
    tex.setFilters(Texture2D.Filter.LINEAR, Texture2D.Filter.LINEAR);
    return tex;
}

/** Loads the atlas and the background, then calls done (also when something is missing, so the game still starts). */
export function loadArt(done: () => void) {
    let left = 3;
    let atlas: ImageAsset | null = null, map: { frames: { [n: string]: FrameDef } } | null = null;
    const finish = () => {
        if (--left > 0) return;
        if (atlas && map) {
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
    resources.load('art/atlas', ImageAsset, (err, a) => { if (err) console.error('art/atlas', err); else atlas = a; finish(); });
    resources.load('art/atlas_map', JsonAsset, (err, j) => { if (err) console.error('art/atlas_map', err); else map = j.json as any; finish(); });
    resources.load('art/bg', ImageAsset, (err, a) => {
        if (err) console.error('art/bg', err);
        else { const sf = new SpriteFrame(); sf.texture = toTexture(a); frames['bg'] = sf; }
        finish();
    });
}

export function hasArt(name: string): boolean { return !!frames[name]; }

/** A node with a sprite of the given picture, w x h design pixels. 9-sliced pictures stretch without blurring their edges. */
export function spr(parent: Node, name: string, w: number, h: number, x = 0, y = 0, color?: Color): Sprite {
    const n = new Node(name);
    n.layer = parent.layer;
    parent.addChild(n);
    const ui = n.addComponent(UITransform);
    const s = n.addComponent(Sprite);
    s.sizeMode = Sprite.SizeMode.CUSTOM;
    const f = frames[name];
    if (f) {
        if (f.insetLeft || f.insetTop || f.insetRight || f.insetBottom) s.type = Sprite.Type.SLICED;
        s.spriteFrame = f;
    }
    ui.setContentSize(w, h);
    n.setPosition(x, y, 0);
    if (color) s.color = color;
    return s;
}
