import { Graphics, Label, Node, Tween, UIOpacity, Vec3, tween } from 'cc';
import { COLOR, DESIGN_W, HUD, PAD_GAP, PAD_SIZE, PRICE_PAD } from '../config/GameConfig';
import { GameModel } from '../core/GameModel';
import { spr } from './Art';
import type { Emphasis } from './Hud';
import { Layout } from './Layout';
import { clearChildren, crownBadge, destroyDeep, hex, makeJar, mkLabel, mkNode, setDim, setPulse, shadowed } from './Widgets';

/**
 * The release pads on their shelf: jars with their firefly counts, and the extra pad that costs coins.
 * The extra pad is dimmed until the pads are almost full; the last free pad then gets a blinking orange border.
 */
export class PadsView {
    readonly root: Node;
    private labels: Array<Label | null> = [];
    private padNodes: Node[] = [];
    private buyNode: Node | null = null;
    private buyPrice: Label | null = null;
    private warnNode: Node | null = null;
    private warnAt = -1;
    private buyLevel: Emphasis = 0;
    private warn = false;
    private coins = 0;

    constructor(parent: Node, private readonly layout: Layout, private readonly model: GameModel,
                private readonly onBuy: () => void) {
        this.root = mkNode('pads', parent, DESIGN_W, PAD_SIZE, 0, layout.padsY);
    }

    /** Moves the shelf after Layout.fit(). */
    place() { this.root.setPosition(0, this.layout.padsY, 0); }

    padX(k: number): number {
        const n = this.model.maxPads, total = n * PAD_SIZE + (n - 1) * PAD_GAP;
        return -total / 2 + PAD_SIZE / 2 + k * (PAD_SIZE + PAD_GAP);
    }

    /** Where fireflies leave pad k. */
    padPos(k: number): Vec3 { return new Vec3(this.padX(k), this.layout.padsY + 10, 0); }

    /** Redraws the pads. pairs = colours one jar short of a King (crowned); popIdx = pad whose jar just arrived. */
    render(pairs: Set<string>, popIdx = -1) {
        const m = this.model;
        clearChildren(this.root);
        this.labels = [];
        this.padNodes = [];
        this.buyNode = null;
        this.buyPrice = null;
        this.warnNode = null;
        this.warnAt = -1;
        const shelfW = m.maxPads * PAD_SIZE + (m.maxPads - 1) * PAD_GAP + 28;
        spr(this.root, 'shelf', shelfW, PAD_SIZE + 24);
        for (let k = 0; k < m.maxPads; k++) {
            const n = mkNode('pad', this.root, PAD_SIZE, PAD_SIZE, this.padX(k), 0);
            this.padNodes.push(n);
            if (k >= m.padCount) {
                spr(n, 'slot_buy', PAD_SIZE, PAD_SIZE);
                shadowed(mkLabel(n, '+1', 26, hex('#ffe9c8'), 0, 14));
                spr(n, 'coin', 22, 22, -16, -18);
                this.buyPrice = shadowed(mkLabel(n, String(PRICE_PAD), HUD.minFont, hex(COLOR.gold), 11, -18));
                n.on(Node.EventType.TOUCH_END, () => this.onBuy());
                this.buyNode = n;
                this.labels.push(null);
                continue;
            }
            spr(n, 'slot', PAD_SIZE, PAD_SIZE);
            const s = m.pads[k];
            if (!s) { this.labels.push(null); continue; }
            const jar = makeJar(n, m.pal[s.c], PAD_SIZE * 0.94, s.n);
            jar.node.setPosition(0, -1, 0);
            this.labels.push(jar.label);
            if (pairs.has(s.c)) crownBadge(n, PAD_SIZE);
            if (k === popIdx) {
                jar.node.setScale(0.3, 0.3, 1);
                tween(jar.node).to(0.22, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' }).start();
            }
        }
        this.applyEmphasis();
    }

    /** Updates only the firefly counts. */
    updateCounts() {
        this.model.pads.forEach((s, k) => {
            const l = this.labels[k];
            if (s && l && l.isValid) l.string = String(s.n);
        });
    }

    /** buy = how the extra pad shows; warn = border on the last free pad. Safe to call every frame. */
    setEmphasis(buy: Emphasis, warn: boolean) {
        if (buy === this.buyLevel && warn === this.warn) { this.applyWarn(); return; }
        this.buyLevel = buy;
        this.warn = warn;
        this.applyEmphasis();
    }

    /** The extra pad's price turns light red when the player cannot pay it. */
    setCoins(c: number) {
        this.coins = c;
        if (this.buyPrice && this.buyPrice.isValid) this.buyPrice.color = hex(c >= PRICE_PAD ? COLOR.gold : COLOR.priceShort);
    }

    /** No free pad: the shelf shakes. */
    shake() {
        const y = this.layout.padsY;
        Tween.stopAllByTarget(this.root);
        this.root.setPosition(0, y, 0);
        tween(this.root)
            .to(0.05, { position: new Vec3(-12, y, 0) }).to(0.05, { position: new Vec3(12, y, 0) })
            .to(0.05, { position: new Vec3(-8, y, 0) }).to(0.05, { position: new Vec3(0, y, 0) })
            .start();
    }

    private applyEmphasis() {
        if (this.buyNode && this.buyNode.isValid) {
            setDim(this.buyNode, this.buyLevel === 0);
            setPulse(this.buyNode, this.buyLevel === 2);
        }
        this.setCoins(this.coins);
        this.applyWarn();
    }

    /** Puts the blinking border on the last free pad (it moves when that pad fills or another frees up). */
    private applyWarn() {
        const m = this.model;
        const at = this.warn ? m.pads.findIndex((s, k) => k < m.padCount && !s) : -1;
        if (at === this.warnAt && (at < 0 || (this.warnNode && this.warnNode.isValid))) return;
        if (this.warnNode && this.warnNode.isValid) destroyDeep(this.warnNode);
        this.warnNode = null;
        this.warnAt = at;
        const pad = this.padNodes[at];
        if (at < 0 || !pad) return;
        const n = mkNode('warn', pad, PAD_SIZE, PAD_SIZE);
        const g = n.addComponent(Graphics);
        g.lineWidth = 5; g.strokeColor = hex(COLOR.warn); g.roundRect(-PAD_SIZE / 2 + 4, -PAD_SIZE / 2 + 4, PAD_SIZE - 8, PAD_SIZE - 8, 14); g.stroke();
        const op = n.addComponent(UIOpacity);
        const half = HUD.warnBlink / 2;
        tween(op).repeatForever(tween<UIOpacity>().to(half, { opacity: 60 }, { easing: 'sineInOut' }).to(half, { opacity: 255 }, { easing: 'sineInOut' })).start();
        this.warnNode = n;
    }
}
