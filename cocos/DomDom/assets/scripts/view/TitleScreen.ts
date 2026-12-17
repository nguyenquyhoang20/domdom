import { BlockInputEvents, Label, Node, UIOpacity, Vec3, tween } from 'cc';
import { COLOR, DESIGN_W, HUD } from '../config/GameConfig';
import { DECOR_BUTTON } from '../core/Forest';
import { LEVEL_COUNT } from '../data/Levels';
import { getSave } from '../services/Save';
import { hasArt, spr } from './Art';
import { buildForest } from './ForestView';
import { buildBackground } from './Background';
import { L } from '../services/I18n';
import { alertDot, destroyDeep, hex, mkButton, mkLabel, mkNode, roundButton, shadowed } from './Widgets';

/** What the title screen's buttons do (FireflyGame decides). */
export interface TitleActions {
    play(): void;
    /** "Nhiệm vụ": daily quests and badges ("Xem lại hướng dẫn" is in Settings). */
    quests(): void;
    /** The round "Trang trí" button: the forest's decoration shop. */
    decorate(): void;
    settings(): void;
    /** "Bộ sưu tập": the pictures already lit. */
    gallery(): void;
    privacy(): void;
}

/** Shown under the privacy link. */
export const VERSION = '1.0.1';

/**
 * The screen the game opens on: the night forest, the King firefly and the game's name (the same art as the
 * app icon and the store picture), a big "Chơi" button, then "Nhiệm vụ", "Bộ sưu tập" and "Cài đặt", and the privacy link.
 * It covers the play screen, which waits paused underneath.
 */
export class TitleScreen {
    private root: Node | null = null;
    /** Labels that change with the language, and their texts. */
    private texts: Array<[Label, () => string]> = [];
    private playLabel: Label | null = null;
    private questDot: Node | null = null;
    private forest: { addDecor(id: string): void } | null = null;

    constructor(private readonly parent: Node, private readonly screenH: () => number) { }

    get visible(): boolean { return !!this.root; }

    /** playText: "Chơi ngay" for a new player, "Chơi · Màn N" otherwise. */
    show(playText: string, on: TitleActions, questDot = false) {
        this.hide();
        const H = this.screenH(), bottom = -H / 2;
        const root = this.root = mkNode('title', this.parent, DESIGN_W, H);
        this.texts = [];
        const tr = (l: Label, f: () => string) => { this.texts.push([l, f]); l.string = f(); return l; };
        root.addComponent(BlockInputEvents);
        buildBackground(root, H);
        // one light per level won, the new ones bursting in, and the decorations bought
        const save = getSave(), f = save.d.forest;
        this.forest = buildForest(root, H, i => save.starsOf(i) > 0, f.owned, f.seen);
        const lit: number[] = [];                  // remembered, so these lights don't burst in again next time
        for (let i = 0; i < LEVEL_COUNT; i++) if (save.starsOf(i) > 0) lit.push(i);
        if (lit.length !== f.seen.length) { f.seen = lit; save.persist(); }
        const deco = roundButton(root, hasArt('decor_btn') ? 'decor_btn' : 'gift', DECOR_BUTTON.size, DECOR_BUTTON.x, H / 2 - 90, hex(COLOR.button), () => on.decorate());
        tr(shadowed(mkLabel(deco, '', HUD.minFont, hex(COLOR.text), 0, DECOR_BUTTON.labelDy)), () => L('Trang trí', 'Decorate'));

        // the mascot (the King firefly) floating above the name
        const king = mkNode('mascot', root, 320, 320, 0, 250);
        spr(king, 'glow', 420, 420, 0, -60, hex(COLOR.firefly, 90));
        spr(king, 'mascot_king', 330, 330);
        tween(king).repeatForever(tween<Node>()
            .to(1.6, { position: new Vec3(0, 266, 0) }, { easing: 'sineInOut' })
            .to(1.6, { position: new Vec3(0, 250, 0) }, { easing: 'sineInOut' })).start();

        const logo = mkNode('logo', root, 560, 172, 0, 30);
        spr(logo, 'logo_title', 560, 172);
        logo.setScale(0.6, 0.6, 1);
        tween(logo).to(0.5, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' }).start();
        tr(shadowed(mkLabel(root, '', 30, hex('#ffeccb'), 0, -62, false), 200), () => L('Thắp sáng bức tranh đêm', 'Light up the night picture'));

        const play = mkButton(root, playText, 400, 112, 0, -230, hex(COLOR.accent), hex(COLOR.text), () => on.play(), 40);
        this.playLabel = play.label;
        tween(play.node).delay(0.6).repeatForever(tween<Node>()
            .to(0.7, { scale: new Vec3(1.05, 1.05, 1) }, { easing: 'sineOut' })
            .to(0.7, { scale: new Vec3(1, 1, 1) }, { easing: 'sineIn' })).start();
        const quests = mkButton(root, '', 210, 80, -222, -372, hex(COLOR.button), hex(COLOR.text), () => on.quests(), 26);
        tr(quests.label, () => L('Nhiệm vụ', 'Quests'));
        this.questDot = alertDot(quests.node, 94, 30);
        this.questDot.active = questDot;
        tr(mkButton(root, '', 210, 80, 0, -372, hex(COLOR.button), hex(COLOR.text), () => on.gallery(), 26).label, () => L('Bộ sưu tập', 'Collection'));
        tr(mkButton(root, '', 210, 80, 222, -372, hex(COLOR.button), hex(COLOR.text), () => on.settings(), 26).label, () => L('Cài đặt', 'Settings'));

        const foot = Math.min(-470, bottom + 70);
        const link = tr(shadowed(mkLabel(root, '', HUD.minFont - 2, hex(COLOR.textSoft), 0, foot, false)), () => L('Chính sách bảo mật', 'Privacy policy'));
        link.node.on(Node.EventType.TOUCH_END, () => on.privacy());
        tr(shadowed(mkLabel(root, '', 18, hex(COLOR.textSoft, 150), 0, foot - 34, false)), () => L(`Phiên bản ${VERSION}`, `Version ${VERSION}`));

        const op = root.addComponent(UIOpacity);
        op.opacity = 0;
        tween(op).to(0.35, { opacity: 255 }).start();
    }

    /** A decoration just bought pops up in the forest. */
    addDecor(id: string) { if (this.forest && this.root) this.forest.addDecor(id); }

    /** The red dot on "Nhiệm vụ": a quest, the day's chest or a badge tier is waiting. */
    setQuestDot(on: boolean) { if (this.questDot && this.questDot.isValid) this.questDot.active = on; }

    /** The screen is up (not hidden or fading out). */
    get shown(): boolean { return !!this.root; }

    /** Redraws the texts in the current language (the language was switched in Settings). */
    refresh(playText: string) {
        if (!this.root) return;
        this.texts.forEach(([l, f]) => { l.string = f(); });
        if (this.playLabel) this.playLabel.string = playText;
    }

    /** Fades the screen out (or removes it at once). */
    hide(fade = false) {
        const root = this.root;
        this.root = null;
        this.questDot = null;
        this.forest = null;
        if (!root) return;
        if (!fade) { destroyDeep(root); return; }
        root.getComponent(BlockInputEvents)!.enabled = false;
        const op = root.getComponent(UIOpacity)!;
        tween(op).to(0.3, { opacity: 0 }).call(() => destroyDeep(root)).start();
    }
}
