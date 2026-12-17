import { BlockInputEvents, Graphics, Node, Vec3, tween } from 'cc';
import { COLOR } from '../config/GameConfig';
import { spr } from './Art';
import { destroyDeep, hex, mkButton, mkLabel, mkNode, shadowed } from './Widgets';

/** A button at the bottom of a popup. keep = the popup stays open (onClick gets close() to close it itself). */
export interface ModalButton {
    label: string;
    primary?: boolean;
    keep?: boolean;
    onClick?: (close: () => void) => void;
    /** Gets the button once it is made (to put a red dot on it). */
    made?: (btn: Node, w: number, h: number) => void;
}

export interface ModalOptions {
    /** Back button (Android) / Esc while this popup is on top. Default: close it. */
    onBack?: (close: () => void) => void;
    /** Runs when the popup is closed by a button or by Back (not when closeAll() clears everything). */
    onClose?: () => void;
}

interface Entry { node: Node; close: () => void; opts: ModalOptions; }

/** Popups: a card over a dark overlay that blocks the game underneath. Several can be stacked. */
export class ModalLayer {
    private stack: Entry[] = [];

    constructor(private readonly root: Node) { }

    /** Any popup on screen (the game is paused while one is). */
    get isOpen(): boolean { return this.stack.length > 0; }

    /** Opens a popup; build() adds custom content to the card. Returns a function that closes it. */
    show(title: string, text: string, buttons: ModalButton[], height: number,
         build?: (card: Node) => void, opts: ModalOptions = {}): () => void {
        const ov = mkNode('modal', this.root, 2000, 4000);
        ov.addComponent(BlockInputEvents);
        const og = ov.addComponent(Graphics);
        og.fillColor = hex(COLOR.overlay, 170); og.rect(-1000, -2000, 2000, 4000); og.fill();

        let closed = false;
        const close = () => {
            if (closed) return;
            closed = true;
            this.stack = this.stack.filter(e => e.node !== ov);
            destroyDeep(ov);
            if (opts.onClose) opts.onClose();
        };
        this.stack.push({ node: ov, close, opts });

        const card = mkNode('card', ov, 620, height, 0, 20);
        spr(card, 'card', 620, height);
        const t = mkLabel(card, title, 40, hex(COLOR.gold), 0, height / 2 - 62);
        t.enableOutline = true; t.outlineColor = hex(COLOR.titleOutline); t.outlineWidth = 3;
        shadowed(t, 200);
        if (text) shadowed(mkLabel(card, text, 24, hex(COLOR.textSoft), 0, height / 2 - 142, true, 520));
        if (build) build(card);

        const gap = 14;
        const bw = Math.min(250, (540 - (buttons.length - 1) * gap) / buttons.length);
        buttons.forEach((b, i) => {
            const x = -((buttons.length - 1) * (bw + gap)) / 2 + i * (bw + gap);
            const btn = mkButton(card, b.label, bw, 72, x, -height / 2 + 72, hex(b.primary ? COLOR.accent : COLOR.button), hex(COLOR.text), () => {
                if (b.keep) { if (b.onClick) b.onClick(close); return; }
                close();
                if (b.onClick) b.onClick(close);
            }, bw < 180 ? 22 : 26);
            if (b.made) b.made(btn.node, bw, 72);
        });
        card.setScale(0.85, 0.85, 1);
        tween(card).to(0.2, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' }).start();
        return close;
    }

    /** Back button: handled by the popup on top. Returns false when no popup is open. */
    back(): boolean {
        const top = this.stack[this.stack.length - 1];
        if (!top) return false;
        if (top.opts.onBack) top.opts.onBack(top.close); else top.close();
        return true;
    }

    /** Closes every popup at once (new level), without running their onClose. */
    closeAll() {
        this.stack.forEach(e => destroyDeep(e.node));
        this.stack = [];
    }
}
