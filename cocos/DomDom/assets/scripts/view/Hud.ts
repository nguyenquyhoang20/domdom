import { Color, Graphics, Label, Node, Sprite, UIOpacity, UITransform, Vec3, tween } from 'cc';
import { COLOR, DESIGN_W, HUD, PRICE_HINT } from '../config/GameConfig';
import { hasArt, spr } from './Art';
import { Layout } from './Layout';
import { L, onLangChange } from '../services/I18n';
import {
    alertDot, bounce, growHitArea, hex, mkButton, mkLabel, mkNode, roundButton, setDim, setPulse, shadowed, shake,
} from './Widgets';

// The play-screen HUD, as specified in design/ux/hud.md (minimal: the picture and the cabinet are the stage).
//   Header:              [Màn N •] (↻)                       [coins]
//   Low beside picture:  helper bag over the hint (left), King meter (right)
//   On the frame's bottom lip: a thin progress bar.
// Secondary buttons are dimmed (still visible and tappable) and light up only when they are useful.

/** What the HUD buttons do (FireflyGame decides). */
export interface HudActions {
    openMap(): void;
    hint(): void;
    /** The helper bag (Túi trợ giúp). */
    helpers(): void;
    restart(): void;
    /** Tap on the King meter. */
    meterInfo(): void;
}

/** 0 = dimmed, 1 = lit, 2 = lit and pulsing. */
export type Emphasis = 0 | 1 | 2;

const RESTART_SIZE = 64, HIT = 88, BAR_H = 7;
/** The helper bag stands this far over the hint button. */
const BAG_RISE = 150;

export class Hud {
    private readonly levelBtn: Node;
    private readonly levelLabel: Label;
    private readonly giftDot: Node;
    private readonly restart: Node;
    private readonly coinPill: Node;
    private readonly coinLabel: Label;
    private coins = -1;
    private readonly hint: Node;
    private readonly bag: Node;
    private readonly hintPrice: Label;
    private readonly meter: Node;
    private readonly meterG: Graphics;
    private readonly meterGlow: Sprite;
    private readonly meterCrown: Sprite;
    private readonly bar: Node;
    private readonly barG: Graphics;
    private readonly barFlash: UIOpacity;
    private barShown = 0;
    private barTarget = 0;
    private barW = 0;
    private shownLevel = 0;
    private shownHard = false;

    constructor(parent: Node, private readonly layout: Layout, actions: HudActions) {
        // header: level/map button (red dot = daily gift waiting), small restart button, coins
        const lv = mkButton(parent, 'Màn 1', 216, 58, 0, 0, hex(COLOR.hudButton), hex(COLOR.gold), () => actions.openMap(), 26);
        this.levelBtn = lv.node;
        this.levelLabel = lv.label;
        growHitArea(this.levelBtn, 216, HIT);
        this.giftDot = alertDot(this.levelBtn, 100, 24);
        setDim(this.levelBtn, true);

        this.restart = roundButton(parent, 'restart', RESTART_SIZE, 0, 0, hex(COLOR.hudButton), () => actions.restart());
        growHitArea(this.restart, HIT, HIT);
        setDim(this.restart, true);

        this.coinPill = mkNode('coins', parent, 196, 56);
        spr(this.coinPill, 'panel', 196, 56);
        spr(this.coinPill, 'coin', 42, 42, -64, 0);
        this.coinLabel = shadowed(mkLabel(this.coinPill, '0', 28, hex(COLOR.gold), 14, 0));
        setDim(this.coinPill, true);

        // low beside the picture: hint (price under it) and the King meter
        this.hint = roundButton(parent, 'bulb', 92, 0, 0, hex(COLOR.hudButton), () => actions.hint());
        const price = mkNode('price', this.hint, 90, 32, 0, -64);
        spr(price, 'coin', 26, 26, -20, 0);
        this.hintPrice = shadowed(mkLabel(price, String(PRICE_HINT), HUD.minFont, hex(COLOR.gold), 12, 0));
        setDim(this.hint, true);

        // the helper bag sits over the hint: every coin helper is in it
        this.bag = roundButton(parent, hasArt('boost_bag') ? 'boost_bag' : 'gift', 92, 0, 0, hex(COLOR.hudButton), () => actions.helpers());
        const bagLabel = shadowed(mkLabel(this.bag, L('Trợ giúp', 'Help'), HUD.minFont, hex(COLOR.textSoft), 0, -64));
        onLangChange(() => { bagLabel.string = L('Trợ giúp', 'Help'); });

        this.meter = mkNode('kingMeter', parent, 96, 96);
        this.meterG = this.meter.addComponent(Graphics);
        this.meterGlow = spr(this.meter, 'glow', 150, 150, 0, 0, hex(COLOR.firefly, 150));
        this.meterCrown = spr(this.meter, 'crown', 50, 40, 0, 2);
        this.meter.on(Node.EventType.TOUCH_END, () => actions.meterInfo());
        const kingLabel = shadowed(mkLabel(this.meter, L('Chúa', 'King'), HUD.minFont, hex(COLOR.textSoft), 0, -64));
        onLangChange(() => { kingLabel.string = L('Chúa', 'King'); this.setLevel(this.shownLevel, this.shownHard); });

        // progress: a thin bar on the wooden lip under the picture, no numbers
        this.bar = mkNode('progress', parent, 10, 20);
        this.barG = this.bar.addComponent(Graphics);
        const flash = spr(this.bar, 'band', 10, 34, 0, 0, hex(COLOR.firefly, 255));
        this.barFlash = flash.node.addComponent(UIOpacity);
        this.barFlash.opacity = 0;
    }

    /** Places everything after Layout.setScreen() / fit(). */
    place() {
        const L = this.layout, y = L.headerY;
        this.levelBtn.setPosition(-222, y, 0);
        this.restart.setPosition(-66, y, 0);
        this.coinPill.setPosition(222, y, 0);
        const x = (L.frame / 2 + DESIGN_W / 2) / 2 + 2, low = L.picY - L.frame / 2 + 96;
        this.hint.setPosition(-x, low, 0);
        this.bag.setPosition(-x, low + BAG_RISE, 0);
        this.meter.setPosition(x, low, 0);
        this.bar.setPosition(0, L.picY - L.frame / 2 + 16, 0);
        this.barW = L.picSize;
        this.barFlash.node.getComponent(UITransform)!.setContentSize(L.picSize + 40, 34);
        this.drawBar();
    }

    /** Half-width of the room between the low side buttons (toasts over the lower half must fit in it). */
    lowGap(): number {
        const L = this.layout, x = (L.frame / 2 + DESIGN_W / 2) / 2 + 2;
        return x - 46 - 10;
    }

    /** Level button text; a negative level is the tutorial. */
    setLevel(i: number, hard: boolean) {
        this.shownLevel = i; this.shownHard = hard;
        const text = i < 0 ? L('Hướng dẫn', 'Tutorial') : hard ? L(`Màn ${i + 1} · Khó`, `Level ${i + 1} · Hard`) : L(`Màn ${i + 1}`, `Level ${i + 1}`);
        const size = text.length > 13 ? 22 : 26;                       // 'Level 100 · Hard' must fit the button
        this.levelLabel.string = text;
        this.levelLabel.fontSize = size;
        this.levelLabel.lineHeight = Math.round(size * 1.3);
        this.levelLabel.color = hex(hard ? COLOR.hardText : COLOR.gold);
    }

    /** Red dot on the level button: today's gift is waiting on the map. */
    setGift(canClaim: boolean) { this.giftDot.active = canClaim; }

    setCoins(c: number) {
        if (!this.coinLabel.isValid) return;
        this.coinLabel.string = String(c);
        if (this.coins >= 0 && c !== this.coins) bounce(this.coinLabel.node);
        this.coins = c;
        this.hintPrice.color = hex(c >= PRICE_HINT ? COLOR.gold : COLOR.priceShort);
    }

    /** "Not enough coins": the coin pill shakes. */
    shakeCoins() { shake(this.coinPill, new Vec3(222, this.layout.headerY, 0)); }

    /** Where a button is, for effects that start from it. */
    meterPos(): Vec3 { return this.meter.position.clone(); }
    hintPos(): Vec3 { return this.hint.position.clone(); }
    bagPos(): Vec3 { return this.bag.position.clone(); }

    /** Dims, lights or pulses the hint button and the King meter. */
    setEmphasis(hint: Emphasis, meterPulse: boolean) {
        setDim(this.hint, hint === 0);
        setPulse(this.hint, hint === 2);
        setPulse(this.meter, meterPulse, 1.12, 1.0);
    }

    // ---------------------------------------------------------------- progress bar
    /** instant = jump there (new level) instead of growing smoothly. */
    setProgress(filled: number, total: number, instant = false) {
        this.barTarget = total > 0 ? filled / total : 0;
        if (instant) { this.barShown = this.barTarget; this.drawBar(); }
    }

    /** Level won: the bar flashes once. */
    flashProgress() {
        this.barShown = this.barTarget;
        this.drawBar();
        this.barFlash.opacity = 0;
        tween(this.barFlash).to(0.25, { opacity: 230 }).to(0.5, { opacity: 0 }).start();
    }

    /** Per-frame animation: the bar grows smoothly (~0.2 s) towards the real progress. */
    tick(dt: number) {
        if (Math.abs(this.barTarget - this.barShown) < 0.0005) return;
        this.barShown += (this.barTarget - this.barShown) * Math.min(1, dt * 12);
        if (Math.abs(this.barTarget - this.barShown) < 0.0005) this.barShown = this.barTarget;
        this.drawBar();
    }

    private drawBar() {
        const g = this.barG, w = this.barW, h = BAR_H, x0 = -w / 2;
        g.clear();
        if (w <= 0) return;
        g.fillColor = hex('#000000', 130); g.roundRect(x0 - 2, -h / 2 - 2, w + 4, h + 4, (h + 4) / 2); g.fill();
        const fw = Math.max(0, Math.min(1, this.barShown)) * w;
        if (fw > 0.5) {
            g.fillColor = hex(COLOR.firefly); g.roundRect(x0, -h / 2, Math.max(h, fw), h, h / 2); g.fill();
            g.fillColor = hex('#fff6c8', 200); g.roundRect(x0 + 2, 0, Math.max(h - 4, fw - 4), h / 2 - 1, (h / 2 - 1) / 2); g.fill();
        }
    }

    // ---------------------------------------------------------------- King meter
    /** Ring that fills as the King charges; the crown lights up when ready (the pulse is set by setEmphasis). */
    drawMeter(charge: number, need: number) {
        const g = this.meterG, r = 38, k = Math.min(1, charge / need), ready = k >= 1;
        g.clear();
        g.fillColor = hex('#000000', 110); g.circle(0, -3, r + 9); g.fill();
        g.fillColor = hex(ready ? '#4a3510' : '#121845'); g.circle(0, 0, r + 8); g.fill();
        g.lineWidth = 9; g.strokeColor = hex('#262f6e'); g.circle(0, 0, r); g.stroke();
        if (k > 0) {
            g.strokeColor = hex(ready ? COLOR.firefly : '#d9a640');
            g.arc(0, 0, r, Math.PI / 2, Math.PI / 2 - k * Math.PI * 2, false);
            g.stroke();
        }
        g.lineWidth = 1.5; g.strokeColor = hex('#ffffff', 60); g.circle(0, 0, r + 8); g.stroke();
        this.meterGlow.node.active = ready;
        this.meterCrown.color = ready ? new Color(255, 255, 255, 255) : new Color(105, 110, 150, 255);
    }
}
