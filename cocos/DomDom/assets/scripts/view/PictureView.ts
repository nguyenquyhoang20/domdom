import { Node, Sprite, UITransform, Vec3, tween } from 'cc';
import { COLOR, WINDOW_ROWS } from '../config/GameConfig';
import { GameModel } from '../core/GameModel';
import { Px } from '../core/Types';
import { sizeSpr, spr } from './Art';
import { Layout } from './Layout';
import { clearChildren, hex, mixHex, mkNode } from './Widgets';

const ASLEEP = 0, AWAKE = 1, LIT = 2;

/** Night-sky colours: their lit beads get no halo and no shine, just the bead. */
function isNight(color: string): boolean {
    const k = hex(color);
    return k.r * 0.3 + k.g * 0.59 + k.b * 0.11 < 80;
}

/**
 * The night picture in its wooden frame: one bead per dot, drawn asleep (small, dimmed), awake (in the 3 rows being
 * lit, under a soft band of light) or lit (nearly touching its neighbours, true colour, a soft halo and a shine).
 */
export class PictureView {
    readonly node: Node;
    private readonly frame: Sprite;
    private readonly bands: Sprite[];
    private readonly glowLayer: Node;
    private readonly dotLayer: Node;
    private readonly shineLayer: Node;
    private beads: Sprite[] = [];
    private halos: Array<Sprite | null> = [];   // soft glow under each lit bead (none for night-sky colours)
    private shines: Array<Sprite | null> = [];  // small highlight on each lit bead
    private shown: number[] = [];           // state each bead was last drawn in (-1 = not yet)
    private lit: boolean[] = [];            // a firefly has landed on the dot
    private dot = 1;                        // size of one dot's square
    private rowLeft: number[] = [];         // dots of each row without a landed firefly
    /** Called when the last dot of picture row y gets its firefly. */
    onRowLit: ((y: number) => void) | null = null;
    private dirty = true;

    constructor(parent: Node, private readonly layout: Layout, private readonly model: GameModel) {
        const L = layout;
        this.node = mkNode('pic', parent, L.frame, L.frame, 0, L.picY);
        this.frame = spr(this.node, 'frame', L.frame, L.frame);
        this.bands = Array.from({ length: WINDOW_ROWS }, () => spr(this.node, 'band', L.picSize + 24, 20, 0, 0, hex(COLOR.firefly, 70)));
        this.glowLayer = mkNode('glow', this.node, L.picSize, L.picSize);
        this.dotLayer = mkNode('dots', this.node, L.picSize, L.picSize);
        this.shineLayer = mkNode('shines', this.node, L.picSize, L.picSize);
    }

    /** Moves and sizes the frame after Layout.fit(). */
    place() {
        const L = this.layout;
        this.node.setPosition(0, L.picY, 0);
        this.node.getComponent(UITransform)!.setContentSize(L.frame, L.frame);
        sizeSpr(this.frame, L.frame, L.frame);
    }

    /**
     * Creates one bead per dot of the current level, with its halo and shine already in place but see-through: they
     * only take their colour when the dot lights up. Made now, all together, each layer's pictures sit side by side in
     * the drawing buffers and the whole picture is drawn in a few batches; made one by one during play, between the
     * fireflies that come and go, they ended up spread over the buffers and cost a batch each (Màn 100: ~135).
     */
    build() {
        const m = this.model;
        this.dot = this.layout.picSize / Math.max(m.W, m.H);
        clearChildren(this.glowLayer);
        clearChildren(this.dotLayer);
        clearChildren(this.shineLayer);
        this.beads = [];
        this.halos = [];
        this.shines = [];
        this.shown = [];
        this.lit = [];
        this.rowLeft = new Array(m.H).fill(0);
        const c = this.dot;
        const glows = m.px.map(p => !isNight(m.pal[p.c]));
        m.px.forEach((p, i) => {
            const pos = this.local(p);
            this.halos.push(glows[i] ? spr(this.glowLayer, 'glow', c * 1.7, c * 1.7, pos.x, pos.y, hex(m.pal[p.c], 0)) : null);
        });
        for (const p of m.px) {
            const pos = this.local(p);
            this.beads.push(spr(this.dotLayer, 'dot', c * 0.72, c * 0.72, pos.x, pos.y));
            this.shown.push(-1);
            this.lit.push(false);
            this.rowLeft[p.y]++;
        }
        m.px.forEach((p, i) => {
            const pos = this.local(p);
            this.shines.push(glows[i] ? spr(this.shineLayer, 'dot', c * 0.34, c * 0.34, pos.x - c * 0.14, pos.y + c * 0.15, hex(m.pal[p.c], 0)) : null);
        });
        this.dirty = true;
    }

    /** A firefly landed on dot p. */
    light(p: Px) {
        const i = p.y * this.model.W + p.x;
        if (this.lit[i]) return;
        this.lit[i] = true;
        this.dirty = true;
        if (--this.rowLeft[p.y] === 0 && this.onRowLit) this.onRowLit(p.y);
    }

    /** Size of one dot on screen. */
    get dotSize(): number { return this.dot; }

    /** The finished picture: a wave of light runs over every bead, from the bottom-left corner to the top-right. */
    celebrate() {
        const m = this.model, step = 0.9 / Math.max(1, m.W + m.H - 2);
        m.px.forEach((p, i) => {
            const b = this.beads[i];
            if (!b || !b.node.isValid) return;
            tween(b.node).delay((p.x + m.H - 1 - p.y) * step)
                .to(0.12, { scale: new Vec3(1.3, 1.3, 1) }, { easing: 'sineOut' })
                .to(0.24, { scale: new Vec3(1, 1, 1) }, { easing: 'sineIn' })
                .start();
        });
    }

    /** The awake rows may have moved. */
    markDirty() { this.dirty = true; }

    /** Centre of dot p in screen (design) coordinates. */
    world(p: Px): Vec3 { return this.local(p).add3f(0, this.layout.picY, 0); }

    /** Brings every bead up to date; cheap when nothing changed. Call once per frame. */
    redraw() {
        if (!this.dirty || !this.beads.length) return;
        this.dirty = false;
        const m = this.model;
        const win = m.state === 'play' ? m.windowRows() : [];
        const c = this.dot, oy = m.H * c / 2;
        this.bands.forEach((b, i) => {
            b.node.active = i < win.length;
            if (i < win.length) {
                b.node.setPosition(0, oy - (win[i] + 0.5) * c, 0);
                b.node.getComponent(UITransform)!.setContentSize(m.W * c + 24, c * 1.7);
            }
        });
        for (let i = 0; i < m.px.length; i++) {
            const p = m.px[i];
            const st = this.lit[i] ? LIT : win.indexOf(p.y) >= 0 ? AWAKE : ASLEEP;
            if (this.shown[i] === st) continue;
            const was = this.shown[i];
            this.shown[i] = st;
            const s = this.beads[i], col = m.pal[p.c], ui = s.node.getComponent(UITransform)!;
            if (st === LIT) {
                ui.setContentSize(c * 0.98, c * 0.98);
                s.color = hex(col);
                const glow = this.halos[i], shine = this.shines[i];          // night-sky colours have neither
                if (glow) glow.color = hex(col, 72);
                if (shine) shine.color = mixHex(col, '#ffffff', 0.5, 140);
                const halo = glow ? glow.node : null;
                if (was >= 0) {            // just landed: a little flash
                    if (halo) {
                        halo.setScale(1.7, 1.7, 1);
                        tween(halo).to(0.35, { scale: new Vec3(1, 1, 1) }, { easing: 'sineOut' }).start();
                    }
                    s.node.setScale(1.5, 1.5, 1);
                    tween(s.node).to(0.25, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' }).start();
                }
            } else if (st === AWAKE) {
                ui.setContentSize(c * 0.84, c * 0.84);
                s.color = mixHex(col, '#0b1030', 0.25);
            } else {
                ui.setContentSize(c * 0.72, c * 0.72);
                s.color = mixHex(col, '#0b1030', 0.5);
            }
        }
    }

    /** Centre of dot p inside the frame. */
    private local(p: Px): Vec3 {
        const c = this.dot, m = this.model;
        return new Vec3(-m.W * c / 2 + (p.x + 0.5) * c, m.H * c / 2 - (p.y + 0.5) * c, 0);
    }
}
