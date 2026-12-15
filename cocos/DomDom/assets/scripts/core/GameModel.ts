import { LEVELS, LEVEL_COUNT, LevelDef, TUTORIAL } from '../data/Levels';
import { Difficulty, difficultyFor, jarCount, targetWinRate, tutorialDifficulty } from '../data/Difficulty';
import { KING_SIZE, MAX_PADS, STUCK_TIME, TICK, WINDOW_ROWS } from '../config/GameConfig';
import { GameState, Jar, PadJar, Px } from './Types';

// The rules of "Đom Đóm", with no graphics (no 'cc' import).
//
// Tap a reachable jar in the cabinet: it moves to a free release pad. Every tick, each jar on a pad sends one
// firefly to the next dot of its colour in the 2 "awake" rows of the picture (bottom rows first).
// King firefly (Đom Đóm Chúa): once the King meter is charged (by dots lit with normal fireflies), 3 jars of
// one colour fuse into a King that lights all their dots at once, anywhere in the picture, and frees their pads.
// The level is lost when the pads are full, none of them can light anything and no King can be summoned.
//
// FireflyGame listens to the model (GameListener) to draw. Balance bots (tools/level-bot.js) drive a
// second, silent instance thousands of times.

/** Most jars a level may have when its colours are cut into runs (the cabinet holds 8 x 8). */
const MAX_JARS = 60;

/** Jars a run of n dots is cut into. */
function jarsFor(n: number, cap: number): number { return Math.max(1, Math.round(n / cap)); }

/**
 * Cuts the dots of each colour (in lighting order) into runs that never jump over a picture row without that colour:
 * a jar never holds dots on both sides of, say, a band of sky, so it never waits on a pad while that band is lit.
 * When that makes more jars than the level's own count (or MAX_JARS, if more), the two smallest neighbouring runs of
 * one colour are joined until it fits.
 */
function colourRuns(byColor: { [c: string]: Px[] }, cap: number, jars: number): Array<{ c: string; from: number; to: number }> {
    const runs: Array<{ c: string; from: number; to: number }> = [];
    let limit = 0;
    for (const c of Object.keys(byColor)) {
        const arr = byColor[c];
        limit += jarsFor(arr.length, cap);
        let from = 0;
        while (from < arr.length) {
            let to = from + 1;
            while (to < arr.length && arr[to - 1].y - arr[to].y < 2) to++;
            runs.push({ c, from, to });
            from = to;
        }
    }
    limit = Math.max(limit, jars, MAX_JARS);
    const size = (r: { from: number; to: number }) => r.to - r.from;
    let count = runs.reduce((n, r) => n + jarsFor(size(r), cap), 0);
    while (count > limit) {
        let best = -1;
        for (let q = 0; q + 1 < runs.length; q++) {
            if (runs[q].c !== runs[q + 1].c) continue;
            if (best < 0 || size(runs[q]) + size(runs[q + 1]) < size(runs[best]) + size(runs[best + 1])) best = q;
        }
        if (best < 0) break;
        const A = runs[best], B = runs[best + 1];
        count += jarsFor(B.to - A.from, cap) - jarsFor(size(A), cap) - jarsFor(size(B), cap);
        A.to = B.to;
        runs.splice(best + 1, 1);
    }
    return runs;
}

/** A King firefly was summoned: which jars fused, and the dots it lights. */
export interface KingSummon {
    color: string;
    /** Jars taken from the pads. */
    pads: Array<{ pad: number; n: number }>;
    /** Board cell of the tapped jar that completed the trio, or -1 when the King came from the pads alone. */
    cell: number;
    cellN: number;
    /** Dots it lights (already marked as filled). */
    targets: Px[];
    /** Fireflies in the fused jars. */
    total: number;
}

/** What the model reports to the view. */
export interface GameListener {
    /** Pads changed. popIdx = pad that just received a jar (-1 = none); board = the cabinet changed too. */
    padsChanged(popIdx: number, board: boolean): void;
    /** Only the firefly counts of jars on the pads changed. */
    padCountsChanged(): void;
    /** Dots filled or King charge changed. */
    progressChanged(): void;
    /** A firefly left pad `pad` for dot p. */
    fireflyLaunched(pad: number, p: Px): void;
    /** The King meter just became full. */
    kingCharged(): void;
    kingSummoned(e: KingSummon): void;
    /** A jar was tapped but there is no free pad for it. */
    padsFull(): void;
    /** Every dot has a firefly: the level is won once they land. */
    levelDone(): void;
    levelLost(): void;
}

const SILENT: GameListener = {
    padsChanged() { /* nothing */ },
    padCountsChanged() { /* nothing */ },
    progressChanged() { /* nothing */ },
    fireflyLaunched() { /* nothing */ },
    kingCharged() { /* nothing */ },
    kingSummoned() { /* nothing */ },
    padsFull() { /* nothing */ },
    levelDone() { /* nothing */ },
    levelLost() { /* nothing */ },
};

export class GameModel {
    static readonly TICK = TICK;

    static readonly LEVEL_COUNT = LEVEL_COUNT;
    /** For the balance bots (tools/level-bot.js). */
    static readonly jarCount = jarCount;
    static readonly targetWinRate = targetWinRate;

    /** Level i (0 .. LEVEL_COUNT-1); a negative index is the tutorial. */
    static level(i: number): LevelDef { return i < 0 ? TUTORIAL : LEVELS[Math.min(i, LEVELS.length - 1)]; }
    /** Default difficulty of level i. */
    static difficulty(i: number): Difficulty {
        const lv = GameModel.level(i);
        return i < 0 ? tutorialDifficulty(lv.jars) : difficultyFor(i, lv);
    }

    listener: GameListener = SILENT;
    /** Jars that fuse into a King. Balance tests set a huge value to switch the King off. */
    kingSize = KING_SIZE;

    // level
    levelIdx = 0;
    name = '';
    /** English name of the level. */
    nameEn = '';
    hard = false;
    pal: { [ch: string]: string } = {};
    W = 0;
    H = 0;
    /** One entry per dot, row by row: px[y * W + x]. */
    px: Px[] = [];
    /** Dots without a firefly yet, per row. */
    rowLeft: number[] = [];
    total = 0;
    filled = 0;

    // cabinet and pads
    board: Array<Jar | null> = [];
    cols = 6;
    rows = 1;
    pads: Array<PadJar | null> = [];
    /** Usable pads right now. */
    padCount = MAX_PADS - 1;
    /** Pads shown: the free ones plus one to buy. */
    maxPads = MAX_PADS;

    state: GameState = 'play';
    /** King meter: dots lit by normal fireflies since the last King. */
    charge = 0;
    chargeNeed = 50;
    /** Hints and bought pads used this level (fewer = more stars). */
    usedBoost = 0;

    private acc = 0;
    private stuckT = 0;

    // ---------------------------------------------------------------- level setup
    /** Builds level i: the picture, the jars (shuffled by the difficulty's noise), the pads and the King meter. */
    start(i: number, d: Difficulty = GameModel.difficulty(i)) {
        const lv = GameModel.level(i);
        this.levelIdx = i;
        this.name = lv.name;
        this.nameEn = lv.en;
        this.hard = d.hard;
        this.usedBoost = 0;

        this.H = lv.art.length;
        this.W = Math.max(...lv.art.map(r => r.length));
        this.pal = lv.pal;
        this.px = [];
        this.rowLeft = new Array(this.H).fill(0);
        for (let y = 0; y < this.H; y++) {
            const row = lv.art[y];
            for (let x = 0; x < this.W; x++) {
                const c = row[x] || row[row.length - 1];
                this.px.push({ x, y, c, f: false, o: 0 });
                this.rowLeft[y]++;
            }
        }
        // the picture lights up from the bottom row upwards, left to right
        const order = this.px.slice().sort((a, b) => b.y - a.y || a.x - b.x);
        order.forEach((p, k) => p.o = k);
        this.total = this.px.length;
        this.filled = 0;

        // split each colour into jars of about `cap` dots; jars needed early are placed near the top of the board,
        // shuffled by up to `noise` picture rows
        const cap = Math.max(2, Math.round(this.total / d.jars));
        const byColor: { [c: string]: Px[] } = {};
        order.forEach(p => (byColor[p.c] = byColor[p.c] || []).push(p));
        const list: Array<{ c: string; n: number; key: number }> = [];
        for (const run of colourRuns(byColor, cap, d.jars)) {
            const arr = byColor[run.c], len = run.to - run.from, k = jarsFor(len, cap);
            const base = Math.floor(len / k), extra = len % k;
            let idx = run.from;
            for (let j = 0; j < k; j++) {
                const size = base + (j < extra ? 1 : 0);
                list.push({ c: run.c, n: size, key: arr[idx].o + Math.random() * this.W * d.noise });
                idx += size;
            }
        }
        list.sort((a, b) => a.key - b.key);

        this.cols = list.length <= 30 ? 6 : 8;
        this.rows = Math.ceil(list.length / this.cols);
        this.board = [];
        for (let k = 0; k < this.rows * this.cols; k++) {
            const s = list[k];
            this.board.push(s ? { c: s.c, n: s.n, hidden: false, lock: 0 } : null);
        }
        // special jars: covered "?" jars and vine-wrapped jars
        this.board.forEach((t, k) => { if (t && k >= this.cols && Math.random() < d.hidden) t.hidden = true; });
        const cand: number[] = [];
        this.board.forEach((t, k) => { if (t && k >= this.cols * 2) cand.push(k); });
        for (let j = 0; j < d.vines && cand.length; j++) {
            const k = cand.splice(Math.floor(Math.random() * cand.length), 1)[0];
            this.board[k]!.lock = 3 + Math.floor(Math.random() * 4);
        }

        this.pads = new Array(MAX_PADS).fill(null);
        this.maxPads = Math.min(MAX_PADS, d.pads + 1);
        this.padCount = this.maxPads - 1;
        this.state = 'play';
        this.stuckT = 0;
        this.acc = 0;
        this.chargeNeed = Math.max(1, d.kingCharge);
        this.charge = Math.round(this.chargeNeed * d.kingStart);
    }

    // ---------------------------------------------------------------- queries
    /** The jar in cell k touches an empty cell or the open top row. */
    isReach(k: number): boolean {
        if (!this.board[k]) return false;
        const r = Math.floor(k / this.cols), c = k % this.cols;
        if (r === 0) return true;
        return !this.board[k - this.cols]
            || (c > 0 && !this.board[k - 1])
            || (c < this.cols - 1 && !this.board[k + 1])
            || (r < this.rows - 1 && !this.board[k + this.cols]);
    }

    pickable(k: number): boolean {
        const t = this.board[k];
        return !!t && t.lock === 0 && this.isReach(k);
    }

    /** The "awake" picture rows: the lowest rows that still have dots without a firefly. */
    windowRows(): number[] {
        const out: number[] = [];
        for (let y = this.H - 1; y >= 0 && out.length < WINDOW_ROWS; y--) if (this.rowLeft[y] > 0) out.push(y);
        return out;
    }

    /** Next dot of colour c a normal firefly may light, or null. */
    nextPixel(c: string): Px | null {
        for (const y of this.windowRows()) {
            for (let x = 0; x < this.W; x++) {
                const p = this.px[y * this.W + x];
                if (!p.f && p.c === c) return p;
            }
        }
        return null;
    }

    /** Pads (among the usable ones) holding a jar of colour c. */
    padsOf(c: string): number[] {
        const out: number[] = [];
        for (let i = 0; i < this.padCount; i++) { const s = this.pads[i]; if (s && s.c === c) out.push(i); }
        return out;
    }

    kingReady(): boolean { return this.charge >= this.chargeNeed; }

    /** Colours that are one jar short of summoning a King (none while the King meter is charging). */
    pairColors(): Set<string> {
        if (!this.kingReady()) return new Set<string>();
        const cnt: { [c: string]: number } = {};
        for (let i = 0; i < this.padCount; i++) { const s = this.pads[i]; if (s) cnt[s.c] = (cnt[s.c] || 0) + 1; }
        const out = new Set<string>();
        for (const c in cnt) if (cnt[c] >= this.kingSize - 1) out.add(c);
        return out;
    }

    /**
     * Colour for the tutorial's King lesson: 3 jars of it left in the cabinet, and fewer of its dots in the awake rows than
     * its smallest jar holds (so its jars wait on the pads instead of emptying), preferring white. null if no colour fits.
     */
    kingLessonColor(): string | null {
        const awake: { [c: string]: number } = {};
        for (const y of this.windowRows()) for (let x = 0; x < this.W; x++) { const p = this.px[y * this.W + x]; if (!p.f) awake[p.c] = (awake[p.c] || 0) + 1; }
        const onPads: { [c: string]: number } = {};
        this.pads.forEach(s => { if (s) onPads[s.c] = (onPads[s.c] || 0) + 1; });
        const left: { [c: string]: number } = {}, smallest: { [c: string]: number } = {};
        this.board.forEach(b => { if (b) { left[b.c] = (left[b.c] || 0) + 1; smallest[b.c] = Math.min(smallest[b.c] || Infinity, b.n); } });
        const ok = (c: string) => (awake[c] || 0) < (smallest[c] || 0) && (left[c] || 0) + (onPads[c] || 0) >= this.kingSize;
        if (ok('w')) return 'w';
        return Object.keys(left).find(ok) || null;
    }

    /** Can the player summon a King right now by tapping some jar on the board? */
    canKing(): boolean {
        const pairs = this.pairColors();
        return pairs.size > 0 && this.board.some((b, j) => !!b && pairs.has(b.c) && this.pickable(j));
    }

    canAddPad(): boolean {
        return this.padCount < this.maxPads && this.state !== 'win' && this.state !== 'done';
    }

    /** The best jar to tap now: one that summons a King, else one whose colour the awake rows need, else any. -1 if none. */
    hintTarget(): number {
        const need = new Set<string>();
        for (const y of this.windowRows()) {
            for (let x = 0; x < this.W; x++) { const p = this.px[y * this.W + x]; if (!p.f) need.add(p.c); }
        }
        this.pads.forEach(s => { if (s) need.delete(s.c); });
        let best = -1;
        const pairs = this.pairColors();
        this.board.forEach((t, k) => { if (best < 0 && t && this.pickable(k) && pairs.has(t.c)) best = k; });
        this.board.forEach((t, k) => { if (best < 0 && t && this.pickable(k) && need.has(t.c)) best = k; });
        if (best < 0) this.board.forEach((_, k) => { if (best < 0 && this.pickable(k)) best = k; });
        return best;
    }

    /** 3 stars without help, 2 with one hint or bought pad, 1 otherwise. */
    stars(): number {
        return this.usedBoost === 0 ? 3 : this.usedBoost === 1 ? 2 : 1;
    }

    // ---------------------------------------------------------------- moves
    /** Tap on the jar in cell k. Returns what happened. */
    pick(k: number): 'ignored' | 'full' | 'pad' | 'king' {
        if (this.state !== 'play' || !this.pickable(k)) return 'ignored';
        const t = this.board[k]!;
        const mates = this.padsOf(t.c);
        const king = this.kingReady() && mates.length >= this.kingSize - 1;   // completes a trio: works even when pads are full
        const si = this.pads.findIndex((s, i) => i < this.padCount && !s);
        if (si < 0 && !king) { this.listener.padsFull(); return 'full'; }
        this.board[k] = null;
        this.board.forEach(b => { if (b && b.lock > 0) b.lock--; });
        this.unstickVines();
        if (king) {
            const use = mates.slice(0, this.kingSize - 1);
            const pads = use.map(i => ({ pad: i, n: this.pads[i]!.n }));
            use.forEach(i => this.pads[i] = null);
            this.summonKing(t.c, pads, k, t.n);
            this.listener.padsChanged(-1, true);
            return 'king';
        }
        this.pads[si] = { c: t.c, n: t.n };
        this.listener.padsChanged(si, true);
        return 'pad';
    }

    /** Opens the extra pad (the caller has already taken the coins). */
    addPad(): boolean {
        if (!this.canAddPad()) return false;
        this.usedBoost++;
        this.padCount = this.maxPads;
        this.revive();
        this.listener.padsChanged(-1, false);
        return true;
    }

    /** Counts a hint (the caller has already taken the coins). */
    useHint() { this.usedBoost++; }

    // ---------------------------------------------------------------- coin helpers (the caller takes the coins first)
    // Each one that does something counts as one help (stars) and tells the view the pads and the cabinet changed.

    /** Jars shown as "?" (covered and out of reach: a reachable one already shows its colour). 0 unless playing. */
    hiddenCount(): number { return this.state === 'play' ? this.board.filter((b, k) => !!b && b.hidden && !this.isReach(k)).length : 0; }

    /** Soi lọ: uncovers every "?" jar. Returns how many were uncovered (0 = nothing done). */
    revealAll(): number {
        const n = this.hiddenCount();
        if (!n) return 0;
        this.board.forEach(b => { if (b) b.hidden = false; });
        this.helped();
        return n;
    }

    /** Vine-wrapped jars in the cabinet (0 unless playing). */
    lockedCount(): number { return this.state === 'play' ? this.board.filter(b => !!b && b.lock > 0).length : 0; }

    /** Gỡ dây leo: frees every vine-wrapped jar. Returns how many were freed (0 = nothing done). */
    cutVines(): number {
        const n = this.lockedCount();
        if (!n) return 0;
        this.board.forEach(b => { if (b) b.lock = 0; });
        this.helped();
        return n;
    }

    canShuffle(): boolean { return this.state === 'play' && this.board.filter(b => !!b).length >= 2; }

    /**
     * Xáo tủ: deals the jars again over the same cells. Reachable cells get, in order, jars of a colour the awake rows
     * still need, then the other free jars, then the vine-wrapped ones (random inside each group).
     */
    shuffle(rand: () => number = Math.random): boolean {
        if (!this.canShuffle()) return false;
        this.markSeen();
        const cells: number[] = [];
        this.board.forEach((b, k) => { if (b) cells.push(k); });
        const reach = new Set(cells.filter(k => this.isReach(k)));
        cells.sort((a, b) => (reach.has(a) ? 0 : 1) - (reach.has(b) ? 0 : 1) || a - b);
        const need = this.awakeColors(), jars = cells.map(k => this.board[k]!);
        const group = (j: Jar) => j.lock > 0 ? 2 : need.has(j.c) ? 0 : 1;
        const keyed = jars.map(j => ({ j, g: group(j), r: rand() }));
        keyed.sort((a, b) => a.g - b.g || a.r - b.r);
        cells.forEach((k, i) => this.board[k] = keyed[i].j);
        this.helped();
        return true;
    }

    /** The pad Trả lọ về tủ would empty: a jar with nothing to light first, then the fullest. -1 = none (or not playing). */
    returnTarget(): number {
        if (!this.canRescue()) return -1;
        let best = -1, bestKey = -1;
        for (let i = 0; i < this.padCount; i++) {
            const s = this.pads[i];
            if (!s) continue;
            const key = (this.nextPixel(s.c) ? 0 : 100000) + s.n;
            if (key > bestKey) { best = i; bestKey = key; }
        }
        return best;
    }

    /**
     * Trả lọ về tủ: puts a jar from a pad back into an empty cabinet cell (one it can be tapped from again if there is one)
     * and frees the pad. Brings a lost level back to play. Returns the pad emptied, -1 = nothing done.
     */
    returnJar(): number {
        const i = this.returnTarget();
        if (i < 0) return -1;
        // best: a cell tappable once filled that cuts no reachable jar off; then any tappable one; then any empty one
        let best = -1, bestScore = -1;
        this.board.forEach((b, k) => {
            if (b) return;
            const score = (this.cellOpen(k) ? 2 : 0) + (this.cutsOff(k) ? 0 : 1);
            if (score > bestScore) { best = k; bestScore = score; }
        });
        if (best < 0) return -1;
        this.markSeen();
        const s = this.pads[i]!;
        this.board[best] = { c: s.c, n: s.n, hidden: false, lock: 0 };
        this.pads[i] = null;
        this.unstickVines();
        this.revive();
        this.helped();
        return i;
    }

    /** With a full King meter, a King could be summoned right now (from the pads alone or with one tap). */
    kingHelps(): boolean {
        if (!this.canRescue()) return false;
        const cnt: { [c: string]: number } = {};
        for (let i = 0; i < this.padCount; i++) { const s = this.pads[i]; if (s) cnt[s.c] = (cnt[s.c] || 0) + 1; }
        return Object.keys(cnt).some(c => cnt[c] >= this.kingSize
            || (cnt[c] >= this.kingSize - 1 && this.board.some((b, j) => !!b && b.c === c && this.pickable(j))));
    }

    canFillKing(): boolean { return this.canRescue() && !this.kingReady(); }

    /** Nạp vương miện: fills the King meter now (summoning the King at once if 3 jars of a colour wait on the pads). */
    fillKing(): boolean {
        if (!this.canFillKing()) return false;
        this.revive();
        this.usedBoost++;
        this.charge = this.chargeNeed;
        this.onKingCharged();
        return true;
    }

    /** The win screen is shown. */
    finish() { if (this.state === 'done') this.state = 'win'; }

    // ---------------------------------------------------------------- time
    /** Advances the game by dt seconds: fireflies leave their jars, the King charges, stuck pads lose the level. */
    step(dt: number) {
        if (this.state !== 'play') return;
        this.acc += dt;
        let changed = false, emptied = false;
        const wasReady = this.kingReady();
        while (this.acc >= TICK) {
            this.acc -= TICK;
            for (let k = 0; k < this.padCount; k++) {
                const s = this.pads[k];
                if (!s) continue;
                const p = this.nextPixel(s.c);
                if (!p) continue;
                p.f = true;
                this.rowLeft[p.y]--;
                this.filled++;
                if (this.charge < this.chargeNeed) this.charge++;
                s.n--;
                changed = true;
                this.listener.fireflyLaunched(k, p);
                if (s.n <= 0) { this.pads[k] = null; emptied = true; }
            }
        }
        if (changed) {
            this.listener.progressChanged();
            this.checkDone();
        }
        if (!wasReady && this.kingReady() && this.state === 'play') this.onKingCharged();
        else if (emptied) this.listener.padsChanged(-1, false);
        else if (changed) this.listener.padCountsChanged();
        if (this.state === 'play') {
            const full = this.pads.slice(0, this.padCount).every(s => !!s);
            const canLight = this.pads.some(s => !!s && !!this.nextPixel(s.c));
            if (full && !canLight && !this.canKing()) {
                this.stuckT += dt;
                if (this.stuckT > STUCK_TIME) { this.state = 'lose'; this.listener.levelLost(); }
            } else this.stuckT = 0;
        }
    }

    // ---------------------------------------------------------------- internals
    /** Colours with dots still dark in the awake rows. */
    private awakeColors(): Set<string> {
        const need = new Set<string>();
        for (const y of this.windowRows()) for (let x = 0; x < this.W; x++) { const p = this.px[y * this.W + x]; if (!p.f) need.add(p.c); }
        return need;
    }

    /** Cell neighbours: up, left, right, down (-1 = outside the cabinet). */
    private around(k: number): number[] {
        const r = Math.floor(k / this.cols), c = k % this.cols;
        return [r > 0 ? k - this.cols : -1, c > 0 ? k - 1 : -1, c < this.cols - 1 ? k + 1 : -1, r < this.rows - 1 ? k + this.cols : -1];
    }

    /** A jar put in the empty cell k could be tapped: top row, or another empty cell next to it. */
    private cellOpen(k: number): boolean {
        return k < this.cols || this.around(k).some(j => j >= 0 && !this.board[j]);
    }

    /** Filling the empty cell k would leave a jar next to it that is reachable now out of reach. */
    private cutsOff(k: number): boolean {
        return this.around(k).some(j => j >= 0 && !!this.board[j] && j >= this.cols
            && !this.around(j).some(n => n >= 0 && n !== k && !this.board[n]));
    }

    /** Covered jars in reach have shown their colour: they stay uncovered wherever they go next. */
    private markSeen() { this.board.forEach((b, k) => { if (b && b.hidden && this.isReach(k)) b.hidden = false; }); }

    /** Never leave the player stuck behind vines: no jar can be tapped and some are wrapped, so every vine falls. */
    private unstickVines() {
        if (!this.board.some((_, j) => this.pickable(j)) && this.board.some(b => !!b && b.lock > 0)) {
            this.board.forEach(b => { if (b) b.lock = 0; });
        }
    }

    /** The lose popup's helpers also work once the level is lost. */
    private canRescue(): boolean { return this.state === 'play' || this.state === 'lose'; }

    /** A lost level goes back to play (a helper freed the pads). */
    private revive() { if (this.state === 'lose') { this.state = 'play'; this.stuckT = 0; } }

    /** Counts one help and redraws pads and cabinet. */
    private helped() {
        this.usedBoost++;
        this.listener.padsChanged(-1, true);
    }

    /** The King meter just filled: if 3 jars of a colour are already waiting on the pads, fuse them now. */
    private onKingCharged() {
        this.listener.kingCharged();
        const cnt: { [c: string]: number[] } = {};
        for (let i = 0; i < this.padCount; i++) { const s = this.pads[i]; if (s) (cnt[s.c] = cnt[s.c] || []).push(i); }
        const c = Object.keys(cnt).find(col => cnt[col].length >= this.kingSize);
        if (c) {
            const use = cnt[c].slice(0, this.kingSize);
            const pads = use.map(i => ({ pad: i, n: this.pads[i]!.n }));
            use.forEach(i => this.pads[i] = null);
            this.summonKing(c, pads, -1, 0);
        }
        this.listener.padsChanged(-1, true);
    }

    /**
     * Fuses jars into a King: every firefly they held lights a dot of colour c straight away, anywhere in the
     * picture (lowest rows first), ignoring the 2-row window. Empties the King meter.
     */
    private summonKing(c: string, pads: Array<{ pad: number; n: number }>, cell: number, cellN: number) {
        const total = pads.reduce((a, s) => a + s.n, 0) + cellN;
        this.charge = 0;
        const targets = this.px.filter(p => !p.f && p.c === c).sort((a, b) => a.o - b.o).slice(0, total);
        for (const p of targets) { p.f = true; this.rowLeft[p.y]--; }
        this.filled += targets.length;
        this.listener.kingSummoned({ color: c, pads, cell, cellN, targets, total });
        this.listener.progressChanged();
        this.checkDone();
    }

    private checkDone() {
        if (this.state === 'play' && this.filled >= this.total) {
            this.state = 'done';
            this.listener.levelDone();
        }
    }
}
