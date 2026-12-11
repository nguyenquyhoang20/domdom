import { Color, Label, Node, UIOpacity, UITransform, Vec3, tween } from 'cc';
import { COLOR, HUD } from '../config/GameConfig';
import { spr } from './Art';
import { Layout } from './Layout';
import { destroyDeep, hex, mkLabel, mkNode, shadowed } from './Widgets';

/**
 * How a message waits for its turn (design/ux/hud.md, "Phản hồi & thông báo"):
 *  - 'now'   answer to something the player just did: shows at once, even over a popup, replacing what is shown.
 *  - 'tip'   sent by the game (level start, tips): waits for the screen to be free; dropped after waiting too long.
 *  - 'must'  important explanation: waits like a tip but is never dropped.
 */
export type ToastKind = 'now' | 'tip' | 'must';

interface Item { msg: string; dur: number; kind: ToastKind; waited: number; }

/** Which half of the picture is free of the 2 rows being lit. */
export type ToastZone = 'top' | 'bottom';

/** One short message at a time over the half of the picture that is not being lit; tap it to dismiss it. */
export class Toaster {
    private current: { node: Node; item: Item; left: number } | null = null;
    private queue: Item[] = [];

    /**
     * zone() = where the message may go now; lowGap() = half the free width between the buttons beside the
     * lower half of the picture.
     */
    constructor(private readonly root: Node, private readonly layout: Layout,
                private readonly zone: () => ToastZone, private readonly lowGap: () => number) { }

    show(msg: string, dur = 1.8, kind: ToastKind = 'now') {
        const item: Item = { msg, dur, kind, waited: 0 };
        if (kind === 'now') {
            // a "must" message that gets interrupted comes back afterwards
            if (this.current && this.current.item.kind === 'must') this.queue.unshift(this.current.item);
            this.open(item);
        } else {
            this.queue.push(item);
        }
    }

    /** Forgets every message (new level). */
    clear() {
        this.queue = [];
        if (this.current) { destroyDeep(this.current.node); this.current = null; }
    }

    /** Call every frame. blocked = a popup is open: waiting messages hold on until it closes. */
    update(dt: number, blocked: boolean) {
        if (this.current) {
            this.current.left -= dt;
            if (this.current.left <= 0) this.fadeOut();
        }
        if (blocked) return;
        for (const it of this.queue) it.waited += dt;
        this.queue = this.queue.filter(it => it.kind !== 'tip' || it.waited <= HUD.tipMaxWait);
        if (!this.current && this.queue.length) this.open(this.queue.shift()!);
    }

    private open(item: Item) {
        if (this.current) destroyDeep(this.current.node);
        const L = this.layout, top = this.zone() === 'top';
        const w = top ? 640 : Math.min(640, 2 * this.lowGap());
        const n = mkNode('toast', this.root, w, 100);
        const bg = spr(n, 'panel', w, 100, 0, 0, new Color(255, 255, 255, 240));
        const label: Label = shadowed(mkLabel(n, item.msg, HUD.toastFont, hex(COLOR.text), 0, 0, true, w - 40));
        label.updateRenderData(true);                              // measure the wrapped text
        const h = Math.max(64, label.node.getComponent(UITransform)!.height + 28);
        n.getComponent(UITransform)!.setContentSize(w, h);
        bg.node.getComponent(UITransform)!.setContentSize(w, h);
        const y = top ? L.picY + L.frame / 2 - 30 - h / 2 : L.picY - L.frame / 2 + 36 + h / 2;
        n.setPosition(0, y, 0);
        n.addComponent(UIOpacity);
        n.setScale(0.9, 0.9, 1);
        tween(n).to(0.15, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' }).start();
        n.on(Node.EventType.TOUCH_END, () => { if (this.current && this.current.node === n) this.fadeOut(); });
        this.current = { node: n, item, left: item.dur };
    }

    private fadeOut() {
        if (!this.current) return;
        const n = this.current.node;
        this.current = null;
        const op = n.getComponent(UIOpacity)!;
        tween(op).to(0.3, { opacity: 0 }).call(() => destroyDeep(n)).start();
    }
}
