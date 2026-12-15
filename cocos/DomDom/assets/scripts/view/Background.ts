import { Graphics, Node, UIOpacity, Vec3, tween } from 'cc';
import { COLOR, DESIGN_W } from '../config/GameConfig';
import { spr } from './Art';
import { hex, mkNode } from './Widgets';

/** Night meadow behind everything (bg.jpg is 720 x 1560 design pixels), plain night around it on wide screens, and a few drifting fireflies. */
export function buildBackground(parent: Node, screenH: number) {
    const far = mkNode('night', parent, 10, 10);
    const g = far.addComponent(Graphics);
    g.fillColor = hex(COLOR.night); g.rect(-2000, -2000, 4000, 4000); g.fill();
    const k = Math.max(1, screenH / 1560);
    spr(parent, 'bg', 720 * k, 1560 * k, 0, screenH / 2 - 1560 * k / 2 + (1560 * k - screenH) * 0.15);
    ambientFireflies(parent, screenH);
}

function ambientFireflies(parent: Node, V: number) {
    const root = mkNode('ambient', parent, DESIGN_W, V);
    const cols = ['#ffe27a', '#c6ff8a', '#ffd23f', '#fff2b0'];
    for (let i = 0; i < 14; i++) {
        const n = mkNode('fly', root, 30, 30, (Math.random() - 0.5) * DESIGN_W, (Math.random() - 0.5) * V);
        spr(n, 'glow', 30, 30, 0, 0, hex(cols[i % cols.length], 200));
        spr(n, 'core', 6, 6);
        const op = n.addComponent(UIOpacity);
        const hop = () => {
            if (!n.isValid) return;
            const to = new Vec3(Math.max(-DESIGN_W / 2, Math.min(DESIGN_W / 2, n.position.x + (Math.random() - 0.5) * 220)),
                Math.max(-V / 2, Math.min(V / 2, n.position.y + (Math.random() - 0.5) * 220)), 0);
            const d = 3 + Math.random() * 4;
            tween(n).to(d, { position: to }, { easing: 'sineInOut' }).call(hop).start();
            tween(op).to(d * 0.5, { opacity: 60 + Math.random() * 60 }).to(d * 0.5, { opacity: 255 }).start();
        };
        hop();
    }
}
