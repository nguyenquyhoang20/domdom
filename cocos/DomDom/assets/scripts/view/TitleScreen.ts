import { BlockInputEvents, Node, UIOpacity, Vec3, tween } from 'cc';
import { COLOR, DESIGN_W, HUD } from '../config/GameConfig';
import { spr } from './Art';
import { buildBackground } from './Background';
import { destroyDeep, hex, makeKing, mkButton, mkLabel, mkNode, shadowed } from './Widgets';

/** What the title screen's buttons do (FireflyGame decides). */
export interface TitleActions {
    play(): void;
    tutorial(): void;
    settings(): void;
    privacy(): void;
}

/** Shown under the privacy link. */
export const VERSION = '1.0.0';

/**
 * The screen the game opens on: the night forest, the King firefly and the game's name (the same art as the
 * app icon and the store picture), a big "Chơi" button, then "Hướng dẫn" and "Cài đặt", and the privacy link.
 * It covers the play screen, which waits paused underneath.
 */
export class TitleScreen {
    private root: Node | null = null;

    constructor(private readonly parent: Node, private readonly screenH: () => number) { }

    get visible(): boolean { return !!this.root; }

    /** playText: "Chơi ngay" for a new player, "Chơi · Màn N" otherwise. */
    show(playText: string, on: TitleActions) {
        this.hide();
        const H = this.screenH(), bottom = -H / 2;
        const root = this.root = mkNode('title', this.parent, DESIGN_W, H);
        root.addComponent(BlockInputEvents);
        buildBackground(root, H);

        // King firefly floating above the name
        const king = makeKing(root, COLOR.firefly, 250);
        king.setPosition(0, 250, 0);
        tween(king).repeatForever(tween<Node>()
            .to(1.6, { position: new Vec3(0, 266, 0) }, { easing: 'sineInOut' })
            .to(1.6, { position: new Vec3(0, 250, 0) }, { easing: 'sineInOut' })).start();

        const logo = mkNode('logo', root, 560, 172, 0, 30);
        spr(logo, 'logo_title', 560, 172);
        logo.setScale(0.6, 0.6, 1);
        tween(logo).to(0.5, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' }).start();
        shadowed(mkLabel(root, 'Thắp sáng bức tranh đêm', 30, hex('#ffeccb'), 0, -62, false), 200);

        const play = mkButton(root, playText, 400, 112, 0, -230, hex(COLOR.accent), hex(COLOR.text), () => on.play(), 40);
        tween(play.node).delay(0.6).repeatForever(tween<Node>()
            .to(0.7, { scale: new Vec3(1.05, 1.05, 1) }, { easing: 'sineOut' })
            .to(0.7, { scale: new Vec3(1, 1, 1) }, { easing: 'sineIn' })).start();
        mkButton(root, 'Hướng dẫn', 250, 80, -136, -372, hex(COLOR.button), hex(COLOR.text), () => on.tutorial(), 28);
        mkButton(root, 'Cài đặt', 250, 80, 136, -372, hex(COLOR.button), hex(COLOR.text), () => on.settings(), 28);

        const foot = Math.min(-470, bottom + 70);
        const link = shadowed(mkLabel(root, 'Chính sách bảo mật', HUD.minFont - 2, hex(COLOR.textSoft), 0, foot, false));
        link.node.on(Node.EventType.TOUCH_END, () => on.privacy());
        shadowed(mkLabel(root, `Phiên bản ${VERSION}`, 18, hex(COLOR.textSoft, 150), 0, foot - 34, false));

        const op = root.addComponent(UIOpacity);
        op.opacity = 0;
        tween(op).to(0.35, { opacity: 255 }).start();
    }

    /** Fades the screen out (or removes it at once). */
    hide(fade = false) {
        const root = this.root;
        this.root = null;
        if (!root) return;
        if (!fade) { destroyDeep(root); return; }
        root.getComponent(BlockInputEvents)!.enabled = false;
        const op = root.getComponent(UIOpacity)!;
        tween(op).to(0.3, { opacity: 0 }).call(() => destroyDeep(root)).start();
    }
}
