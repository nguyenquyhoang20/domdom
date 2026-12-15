import { BlockInputEvents, Color, EventTouch, Graphics, Label, Node, UIOpacity, UITransform, Vec3, tween } from 'cc';
import { COLOR, HUD } from '../config/GameConfig';
import { sizeSpr, spr } from './Art';
import { destroyDeep, hex, mkLabel, mkNode, shadowed } from './Widgets';
import { L } from '../services/I18n';

/** A rectangle in design pixels (origin at the screen centre): centre (x, y) and size. */
export interface Rect { x: number; y: number; w: number; h: number; }

/** One step of the tutorial as the player sees it. */
export interface CoachStep {
    /** Bubble text; lines of at most ~28 characters, separated by \n. */
    text: string;
    /** Area kept bright; null = the whole screen is dimmed. */
    hole: Rect | null;
    /** A hand points at the hole, with a ripple: "tap here". */
    hand?: boolean;
    /** Tap inside the hole. Not set = the hole is only shown, not tappable. */
    onHole?: () => void;
    /** Any other tap ("continue"). Not set = other taps are ignored. */
    onTap?: () => void;
    /** "Chạm để tiếp tục" under the text. */
    tapHint?: boolean;
}

const PAD = 10;                 // margin between the hole and what it shows
const GUARD = 0.35;             // seconds after a step appears during which taps are ignored (no accidental double tap)

/**
 * Coach marks of the tutorial: the screen dimmed except one area (the "hole"), a pulsing gold frame round it, a
 * pointing hand, a text bubble and a "Bỏ qua" (skip) button. It blocks every touch and turns them into the step's
 * onHole / onTap, so the game underneath only does what the tutorial allows.
 */
export class Coach {
    private root: Node | null = null;
    private shownAt = 0;

    constructor(private readonly parent: Node, private readonly screenH: () => number, private readonly onSkip: () => void) { }

    get visible(): boolean { return !!this.root; }

    show(step: CoachStep) {
        this.hide();
        const H = this.screenH(), top = H / 2;
        const root = this.root = mkNode('coach', this.parent, 2000, 4000);
        root.addComponent(BlockInputEvents);
        this.shownAt = Date.now();

        // dim everything except the hole
        const g = root.addComponent(Graphics);
        g.fillColor = hex(COLOR.overlay, 165);
        const h = step.hole;
        if (!h) g.rect(-1000, -2000, 2000, 4000);
        else {
            const l = h.x - h.w / 2 - PAD, r = h.x + h.w / 2 + PAD, b = h.y - h.h / 2 - PAD, t = h.y + h.h / 2 + PAD;
            g.rect(-1000, t, 2000, 2000 - t);
            g.rect(-1000, -2000, 2000, b + 2000);
            g.rect(-1000, b, l + 1000, t - b);
            g.rect(r, b, 1000 - r, t - b);
        }
        g.fill();

        if (h) {
            const frame = mkNode('frame', root, h.w + 2 * PAD, h.h + 2 * PAD, h.x, h.y);
            const fg = frame.addComponent(Graphics);
            fg.lineWidth = 5; fg.strokeColor = hex(COLOR.firefly);
            fg.roundRect(-h.w / 2 - PAD, -h.h / 2 - PAD, h.w + 2 * PAD, h.h + 2 * PAD, 18); fg.stroke();
            const op = frame.addComponent(UIOpacity);
            tween(op).repeatForever(tween<UIOpacity>().to(0.6, { opacity: 110 }).to(0.6, { opacity: 255 })).start();
            if (step.hand) this.pointAt(root, h);
        }

        this.bubble(root, step, h, top);

        // skip, top right (stops the touch so it does not also count as "continue")
        const skip = mkNode('skip', root, 150, 64, 270, top - 60);
        shadowed(mkLabel(skip, L('Bỏ qua ›', 'Skip ›'), HUD.minFont, hex(COLOR.textSoft)));
        skip.on(Node.EventType.TOUCH_END, (e: EventTouch) => { e.propagationStopped = true; this.onSkip(); });

        root.on(Node.EventType.TOUCH_END, (e: EventTouch) => {
            if (Date.now() - this.shownAt < GUARD * 1000) return;
            const p = e.getUILocation();
            const at = root.getComponent(UITransform)!.convertToNodeSpaceAR(new Vec3(p.x, p.y, 0));
            const inHole = !!h && Math.abs(at.x - h.x) <= h.w / 2 + PAD && Math.abs(at.y - h.y) <= h.h / 2 + PAD;
            if (inHole && step.onHole) step.onHole();
            else if (step.onTap) step.onTap();
        });
    }

    hide() {
        if (this.root) destroyDeep(this.root);
        this.root = null;
    }

    /** Hand under the hole pointing up at it, bobbing, with a ripple where the finger touches. */
    private pointAt(root: Node, h: Rect) {
        const tip = new Vec3(h.x + 6, h.y - Math.min(h.h * 0.25, 30), 0);
        const ripple = mkNode('ripple', root, 90, 90, tip.x, tip.y);
        spr(ripple, 'ring', 90, 90, 0, 0, hex(COLOR.firefly));
        const rop = ripple.addComponent(UIOpacity);
        ripple.setScale(0.3, 0.3, 1);
        tween(ripple).repeatForever(tween<Node>()
            .to(0.9, { scale: new Vec3(1.2, 1.2, 1) }, { easing: 'sineOut' })
            .call(() => ripple.setScale(0.3, 0.3, 1))).start();
        tween(rop).repeatForever(tween<UIOpacity>().to(0.9, { opacity: 0 }).call(() => { rop.opacity = 255; })).start();

        // The fingertip is at the top centre of the picture, ~11 % below its top edge: it touches the ripple ~6 px below its centre.
        const W = 78, Hh = 100, y0 = tip.y - Hh / 2 + 5;
        const hand = mkNode('hand', root, W, Hh, tip.x + 4, y0);
        spr(hand, 'hand', W, Hh);
        tween(hand).repeatForever(tween<Node>()
            .to(0.45, { position: new Vec3(tip.x + 4, y0 - 18, 0) }, { easing: 'sineOut' })
            .to(0.45, { position: new Vec3(tip.x + 4, y0, 0) }, { easing: 'sineIn' })).start();
    }

    /** The text bubble: above the hole when there is room, else below it; centred when there is no hole. */
    private bubble(root: Node, step: CoachStep, h: Rect | null, top: number) {
        const w = 640;
        const n = mkNode('bubble', root, w, 100);
        const bg = spr(n, 'panel', w, 100, 0, 0, new Color(255, 255, 255, 245));
        const label: Label = shadowed(mkLabel(n, step.text, HUD.toastFont, hex(COLOR.text), 0, 0, true, w - 48));
        label.updateRenderData(true);
        const th = label.node.getComponent(UITransform)!.height;
        let hint: Label | null = null;
        if (step.tapHint) hint = shadowed(mkLabel(n, L('Chạm để tiếp tục', 'Tap to continue'), 22, hex(COLOR.gold), 0, 0, true));
        const bh = Math.max(80, th + 36 + (hint ? 34 : 0));
        n.getComponent(UITransform)!.setContentSize(w, bh);
        sizeSpr(bg, w, bh);
        label.node.setPosition(0, hint ? 17 : 0, 0);
        if (hint) {
            hint.node.setPosition(0, -bh / 2 + 26, 0);
            const op = hint.node.addComponent(UIOpacity);
            tween(op).repeatForever(tween<UIOpacity>().to(0.7, { opacity: 120 }).to(0.7, { opacity: 255 })).start();
        }

        let y = 120;
        if (h) {
            const above = h.y + h.h / 2 + PAD + 24 + bh / 2, below = h.y - h.h / 2 - PAD - 24 - bh / 2;
            const handRoom = 110;                                     // the hand hangs under a tappable hole
            y = above + bh / 2 < top - 110 ? above : below - (step.hand ? handRoom : 0);
        }
        n.setPosition(0, y, 0);
        n.setScale(0.9, 0.9, 1);
        tween(n).to(0.18, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' }).start();
    }
}
