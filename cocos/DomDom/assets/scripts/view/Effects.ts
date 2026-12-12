import { Node, UIOpacity, UITransform, Vec3, tween } from 'cc';
import { DESIGN_H, DESIGN_W, HUD } from '../config/GameConfig';
import { spr } from './Art';
import { clearChildren, destroyDeep, hex, makeJar, makeKing, mixHex, mkLabel, mkNode, shadowed } from './Widgets';
import { L } from '../services/I18n';

/** A jar that fuses into a King: where it stands, its fireflies and its drawn size. */
export interface KingSource { pos: Vec3; n: number; size: number; }

/** Things that fly over the play screen: fireflies, rings of light, floating text, the King firefly. */
export class Effects {
    readonly root: Node;
    private floats: Node[] = [];

    constructor(parent: Node) {
        this.root = mkNode('fx', parent, DESIGN_W, DESIGN_H);
    }

    /** Removes everything still flying (new level). */
    clear() { clearChildren(this.root); this.floats = []; }

    /** A glowing firefly that flies along a gentle arc, then calls onLand. */
    flyDot(from: Vec3, to: Vec3, col: string, delay: number, dur: number, r: number, onLand: () => void) {
        const n = mkNode('firefly', this.root, r * 2, r * 2, from.x, from.y);
        spr(n, 'glow', r * 3, r * 3, 0, 0, mixHex(col, '#ffffff', 0.2, 210));
        spr(n, 'core', r * 0.9, r * 0.9);
        const mid = new Vec3((from.x + to.x) / 2 + (Math.random() - 0.5) * 160, (from.y + to.y) / 2 + 40, 0);
        tween(n)
            .delay(delay)
            .to(dur * 0.5, { position: mid }, { easing: 'sineOut' })
            .to(dur * 0.5, { position: to }, { easing: 'sineIn' })
            .call(() => {
                if (n.isValid) n.destroy();
                onLand();
            })
            .start();
    }

    /** An expanding, fading ring of light. */
    ring(pos: Vec3, col: string, r: number) {
        const n = mkNode('ring', this.root, r * 2, r * 2, pos.x, pos.y);
        spr(n, 'glow', r * 2.2, r * 2.2, 0, 0, hex(col, 120));
        spr(n, 'ring', r * 2.2, r * 2.2, 0, 0, mixHex(col, '#ffffff', 0.4));
        for (let i = 0; i < 6; i++) {
            const a = i * Math.PI / 3 + 0.3;
            spr(n, 'spark', r * 0.36, r * 0.36, Math.cos(a) * r * 0.95, Math.sin(a) * r * 0.95, mixHex(col, '#ffffff', 0.6));
        }
        const op = n.addComponent(UIOpacity);
        n.setScale(0.2, 0.2, 1);
        tween(op).to(0.45, { opacity: 0 }).start();
        tween(n).to(0.45, { scale: new Vec3(1.4, 1.4, 1) }, { easing: 'sineOut' }).delay(0.05)
            .call(() => { if (n.isValid) n.destroy(); }).start();
    }

    /** Text that pops up, drifts upwards and fades out. At most HUD.maxFloatTexts at once: a new one replaces the oldest. */
    floatText(text: string, at: Vec3) {
        this.floats = this.floats.filter(n => n.isValid);
        while (this.floats.length >= HUD.maxFloatTexts) destroyDeep(this.floats.shift()!);
        const l = mkLabel(this.root, text, 36, hex('#ffe9a3'), at.x, at.y);
        this.floats.push(l.node);
        l.enableOutline = true;
        l.outlineColor = hex('#3a1e00');
        l.outlineWidth = 3;
        shadowed(l, 200);
        l.updateRenderData(true);                                     // measure the text so the whole line stays on screen
        const half = Math.max(DESIGN_W / 2 - l.node.getComponent(UITransform)!.width / 2 - 40, 0);   // wide margin: outline + bold
        const pos = new Vec3(Math.max(-half, Math.min(half, at.x)), at.y, 0);
        const n = l.node, op = n.addComponent(UIOpacity);
        n.setPosition(pos);
        n.setScale(0.4, 0.4, 1);
        tween(op).delay(0.75).to(0.4, { opacity: 0 }).start();
        tween(n)
            .to(0.2, { scale: new Vec3(1.1, 1.1, 1) }, { easing: 'backOut' })
            .to(0.95, { position: new Vec3(pos.x, pos.y + 70, 0) })
            .delay(0.05)
            .call(() => { if (n.isValid) n.destroy(); })
            .start();
    }

    /**
     * The King firefly: the jars fly together just above the pads (padsY), the King is born, flies to the middle
     * of the dots it lights and bursts into a swarm. onLand(j) runs as each firefly reaches targets[j], onDone when
     * all have landed. alive() = false stops the show (a new level started).
     */
    king(col: string, total: number, sources: KingSource[], targets: Vec3[], padsY: number,
         alive: () => boolean, onLand: (j: number) => void, onDone: () => void, onBurst?: (at: Vec3) => void) {
        // 1. the jars fly together
        const padXs = sources.length > 1 ? sources.slice(0, -1).map(s => s.pos.x) : [sources[0].pos.x];
        const meet = new Vec3(padXs.reduce((a, x) => a + x, 0) / padXs.length, padsY + 40, 0);
        sources.forEach((s, i) => {
            const ghost = makeJar(this.root, col, s.size, s.n).node;
            ghost.setPosition(s.pos);
            tween(ghost).delay(i === sources.length - 1 ? 0 : 0.1)
                .to(0.3, { position: meet, scale: new Vec3(0.45, 0.45, 1) }, { easing: 'sineIn' })
                .call(() => { if (ghost.isValid) ghost.destroy(); })
                .start();
        });

        // 2. the King is born, flies to the middle of its dots and bursts into a swarm
        const end = new Vec3(0, 0, 0);
        targets.forEach(t => end.add(t));
        if (targets.length) end.multiplyScalar(1 / targets.length);
        const mid = new Vec3((meet.x + end.x) / 2 + (Math.random() - 0.5) * 200, (meet.y + end.y) / 2, 0);
        const king = makeKing(this.root, col, 96);
        king.setPosition(meet);
        king.setScale(0, 0, 1);
        let left = targets.length;
        tween(king)
            .delay(0.38)
            .call(() => {
                this.ring(meet, col, 70);
                this.floatText(L(`Đom Đóm Chúa  x${total}`, `Firefly King  x${total}`), new Vec3(meet.x, meet.y + 90, 0));
            })
            .to(0.18, { scale: new Vec3(1.35, 1.35, 1) }, { easing: 'backOut' })
            .to(0.12, { scale: new Vec3(1, 1, 1) })
            .to(0.32, { position: mid }, { easing: 'sineOut' })
            .to(0.32, { position: end }, { easing: 'sineIn' })
            .call(() => {
                if (!alive()) return;
                this.ring(end, col, 130);
                if (onBurst) onBurst(end);
                if (!targets.length) { onDone(); return; }
                targets.forEach((to, j) => this.flyDot(end, to, col, Math.min(0.3, j * 0.012), 0.32, 10, () => {
                    if (!alive()) return;
                    onLand(j);
                    if (--left <= 0) onDone();
                }));
            })
            .to(0.25, { scale: new Vec3(0, 0, 1) }, { easing: 'sineIn' })
            .call(() => { if (king.isValid) king.destroy(); })
            .start();
    }
}
