// Đom Đóm – the title screen's forest: the 8 decorations bought with coins (decor_<id>, sized as DECORS in
// core/Forest.ts), the badges' medal (white: the game tints it by tier) and the icons of two round buttons, "Trang trí"
// (a paper lantern) and "Trang chủ" (a house), white like the other button icons. Same studio light as the rest; the
// decorations glow warm, since they sit in the dark forest.
import { THREE, TAU, soft, glossy, glowing, glassShader, reseed, rnd } from './studio.js';
import { wood } from './pieces.js';
import { shot } from './boosts.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
function mesh(geo, mat) { const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; return m; }
const lathe = (pts, mat, seg = 48) => mesh(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(Math.max(0.001, r), y)), seg), mat);
const tube = (pts, r, mat, seg = 48) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), seg, r, 12, false), mat);
function ball(r, mat, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) { const m = mesh(new THREE.SphereGeometry(r, 28, 20), mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); return m; }
function box(w, h, d, mat, x = 0, y = 0, z = 0) { const m = mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); return m; }
function cyl(r0, r1, h, mat, x = 0, y = 0, z = 0, seg = 24) { const m = mesh(new THREE.CylinderGeometry(r0, r1, h, seg), mat); m.position.set(x, y, z); return m; }
const whitePlastic = () => soft('#ffffff', { sheen: 0.5, sheenColor: new THREE.Color('#d6dcff'), roughness: 0.42, clearcoat: 0.35 });
const iron = () => glossy('#34305a', { roughness: 0.38, clearcoat: 0.7, metalness: 0.25 });
const bark = () => soft('#7a4c32', { sheen: 0.35, sheenColor: new THREE.Color('#ffcfa0'), roughness: 0.7, clearcoat: 0.1 });
const leafMat = (c = '#3f9e4d') => soft(c, { sheen: 0.6, sheenColor: new THREE.Color('#d8ffb0'), roughness: 0.5 });
const WARM = 'rgba(255,214,120,A)';
const where = (o, v = new THREE.Vector3()) => { o.updateWorldMatrix(true, false); return o.getWorldPosition(v); };

/** A round paper lantern hanging from y = 0 down to -h: glowing paper, darker ribs, gold caps, a tassel. */
function paperLantern(col, h, paper = null, trim = null) {
    const g = new THREE.Group(), r = h * 0.5;
    const prof = [];
    for (let i = 0; i <= 16; i++) { const t = i / 16; prof.push([r * Math.max(0.3, Math.pow(Math.sin(Math.PI * t), 0.75)), -h * 0.9 + h * 0.8 * t]); }
    g.add(lathe(prof, paper || glowing(col, 0.9, { roughness: 0.55, clearcoat: 0.2 })));
    const rib = trim || soft(new THREE.Color(col).multiplyScalar(0.55), { roughness: 0.6 });
    for (const t of [0.25, 0.5, 0.75]) {
        const rr = r * Math.pow(Math.sin(Math.PI * t), 0.75), ring = mesh(new THREE.TorusGeometry(rr, h * 0.018, 8, 48), rib);
        ring.rotation.x = Math.PI / 2; ring.position.y = -h * 0.9 + h * 0.8 * t; g.add(ring);
    }
    const capM = trim || glossy('#f2b33d', { roughness: 0.3, metalness: 0.5 });
    g.add(cyl(r * 0.34, r * 0.4, h * 0.1, capM, 0, -h * 0.07));
    g.add(cyl(r * 0.4, r * 0.34, h * 0.1, capM, 0, -h * 0.93));
    const tassel = mesh(new THREE.ConeGeometry(r * 0.16, h * 0.22, 12), trim || soft('#ff4a3d'));
    tassel.position.y = -h * 1.08; g.add(tassel);
    return g;
}

// ------------------------------------------------------------------ dây đèn lồng (150 x 60)
export function lanterns(k = 1) {
    const g = new THREE.Group(), cord = soft('#3a2a3a', { roughness: 0.7 });
    const half = 1.25, top = 0.52, sag = 0.24, at = x => top - sag * (1 - (x / half) ** 2);
    const pts = []; for (let i = 0; i <= 30; i++) { const x = -half + 2 * half * i / 30; pts.push(V(x, at(x), 0)); }
    g.add(tube(pts, 0.022, cord, 64));
    const cols = ['#ff5a4a', '#ffb23a', '#ff6fa8', '#ffd84a', '#ff7a3a'], glows = [];
    [-0.96, -0.48, 0, 0.48, 0.96].forEach((x, i) => {
        const h = i % 2 ? 0.36 : 0.42, y = at(x) - 0.03;
        g.add(cyl(0.01, 0.01, 0.06, cord, x, y + 0.01, 0, 8));
        const l = paperLantern(cols[i], h); l.position.set(x, y - 0.02, 0); l.rotation.z = (i - 2) * 0.04; g.add(l);
        glows.push([V(x, y - 0.02 - h * 0.5, 0), 12, 'rgba(255,170,90,A)', 0.6]);
    });
    return shot(g, k, { w: 150, h: 60, size: 1.0, cy: 0.1, tilt: 0.1, glows });
}

// ------------------------------------------------------------------ vòng nấm phát sáng (120 x 70)
function mushroom(col, s) {
    const g = new THREE.Group();
    g.add(lathe([[0, 0], [0.13, 0], [0.11, 0.12], [0.095, 0.3], [0.09, 0.36], [0, 0.36]].map(([r, y]) => [r * s, y * s]), soft('#f3ead6', { sheen: 0.4 })));
    g.add(lathe([[0, 0.62], [0.16, 0.6], [0.3, 0.53], [0.4, 0.43], [0.44, 0.35], [0.4, 0.31], [0.2, 0.33], [0, 0.34]].map(([r, y]) => [r * s, y * s]),
        glowing(col, 0.55, { roughness: 0.4 })));
    const spot = soft('#ffffff', { emissive: '#ffffff', emissiveIntensity: 0.35 });
    for (const [a, e] of [[0.5, 0.35], [1.9, 0.5], [3.3, 0.3], [4.6, 0.55], [2.6, 0.85], [5.6, 0.25]]) {
        const p = e * Math.PI / 2, d = ball(0.05 * s, spot, Math.cos(a) * 0.41 * s * Math.cos(p), (0.35 + 0.26 * Math.sin(p)) * s, Math.sin(a) * 0.41 * s * Math.cos(p), 1, 0.55, 1);
        d.lookAt(V(d.position.x * 3, d.position.y * 3 - 0.9 * s, d.position.z * 3)); g.add(d);
    }
    return g;
}
export function mushrooms(k = 1) {
    reseed(5);
    const g = new THREE.Group();
    g.add(ball(1, leafMat('#285c45'), 0, -0.04, 0, 1.0, 0.2, 0.62));
    const top = (x, z) => -0.04 + 0.2 * Math.sqrt(Math.max(0, 1 - x * x - (z / 0.62) ** 2));
    const list = [[-0.66, 0.02, 0.72, '#b77bff'], [-0.32, 0.26, 0.95, '#5ee0ff'], [0.08, 0.3, 1.12, '#ff7ad1'], [0.46, 0.12, 0.84, '#9b7bff'],
        [0.74, -0.1, 0.6, '#5ee0ff'], [-0.14, -0.16, 0.62, '#ffd36e'], [0.3, -0.24, 0.5, '#ff7ad1']];
    const glows = [];
    for (const [x, z, s, col] of list) {
        const m = mushroom(col, s), y = top(x, z) - 0.02; m.position.set(x, y, z); m.rotation.set((rnd() - 0.5) * 0.15, x * 0.8, -x * 0.12); g.add(m);
        glows.push([V(x, y + 0.45 * s, z), 9 + s * 6, col === '#ffd36e' ? WARM : 'rgba(190,150,255,A)', 0.5]);
    }
    for (const [x, z] of [[-0.85, -0.05], [0.9, 0.1], [-0.5, -0.38], [0.6, 0.35], [0.05, 0.45]]) {   // grass tufts
        for (let i = 0; i < 3; i++) {
            const b = mesh(new THREE.ConeGeometry(0.025, 0.16 + i * 0.04, 6), leafMat('#4cbf6a'));
            b.position.set(x + (i - 1) * 0.04, top(x, z) + 0.06, z); b.rotation.z = (i - 1) * 0.35; g.add(b);
        }
    }
    return shot(g, k, { w: 120, h: 70, size: 1.22, cy: 0.33, tilt: 0.36, glows });
}

// ------------------------------------------------------------------ cột đèn đom đóm (56 x 130)
export function lamp(k = 1) {
    const g = new THREE.Group(), m = iron();
    g.add(lathe([[0, 0], [0.27, 0], [0.27, 0.06], [0.19, 0.1], [0.11, 0.18], [0.075, 0.3], [0, 0.3]], m));
    g.add(cyl(0.048, 0.06, 1.72, m, 0, 1.14, 0));
    for (const y of [0.42, 1.86]) { const t = mesh(new THREE.TorusGeometry(0.07, 0.022, 8, 24), m); t.rotation.x = Math.PI / 2; t.position.y = y; g.add(t); }
    g.add(lathe([[0, 1.97], [0.08, 1.97], [0.17, 2.04], [0.19, 2.07], [0, 2.07]], m));
    const glass = mesh(new THREE.CylinderGeometry(0.21, 0.18, 0.42, 4, 1, true), glassShader({ edge: 0.9, base: 0.16, tint: '#fff2c8' }));
    glass.rotation.y = Math.PI / 4; glass.position.y = 2.29; glass.renderOrder = 2; g.add(glass);
    for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) g.add(cyl(0.018, 0.018, 0.44, m, x * 0.142, 2.29, z * 0.142, 8));
    const ff = ball(0.12, glowing('#ffe866', 1.7), 0, 2.27, 0); g.add(ff);
    g.add(ball(0.07, soft('#4a2fa0', { sheen: 0.2 }), 0, 2.38, 0.05));
    const roof = mesh(new THREE.ConeGeometry(0.29, 0.24, 4), m); roof.rotation.y = Math.PI / 4; roof.position.y = 2.62; g.add(roof);
    g.add(ball(0.045, m, 0, 2.76, 0));
    const hook = mesh(new THREE.TorusGeometry(0.055, 0.016, 8, 24), m); hook.position.y = 2.83; g.add(hook);
    const glows = [[V(0, 2.28, 0), 36, WARM, 0.8]];
    for (const [x, y] of [[-0.42, 2.05], [0.4, 1.62], [-0.32, 1.2]]) { g.add(ball(0.035, glowing('#fff27a', 2), x, y, 0.1)); glows.push([V(x, y, 0.1), 9, WARM, 0.8]); }
    return shot(g, k, { w: 56, h: 130, size: 2.98, cy: 1.43, tilt: 0.12, glows });
}

// ------------------------------------------------------------------ xích đu trên cây (56 x 130): the branch comes in from the right edge
export function swing(k = 1) {
    const g = new THREE.Group(), B = bark();
    g.add(tube([V(0.9, 2.48, 0), V(0.4, 2.52, 0.04), V(-0.1, 2.48, 0), V(-0.48, 2.56, -0.03)], 0.075, B));
    g.add(ball(0.06, B, -0.48, 2.56, -0.03));
    for (const [x, y, z, r, c] of [[-0.42, 2.68, 0.04, 0.19, '#3f9e4d'], [-0.18, 2.72, -0.08, 0.15, '#4cb35a'], [0.32, 2.70, 0.02, 0.2, '#358f45'], [0.6, 2.64, 0.1, 0.16, '#4cb35a'], [0.05, 2.64, 0.12, 0.12, '#56c264']])
        g.add(ball(r, leafMat(c), x, y, z, 1.25, 0.8, 1));
    const rope = soft('#e8c993', { roughness: 0.8 }), sway = new THREE.Group();
    sway.position.set(0, 2.46, 0); sway.rotation.z = 0.05; g.add(sway);
    for (const x of [-0.29, 0.29]) {
        sway.add(tube([V(x, 0, 0), V(x, -0.95, 0), V(x, -1.9, 0)], 0.022, rope, 12));
        const knot = mesh(new THREE.TorusGeometry(0.035, 0.016, 8, 16), rope); knot.position.set(x, 0, 0); sway.add(knot);
    }
    sway.add(box(0.76, 0.075, 0.3, wood(0.45), 0, -1.94, 0));
    const ff = ball(0.075, glowing('#ffe866', 1.6), 0.08, -1.83, 0.06); sway.add(ff);
    sway.add(ball(0.045, soft('#4a2fa0', { sheen: 0.2 }), 0.12, -1.76, 0.1));
    const glows = [[where(ff), 22, WARM, 0.75]];
    return shot(g, k, { w: 56, h: 130, size: 2.98, cy: 1.47, tilt: 0.1, glows });
}

// ------------------------------------------------------------------ cầu gỗ nhỏ (130 x 60) over a little stream
export function bridge(k = 1) {
    const g = new THREE.Group(), W = wood(0.6), dark = wood(0.6, { color: '#c89a78' });
    const water = mesh(new THREE.CircleGeometry(1, 64), glossy('#2c6fc0', { emissive: '#163a7a', emissiveIntensity: 0.4, roughness: 0.1 }));
    water.rotation.x = -Math.PI / 2; water.scale.set(0.5, 0.42, 1); water.position.y = -0.03; g.add(water);
    const L = 0.86, H = 0.3, arc = t => H * Math.sin(Math.PI * t), X = t => -L + 2 * L * t;
    const N = 11;
    for (let i = 0; i < N; i++) {
        const t = (i + 0.5) / N, p = box(0.15, 0.05, 0.56, i % 2 ? W : dark, X(t), arc(t), 0);
        p.rotation.z = Math.atan(H * Math.PI * Math.cos(Math.PI * t) / (2 * L)); g.add(p);
    }
    for (const z of [-0.27, 0.27]) {
        for (const t of [0, 0.25, 0.5, 0.75, 1]) g.add(cyl(0.026, 0.026, 0.27, dark, X(t), arc(t) + 0.13, z, 10));
        const rail = []; for (let i = 0; i <= 20; i++) { const t = i / 20; rail.push(V(X(t), arc(t) + 0.26, z)); }
        g.add(tube(rail, 0.024, W, 40));
    }
    const lit = ball(0.06, glowing('#ffd86a', 1.6), X(0), 0.36, 0.27); g.add(lit);
    g.add(cyl(0.05, 0.06, 0.03, dark, X(0), 0.29, 0.27, 12));
    const glows = [[V(X(0), 0.36, 0.27), 16, WARM, 0.75]];
    return shot(g, k, { w: 130, h: 60, size: 0.98, cy: 0.17, tilt: 0.38, yaw: 0.18, glows });
}

// ------------------------------------------------------------------ ao sen (130 x 70)
export function pond(k = 1) {
    reseed(19);
    const g = new THREE.Group();
    const water = mesh(new THREE.CircleGeometry(1, 64), glossy('#2a74c8', { emissive: '#1b4fa0', emissiveIntensity: 0.4, roughness: 0.08 }));
    water.rotation.x = -Math.PI / 2; water.scale.set(0.82, 0.6, 1); g.add(water);
    const stone = soft('#5d6386', { sheen: 0.3, sheenColor: new THREE.Color('#9aa4d8'), roughness: 0.6 });
    for (let i = 0; i < 26; i++) {
        const a = i / 26 * TAU, r = 0.062 + rnd() * 0.03;
        g.add(ball(r, stone, Math.cos(a) * 0.86, 0.01, Math.sin(a) * 0.63, 1.25, 0.6, 1));
    }
    const pad = leafMat('#3faa55');
    for (const [x, z, r, a] of [[-0.42, 0.06, 0.17, 0.4], [0.36, -0.16, 0.14, 2.2], [0.2, 0.26, 0.12, 4.1], [-0.1, -0.3, 0.1, 5.3]]) {
        const p = mesh(new THREE.CircleGeometry(r, 32, 0.3, TAU - 0.6), pad); p.rotation.set(-Math.PI / 2, 0, a); p.position.set(x, 0.015, z); g.add(p);
    }
    // the lotus on the big pad
    const lotus = new THREE.Group(); lotus.position.set(-0.4, 0.02, 0.06); g.add(lotus);
    const petal = glowing('#ff8fc0', 0.4, { roughness: 0.45 }), inner = glowing('#ffc0dc', 0.5, { roughness: 0.45 });
    for (const [n, lean, len, mat, off] of [[8, 0.95, 1.0, petal, 0], [6, 0.45, 0.85, inner, 0.4]]) {
        for (let i = 0; i < n; i++) {
            const h = new THREE.Group(), t = new THREE.Group();          // turn round the flower, then lean out
            h.rotation.y = i / n * TAU + off; t.rotation.x = lean;
            t.add(ball(0.065, mat, 0, 0.075 * len, 0.03, 0.55, 1.45 * len, 0.32)); h.add(t); lotus.add(h);
        }
    }
    lotus.add(ball(0.04, glowing('#ffd84a', 0.9), 0, 0.05, 0));
    const glows = [[V(-0.4, 0.12, 0.06), 20, 'rgba(255,150,200,A)', 0.6], [V(0.15, 0, 0), 44, 'rgba(90,170,255,A)', 0.25]];
    return shot(g, k, { w: 130, h: 70, size: 1.1, cy: 0.06, tilt: 0.72, glows });
}

// ------------------------------------------------------------------ nhà gỗ nhỏ (110 x 90): a little house on a platform in the tree tops
export function house(k = 1) {
    const g = new THREE.Group(), W = wood(0.5), light = wood(0.5, { color: '#e6c19c' }), B = bark();
    const roofM = soft('#c04a3c', { sheen: 0.4, sheenColor: new THREE.Color('#ffb0a0'), roughness: 0.45, clearcoat: 0.3 });
    g.add(tube([V(-0.62, -0.78, 0.05), V(-0.42, -0.38, 0.05), V(-0.22, -0.04, 0)], 0.07, B));
    g.add(tube([V(0.66, -0.78, -0.05), V(0.44, -0.4, 0), V(0.24, -0.04, 0)], 0.07, B));
    g.add(tube([V(0.02, -0.8, 0), V(0.0, -0.4, 0.02), V(0.02, -0.04, 0)], 0.08, B));
    g.add(box(1.3, 0.08, 0.84, light, 0, 0, 0));
    for (const x of [-0.6, -0.2, 0.2, 0.6]) g.add(cyl(0.022, 0.022, 0.2, W, x, 0.13, 0.4, 8));
    g.add(box(1.24, 0.035, 0.035, W, 0, 0.24, 0.4));
    g.add(box(0.82, 0.56, 0.56, W, 0, 0.32, -0.05));
    const gable = new THREE.Shape(); gable.moveTo(-0.41, 0); gable.lineTo(0.41, 0); gable.lineTo(0, 0.33); gable.closePath();
    const gm = mesh(new THREE.ExtrudeGeometry(gable, { depth: 0.56, bevelEnabled: false }), W); gm.position.set(0, 0.6, -0.33); g.add(gm);
    for (const s of [-1, 1]) {
        const r = box(0.6, 0.06, 0.72, roofM, s * 0.22, 0.79, -0.05); r.rotation.z = -s * 0.68; g.add(r);
    }
    g.add(box(0.1, 0.24, 0.1, soft('#8a8fb0', { roughness: 0.6 }), 0.24, 0.9, -0.15));
    const win = box(0.2, 0.17, 0.02, glowing('#ffc85a', 1.3), -0.2, 0.38, 0.235); g.add(win);
    const fr = soft('#4a2c1c', { roughness: 0.6 });
    g.add(box(0.025, 0.19, 0.03, fr, -0.2, 0.38, 0.245)); g.add(box(0.22, 0.025, 0.03, fr, -0.2, 0.38, 0.245));
    g.add(box(0.19, 0.31, 0.02, wood(0.5, { color: '#9a6a4a' }), 0.17, 0.2, 0.235));
    g.add(ball(0.02, glossy('#f2b33d'), 0.23, 0.2, 0.25));
    const glows = [[V(-0.2, 0.38, 0.26), 22, WARM, 0.75]];
    return shot(g, k, { w: 110, h: 90, size: 1.86, cy: 0.17, tilt: 0.16, yaw: 0.42, glows });
}

// ------------------------------------------------------------------ cây đào nở hoa (130 x 140)
export function peach(k = 1) {
    reseed(31);
    const g = new THREE.Group(), B = bark();
    g.add(ball(0.6, leafMat('#2a5f42'), 0, -0.04, 0, 1, 0.18, 0.65));
    g.add(tube([V(0, -0.02, 0), V(0.06, 0.4, 0), V(-0.05, 0.82, 0.02), V(0.02, 1.12, 0)], 0.09, B));
    for (const pts of [[V(-0.03, 0.82, 0), V(-0.34, 1.12, 0.05), V(-0.6, 1.32, 0)], [V(0.02, 0.92, 0), V(0.34, 1.22, -0.05), V(0.6, 1.36, 0)], [V(0, 1.05, 0), V(0.05, 1.38, 0.05), V(-0.04, 1.66, 0)]])
        g.add(tube(pts, 0.045, B, 24));
    const pinks = [['#ffb3cf', '#ff8fb8'], ['#ff8ab4', '#ff6fa0'], ['#ffd3e3', '#ffb0cc']].map(([c, e]) => soft(c, { emissive: e, emissiveIntensity: 0.18, sheen: 0.7, sheenColor: new THREE.Color('#fff0f6'), roughness: 0.55 }));
    const sparkle = soft('#ffffff', { emissive: '#ffe0ee', emissiveIntensity: 0.6 });
    for (const [cx, cy, cz, n] of [[-0.6, 1.42, 0, 6], [0.62, 1.46, 0, 6], [0, 1.78, 0, 7], [-0.32, 1.66, 0.15, 6], [0.32, 1.68, 0.1, 6], [0, 1.42, 0.25, 5], [-0.36, 1.3, -0.2, 5], [0.36, 1.34, -0.2, 5]]) {
        for (let i = 0; i < n; i++) {
            const r = 0.12 + rnd() * 0.08, x = cx + (rnd() - 0.5) * 0.3, y = cy + (rnd() - 0.5) * 0.24, z = cz + (rnd() - 0.5) * 0.3;
            g.add(ball(r, pinks[Math.floor(rnd() * 3)], x, y, z));
            if (rnd() < 0.6) g.add(ball(0.03, sparkle, x + (rnd() - 0.5) * r, y + r * 0.6, z + r * 0.7));
        }
    }
    for (const [x, y] of [[-0.75, 0.9], [0.7, 0.75], [-0.4, 0.45], [0.45, 0.3]]) { const p = ball(0.04, pinks[0], x, y, 0.2, 1, 0.45, 1); p.rotation.z = x; g.add(p); }
    const glows = [[V(0, 1.55, 0), 60, 'rgba(255,150,200,A)', 0.35]];
    return shot(g, k, { w: 130, h: 140, size: 2.3, cy: 1.02, tilt: 0.1, glows });
}

// ------------------------------------------------------------------ huân chương (64): white, the game tints it by tier
function starShape(R, r) {
    const s = new THREE.Shape();
    for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r : R; i ? s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : s.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    s.closePath(); return s;
}
export function medal(k = 1) {
    const g = new THREE.Group(), P = whitePlastic(), ribbon = soft('#c9cfe8', { roughness: 0.5, sheen: 0.4 });
    for (const s of [-1, 1]) {                                   // the ribbon: a V going up behind the medal
        const r = box(0.36, 0.78, 0.05, ribbon, s * 0.26, 0.5, -0.14); r.rotation.z = -s * 0.42; g.add(r);
    }
    const disc = lathe([[0, -0.11], [0.64, -0.11], [0.72, -0.06], [0.75, 0], [0.72, 0.07], [0.64, 0.11], [0.56, 0.11], [0.52, 0.04], [0, 0.04]], P, 64);
    disc.rotation.x = Math.PI / 2; disc.position.set(0, -0.22, 0); g.add(disc);
    const star = mesh(new THREE.ExtrudeGeometry(starShape(0.42, 0.18), { depth: 0.06, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.04, bevelSegments: 5 }), P);
    star.position.set(0, -0.24, 0.04); g.add(star);
    g.rotation.y = 0.16;
    return shot(g, k, { w: 64, h: 64, size: 2.06, cy: 0.0, tilt: 0.05 });
}

// ------------------------------------------------------------------ icons of the round buttons (64, white)
/** "Trang trí": a white paper lantern, round and full so it reads at 46 px; ribs and caps in a soft lavender grey. */
export function decorBtn(k = 1) {
    const P = whitePlastic(), trim = soft('#bfc6ea', { roughness: 0.45, sheen: 0.4 }), g = new THREE.Group();
    const R = 0.72, top = 0.52, bot = -0.62, prof = [];
    for (let i = 0; i <= 20; i++) { const t = i / 20; prof.push([R * Math.max(0.36, Math.sqrt(Math.sin(Math.PI * t))), bot + (top - bot) * t]); }
    g.add(lathe(prof, P, 64));
    for (const t of [0.2, 0.4, 0.6, 0.8]) {
        const ring = mesh(new THREE.TorusGeometry(R * Math.sqrt(Math.sin(Math.PI * t)) + 0.005, 0.026, 8, 64), trim);
        ring.rotation.x = Math.PI / 2; ring.position.y = bot + (top - bot) * t; g.add(ring);
    }
    g.add(cyl(0.3, 0.34, 0.12, trim, 0, top + 0.02)); g.add(cyl(0.34, 0.3, 0.12, trim, 0, bot - 0.02));
    const hook = mesh(new THREE.TorusGeometry(0.1, 0.035, 10, 24), trim); hook.position.y = top + 0.16; g.add(hook);
    const tassel = mesh(new THREE.ConeGeometry(0.09, 0.3, 12), trim); tassel.position.y = bot - 0.22; tassel.rotation.x = Math.PI; g.add(tassel);
    g.rotation.set(-0.12, 0.2, 0.06);
    return shot(g, k, { w: 64, h: 64, size: 2.0, cy: -0.02, tilt: 0.05 });
}
/** "Trang chủ": a white house with a door. */
export function homeBtn(k = 1) {
    const P = whitePlastic(), s = new THREE.Shape();
    s.moveTo(-0.62, -0.72); s.lineTo(0.62, -0.72); s.lineTo(0.62, 0.12); s.lineTo(0.86, 0.1); s.lineTo(0, 0.86); s.lineTo(-0.86, 0.1); s.lineTo(-0.62, 0.12); s.closePath();
    const door = new THREE.Path(); door.moveTo(-0.17, -0.56); door.lineTo(0.17, -0.56); door.lineTo(0.17, -0.12); door.absarc(0, -0.12, 0.17, 0, Math.PI, false); door.closePath();
    s.holes.push(door);
    const geo = new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.09, bevelSize: 0.07, bevelSegments: 6, curveSegments: 16 });
    geo.translate(0, 0, -0.08);
    const g = new THREE.Group(); g.add(mesh(geo, P));
    g.add(box(0.2, 0.36, 0.2, P, 0.44, 0.52, -0.02));
    g.rotation.set(-0.12, 0.22, 0);
    return shot(g, k, { w: 64, h: 64, size: 2.3, cy: 0.04, tilt: 0.05 });
}

/** name -> [w, h, 9-slice, builder] for build.js; the decorations are sized as in core/Forest.ts DECORS. */
export const FOREST = {
    decor_lanterns: [150, 60, null, lanterns],
    decor_mushrooms: [120, 70, null, mushrooms],
    decor_lamp: [56, 130, null, lamp],
    decor_swing: [56, 130, null, swing],
    decor_bridge: [130, 60, null, bridge],
    decor_pond: [130, 70, null, pond],
    decor_house: [110, 90, null, house],
    decor_peach: [130, 140, null, peach],
    medal: [64, 64, null, medal],
    decor_btn: [64, 64, null, decorBtn],
    home_btn: [64, 64, null, homeBtn],
};
