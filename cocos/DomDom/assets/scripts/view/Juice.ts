import { Node, UIOpacity, Vec3, tween } from 'cc';
import { DESIGN_H, DESIGN_W } from '../config/GameConfig';
import { L } from '../services/I18n';
import { haptic } from '../services/Haptics';
import { sound } from '../services/Sound';
import { spr } from './Art';
import { clearChildren, destroyDeep, hex, mixHex, mkLabel, mkNode, shadowed } from './Widgets';

// Extra feedback on top of Effects.ts ("juice"):
//  - a picture row is fully lit: a band of light sweeps along it with a few sparkles, and the next note of the
//    picture's tune plays (Tranh biết hát);
//  - rows completed quickly one after another build a combo: at the 3rd, 5th, 7th, 10th and
//    14th row (then every 5th) a praise word pops up ("Hay lắm!" … "Thần sầu!"), bigger and warmer each time.
//    At most one word every 0.9 s: a King that completes many rows at once shows only the best one;
//  - the King's swarm bursts: a shock wave of light, a deep whoosh and a short screen shake.
// With the system's "reduce motion" setting on there is no shake (the rest are quick fades).

/** The system asks for less motion (Windows animations off, iOS/Android "reduce motion"). */
export function reducedMotion(): boolean {
    try {
        return typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch (e) {
        return false;
    }
}

const PRAISE_VI = ['Hay lắm!', 'Tuyệt vời!', 'Xuất sắc!', 'Siêu đỉnh!', 'Thần sầu!'];
const PRAISE_EN = ['Nice!', 'Great!', 'Excellent!', 'Amazing!', 'Legendary!'];
const PRAISE_COL = ['#9fe8ff', '#8dffb8', '#ffe14d', '#ffab4d', '#ff7ad9'];
/** Rows lit less than this many seconds apart keep the combo going. */
const COMBO_GAP = 1.6;
/** Combo lengths that show praise word 0, 1, 2…; after the last one, the last word every 5 rows. */
const PRAISE_AT = [3, 5, 7, 10, 14];
/** Shortest time between two praise words. */
const PRAISE_GAP = 0.9;

export class Juice {
    readonly root: Node;
    private time = 0;
    private lastRow = -99;
    private streak = 0;
    private songLevel = 0;                    // whose tune the rows sing
    private rowCount = 0;                     // rows lit in this level: the next note of the tune
    private praiseNode: Node | null = null;
    private pending: { level: number; at: Vec3 } | null = null;
    private lastPraise = -99;
    private shakeLeft = 0;
    private shakeDur = 0;
    private shakeAmp = 0;
    /** Called when a praise word really shows (daily quest "Xuất sắc!"). */
    onPraise: ((level: number) => void) | null = null;

    /** shakeTarget: the node moved by the screen shake (the whole play screen). */
    constructor(parent: Node, private readonly shakeTarget: Node) {
        this.root = mkNode('juice', parent, DESIGN_W, DESIGN_H);
    }

    /** Removes everything on screen and ends any combo or shake (new level). */
    clear() {
        clearChildren(this.root);
        this.praiseNode = null;
        this.pending = null;
        this.lastPraise = -99;
        this.streak = 0;
        this.rowCount = 0;
        this.lastRow = -99;
        this.shakeLeft = 0;
        this.shakeTarget.setPosition(0, 0, 0);
    }

    /** The level about to be played: its rows sing its tune from the first note. */
    setSong(level: number) { this.songLevel = level; this.rowCount = 0; }

    update(dt: number) {
        this.time += dt;
        if (this.pending && this.time - this.lastPraise >= PRAISE_GAP) {
            const p = this.pending;
            this.pending = null;
            this.lastPraise = this.time;
            this.praise(p.level, p.at);
        }
        if (this.shakeLeft > 0) {
            this.shakeLeft = Math.max(0, this.shakeLeft - dt);
            const a = this.shakeAmp * (this.shakeLeft / this.shakeDur);
            this.shakeTarget.setPosition(a > 0.3 ? (Math.random() * 2 - 1) * a : 0, a > 0.3 ? (Math.random() * 2 - 1) * a : 0, 0);
        }
    }

    /**
     * A picture row is fully lit. left/right: centres of its first and last dot; dot: dot size; colors: the row's
     * colours (for the sparkles); praiseAt: where combo words appear.
     */
    rowLit(left: Vec3, right: Vec3, dot: number, colors: string[], praiseAt: Vec3) {
        this.streak = this.time - this.lastRow < COMBO_GAP ? this.streak + 1 : 1;
        this.lastRow = this.time;
        sound.songNote(this.songLevel, this.rowCount++);
        haptic('row');

        // the band of light
        const dur = 0.4;
        const band = mkNode('sweep', this.root, 10, 10, left.x - dot, left.y);
        spr(band, 'glow', dot * 3.4, dot * 2.4, 0, 0, hex('#ffffff', 150));
        spr(band, 'spark', dot * 1.6, dot * 1.6, 0, 0, hex('#ffffff'));
        tween(band).to(dur, { position: new Vec3(right.x + dot, right.y, 0) }, { easing: 'sineInOut' })
            .call(() => destroyDeep(band)).start();

        // sparkles popping where the band passes
        const span = right.x - left.x;
        const k = Math.min(7, Math.max(3, Math.round(span / (dot * 3))));
        for (let i = 0; i < k; i++) {
            const f = (i + 0.5) / k;
            const s = spr(this.root, 'star', dot * 1.3, dot * 1.3, left.x + span * f, left.y + (Math.random() - 0.5) * dot,
                mixHex(colors[i % colors.length] || '#ffffff', '#ffffff', 0.55)).node;
            s.setScale(0, 0, 1);
            s.angle = Math.random() * 90;
            tween(s).delay(dur * f)
                .to(0.16, { scale: new Vec3(1.25, 1.25, 1) }, { easing: 'backOut' })
                .to(0.34, { scale: new Vec3(0, 0, 1), position: new Vec3(s.position.x, s.position.y + dot * 1.2, 0), angle: s.angle + 90 }, { easing: 'sineIn' })
                .call(() => destroyDeep(s)).start();
        }

        const last = PRAISE_AT[PRAISE_AT.length - 1];
        let level = PRAISE_AT.indexOf(this.streak);
        if (level < 0 && this.streak > last && (this.streak - last) % 5 === 0) level = PRAISE_AT.length - 1;
        if (level >= 0 && (!this.pending || level > this.pending.level)) this.pending = { level, at: praiseAt };
    }

    /** A praise word for a combo (level 0 = "Hay lắm!" … 4 = "Thần sầu!"). */
    praise(level: number, at: Vec3) {
        if (this.praiseNode && this.praiseNode.isValid) destroyDeep(this.praiseNode);
        const col = PRAISE_COL[level];
        const n = this.praiseNode = mkNode('praise', this.root, 10, 10, at.x, at.y);
        spr(n, 'glow', 360 + level * 40, 150 + level * 15, 0, 0, hex(col, 90));
        const l = mkLabel(n, L(PRAISE_VI[level], PRAISE_EN[level]), 50 + level * 6, hex(col));
        l.enableOutline = true;
        l.outlineColor = hex('#2a1040');
        l.outlineWidth = 4;
        shadowed(l, 220);
        for (let i = 0; i < 10; i++) {
            const a = (i / 10) * Math.PI * 2 + Math.random() * 0.3, r = 150 + Math.random() * 60;
            const s = spr(n, i % 2 ? 'spark' : 'star', 34, 34, 0, 0, mixHex(col, '#ffffff', 0.4)).node;
            tween(s).to(0.55, { position: new Vec3(Math.cos(a) * r, Math.sin(a) * r * 0.55, 0), scale: new Vec3(0.2, 0.2, 1) }, { easing: 'sineOut' })
                .call(() => destroyDeep(s)).start();
        }
        const op = n.addComponent(UIOpacity);
        n.setScale(0.3, 0.3, 1);
        n.angle = (Math.random() - 0.5) * 12;
        tween(n).to(0.22, { scale: new Vec3(1.15, 1.15, 1) }, { easing: 'backOut' })
            .to(0.1, { scale: new Vec3(1, 1, 1) })
            .delay(0.45)
            .to(0.4, { position: new Vec3(at.x, at.y + 50, 0) }, { easing: 'sineIn' })
            .start();
        tween(op).delay(0.77).to(0.4, { opacity: 0 }).call(() => {
            if (this.praiseNode === n) this.praiseNode = null;
            destroyDeep(n);
        }).start();
        sound.praise(level);
        if (this.onPraise) this.onPraise(level);
    }

    /** The King's swarm bursts at `at`: a shock wave of light, a whoosh and a short shake. */
    shockwave(at: Vec3, col: string) {
        const wave = mkNode('wave', this.root, 10, 10, at.x, at.y);
        spr(wave, 'ring', 80, 80, 0, 0, mixHex(col, '#ffffff', 0.5));
        const wop = wave.addComponent(UIOpacity);
        wave.setScale(0.3, 0.3, 1);
        tween(wave).to(0.6, { scale: new Vec3(10, 10, 1) }, { easing: 'sineOut' }).call(() => destroyDeep(wave)).start();
        tween(wop).to(0.6, { opacity: 0 }, { easing: 'sineIn' }).start();

        const flash = mkNode('flash', this.root, 10, 10, at.x, at.y);
        spr(flash, 'glow', 300, 300, 0, 0, mixHex(col, '#ffffff', 0.6, 160));
        const fop = flash.addComponent(UIOpacity);
        flash.setScale(0.5, 0.5, 1);
        tween(flash).to(0.35, { scale: new Vec3(3.2, 3.2, 1) }, { easing: 'sineOut' }).call(() => destroyDeep(flash)).start();
        tween(fop).to(0.35, { opacity: 0 }).start();

        sound.whoosh();
        this.shake(10, 0.35);
    }

    /** Shakes the play screen (skipped when the system asks for less motion). */
    shake(amp: number, dur: number) {
        if (reducedMotion()) return;
        this.shakeAmp = amp;
        this.shakeDur = this.shakeLeft = dur;
    }
}
