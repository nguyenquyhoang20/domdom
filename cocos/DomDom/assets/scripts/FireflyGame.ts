import { _decorator, Component, Input, Node, ResolutionPolicy, Vec3, input, screen, sys, view } from 'cc';
import { DESIGN_H, DESIGN_W, FLIGHT_TIME, HARD_BONUS, HUD, PAD_SIZE, PRICE_HINT, PRICE_KING, PRICE_PAD, PRICE_RETURN, PRICE_REVEAL, PRICE_SHUFFLE, PRICE_VINES,
} from './config/GameConfig';
import { collectedCount } from './core/Gallery';
import { GameListener, GameModel, KingSummon } from './core/GameModel';
import { BadgeId, GameEvent, QuestId } from './core/Quests';
import { Px } from './core/Types';
import { TUTORIAL_LEVEL } from './data/Levels';
import { allowLeave, canQuit, listenBack, openPrivacy, quit } from './services/Platform';
import { haptic } from './services/Haptics';
import { badgeName, questText, report, rewardsWaiting } from './services/Progress';
import { getSave } from './services/Save';
import { sound } from './services/Sound';
import { loadArt } from './view/Art';
import { applyChoice, gfx } from './view/Gfx';
import { buildBackground } from './view/Background';
import { BoardView } from './view/BoardView';
import { Coach, Rect } from './view/Coach';
import { Effects, KingSource } from './view/Effects';
import { Fireworks } from './view/Fireworks';
import { Juice, reducedMotion } from './view/Juice';
import { Emphasis, Hud } from './view/Hud';
import { Layout } from './view/Layout';
import { ModalLayer } from './view/ModalLayer';
import { PadsView } from './view/PadsView';
import { PictureView } from './view/PictureView';
import { GalleryScreen } from './view/GalleryScreen';
import { QuestScreen } from './view/QuestScreen';
import { DecorScreen } from './view/DecorScreen';
import { HelperId, HelperItem, Screens } from './view/Screens';
import { TitleScreen } from './view/TitleScreen';
import { Toaster, ToastZone } from './view/Toast';
import { Tutorial, TutorialHost } from './view/Tutorial';
import { mkNode } from './view/Widgets';
import { L, onLangChange } from './services/I18n';

const { ccclass } = _decorator;

/** Seconds from the finished picture to the win popup: the first fireworks burst over the picture meanwhile. */
const WIN_POPUP_DELAY = 1.2;

/**
 * "Đom Đóm" – tap jars of fireflies; they fly out and light up a night picture, bottom row first.
 *
 * Entry point: attached to the Canvas of assets/Main.scene, it builds the whole game from code.
 * It owns the rules (core/GameModel) and the views (view/*): taps become moves, model events become
 * pictures, and it runs the flow between levels, popups and coins. HUD behaviour: design/ux/hud.md.
 */
@ccclass('FireflyGame')
export class FireflyGame extends Component implements GameListener, TutorialHost {
    /** Game rules and state of the level being played. */
    readonly model = new GameModel();

    private readonly layout = new Layout();
    private picture!: PictureView;
    private board!: BoardView;
    private pads!: PadsView;
    private fx!: Effects;
    private fireworks!: Fireworks;
    private juice!: Juice;
    private hud!: Hud;
    private toaster!: Toaster;
    private modals!: ModalLayer;
    private screens!: Screens;
    private gallery!: GalleryScreen;
    private quests!: QuestScreen;
    private decor!: DecorScreen;
    private titleResumes = false;               // the title was opened from the map's "Trang chủ": "Chơi" goes back to the level
    private title!: TitleScreen;
    private tutorial!: Tutorial;

    private ready = false;
    private gen = 0;                            // bumps every level start; fireflies of an old level ignore themselves
    private kingAnims = 0;                      // King flights still in the air; the win screen waits for them
    private flying = 0;                         // normal fireflies in the air
    private idle = 0;                           // seconds since the player last touched the screen (popup time not counted)
    private pairKey = '';                       // colours one jar short of a King, to know when the cabinet needs a redraw
    private boostNoted = false;                 // "tối đa 2 sao" already shown this level
    private dotsPending = 0;                    // dots lit since the last quest report (sent with each row and at the end)
    /** notes = gold lines of the win popup (new picture in "Bộ sưu tập", quests done, new badges). */
    private lastWin: { stars: number; earned: number; notes: string[] } | null = null;

    start() {
        getSave();                                  // loads the save first: it sets the language
        applyChoice(getSave().d.settings.gfx);
        this.setupView();
        loadArt(() => {
            if (typeof document !== 'undefined') document.getElementById('boot')?.remove();    // index.ejs loading screen
            this.build();
            const save = getSave();
            save.onCoins(c => { this.hud.setCoins(c); this.pads.setCoins(c); });
            this.refreshDot();
            this.model.listener = this;
            this.node.on(Node.EventType.TOUCH_START, () => { this.idle = 0; }, this, true);   // touches on any button or jar
            input.on(Input.EventType.TOUCH_START, () => { this.idle = 0; });                 // touches on empty places
            listenBack(() => this.onBack());
            onLangChange(() => this.title.refresh(this.playText()));
            sound.init();
            this.ready = true;
            // the level waits paused behind the title screen: the tutorial for a new player, else the newest level
            this.showTitle();
            this.startLevel(save.hasSeen('tutorial') ? save.d.unlocked : TUTORIAL_LEVEL);
        }, gfx.hd);
    }

    update(dt: number) {
        if (!this.ready) return;
        const blocked = this.modals.isOpen || this.title.visible || this.tutorial.holds;
        if (!blocked) {
            this.model.step(dt);
            this.idle += dt;
        }
        this.picture.redraw();
        this.fireworks.update(dt);
        this.juice.update(dt);
        this.hud.tick(dt);
        this.toaster.update(dt, blocked);
        this.updateEmphasis(blocked);
    }

    // ---------------------------------------------------------------- setup
    private setupView() {
        const fs = screen.windowSize;               // device pixels; only the height/width ratio matters
        const tall = fs.height / fs.width >= DESIGN_H / DESIGN_W;
        view.setDesignResolutionSize(DESIGN_W, DESIGN_H, tall ? ResolutionPolicy.FIXED_WIDTH : ResolutionPolicy.SHOW_ALL);
    }

    /** Builds the play screen once; layers from back to front. */
    private build() {
        // keep the header below a notch and the cabinet above the gesture bar
        const vis = view.getVisibleSize(), safe = sys.getSafeAreaRect(false);
        const inset = (v: number) => Math.min(120, Math.max(0, Math.round(v)));
        this.layout.setScreen(vis.height, inset(vis.height - safe.y - safe.height), inset(safe.y));

        const root = mkNode('Game', this.node, DESIGN_W, DESIGN_H);
        buildBackground(root, this.layout.screenH);
        this.picture = new PictureView(root, this.layout, this.model);
        // while the tutorial guides, only its coach marks take taps (they cover the screen)
        const free = () => !this.modals.isOpen && !this.tutorial.showing;
        this.hud = new Hud(root, this.layout, {
            openMap: () => { if (free() && this.model.state !== 'done') this.openMap(); },
            hint: () => { if (free()) this.useHint(); },
            helpers: () => { if (free() && this.model.state === 'play') this.openHelpers(); },
            restart: () => { if (free()) this.restart(); },
            meterInfo: () => { if (free()) this.explainMeter(); },
        });
        this.pads = new PadsView(root, this.layout, this.model, () => { if (free()) this.buyPad(); });
        this.board = new BoardView(root, this.layout, this.model, k => { if (free()) this.pick(k); });
        this.fx = new Effects(root);
        this.juice = new Juice(root, root);
        this.picture.onRowLit = y => this.rowLit(y);
        this.juice.onPraise = level => this.track({ kind: 'praise', level });
        const ui = mkNode('ui', root, DESIGN_W, DESIGN_H);
        this.toaster = new Toaster(ui, this.layout, () => this.toastZone(), () => this.hud.lowGap());
        this.modals = new ModalLayer(ui);
        this.fireworks = new Fireworks(ui, this.layout);              // above the popups: the win popup opens under it
        this.screens = new Screens(this.modals, this.toaster);
        this.gallery = new GalleryScreen(this.modals, this.toaster);
        this.quests = new QuestScreen(this.modals, this.toaster);
        this.decor = new DecorScreen(this.modals, this.toaster);
        this.title = new TitleScreen(ui, () => this.layout.screenH);
        this.tutorial = new Tutorial(this, new Coach(ui, () => this.layout.screenH, () => this.skipTutorial()));
    }

    // ---------------------------------------------------------------- title screen, settings, tutorial
    /** The big button on the title screen: 'Chơi ngay' for a new player, else the newest level. */
    private playText(): string {
        const save = getSave(), m = this.model;
        if (this.titleResumes) return m.levelIdx < 0 ? L('Chơi tiếp', 'Continue') : L(`Chơi tiếp  ·  Màn ${m.levelIdx + 1}`, `Continue  ·  Level ${m.levelIdx + 1}`);
        return !save.hasSeen('tutorial') ? L('Chơi ngay', 'Play now') : L(`Chơi  ·  Màn ${save.d.unlocked + 1}`, `Play  ·  Level ${save.d.unlocked + 1}`);
    }

    /** The title opened from the map's "Trang chủ" goes away: back to the level under way (or to its result). */
    private backToLevel() {
        this.titleResumes = false;
        this.title.hide(true);
        this.resume();
    }

    /** resume = opened from the map over a level under way: "Chơi tiếp" goes back to it (or to its result). */
    private showTitle(resume = false) {
        this.titleResumes = resume;
        this.title.show(this.playText(), {
            play: () => { if (this.titleResumes) this.backToLevel(); else this.closeTitle(); },
            quests: () => this.openQuests(),
            decorate: () => this.decor.open(id => this.title.addDecor(id)),
            settings: () => this.openSettings(),
            privacy: () => openPrivacy(),
            gallery: () => this.openGallery(),
        }, rewardsWaiting());
    }

    /** "Nhiệm vụ", from the title screen or over the map. */
    private openQuests() { this.quests.open(() => this.refreshDot()); }

    /** "Bộ sưu tập", from the title screen or over the map; "Chơi lại" there plays that level. */
    private openGallery() {
        this.gallery.open({
            play: i => {
                const fromTitle = this.title.shown;
                this.title.hide(true);
                this.startLevel(i);
                if (fromTitle && getSave().dailyStatus().canClaim) this.openDaily();     // as "Chơi" on the title does
            },
        });
    }

    /** "Chơi" on the title screen: the level behind it starts (and the tutorial's first step, or today's gift). */
    private closeTitle() {
        this.title.hide(true);
        if (this.model.levelIdx < 0) this.tutorial.begin(true);
        else if (getSave().dailyStatus().canClaim) this.openDaily();
    }

    private openSettings() {
        this.screens.settings({
            tutorial: () => { this.title.hide(true); this.startLevel(TUTORIAL_LEVEL, true); },
            privacy: () => openPrivacy(),
        });
    }

    /** "Bỏ qua" on a coach mark: the tutorial counts as seen, and the real levels start. */
    private skipTutorial() {
        getSave().firstTime('tutorial');
        this.startLevel(getSave().d.unlocked);
    }

    // TutorialHost: screen areas the coach marks light up, and the moves it makes
    cellRect(k: number): Rect { const p = this.board.cellPos(k), s = this.layout.cell; return { x: p.x, y: p.y, w: s, h: s }; }
    pictureRect(): Rect { const f = this.layout.frame; return { x: 0, y: this.layout.picY, w: f, h: f }; }
    padsRect(): Rect {
        const a = this.pads.padX(0), b = this.pads.padX(this.model.padCount - 1);
        return { x: (a + b) / 2, y: this.layout.padsY + 6, w: b - a + PAD_SIZE, h: PAD_SIZE + 16 };
    }
    meterRect(): Rect { const p = this.hud.meterPos(); return { x: p.x, y: p.y, w: 104, h: 104 }; }
    later(sec: number, fn: () => void) { this.scheduleOnce(fn, sec); }

    chargeKing() {
        const m = this.model;
        m.charge = m.chargeNeed;
        this.hud.drawMeter(m.charge, m.chargeNeed);
        this.kingCharged();
        this.renderPads(-1, true);
    }

    /** A tap on the jar in cell k (by the player, or by the tutorial's coach mark). */
    pick(k: number) {
        if (this.model.pick(k) === 'pad') { sound.pick(); haptic('pick'); }
    }

    // ---------------------------------------------------------------- flow
    /** Starts level i (TUTORIAL_LEVEL = the tutorial; freshTutorial = from its first step, not from free play). */
    private startLevel(i: number, freshTutorial = false) {
        this.track({ kind: 'dots', n: 0 }, true);                           // the last level's dots still to count
        this.tutorial.end();
        this.modals.closeAll();
        this.toaster.clear();
        this.gen++;
        this.fx.clear();
        this.fireworks.clear();
        this.juice.clear();
        this.juice.setSong(i);
        sound.stopSong();                                                   // the last picture's phrase
        this.kingAnims = 0;
        this.flying = 0;
        this.idle = 0;
        this.boostNoted = false;
        this.lastWin = null;
        const m = this.model;
        m.start(i);
        this.layout.fit(m.cols, m.rows);
        this.picture.place();
        this.hud.place();
        this.pads.place();
        this.board.place();
        this.hud.drawMeter(m.charge, m.chargeNeed);
        this.picture.build();
        this.hud.setLevel(i, m.hard);
        this.renderPads(-1, true);
        this.hud.setProgress(m.filled, m.total, true);
        if (i < 0) { if (!this.title.visible) this.tutorial.begin(freshTutorial); }
        else this.introToast(i);
    }

    /** Level-start message; it waits for the screen to be free (e.g. the title screen at launch). */
    private introToast(i: number) {
        const m = this.model;
        // toast lines are kept short (≤ ~26 characters) so they fit the narrow lower half of the picture too
        if (m.hard) {
            this.toaster.show(L(`MÀN KHÓ!  ·  ${m.name}\nThắng lần đầu: thêm ${HARD_BONUS} xu.`, `HARD LEVEL!  ·  ${m.nameEn}\nFirst win: ${HARD_BONUS} bonus coins.`), 3, 'tip');
        } else if (i === 0) {
            this.toaster.show(L('Chạm lọ sáng ở hàng trên cùng.\nĐom đóm bay lên thắp các điểm\ncùng màu ở 3 hàng đang sáng.', 'Tap a bright jar in the top row.\nIts fireflies light the dots of\ntheir colour in the 3 glowing rows.'), 4.5, 'tip');
        } else if (!getSave().hasSeen('king')) {
            this.toaster.show(L(`${m.name}\nMẹo: khi vương miện sáng lên,\nđưa 3 lọ cùng màu lên bệ\nđể gọi Đom Đóm Chúa!`, `${m.nameEn}\nTip: when the crown lights up,\nput 3 jars of one colour on the pads\nto call the Firefly King!`), 3.6, 'tip');
        } else {
            this.toaster.show(L(m.name, m.nameEn), 1.4, 'tip');
        }
    }

    /** Restart button: asks first when the level is under way. */
    private restart() {
        const m = this.model;
        if (m.state === 'done' || this.modals.isOpen) return;
        if (m.state === 'play' && m.filled > 0) this.screens.confirmRestart(() => this.startLevel(m.levelIdx));
        else this.startLevel(m.levelIdx);
    }

    private win() {
        const m = this.model;
        if (m.state !== 'done') return;
        if (this.kingAnims > 0) { this.scheduleOnce(() => this.win(), 0.2); return; }   // let the King's swarm land first
        m.finish();
        this.picture.markDirty();
        this.hud.flashProgress();
        sound.song(m.levelIdx);                                             // Tranh biết hát: the tune's first phrase
        haptic('win');
        if (m.levelIdx < 0) {                                                           // the tutorial: no stars, no coins
            getSave().firstTime('tutorial');
            this.tutorial.end();
            this.lastWin = { stars: 3, earned: 0, notes: [] };
        } else {
            const stars = m.stars(), prevStars = getSave().starsOf(m.levelIdx);
            const { earned } = getSave().result(m.levelIdx, stars, m.hard ? HARD_BONUS : 0);
            const notes = prevStars === 0 ? [L(`Tranh mới trong Bộ sưu tập (${collectedCount(getSave().d.stars, GameModel.LEVEL_COUNT)}/${GameModel.LEVEL_COUNT})`,
                `New picture in your Collection (${collectedCount(getSave().d.stars, GameModel.LEVEL_COUNT)}/${GameModel.LEVEL_COUNT})`)] : [];
            const done = this.track({ kind: 'win', stars, prevStars, hard: m.hard }, true);
            this.lastWin = { stars, earned, notes: notes.concat(this.doneLines(done.quests, done.badges)) };
            if (earned > 0) this.scheduleOnce(() => sound.coin(), WIN_POPUP_DELAY + 0.75);
        }
        if (!reducedMotion()) this.picture.celebrate();
        this.fireworks.play({ colors: Object.keys(m.pal).map(c => m.pal[c]), stars: this.lastWin.stars, hard: m.hard });
        this.scheduleOnce(() => this.showWin(), WIN_POPUP_DELAY);                       // let the first fireworks burst first
    }

    private showWin() {
        const m = this.model, w = this.lastWin;
        if (m.state !== 'win' || !w || this.modals.isOpen) return;
        if (m.levelIdx < 0) { this.screens.tutorialDone(() => this.startLevel(getSave().d.unlocked)); return; }
        this.screens.win(w.stars, w.earned, m.hard, {
            map: () => this.openMap(),
            replay: () => this.startLevel(m.levelIdx),
            next: () => { if (m.levelIdx + 1 < GameModel.LEVEL_COUNT) this.startLevel(m.levelIdx + 1); else this.screens.allClear(() => this.openMap()); },
        }, w.notes);
    }

    private openMap() {
        this.screens.map({
            pick: i => this.startLevel(i),
            gallery: () => this.openGallery(),
            quests: () => this.openQuests(),
            home: () => { this.modals.closeAll(); this.showTitle(true); },
            giftClaimed: () => this.refreshDot(),
            closed: () => this.resume(),
            back: () => this.leaveRequest(),
            settings: () => this.openSettings(),
        });
    }

    private openDaily() { this.screens.daily(() => this.refreshDot()); }

    /** The red dots: the level button (the daily gift or a reward waiting), Nhiệm vụ on the title and on the map. */
    private refreshDot() {
        const waiting = rewardsWaiting();
        this.hud.setGift(getSave().dailyStatus().canClaim || waiting);
        this.title.setQuestDot(waiting);
        this.screens.setQuestDot(waiting);
    }

    /**
     * Daily quests and badges count only real levels (not the tutorial). The dots lit since the last report go first.
     * What it finished shows as a small message, unless quiet (the win popup lists it instead).
     */
    private track(e: GameEvent, quiet = false): { quests: QuestId[]; badges: BadgeId[] } {
        const out = { quests: [] as QuestId[], badges: [] as BadgeId[] };
        if (this.model.levelIdx < 0) { this.dotsPending = 0; return out; }
        const add = (r: { quests: QuestId[]; badges: BadgeId[] }) => { out.quests.push(...r.quests); out.badges.push(...r.badges); };
        if (this.dotsPending > 0) { const n = this.dotsPending; this.dotsPending = 0; add(report({ kind: 'dots', n })); }
        if (e.kind !== 'dots' || e.n > 0) add(report(e));
        if (!quiet && (out.quests.length || out.badges.length)) this.toaster.show(this.doneLines(out.quests, out.badges).join('\n'), 2.2, 'tip');
        if (out.quests.length || out.badges.length) this.refreshDot();
        return out;
    }

    private doneLines(quests: QuestId[], badges: BadgeId[]): string[] {
        const lines: string[] = [];
        if (quests.length === 1) lines.push(L(`Xong nhiệm vụ: ${questText(quests[0])}`, `Quest done: ${questText(quests[0])}`));
        else if (quests.length > 1) lines.push(L(`Xong ${quests.length} nhiệm vụ`, `${quests.length} quests done`));
        if (badges.length === 1) lines.push(L(`Huy hiệu mới: ${badgeName(badges[0])}`, `New badge: ${badgeName(badges[0])}`));
        else if (badges.length > 1) lines.push(L(`${badges.length} huy hiệu mới`, `${badges.length} new badges`));
        return lines;
    }

    /** The map was closed over a finished level: show its result again. */
    private resume() {
        const m = this.model;
        if (m.state === 'lose') this.levelLost();
        else if (m.state === 'win') this.showWin();
    }

    // ---------------------------------------------------------------- Back button
    /** Back (Android) / Esc: the popup on top decides; while playing, it opens the map. */
    private onBack() {
        if (!this.ready || this.modals.back()) return;
        if (this.title.visible) { if (this.titleResumes) this.backToLevel(); else this.leaveRequest(); return; }   // from "Trang chủ": back to the level
        if (this.tutorial.showing) return;                                  // the coach mark has its own "Bỏ qua"
        if (this.model.state !== 'done') this.openMap();
    }

    /** Back on the map: the player wants to leave. */
    private leaveRequest() {
        if (canQuit) { this.screens.confirmExit(() => quit()); return; }
        this.toaster.show(L('Bấm Back lần nữa để thoát.', 'Press Back again to quit.'), 2, 'now');
        allowLeave(2);
    }

    // ---------------------------------------------------------------- helps (cost coins, cost a star)
    /** Hint button or the bag: the best jar bounces. Returns true when it was bought. */
    private useHint(at = this.hud.hintPos()): boolean {
        const m = this.model;
        if (m.state !== 'play') return false;
        const k = m.hintTarget();
        if (k < 0 || !this.spend(PRICE_HINT)) return false;
        m.useHint();
        this.board.bounce(k);
        this.noteBoost(at);
        return true;
    }

    /** The helper bag (Túi trợ giúp): what each helper costs and whether it can be used now. */
    private helperItems(): HelperItem[] {
        const m = this.model, playing = m.state === 'play';
        return [
            { id: 'hint', name: L('Gợi ý', 'Hint'), info: L('Chỉ lọ nên chạm', 'Shows the jar to tap'), price: PRICE_HINT,
              ok: playing && m.hintTarget() >= 0, why: L('Chưa có lọ để chạm', 'No jar to tap yet') },
            { id: 'pad', name: L('Thêm 1 bệ', '+1 pad'), info: L('Mở thêm một bệ thả lọ', 'Opens one more pad'), price: PRICE_PAD,
              ok: playing && m.canAddPad(), why: L('Đã mở bệ thêm', 'Extra pad already open') },
            { id: 'reveal', name: L('Soi lọ', 'Lantern'), info: L('Lật mọi lọ "?" trong tủ', 'Uncovers every "?" jar'), price: PRICE_REVEAL,
              ok: m.hiddenCount() > 0, why: L('Không còn lọ úp', 'No covered jars') },
            { id: 'vines', name: L('Gỡ dây leo', 'Cut the vines'), info: L('Gỡ hết dây leo khoá lọ', 'Frees every vine-wrapped jar'), price: PRICE_VINES,
              ok: m.lockedCount() > 0, why: L('Không có dây leo', 'No vines') },
            { id: 'shuffle', name: L('Xáo tủ', 'Shuffle'), info: L('Đưa lọ màu đang cần ra trước', 'Brings needed colours to the front'), price: PRICE_SHUFFLE,
              ok: m.canShuffle(), why: L('Tủ còn ít lọ', 'Too few jars left') },
            { id: 'return', name: L('Trả lọ về tủ', 'Return a jar'), info: L('Đưa 1 lọ từ bệ về tủ', 'Sends a jar from a pad back'), price: PRICE_RETURN,
              ok: playing && m.returnTarget() >= 0, why: L('Bệ đang trống', 'The pads are empty') },
            { id: 'king', name: L('Nạp vương miện', 'Fill the crown'), info: L('Đom Đóm Chúa sẵn sàng ngay', 'Firefly King ready now'), price: PRICE_KING,
              ok: playing && m.canFillKing(), why: L('Vương miện đã đầy', 'The crown is already full') },
        ];
    }

    private openHelpers() {
        if (this.modals.isOpen) return;
        if (this.tutorial.active) {                                          // a helper would undo the tutorial's set-up
            this.toaster.show(L('Xong hướng dẫn rồi mới dùng\ntúi trợ giúp nhé.', 'Finish the tutorial first,\nthen the helpers are yours.'), 2.2, 'now');
            return;
        }
        sound.click();
        this.screens.helpers(this.helperItems(), getSave().coins, id => this.useHelper(id));
    }

    /** Buys and uses one helper of the bag. Returns true when it was bought. */
    private useHelper(id: HelperId): boolean {
        const m = this.model, at = this.hud.bagPos();
        const cells = (f: (k: number) => boolean) => m.board.map((_, k) => k).filter(f);
        switch (id) {
            case 'hint': return this.useHint(at);
            case 'pad': return this.buyPad();
            case 'reveal': {
                const was = cells(k => !!m.board[k] && m.board[k]!.hidden && !m.isReach(k));
                if (!m.hiddenCount() || !this.spend(PRICE_REVEAL)) return false;
                m.revealAll();
                was.forEach(k => this.board.bounce(k));
                break;
            }
            case 'vines': {
                const was = cells(k => !!m.board[k] && m.board[k]!.lock > 0);
                if (!m.lockedCount() || !this.spend(PRICE_VINES)) return false;
                m.cutVines();
                was.forEach(k => this.board.bounce(k));
                break;
            }
            case 'shuffle':
                if (!m.canShuffle() || !this.spend(PRICE_SHUFFLE)) return false;
                m.shuffle();
                sound.whoosh();
                cells(k => m.pickable(k)).forEach(k => this.board.bounce(k));
                break;
            case 'return': return this.returnJar(at);
            case 'king': return this.fillKing(at);
        }
        sound.pick();
        this.noteBoost(at);
        return true;
    }

    /** Trả lọ về tủ (bag or lose popup). */
    private returnJar(at = this.hud.bagPos()): boolean {
        const m = this.model;
        if (m.returnTarget() < 0 || !this.spend(PRICE_RETURN)) return false;
        const empty = m.board.map(b => !b);
        m.returnJar();
        const k = m.board.findIndex((b, j) => !!b && empty[j]);
        if (k >= 0) this.board.bounce(k);
        sound.whoosh();
        this.noteBoost(at);
        return true;
    }

    /** Nạp vương miện (bag or lose popup). */
    private fillKing(at = this.hud.bagPos()): boolean {
        const m = this.model;
        if (!m.canFillKing() || !this.spend(PRICE_KING)) return false;
        m.fillKing();
        this.progressChanged();
        this.noteBoost(at);
        return true;
    }

    private buyPad(): boolean {
        const m = this.model;
        if (!m.canAddPad() || !this.spend(PRICE_PAD)) return false;
        const at = this.pads.padPos(m.maxPads - 1);
        if (!m.addPad()) return false;
        this.noteBoost(at);
        return true;
    }

    /** First help of the level: say once that it costs a star. */
    private noteBoost(at: Vec3) {
        if (this.boostNoted || this.model.usedBoost !== 1) return;
        this.boostNoted = true;
        this.fx.floatText(L('Dùng hỗ trợ: tối đa 2 sao', 'Help used: 2 stars at most'), new Vec3(at.x, at.y + 70, 0));
    }

    private spend(n: number): boolean {
        if (getSave().trySpend(n)) return true;
        this.hud.shakeCoins();
        this.toaster.show(L(`Không đủ xu (cần ${n}).\nThắng màn hoặc nhận quà\nmỗi ngày để có thêm xu.`, `Not enough coins (need ${n}).\nWin levels or claim the\ndaily gift to get more.`), 2.4, 'now');
        return false;
    }

    private explainMeter() {
        const m = this.model;
        if (this.modals.isOpen || m.state === 'done') return;
        this.toaster.show(m.kingReady()
            ? L('Đom Đóm Chúa đã sẵn sàng!\nĐưa 3 lọ cùng màu lên bệ\nđể gọi Chúa.', 'The Firefly King is ready!\nPut 3 jars of one colour\non the pads to call it.')
            : L(`Thắp thêm ${m.chargeNeed - m.charge} điểm nữa\nđể Đom Đóm Chúa sẵn sàng.`, `Light ${m.chargeNeed - m.charge} more dots\nto get the Firefly King ready.`), 2.4, 'now');
    }

    // ---------------------------------------------------------------- HUD emphasis (design/ux/hud.md)
    /**
     * Secondary buttons stay dimmed and light up only when useful: the King meter when charged, "+1 pad" when the
     * pads are almost full, the hint when the player seems stuck (almost full, or idle with nothing flying) —
     * never when the player cannot pay. At most HUD.maxPulses pulse at once; nothing pulses behind a popup.
     */
    private updateEmphasis(paused: boolean) {
        const m = this.model, coins = getSave().coins, playing = m.state === 'play';
        const free = m.pads.slice(0, m.padCount).filter(s => !s).length;
        const almostFull = playing && free === HUD.almostFullFree;
        const resting = this.idle >= HUD.idleTime && this.flying === 0 && this.kingAnims === 0;
        const canPick = playing && m.board.some((_, k) => m.pickable(k));
        const hintLit = canPick && (almostFull || resting) && coins >= PRICE_HINT;
        const buyLit = almostFull && m.padCount < m.maxPads && coins >= PRICE_PAD;
        const meterLit = playing && m.kingReady();
        let budget = paused ? 0 : HUD.maxPulses;
        const pulse = (lit: boolean) => { if (!lit || budget <= 0) return false; budget--; return true; };
        const meterPulse = pulse(meterLit), buyPulse = pulse(buyLit), hintPulse = pulse(hintLit);
        const level = (lit: boolean, p: boolean): Emphasis => (lit ? (p ? 2 : 1) : 0);
        this.hud.setEmphasis(level(hintLit, hintPulse), meterPulse);
        this.pads.setEmphasis(level(buyLit, buyPulse), almostFull && !paused);
    }

    /** Toasts go over the half of the picture that is not being lit (top, full width, over a popup). */
    private toastZone(): ToastZone {
        const m = this.model, rows = m.state === 'play' && !this.modals.isOpen ? m.windowRows() : [];
        if (!rows.length) return 'top';
        const mean = rows.reduce((a, y) => a + y, 0) / rows.length;
        return mean >= (m.H - 1) / 2 ? 'top' : 'bottom';
    }

    /** Redraws the pads; the cabinet too when asked, or when the "one jar short of a King" colours change. */
    private renderPads(popIdx = -1, withBoard = false) {
        const pairs = this.model.pairColors();
        const key = Array.from(pairs).sort().join('');
        if (withBoard || key !== this.pairKey) { this.pairKey = key; this.board.render(pairs); }
        this.pads.render(pairs, popIdx);
    }

    // ---------------------------------------------------------------- model events (GameListener)
    padsChanged(popIdx: number, board: boolean) { this.renderPads(popIdx, board); }

    padCountsChanged() { this.pads.updateCounts(); }

    progressChanged() {
        const m = this.model;
        this.hud.setProgress(m.filled, m.total);
        this.hud.drawMeter(m.charge, m.chargeNeed);
        this.picture.markDirty();
    }

    fireflyLaunched(pad: number, p: Px) {
        const gen = this.gen;
        if (this.model.levelIdx >= 0) this.dotsPending++;
        this.flying++;
        this.fx.flyDot(this.pads.padPos(pad), this.picture.world(p), this.model.pal[p.c], 0, FLIGHT_TIME, 14, () => {
            if (gen !== this.gen) return;
            this.flying = Math.max(0, this.flying - 1);
            this.picture.light(p);
            sound.light();
        });
    }

    /** Picture row y is fully lit: a sweep of light, and a praise word when rows keep coming quickly. */
    private rowLit(y: number) {
        const m = this.model;
        this.track({ kind: 'row' });
        if (m.levelIdx < 0 && this.tutorial.showing) return;                  // keep the coach marks clear
        const row = m.px.slice(y * m.W, (y + 1) * m.W), colors: string[] = [];
        row.forEach(p => { const c = m.pal[p.c]; if (colors.indexOf(c) < 0) colors.push(c); });
        const lay = this.layout;
        this.juice.rowLit(this.picture.world(row[0]), this.picture.world(row[row.length - 1]), this.picture.dotSize, colors,
            new Vec3(0, lay.picY + lay.frame * 0.12, 0));
    }

    kingCharged() {
        const at = this.hud.meterPos();
        this.fx.floatText(L('Chúa sẵn sàng!', 'King ready!'), new Vec3(at.x, at.y + 80, 0));
    }

    kingSummoned(e: KingSummon) {
        const gen = this.gen, col = this.model.pal[e.color];
        const sources: KingSource[] = e.pads.map(s => ({ pos: new Vec3(this.pads.padX(s.pad), this.layout.padsY, 0), n: s.n, size: PAD_SIZE * 0.94 }));
        if (e.cell >= 0) sources.push({ pos: this.board.cellPos(e.cell), n: e.cellN, size: this.layout.cell });
        this.kingAnims++;
        this.fx.king(col, e.total, sources, e.targets.map(p => this.picture.world(p)), this.layout.padsY,
            () => gen === this.gen,
            j => this.picture.light(e.targets[j]),
            () => { this.kingAnims = Math.max(0, this.kingAnims - 1); },
            at => { if (gen === this.gen) this.juice.shockwave(at, col); });
        sound.king();
        haptic('king');
        if (this.model.levelIdx >= 0) this.dotsPending += e.total;          // the King's dots count for "Thắp 300 đốm sáng"
        this.track({ kind: 'king' });
        const first = getSave().firstTime('king');                           // the tutorial explains it in its own words
        if (first && !this.tutorial.active) {
            this.toaster.show(L(`Đom Đóm Chúa!\n${sources.length} lọ cùng màu hợp lại,\nthắp ${e.total} điểm ở mọi nơi\nvà giải phóng bệ.`, `Firefly King!\n${sources.length} jars of one colour joined,\nlit ${e.total} dots everywhere\nand freed the pads.`), 3.5, 'must');
        }
        this.tutorial.kingSummoned();
    }

    padsFull() { this.pads.shake(); sound.full(); }

    levelDone() { this.scheduleOnce(() => this.win(), FLIGHT_TIME + 0.5); }

    levelLost() {
        const m = this.model;
        this.track({ kind: 'dots', n: 0 }, true);
        sound.lose();
        haptic('lose');
        this.screens.lose({ pad: m.padCount < m.maxPads, ret: m.returnTarget() >= 0, king: m.kingHelps() }, {
            buyPad: () => this.buyPad(),
            returnJar: () => this.returnJar(this.pads.padPos(0)),
            fillKing: () => this.fillKing(this.hud.meterPos()),
            replay: () => this.startLevel(m.levelIdx),
            map: () => this.openMap(),
        });
    }
}
