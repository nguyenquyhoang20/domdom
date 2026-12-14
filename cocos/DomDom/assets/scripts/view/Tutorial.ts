import { GameModel } from '../core/GameModel';
import { Coach, CoachStep, Rect } from './Coach';
import { L } from '../services/I18n';

/** What the tutorial needs from the game (FireflyGame). */
export interface TutorialHost {
    readonly model: GameModel;
    /** Screen areas, in design pixels from the screen centre. */
    cellRect(k: number): Rect;
    pictureRect(): Rect;
    padsRect(): Rect;
    meterRect(): Rect;
    /** Taps the jar in cell k, as if the player had (sound, pads, fireflies…). */
    pick(k: number): void;
    /** Fills the King meter at once. */
    chargeKing(): void;
    /** Runs fn after sec seconds of game time. */
    later(sec: number, fn: () => void): void;
}

/** Names of the tutorial picture's colours, as the bubbles say them. */
const COLOR_VI: { [c: string]: string } = { y: 'vàng', '.': 'xanh', w: 'trắng', k: 'nâu' };
const COLOR_EN: { [c: string]: string } = { y: 'yellow', '.': 'blue', w: 'white', k: 'brown' };
const colorName = (c: string) => L(COLOR_VI[c] || '', COLOR_EN[c] || '');

/**
 * The guided first level (level TUTORIAL_LEVEL, data/Levels.ts): a few coach marks that make the player tap the
 * right jars — a yellow one, a blue one, then three white ones for the King — and explain the picture, the pads
 * and the King meter on the way. Then the player finishes the picture alone; winning it leads to Màn 1.
 * While a step is on screen the game is paused unless the step says it runs (holds).
 */
export class Tutorial {
    /** The tutorial level is being played. */
    active = false;
    private token = 0;                  // bumps on begin/end: delayed steps of an old run do nothing
    private running = false;            // the step on screen lets the game run under it
    private guided = false;             // the guided part was done once this session: a replay starts with free play
    private waitingKing = false;

    constructor(private readonly host: TutorialHost, private readonly coach: Coach) { }

    /** A step is on screen and the game must wait for the player. */
    get holds(): boolean { return this.coach.visible && !this.running; }

    /** The coach is on screen (it takes every touch). */
    get showing(): boolean { return this.coach.visible; }

    /** Starts the tutorial level's coaching (the level itself was started by the game). fresh = from the first step. */
    begin(fresh = false) {
        this.active = true;
        this.token++;
        this.waitingKing = false;
        if (fresh) this.guided = false;
        if (this.guided) this.freePlay(); else this.intro();
    }

    /** Leaves the tutorial (finished, skipped, or another level started). */
    end() {
        this.active = false;
        this.token++;
        this.running = false;
        this.waitingKing = false;
        this.coach.hide();
    }

    /** The game reports a King summoned (the third white jar). */
    kingSummoned() {
        if (!this.active || !this.waitingKing) return;
        this.waitingKing = false;
        this.after(1.9, () => this.kingDone());
    }

    // ---------------------------------------------------------------- steps
    private intro() {
        this.show({
            text: L('Chào mừng đến với Đom Đóm!\nHãy thắp sáng bức tranh đêm\nbằng những lọ đom đóm.', 'Welcome to Đom Đóm!\nLight up the night picture\nwith jars of fireflies.'),
            hole: null, tapHint: true, onTap: () => this.tapJar('y', () => this.explainPicture()),
        });
    }

    /** Points at a reachable jar of colour c; tapping it picks it, then `next` runs `wait` seconds later. */
    private tapJar(c: string, next: () => void, text?: string, wait = 0.9) {
        const k = this.jarOf(c);
        if (k < 0) { this.freePlay(); return; }
        this.show({
            text: text || L(`Chạm vào lọ đom đóm ${colorName(c)}.`, `Tap the ${colorName(c)} firefly jar.`),
            hole: this.host.cellRect(k), hand: true,
            onHole: () => { this.host.pick(k); this.coach.hide(); this.after(wait, next); },
        });
    }

    private explainPicture() {
        this.show({
            text: L('Đom đóm bay lên, thắp các điểm\ncùng màu ở 3 hàng đang sáng\n(dưới cùng của bức tranh).', 'The fireflies fly up and light\ndots of their colour in the 3\nglowing rows (the bottom of the picture).'),
            hole: this.host.pictureRect(), tapHint: true, run: true,
            onTap: () => this.tapJar('.', () => this.explainPads(), L('Nền trời cũng là một màu.\nChạm lọ xanh này.', 'The sky is a colour too.\nTap this blue jar.'), 0.15),
        });
    }

    /** Shown while the blue jar still stands on its pad (the game waits), then its fireflies fly out. */
    private explainPads() {
        this.show({
            text: L('Lọ đã chọn đứng trên bệ đến khi\nhết đom đóm. Bệ đầy mà không còn\nđiểm nào để thắp là thua!', 'A tapped jar waits on a pad until\nits fireflies are gone. Pads full and\nnothing left to light: you lose!'),
            hole: this.host.padsRect(), tapHint: true,
            onTap: () => { this.coach.hide(); this.running = false; this.after(1.1, () => this.kingMeter()); },
        });
    }

    private kingMeter() {
        this.host.chargeKing();
        this.show({
            text: L('Vương miện đã sáng:\nĐom Đóm Chúa sẵn sàng!', 'The crown is lit:\nthe Firefly King is ready!'),
            hole: this.host.meterRect(), tapHint: true, onTap: () => this.kingJar(0),
        });
    }

    /** The three white jars: the first two wait on the pads, the third calls the King. */
    private kingJar(n: number) {
        const c = this.kingColor(), k = c ? this.jarOf(c) : -1;
        if (k < 0) { this.freePlay(); return; }
        const name = colorName(c!);
        const text = [
            L(`3 lọ cùng màu trên bệ gọi\nĐom Đóm Chúa. Chạm lọ ${name}.`, `3 jars of one colour on the pads\ncall the Firefly King. Tap a ${name} jar.`),
            L(`Thêm một lọ ${name} nữa.`, `One more ${name} jar.`),
            L(`Lọ ${name} thứ ba: gọi Chúa!`, `The third ${name} jar: call the King!`),
        ][n];
        this.show({
            text, hole: this.host.cellRect(k), hand: true,
            onHole: () => {
                this.coach.hide();
                if (n < 2) { this.host.pick(k); this.after(0.35, () => this.kingJar(n + 1)); return; }
                this.waitingKing = true;
                this.host.pick(k);
            },
        });
    }

    private kingDone() {
        this.guided = true;
        this.show({
            text: L('Tuyệt! Chúa thắp mọi điểm cùng\nmàu ở khắp bức tranh và\ngiải phóng bệ.', 'Great! The King lights every dot\nof its colour all over the picture\nand frees the pads.'),
            hole: this.host.pictureRect(), tapHint: true, run: true, onTap: () => this.freePlay(),
        });
    }

    private freePlay() {
        this.show({
            text: L('Giờ hãy tự thắp nốt bức tranh!\nLọ tối nằm sâu trong tủ:\nlấy lọ phía trước để với tới.', 'Now finish the picture yourself!\nDark jars sit deep in the cabinet:\ntake the jars in front to reach them.'),
            hole: null, tapHint: true, onTap: () => { this.coach.hide(); this.running = false; },
        });
    }

    // ---------------------------------------------------------------- helpers
    private show(step: CoachStep & { run?: boolean }) {
        this.running = !!step.run;
        this.coach.show(step);
    }

    private after(sec: number, fn: () => void) {
        const t = this.token;
        this.host.later(sec, () => { if (t === this.token && this.active) fn(); });
    }

    /** First reachable jar of colour c, or -1. */
    private jarOf(c: string): number {
        const m = this.host.model;
        return m.board.findIndex((b, k) => !!b && b.c === c && m.pickable(k));
    }

    /**
     * Colour for the King lesson: 3 jars of it left in the cabinet, none of its dots in the 2 awake rows (so its
     * jars wait on the pads instead of emptying), preferring white.
     */
    private kingColor(): string | null {
        const m = this.host.model;
        const awake = new Set<string>();
        for (const y of m.windowRows()) for (let x = 0; x < m.W; x++) { const p = m.px[y * m.W + x]; if (!p.f) awake.add(p.c); }
        const onPads: { [c: string]: number } = {};
        m.pads.forEach(s => { if (s) onPads[s.c] = (onPads[s.c] || 0) + 1; });
        const left: { [c: string]: number } = {};
        m.board.forEach(b => { if (b) left[b.c] = (left[b.c] || 0) + 1; });
        const ok = (c: string) => !awake.has(c) && (left[c] || 0) + (onPads[c] || 0) >= m.kingSize;
        if (ok('w')) return 'w';
        return Object.keys(left).find(ok) || null;
    }
}
