import { Node, UIOpacity, Vec3, tween } from 'cc';
import { DESIGN_W } from '../config/GameConfig';
import { CANOPY_LIGHTS, DECORS, FOREST_LIGHTS, bgScale, bgToScreenX, bgToScreenY } from '../core/Forest';
import { hasArt, spr } from './Art';
import { reducedMotion } from './Juice';
import { hex, mkNode } from './Widgets';

/** Tint of a decoration's stand-in glow until its 3D picture is in the atlas. */
const STAND_IN: { [id: string]: string } = {
    lanterns: '#ff7a59', mushrooms: '#9b7bff', lamp: '#ffe27a', swing: '#8bd17c',
    bridge: '#c98a4b', pond: '#5cc8ff', house: '#e0a060', peach: '#ff9ecb',
};

/**
 * Khu rừng sáng dần on the title screen: one light in the trees (then the sky) per level won, and the decorations bought.
 * Lights won since the title was last seen (not in `seen`) burst in one after another (they just appear with reduced
 * motion). The first CANOPY_LIGHTS are in the tree tops; the sky ones are smaller and softer, as if farther away. Drawn in layers (decorations,
 * glows, cores) so the whole forest takes a few draw batches.
 */
export function buildForest(root: Node, H: number, won: (i: number) => boolean, owned: string[], seen: number[]):
    { addDecor(id: string): void; newLights: number[] } {
    const forest = mkNode('forest', root, DESIGN_W, H);
    const decor = mkNode('decor', forest, 0, 0), glows = mkNode('glows', forest, 0, 0), cores = mkNode('cores', forest, 0, 0);
    const k = bgScale(H), still = reducedMotion();
    const drawDecor = (id: string) => {
        const d = DECORS.find(x => x.id === id);
        if (!d) return null;
        const n = mkNode('decor_' + id, decor, d.w * k, d.h * k, bgToScreenX(d.x, H), bgToScreenY(d.y, H));
        if (hasArt('decor_' + id)) spr(n, 'decor_' + id, d.w * k, d.h * k);
        else spr(n, 'glow', d.w * k * 1.2, d.h * k * 1.2, 0, 0, hex(STAND_IN[id] || '#ffffff', 200));
        return n;
    };
    owned.forEach(drawDecor);

    const newLights: number[] = [];
    FOREST_LIGHTS.forEach((p, i) => {
        if (!won(i)) return;
        const x = bgToScreenX(p.x, H), y = bgToScreenY(p.y, H);
        const sky = i >= CANOPY_LIGHTS;                                   // far away in the night sky: smaller, softer
        const g = spr(glows, 'glow', sky ? 36 : 54, sky ? 36 : 54, x, y, hex('#ffe27a', sky ? 110 : 170)).node;
        const c = spr(cores, 'dot', sky ? 9 : 14, sky ? 9 : 14, x, y, hex('#fff6c8', sky ? 210 : 255)).node;
        const fresh = seen.indexOf(i) < 0;
        if (fresh) newLights.push(i);
        if (fresh && !still) {
            const at = 0.5 + (newLights.length - 1) * 0.12;
            [g, c].forEach(n => {
                n.setScale(0, 0, 1);
                tween(n).delay(at).to(0.22, { scale: new Vec3(1.8, 1.8, 1) }, { easing: 'backOut' })
                    .to(0.3, { scale: new Vec3(1, 1, 1) }, { easing: 'sineOut' }).start();
            });
        }
        if (still) return;
        // twinkle, each light on its own beat so they never pulse together
        const op = g.addComponent(UIOpacity), period = 1.2 + ((i * 37) % 10) / 10, phase = ((i * 53) % 17) / 17 * period;
        tween(op).delay(phase + (fresh ? 1 : 0)).repeatForever(tween<UIOpacity>()
            .to(period / 2, { opacity: 110 }, { easing: 'sineInOut' })
            .to(period / 2, { opacity: 255 }, { easing: 'sineInOut' })).start();
    });

    return {
        newLights,
        addDecor(id: string) {
            const n = drawDecor(id);
            if (!n || still) return;
            n.setScale(0.2, 0.2, 1);
            tween(n).to(0.3, { scale: new Vec3(1.15, 1.15, 1) }, { easing: 'backOut' }).to(0.15, { scale: new Vec3(1, 1, 1) }).start();
        },
    };
}
