import { _decorator, Component, Node, Graphics, Label, Vec3, tween, Tween, view, ResolutionPolicy, BlockInputEvents, UIOpacity } from 'cc';
import { LEVELS } from './Levels';
import { getSave, DAILY } from './Save';
import { hex, mixHex, mkNode, mkLabel, mkButton, drawStar, drawCoin, makeJar, makeHiddenJar, drawVines, clearChildren, destroyDeep } from './UI';

const { ccclass } = _decorator;

// ===== "Đom Đóm" – tap jars of fireflies; they fly out and light up a night picture, bottom row first. =====
// Attach this component to the Canvas node of an empty 2D scene. It builds the whole game from code.

const DW = 720, DH = 1280;                     // design resolution (portrait)
const MAX_SLOTS = 8, BASE_SLOTS = 7;            // release pads (the 8th costs coins)
const WINDOW_ROWS = 2;                          // how many picture rows are "awake" at once
const STEP = 0.085;                             // seconds between fireflies leaving one jar
const FLY = 0.42;                               // firefly flight time
const COST_HINT = 10, COST_SLOT = 30;
const PIC_SIZE = 520, PIC_Y = 285;
const SLOT = 76, SLOT_GAP = 8, SLOTS_Y = 0;
const BOARD_TOP = -112, BOARD_W = 690, BOARD_H = 470, CELL_GAP = 6;
const HEADER_Y = 590;

interface Px { x: number; y: number; c: string; f: boolean; lit: boolean; o: number; }
interface Jar { c: string; n: number; hidden: boolean; lock: number; }
interface PadJar { c: string; n: number; }
interface Btn { label: string; primary?: boolean; keep?: boolean; onClick?: (close: () => void) => void; }
type State = 'play' | 'done' | 'win' | 'lose';

@ccclass('FireflyGame')
export class FireflyGame extends Component {
    // scene graph
    private game!: Node;
    private pic!: Node;
    private picDim!: Graphics;
    private picLit!: Graphics;
    private padsRoot!: Node;
    private boardRoot!: Node;
    private fx!: Node;
    private ui!: Node;
    private levelBtnLabel!: Label;
    private countLabel!: Label;
    private coinLabel!: Label;
    private giftDot!: Node;
    private padLabels: Array<Label | null> = [];
    private boardCells: Node[] = [];
    private toastNode: Node | null = null;

    // level state
    private levelIdx = 0;
    private W = 0;
    private H = 0;
    private picCell = 1;
    private px: Px[] = [];
    private rowLeft: number[] = [];
    private total = 0;
    private filled = 0;
    private pal: { [ch: string]: string } = {};
    private board: Array<Jar | null> = [];
    private cols = 6;
    private rows = 1;
    private cell = 70;
    private pads: Array<PadJar | null> = [];
    private padCount = BASE_SLOTS;
    private state: State = 'play';
    private acc = 0;
    private stuckT = 0;
    private usedBoost = 0;
    private picDirty = true;
    private modalOpen = 0;
    private gen = 0;                            // bumps every level start; stale fireflies ignore themselves

    start() {
        this.setupView();
        this.buildStatic();
        const save = getSave();
        save.onCoins(c => { if (this.coinLabel && this.coinLabel.isValid) this.coinLabel.string = String(c); });
        this.refreshGift();
        this.startLevel(save.d.unlocked);
        this.openMap();
        if (save.dailyStatus().canClaim) this.openDaily();
    }

    // ---------------------------------------------------------------- setup
    private setupView() {
        const fs = view.getFrameSize();
        const tall = fs.height / fs.width >= DH / DW;
        view.setDesignResolutionSize(DW, DH, tall ? ResolutionPolicy.FIXED_WIDTH : ResolutionPolicy.SHOW_ALL);
    }

    private buildStatic() {
        this.game = mkNode('Game', this.node, DW, DH);

        // night sky background
        const bg = mkNode('bg', this.game, DW, 3200);
        const g = bg.addComponent(Graphics);
        const bands = 16;
        for (let i = 0; i < bands; i++) {
            g.fillColor = mixHex('#070b24', '#1f2a6b', i / (bands - 1));
            g.rect(-1000, 1600 - (i + 1) * 200, 2000, 201);
            g.fill();
        }
        for (let i = 0; i < 80; i++) {
            g.fillColor = hex('#ffffff', 50 + Math.floor(Math.random() * 150));
            g.circle(Math.random() * 760 - 380, Math.random() * 3000 - 1500, 1 + Math.random() * 1.8);
            g.fill();
        }

        // header: level/map button, progress, coins, daily gift
        this.levelBtnLabel = mkButton(this.game, 'Màn 1', 200, 56, -235, HEADER_Y,
            hex('#2c3678'), hex('#ffe9a3'), () => this.openMap(), 26).label;

        const cnt = mkNode('count', this.game, 170, 56, -20, HEADER_Y);
        const cg = cnt.addComponent(Graphics);
        cg.fillColor = hex('#151c48'); cg.roundRect(-85, -28, 170, 56, 28); cg.fill();
        cg.fillColor = hex('#ffd23f', 70); cg.circle(-58, 0, 15); cg.fill();
        cg.fillColor = hex('#fff6b0'); cg.circle(-58, 0, 6); cg.fill();
        this.countLabel = mkLabel(cnt, '0/0', 24, hex('#ffffff'), 14, 0);

        const coin = mkNode('coins', this.game, 150, 56, 160, HEADER_Y);
        const og = coin.addComponent(Graphics);
        og.fillColor = hex('#151c48'); og.roundRect(-75, -28, 150, 56, 28); og.fill();
        drawCoin(og, -46, 0, 17);
        this.coinLabel = mkLabel(coin, '0', 28, hex('#ffe9a3'), 14, 0);

        const gift = mkNode('gift', this.game, 72, 64, 300, HEADER_Y);
        const gg = gift.addComponent(Graphics);
        gg.fillColor = hex('#2c3678'); gg.roundRect(-36, -32, 72, 64, 16); gg.fill();
        gg.fillColor = hex('#ff5a5f'); gg.rect(-18, -18, 36, 26); gg.fill();
        gg.fillColor = hex('#ff7b7f'); gg.rect(-21, 6, 42, 10); gg.fill();
        gg.fillColor = hex('#ffd23f'); gg.rect(-4, -18, 8, 34); gg.fill();
        gg.circle(-7, 21, 6); gg.circle(7, 21, 6); gg.fill();
        this.giftDot = mkNode('dot', gift, 20, 20, 28, 26);
        const dg = this.giftDot.addComponent(Graphics);
        dg.fillColor = hex('#ff3b3b'); dg.circle(0, 0, 9); dg.fill();
        dg.lineWidth = 2; dg.strokeColor = hex('#ffffff'); dg.circle(0, 0, 9); dg.stroke();
        gift.on(Node.EventType.TOUCH_END, () => this.openDaily());

        // picture frame
        this.pic = mkNode('pic', this.game, PIC_SIZE + 40, PIC_SIZE + 40, 0, PIC_Y);
        const fg = this.pic.addComponent(Graphics);
        const half = PIC_SIZE / 2 + 18;
        fg.fillColor = hex('#0c1238'); fg.roundRect(-half, -half, half * 2, half * 2, 22); fg.fill();
        fg.lineWidth = 4; fg.strokeColor = hex('#3d4fa3'); fg.roundRect(-half, -half, half * 2, half * 2, 22); fg.stroke();
        this.picDim = mkNode('dim', this.pic, PIC_SIZE, PIC_SIZE).addComponent(Graphics);
        this.picLit = mkNode('lit', this.pic, PIC_SIZE, PIC_SIZE).addComponent(Graphics);

        // release pads, tools, board
        this.padsRoot = mkNode('pads', this.game, DW, SLOT, 0, SLOTS_Y);
        mkButton(this.game, `Gợi ý · ${COST_HINT} xu`, 250, 56, -135, -68, hex('#2c3678'), hex('#ffe9a3'), () => this.hint(), 24);
        mkButton(this.game, 'Chơi lại', 200, 56, 135, -68, hex('#2c3678'), hex('#ffe9a3'), () => this.startLevel(this.levelIdx), 24);
        this.boardRoot = mkNode('board', this.game, BOARD_W, BOARD_H, 0, BOARD_TOP - BOARD_H / 2);

        this.fx = mkNode('fx', this.game, DW, DH);
        this.ui = mkNode('ui', this.game, DW, DH);
    }

    // ---------------------------------------------------------------- level
    private startLevel(i: number) {
        this.closeAllModals();
        this.gen++;
        clearChildren(this.fx);
        this.levelIdx = i;
        this.usedBoost = 0;
        const lv = LEVELS[i % LEVELS.length];
        const tier = Math.floor(i / LEVELS.length);

        this.H = lv.art.length;
        this.W = Math.max(...lv.art.map(r => r.length));
        this.pal = lv.pal;
        this.px = [];
        this.rowLeft = new Array(this.H).fill(0);
        for (let y = 0; y < this.H; y++) {
            const row = lv.art[y];
            for (let x = 0; x < this.W; x++) {
                const c = row[x] || row[row.length - 1];
                this.px.push({ x, y, c, f: false, lit: false, o: 0 });
                this.rowLeft[y]++;
            }
        }
        // the picture lights up from the bottom row upwards, left to right
        const order = this.px.slice().sort((a, b) => b.y - a.y || a.x - b.x);
        order.forEach((p, k) => p.o = k);
        this.total = this.px.length;
        this.filled = 0;

        // split each colour into jars; jars needed early are placed near the top of the board
        const cap = Math.max(2, Math.round(this.total / (lv.jars + tier * 8)));
        const byColor: { [c: string]: Px[] } = {};
        order.forEach(p => (byColor[p.c] = byColor[p.c] || []).push(p));
        const list: Array<{ c: string; n: number; key: number }> = [];
        for (const c of Object.keys(byColor)) {
            const arr = byColor[c];
            const k = Math.max(1, Math.round(arr.length / cap));
            const base = Math.floor(arr.length / k), extra = arr.length % k;
            let idx = 0;
            for (let j = 0; j < k; j++) {
                const size = base + (j < extra ? 1 : 0);
                list.push({ c, n: size, key: arr[idx].o + Math.random() * this.W * (3 + tier * 2) });
                idx += size;
            }
        }
        list.sort((a, b) => a.key - b.key);

        this.cols = list.length <= 30 ? 6 : 8;
        this.rows = Math.ceil(list.length / this.cols);
        this.cell = Math.min(
            Math.floor((BOARD_W - 20 - (this.cols - 1) * CELL_GAP) / this.cols),
            Math.floor((BOARD_H - 20 - (this.rows - 1) * CELL_GAP) / this.rows),
        );
        this.board = [];
        for (let k = 0; k < this.rows * this.cols; k++) {
            const s = list[k];
            this.board.push(s ? { c: s.c, n: s.n, hidden: false, lock: 0 } : null);
        }
        // special jars: covered "?" jars and vine-wrapped jars
        const hiddenP = i === 0 ? 0 : Math.min(0.35, 0.15 + tier * 0.05);
        this.board.forEach((t, k) => { if (t && k >= this.cols && Math.random() < hiddenP) t.hidden = true; });
        const vineCount = i === 0 ? 0 : 2 + tier;
        const cand: number[] = [];
        this.board.forEach((t, k) => { if (t && k >= this.cols * 2) cand.push(k); });
        for (let j = 0; j < vineCount && cand.length; j++) {
            const k = cand.splice(Math.floor(Math.random() * cand.length), 1)[0];
            this.board[k]!.lock = 3 + Math.floor(Math.random() * 4);
        }

        this.pads = new Array(MAX_SLOTS).fill(null);
        this.padCount = BASE_SLOTS;
        this.state = 'play';
        this.stuckT = 0;
        this.acc = 0;
        this.picCell = PIC_SIZE / Math.max(this.W, this.H);
        this.levelBtnLabel.string = `Màn ${i + 1}`;
        this.renderBoard();
        this.renderPads();
        this.updateCounter();
        this.picDirty = true;
        this.toast(i === 0
            ? 'Chạm lọ sáng ở hàng trên cùng.\nĐom đóm sẽ bay lên thắp các điểm cùng màu\nở 2 hàng đang sáng của bức tranh.'
            : lv.name, i === 0 ? 4.5 : 1.4);
    }

    private isReach(k: number): boolean {
        if (!this.board[k]) return false;
        const r = Math.floor(k / this.cols), c = k % this.cols;
        if (r === 0) return true;
        return !this.board[k - this.cols]
            || (c > 0 && !this.board[k - 1])
            || (c < this.cols - 1 && !this.board[k + 1])
            || (r < this.rows - 1 && !this.board[k + this.cols]);
    }
    private pickable(k: number): boolean {
        const t = this.board[k];
        return !!t && t.lock === 0 && this.isReach(k);
    }

    private windowRows(): number[] {
        const out: number[] = [];
        for (let y = this.H - 1; y >= 0 && out.length < WINDOW_ROWS; y--) if (this.rowLeft[y] > 0) out.push(y);
        return out;
    }
    private nextPixel(c: string): Px | null {
        for (const y of this.windowRows()) {
            for (let x = 0; x < this.W; x++) {
                const p = this.px[y * this.W + x];
                if (!p.f && p.c === c) return p;
            }
        }
        return null;
    }

    // ---------------------------------------------------------------- input
    private pick(k: number) {
        if (this.state !== 'play' || this.modalOpen > 0 || !this.pickable(k)) return;
        const si = this.pads.findIndex((s, i) => i < this.padCount && !s);
        if (si < 0) { this.shakePads(); return; }
        const t = this.board[k]!;
        this.board[k] = null;
        this.pads[si] = { c: t.c, n: t.n };
        this.board.forEach(b => { if (b && b.lock > 0) b.lock--; });
        // never leave the player stuck behind vines
        if (!this.board.some((_, j) => this.pickable(j)) && this.board.some(b => !!b && b.lock > 0)) {
            this.board.forEach(b => { if (b) b.lock = 0; });
        }
        this.renderBoard();
        this.renderPads(si);
    }

    private addPad(): boolean {
        if (this.padCount >= MAX_SLOTS || this.state === 'win' || this.state === 'done') return false;
        if (!this.spend(COST_SLOT)) return false;
        this.usedBoost++;
        this.padCount = MAX_SLOTS;
        this.renderPads();
        if (this.state === 'lose') { this.state = 'play'; this.stuckT = 0; }
        return true;
    }

    private spend(n: number): boolean {
        if (getSave().trySpend(n)) return true;
        this.toast(`Không đủ xu (cần ${n}).\nThắng màn hoặc nhận quà mỗi ngày để có thêm.`, 2.2);
        return false;
    }

    private hint() {
        if (this.state !== 'play' || this.modalOpen > 0) return;
        const need = new Set<string>();
        for (const y of this.windowRows()) {
            for (let x = 0; x < this.W; x++) { const p = this.px[y * this.W + x]; if (!p.f) need.add(p.c); }
        }
        this.pads.forEach(s => { if (s) need.delete(s.c); });
        let best = -1;
        this.board.forEach((t, k) => { if (best < 0 && t && this.pickable(k) && need.has(t.c)) best = k; });
        if (best < 0) this.board.forEach((_, k) => { if (best < 0 && this.pickable(k)) best = k; });
        if (best < 0) return;
        if (!this.spend(COST_HINT)) return;
        this.usedBoost++;
        const n = this.boardCells[best];
        Tween.stopAllByTarget(n);
        n.setScale(1, 1, 1);
        tween(n).repeat(4, tween<Node>().to(0.18, { scale: new Vec3(1.15, 1.15, 1) }).to(0.18, { scale: new Vec3(1, 1, 1) })).start();
    }

    // ---------------------------------------------------------------- loop
    update(dt: number) {
        if (this.state === 'play' && this.modalOpen === 0) {
            this.acc += dt;
            let changed = false, emptied = false;
            while (this.acc >= STEP) {
                this.acc -= STEP;
                for (let k = 0; k < this.padCount; k++) {
                    const s = this.pads[k];
                    if (!s) continue;
                    const p = this.nextPixel(s.c);
                    if (!p) continue;
                    p.f = true;
                    this.rowLeft[p.y]--;
                    this.filled++;
                    s.n--;
                    changed = true;
                    this.launch(k, p);
                    if (s.n <= 0) { this.pads[k] = null; emptied = true; }
                }
            }
            if (emptied) this.renderPads(); else if (changed) this.updatePadCounts();
            if (changed) {
                this.updateCounter();
                this.picDirty = true;
                if (this.filled >= this.total) {
                    this.state = 'done';
                    this.scheduleOnce(() => this.win(), FLY + 0.5);
                }
            }
            if (this.state === 'play') {
                const full = this.pads.slice(0, this.padCount).every(s => !!s);
                const canLight = this.pads.some(s => !!s && !!this.nextPixel(s.c));
                if (full && !canLight) {
                    this.stuckT += dt;
                    if (this.stuckT > 0.5) this.lose();
                } else this.stuckT = 0;
            }
        }
        if (this.picDirty) { this.picDirty = false; this.drawPicture(); }
    }

    /** A firefly leaves pad k and flies to pixel p, which lights up when it lands. */
    private launch(k: number, p: Px) {
        const from = this.padPos(k), to = this.pixWorld(p), col = this.pal[p.c], gen = this.gen;
        const n = mkNode('firefly', this.fx, 30, 30, from.x, from.y);
        const g = n.addComponent(Graphics);
        g.fillColor = hex(col, 80); g.circle(0, 0, 14); g.fill();
        g.fillColor = mixHex(col, '#ffffff', 0.55); g.circle(0, 0, 5); g.fill();
        const mid = new Vec3((from.x + to.x) / 2 + (Math.random() - 0.5) * 160, (from.y + to.y) / 2 + 40, 0);
        tween(n)
            .to(FLY * 0.5, { position: mid }, { easing: 'sineOut' })
            .to(FLY * 0.5, { position: to }, { easing: 'sineIn' })
            .call(() => {
                if (n.isValid) n.destroy();
                if (gen !== this.gen) return;
                p.lit = true;
                this.picDirty = true;
            })
            .start();
    }

    // ---------------------------------------------------------------- rendering
    private padX(k: number): number {
        const total = MAX_SLOTS * SLOT + (MAX_SLOTS - 1) * SLOT_GAP;
        return -total / 2 + SLOT / 2 + k * (SLOT + SLOT_GAP);
    }
    private padPos(k: number): Vec3 { return new Vec3(this.padX(k), SLOTS_Y + 10, 0); }
    private pixWorld(p: Px): Vec3 {
        const c = this.picCell;
        return new Vec3(-this.W * c / 2 + (p.x + 0.5) * c, PIC_Y + this.H * c / 2 - (p.y + 0.5) * c, 0);
    }

    private drawPicture() {
        const gD = this.picDim, gL = this.picLit, c = this.picCell;
        gD.clear(); gL.clear();
        if (!this.px.length) return;
        const win = this.state === 'play' ? this.windowRows() : [];
        const ox = -this.W * c / 2, oy = this.H * c / 2;
        if (win.length) {
            gD.fillColor = hex('#ffd23f', 26);
            for (const y of win) gD.rect(ox, oy - (y + 1) * c, this.W * c, c);
            gD.fill();
        }
        // group dots by colour so each colour is a single fill
        const dimG: { [k: string]: Px[] } = {}, litG: { [k: string]: Px[] } = {};
        for (const p of this.px) {
            if (p.lit) (litG[p.c] = litG[p.c] || []).push(p);
            else {
                const key = p.c + (win.indexOf(p.y) >= 0 ? '1' : '0');
                (dimG[key] = dimG[key] || []).push(p);
            }
        }
        for (const key in dimG) {
            const col = this.pal[key[0]], inWin = key[1] === '1';
            gD.fillColor = mixHex(col, '#0b1030', inWin ? 0.4 : 0.72);
            const r = c * (inWin ? 0.3 : 0.2);
            for (const p of dimG[key]) gD.circle(ox + (p.x + 0.5) * c, oy - (p.y + 0.5) * c, r);
            gD.fill();
        }
        for (const ch in litG) {
            const col = this.pal[ch], arr = litG[ch];
            const layers: Array<[number, ReturnType<typeof hex>]> = [
                [0.6, hex(col, 55)], [0.36, hex(col)], [0.13, mixHex(col, '#ffffff', 0.6, 220)],
            ];
            for (const [r, color] of layers) {
                gL.fillColor = color;
                for (const p of arr) gL.circle(ox + (p.x + 0.5) * c, oy - (p.y + 0.5) * c, c * r);
                gL.fill();
            }
        }
    }

    private renderBoard() {
        clearChildren(this.boardRoot);
        this.boardCells = [];
        const c = this.cell;
        const gw = this.cols * c + (this.cols - 1) * CELL_GAP;
        const gh = this.rows * c + (this.rows - 1) * CELL_GAP;
        const topY = BOARD_H / 2;

        const panel = mkNode('panel', this.boardRoot, gw + 20, gh + 20, 0, topY - (gh + 20) / 2);
        const pg = panel.addComponent(Graphics);
        pg.fillColor = hex('#121a46', 220); pg.roundRect(-(gw + 20) / 2, -(gh + 20) / 2, gw + 20, gh + 20, 20); pg.fill();

        for (let k = 0; k < this.board.length; k++) {
            const r = Math.floor(k / this.cols), col = k % this.cols;
            const x = -gw / 2 + col * (c + CELL_GAP) + c / 2;
            const y = topY - 10 - r * (c + CELL_GAP) - c / 2;
            const n = mkNode('cell', this.boardRoot, c, c, x, y);
            this.boardCells.push(n);
            const g = n.addComponent(Graphics);
            const t = this.board[k];
            g.fillColor = t ? hex('#232d6b') : hex('#161d4a', 120);
            g.roundRect(-c / 2, -c / 2, c, c, c * 0.18);
            g.fill();
            if (!t) continue;

            const reach = this.isReach(k);
            let revealed = false;
            if (t.hidden && reach) { t.hidden = false; revealed = true; }
            if (t.hidden) makeHiddenJar(n, c);
            else {
                const jar = makeJar(n, this.pal[t.c], c, t.n).node;
                if (revealed) {
                    jar.setScale(0.2, 1, 1);
                    tween(jar).to(0.25, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' }).start();
                }
            }
            if (t.lock > 0) drawVines(n, c, t.lock);
            if (!reach) {
                const sg = mkNode('shade', n, c, c).addComponent(Graphics);
                sg.fillColor = hex('#050816', 140);
                sg.roundRect(-c / 2, -c / 2, c, c, c * 0.18);
                sg.fill();
            }
            n.on(Node.EventType.TOUCH_END, () => this.pick(k));
        }
    }

    private renderPads(popIdx = -1) {
        clearChildren(this.padsRoot);
        this.padLabels = [];
        for (let k = 0; k < MAX_SLOTS; k++) {
            const n = mkNode('pad', this.padsRoot, SLOT, SLOT, this.padX(k), 0);
            const g = n.addComponent(Graphics);
            if (k >= this.padCount) {
                g.lineWidth = 3; g.strokeColor = hex('#8090ff', 170);
                g.roundRect(-SLOT / 2 + 2, -SLOT / 2 + 2, SLOT - 4, SLOT - 4, 14); g.stroke();
                mkLabel(n, '+1', 26, hex('#c9d1ff'), 0, 12);
                drawCoin(g, -14, -18, 9);
                mkLabel(n, String(COST_SLOT), 18, hex('#ffe9a3'), 10, -18);
                n.on(Node.EventType.TOUCH_END, () => { if (this.modalOpen === 0) this.addPad(); });
                this.padLabels.push(null);
                continue;
            }
            g.fillColor = hex('#151c48'); g.roundRect(-SLOT / 2, -SLOT / 2, SLOT, SLOT, 14); g.fill();
            g.lineWidth = 2; g.strokeColor = hex('#34408a'); g.roundRect(-SLOT / 2, -SLOT / 2, SLOT, SLOT, 14); g.stroke();
            const s = this.pads[k];
            if (!s) { this.padLabels.push(null); continue; }
            const jar = makeJar(n, this.pal[s.c], SLOT, s.n);
            this.padLabels.push(jar.label);
            if (k === popIdx) {
                jar.node.setScale(0.3, 0.3, 1);
                tween(jar.node).to(0.22, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' }).start();
            }
        }
    }

    private updatePadCounts() {
        this.pads.forEach((s, k) => {
            const l = this.padLabels[k];
            if (s && l && l.isValid) l.string = String(s.n);
        });
    }

    private updateCounter() { this.countLabel.string = `${this.filled}/${this.total}`; }

    private refreshGift() { this.giftDot.active = getSave().dailyStatus().canClaim; }

    private shakePads() {
        Tween.stopAllByTarget(this.padsRoot);
        this.padsRoot.setPosition(0, SLOTS_Y, 0);
        tween(this.padsRoot)
            .to(0.05, { position: new Vec3(-12, SLOTS_Y, 0) }).to(0.05, { position: new Vec3(12, SLOTS_Y, 0) })
            .to(0.05, { position: new Vec3(-8, SLOTS_Y, 0) }).to(0.05, { position: new Vec3(0, SLOTS_Y, 0) })
            .start();
    }

    private toast(msg: string, dur = 1.8) {
        if (this.toastNode) destroyDeep(this.toastNode);
        const lines = msg.split('\n').length;
        const h = lines * 32 + 30;
        const n = mkNode('toast', this.ui, 640, h, 0, 430);
        const g = n.addComponent(Graphics);
        g.fillColor = hex('#05081c', 215); g.roundRect(-320, -h / 2, 640, h, 20); g.fill();
        mkLabel(n, msg, 24, hex('#ffffff'), 0, 0, true, 600);
        const op = n.addComponent(UIOpacity);
        tween(op).delay(dur).to(0.3, { opacity: 0 }).call(() => { destroyDeep(n); if (this.toastNode === n) this.toastNode = null; }).start();
        this.toastNode = n;
    }

    // ---------------------------------------------------------------- results
    private win() {
        if (this.state !== 'done') return;
        this.state = 'win';
        this.picDirty = true;
        const stars = this.usedBoost === 0 ? 3 : this.usedBoost === 1 ? 2 : 1;
        const { earned } = getSave().result(this.levelIdx, stars);
        const msg = ['', 'Tốt lắm!', 'Rất giỏi!', 'Hoàn hảo!'][stars];
        this.modal('Thắp sáng xong!', '', [
            { label: 'Bản đồ', onClick: () => this.openMap() },
            { label: 'Chơi lại', onClick: () => this.startLevel(this.levelIdx) },
            { label: 'Màn tiếp', primary: true, onClick: () => this.startLevel(this.levelIdx + 1) },
        ], 520, card => {
            for (let i = 0; i < 3; i++) {
                const s = mkNode('star', card, 100, 100, -120 + i * 120, 70);
                drawStar(s.addComponent(Graphics), 0, 0, 48, i < stars ? hex('#ffc21a') : hex('#3a4280'));
                s.setScale(0, 0, 1);
                tween(s).delay(0.15 + i * 0.2).to(0.35, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' }).start();
            }
            mkLabel(card, msg + (stars < 3 ? '\nKhông dùng hỗ trợ để được 3 sao.' : ''), 24, hex('#c9d1ff'), 0, -30, true, 520);
            const e = mkNode('earn', card, 200, 50, 0, -100);
            drawCoin(e.addComponent(Graphics), -50, 0, 18);
            mkLabel(e, `+${earned}`, 34, hex('#ffe9a3'), 15, 0);
        });
    }

    private lose() {
        this.state = 'lose';
        const btns: Btn[] = [];
        if (this.padCount < MAX_SLOTS) {
            btns.push({ label: `+1 bệ (${COST_SLOT} xu)`, primary: true, keep: true, onClick: close => { if (this.addPad()) close(); } });
        }
        btns.push({ label: 'Chơi lại', primary: this.padCount >= MAX_SLOTS, onClick: () => this.startLevel(this.levelIdx) });
        this.modal('Hết chỗ trên bệ!', 'Các lọ trên bệ không còn điểm nào\nđể thắp ở 2 hàng đang sáng.', btns, 420);
    }

    // ---------------------------------------------------------------- modals
    private modal(title: string, text: string, buttons: Btn[], height: number, build?: (card: Node) => void): () => void {
        this.modalOpen++;
        const ov = mkNode('modal', this.ui, 2000, 4000);
        ov.addComponent(BlockInputEvents);
        const og = ov.addComponent(Graphics);
        og.fillColor = hex('#000000', 150); og.rect(-1000, -2000, 2000, 4000); og.fill();

        const card = mkNode('card', ov, 600, height, 0, 20);
        const cg = card.addComponent(Graphics);
        cg.fillColor = hex('#1e275e'); cg.roundRect(-300, -height / 2, 600, height, 28); cg.fill();
        cg.lineWidth = 4; cg.strokeColor = hex('#ffd23f', 180); cg.roundRect(-300, -height / 2, 600, height, 28); cg.stroke();
        mkLabel(card, title, 40, hex('#ffe9a3'), 0, height / 2 - 60);
        if (text) mkLabel(card, text, 24, hex('#c9d1ff'), 0, height / 2 - 140, true, 520);
        if (build) build(card);

        let closed = false;
        const close = () => {
            if (closed) return;
            closed = true;
            this.modalOpen = Math.max(0, this.modalOpen - 1);
            destroyDeep(ov);
        };
        const gap = 14;
        const bw = Math.min(250, (540 - (buttons.length - 1) * gap) / buttons.length);
        buttons.forEach((b, i) => {
            const x = -((buttons.length - 1) * (bw + gap)) / 2 + i * (bw + gap);
            mkButton(card, b.label, bw, 72, x, -height / 2 + 70, b.primary ? hex('#ff9f43') : hex('#3d4fa3'), hex('#ffffff'), () => {
                if (b.keep) { if (b.onClick) b.onClick(close); return; }
                close();
                if (b.onClick) b.onClick(close);
            }, bw < 180 ? 22 : 26);
        });
        card.setScale(0.85, 0.85, 1);
        tween(card).to(0.2, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' }).start();
        return close;
    }

    private closeAllModals() {
        this.ui.children.slice().forEach(ch => { if (ch.name === 'modal') destroyDeep(ch); });
        this.modalOpen = 0;
    }

    private openMap() {
        const save = getSave();
        const PER = 20;
        let page = Math.floor(save.d.unlocked / PER);
        let closeMap: () => void = () => { /* set below */ };
        let grid: Node;
        let pageLabel: Label;
        const draw = () => {
            clearChildren(grid);
            for (let j = 0; j < PER; j++) {
                const i = page * PER + j;
                const x = -210 + (j % 4) * 140, y = 300 - Math.floor(j / 4) * 135;
                this.levelButton(grid, i, x, y, () => { closeMap(); this.startLevel(i); });
            }
            pageLabel.string = `Trang ${page + 1}`;
        };
        closeMap = this.modal(`Bản đồ  ·  ${save.totalStars()} sao`, '', [{ label: 'Đóng' }], 1040, card => {
            grid = mkNode('grid', card, 560, 700, 0, 0);
            pageLabel = mkLabel(card, '', 24, hex('#c9d1ff'), 0, -370);
            mkButton(card, '<', 80, 60, -180, -370, hex('#3d4fa3'), hex('#ffffff'), () => { if (page > 0) { page--; draw(); } });
            mkButton(card, '>', 80, 60, 180, -370, hex('#3d4fa3'), hex('#ffffff'), () => {
                if ((page + 1) * PER <= save.d.unlocked) { page++; draw(); } else this.toast('Thắng thêm màn để mở trang tiếp');
            });
            draw();
        });
    }

    private levelButton(parent: Node, i: number, x: number, y: number, onPick: () => void) {
        const save = getSave();
        const open = i <= save.d.unlocked, cur = i === save.d.unlocked, st = save.starsOf(i);
        const n = mkNode('lv', parent, 110, 125, x, y);
        const g = n.addComponent(Graphics);
        const col = !open ? '#3a3f66' : cur ? '#ff9f43' : st ? '#3fae6a' : '#5b6bd6';
        g.fillColor = mixHex(col, '#000000', 0.35); g.circle(0, 6, 44); g.fill();
        g.fillColor = hex(col); g.circle(0, 12, 44); g.fill();
        g.lineWidth = 4; g.strokeColor = hex('#ffffff', open ? 220 : 90); g.circle(0, 12, 44); g.stroke();
        if (open) {
            mkLabel(n, String(i + 1), 34, hex('#ffffff'), 0, 12);
            if (st || i < save.d.unlocked) for (let s = 0; s < 3; s++) drawStar(g, -26 + s * 26, -48, 12, s < st ? hex('#ffc21a') : hex('#3a4280'));
            n.on(Node.EventType.TOUCH_END, onPick);
            if (cur) tween(n).repeat(40, tween<Node>().to(0.6, { scale: new Vec3(1.08, 1.08, 1) }).to(0.6, { scale: new Vec3(1, 1, 1) })).start();
        } else {
            g.lineWidth = 5; g.strokeColor = hex('#9aa0c8'); g.circle(0, 22, 10); g.stroke();   // padlock
            g.fillColor = hex('#9aa0c8'); g.roundRect(-15, -2, 30, 24, 5); g.fill();
            n.on(Node.EventType.TOUCH_END, () => this.toast('Thắng màn trước để mở khoá'));
        }
    }

    private openDaily() {
        const save = getSave();
        const s = save.dailyStatus();
        const text = s.canClaim
            ? `Chuỗi ${s.streak} ngày liên tiếp.\nBỏ lỡ 1 ngày sẽ tính lại từ đầu!`
            : `Đã nhận quà hôm nay (chuỗi ${s.streak} ngày).\nQuay lại vào ngày mai nhé!`;
        const buttons: Btn[] = s.canClaim
            ? [{ label: `Nhận ${DAILY[s.day - 1]} xu`, primary: true, onClick: () => {
                const r = save.claimDaily();
                this.toast(`+${r} xu`);
                this.refreshGift();
            } }]
            : [{ label: 'OK', primary: true }];
        this.modal('Quà mỗi ngày', text, buttons, 520, card => {
            for (let i = 0; i < 7; i++) {
                const d = i + 1;
                const got = d < s.day || (!s.canClaim && d === s.day);
                const today = s.canClaim && d === s.day;
                const n = mkNode('day', card, 70, 104, -234 + i * 78, -30);
                const g = n.addComponent(Graphics);
                g.fillColor = hex(got ? '#3fae6a' : today ? '#ff9f43' : '#2c3678');
                g.roundRect(-35, -52, 70, 104, 14); g.fill();
                mkLabel(n, `Ngày ${d}`, 15, hex('#ffffff'), 0, 32);
                mkLabel(n, got ? '✓' : String(DAILY[i]), 26, hex('#ffffff'), 0, 2);
                drawCoin(g, 0, -32, 11);
            }
        });
    }
}
