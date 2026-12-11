import { Node, Tween, UITransform, Vec3, tween } from 'cc';
import { CAB_BOTTOM, CAB_SIDE, CAB_TOP, CELL_GAP, DESIGN_W, PLANK } from '../config/GameConfig';
import { GameModel } from '../core/GameModel';
import { spr } from './Art';
import { Layout } from './Layout';
import { clearChildren, crownBadge, drawVines, makeHiddenJar, makeJar, mkNode } from './Widgets';

/** The cabinet of jars: shelves, jars (dim when out of reach), covered "?" jars, vines and King crowns. */
export class BoardView {
    readonly root: Node;
    private cells: Node[] = [];
    private covered: boolean[] = [];        // cell was last drawn as a covered "?" jar

    constructor(parent: Node, private readonly layout: Layout, private readonly model: GameModel,
                private readonly onTap: (k: number) => void) {
        this.root = mkNode('board', parent, DESIGN_W, layout.boardH, 0, layout.boardTop - layout.boardH / 2);
    }

    /** Moves and sizes the cabinet after Layout.fit(); forgets the previous level. */
    place() {
        const L = this.layout;
        this.root.setPosition(0, L.boardTop - L.boardH / 2, 0);
        this.root.getComponent(UITransform)!.setContentSize(DESIGN_W, L.boardH);
        this.covered = [];
    }

    /** Redraws every jar. pairs = colours one jar short of a King: reachable jars of those colours get a crown. */
    render(pairs: Set<string>) {
        const m = this.model;
        clearChildren(this.root);
        this.cells = [];
        const c = this.layout.cell, pitch = c + PLANK;
        const gw = m.cols * c + (m.cols - 1) * CELL_GAP;
        const cw = gw + 2 * CAB_SIDE, ch = m.rows * pitch + CAB_TOP + CAB_BOTTOM;
        const topY = this.layout.boardH / 2;

        // the cabinet, and a shelf board under every row of jars
        spr(this.root, 'cabinet', cw, ch, 0, topY - ch / 2);
        for (let r = 0; r < m.rows; r++) {
            spr(this.root, 'plank', cw - 52, PLANK + 6, 0, topY - CAB_TOP - r * pitch - c - PLANK / 2 - 1);
        }

        for (let k = 0; k < m.board.length; k++) {
            const r = Math.floor(k / m.cols), col = k % m.cols;
            const x = -gw / 2 + col * (c + CELL_GAP) + c / 2;
            const y = topY - CAB_TOP - r * pitch - c / 2;
            const n = mkNode('cell', this.root, c, c, x, y);
            this.cells.push(n);
            const t = m.board[k];
            if (!t) continue;

            // a covered jar shows its colour once it can be reached (reach only grows during a level)
            const reach = m.isReach(k);
            const covered = t.hidden && !reach;
            const revealed = !covered && this.covered[k] === true;
            this.covered[k] = covered;
            if (covered) makeHiddenJar(n, c, true);
            else {
                const jar = makeJar(n, m.pal[t.c], c, t.n, !reach).node;
                if (revealed) {
                    jar.setScale(0.2, 1, 1);
                    tween(jar).to(0.25, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' }).start();
                }
            }
            if (t.lock > 0) drawVines(n, c, t.lock);
            else if (!covered && reach && pairs.has(t.c)) crownBadge(n, c);   // tapping this one summons a King
            n.on(Node.EventType.TOUCH_END, () => this.onTap(k));
        }
    }

    /** Centre of cell k in screen coordinates (cells of the last render). */
    cellPos(k: number): Vec3 {
        const n = this.cells[k], b = this.root.position;
        return n ? new Vec3(b.x + n.position.x, b.y + n.position.y, 0) : new Vec3(0, this.layout.boardTop, 0);
    }

    /** Hint: the jar in cell k bounces a few times. */
    bounce(k: number) {
        const n = this.cells[k];
        if (!n) return;
        Tween.stopAllByTarget(n);
        n.setScale(1, 1, 1);
        tween(n).repeat(4, tween<Node>().to(0.18, { scale: new Vec3(1.15, 1.15, 1) }).to(0.18, { scale: new Vec3(1, 1, 1) })).start();
    }
}
