// Đom Đóm – the last small pictures redrawn in 3D: the vines over a locked jar and their wooden tag, the white count
// badge on jars, the gear and restart icons of the round buttons, the pad slot that can be bought and the "Đom Đóm" logo.
// Same names, sizes and 9-slice as the old 2D ones, so the game code does not change. White pictures stay white: the
// game tints them.
import { THREE, cv, soft, glossy, lin, shoot } from './studio.js';
import { slab, jarCam, jarScene, JW, JH } from './pieces.js';
import { shot, arcArrow } from './boosts.js';
import { stage, flat } from './studio.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
function mesh(geo, mat) { const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; return m; }
const lathe = (pts, mat, seg = 72) => mesh(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(Math.max(0.001, r), y)), seg), mat);
/** Soft white plastic, lavender in the shade (icons and badges the game tints). */
const whitePlastic = () => soft('#ffffff', { sheen: 0.5, sheenColor: new THREE.Color('#d6dcff'), roughness: 0.42, clearcoat: 0.35 });
/** A soft dark edge so a picture reads on anything under it. */
function shadowed(c, k, a = 0.85) {
    const o = cv(c.width, c.height), g = o.getContext('2d');
    g.filter = `drop-shadow(0 ${1.2 * k}px ${1.5 * k}px rgba(12,6,34,${a}))`;
    g.drawImage(c, 0, 0);
    return o;
}

// ------------------------------------------------------------------ vines (150 x 180, framed like the jars)
const LEAF = (() => {
    const s = new THREE.Shape();
    s.moveTo(0, 0); s.bezierCurveTo(0.2, 0.08, 0.22, 0.36, 0, 0.52); s.bezierCurveTo(-0.22, 0.36, -0.2, 0.08, 0, 0);
    return new THREE.ExtrudeGeometry(s, { depth: 0.015, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 3 });
})();
/** A vine wrapping round the front of the jar: angle a0 -> a1 around it, rising y0 -> y1, with a gentle wave. */
function vineCurve(a0, a1, y0, y1, wave, R = 1.06) {
    const pts = [];
    for (let i = 0; i <= 24; i++) {
        const t = i / 24, a = a0 + (a1 - a0) * t, r = R + 0.05 * Math.sin(t * Math.PI);
        const e = t * t * (3 - 2 * t);                              // eased: flatter at the ends, steeper across the middle
        pts.push(V(Math.sin(a) * r, y0 + (y1 - y0) * (0.35 * t + 0.65 * e) + wave * Math.sin(t * Math.PI * 2), Math.cos(a) * r));
    }
    return new THREE.CatmullRomCurve3(pts);
}
/** A little curl of tendril at point p, curling out of the jar. */
function tendril(p, side, mat) {
    const g = new THREE.Group(), pts = [];
    for (let i = 0; i <= 30; i++) { const t = i / 30, a = t * Math.PI * 2.4, r = 0.13 * (1 - t * 0.6); pts.push(V(side * (0.05 + r * Math.sin(a)), r * (1 - Math.cos(a)) - 0.02, 0.04 * t)); }
    g.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.022, 8, false), mat));
    g.position.copy(p);
    g.lookAt(p.clone().multiplyScalar(2));            // face out of the jar
    return g;
}
export function vines(k = 1) {
    const s = jarScene();
    const stem = soft('#2fa244', { sheen: 0.5, sheenColor: new THREE.Color('#b8ffa0'), roughness: 0.5 });
    const leafM = soft('#46c24c', { sheen: 0.6, sheenColor: new THREE.Color('#e4ffc0'), roughness: 0.45, side: THREE.DoubleSide });
    // two vines crossing in front, where the tag hangs (y 1.18)
    const A = vineCurve(-1.3, 1.25, 0.5, 1.9, 0.17), B = vineCurve(1.3, -1.25, 0.42, 1.86, -0.15);
    for (const c of [A, B]) s.add(mesh(new THREE.TubeGeometry(c, 96, 0.075, 14, false), stem));
    reseedLeaves();
    const leaves = [[A, [[0.06, 1], [0.2, -1], [0.34, 1], [0.62, -1], [0.76, 1], [0.92, -1]]], [B, [[0.1, -1], [0.26, 1], [0.4, -1], [0.66, 1], [0.8, -1], [0.95, 1]]]];
    for (const [c, list] of leaves) {
        for (const [t, side] of list) {
            const p = c.getPoint(t), tan = c.getTangent(t), out = V(p.x, 0, p.z).normalize();
            // the leaf lies on the glass (face out of the jar), its tip forward along the vine and off to one side
            const along = new THREE.Vector3().crossVectors(out, tan).normalize().multiplyScalar(side * 0.8).addScaledVector(tan, 0.6);
            const y = along.addScaledVector(out, -along.dot(out)).normalize(), z = out.clone().addScaledVector(y, -0.25).normalize();
            const x = new THREE.Vector3().crossVectors(y, z).normalize();
            const l = mesh(LEAF, leafM);
            l.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, new THREE.Vector3().crossVectors(x, y)));
            l.position.copy(p).addScaledVector(out, 0.03);
            l.scale.setScalar(0.62 + leafRnd() * 0.25);
            s.add(l);
        }
    }
    for (const [c, t, side] of [[A, 0.2, 1], [B, 0.82, -1], [A, 0.78, -1]]) s.add(tendril(c.getPoint(t), side, stem));
    const c = shoot(s, jarCam(), JW * k, JH * k);
    return shadowed(c, k, 0.7);
}
let leafSeed = 7;
function reseedLeaves() { leafSeed = 7; }
function leafRnd() { leafSeed = (leafSeed * 16807) % 2147483647; return (leafSeed - 1) / 2147483646; }

// ------------------------------------------------------------------ wooden tag on the vines (64): the count goes on it
export function tag(k = 1) {
    const g = new THREE.Group();
    const prof = [[0, -0.15], [0.84, -0.15], [0.95, -0.11], [1.0, -0.02], [0.98, 0.08], [0.9, 0.14], [0.8, 0.14], [0.74, 0.08], [0.6, 0.06], [0, 0.06]];
    const body = lathe(prof, soft('#8e5a30', { sheen: 0.35, sheenColor: new THREE.Color('#ffcf9a'), roughness: 0.55, clearcoat: 0.3 })); body.rotation.x = Math.PI / 2; g.add(body);
    // the face a little lighter, inside a darker carved ring
    const face = mesh(new THREE.CircleGeometry(0.62, 64), soft('#a56d3c', { sheen: 0.4, sheenColor: new THREE.Color('#ffd7a0'), roughness: 0.6 })); face.position.z = 0.062; g.add(face);
    const ring = mesh(new THREE.TorusGeometry(0.66, 0.04, 10, 64), soft('#5e3414', { sheen: 0 })); ring.position.z = 0.07; g.add(ring);
    g.rotation.set(0.1, -0.12, 0);
    return shot(g, k, { w: 64, h: 64, size: 2.3, cy: 0, tilt: 0.05 });
}

// ------------------------------------------------------------------ count badge on the jars (64 x 46): white, tinted dim by the game
export function badge(k = 1) {
    const g = new THREE.Group();
    const pill = mesh(slab(2.0, 1.32, 0.66, 0.26, 0.14), whitePlastic()); g.add(pill);
    g.rotation.set(0.12, 0, 0);
    return shot(g, k, { w: 64, h: 46, size: 1.58, cy: 0, tilt: 0.05 });
}

// ------------------------------------------------------------------ gear and restart icons (64) for the round buttons
export function gear(k = 1) {
    const sh = new THREE.Shape(), N = 8, R = 1, r = 0.76;
    for (let i = 0; i < N; i++) {
        const a = (i / N) * Math.PI * 2, w = Math.PI / N;
        // a tooth: root, up the flank, across the top, down, to the next root
        const pts = [[r, a - w * 0.55], [R, a - w * 0.32], [R, a + w * 0.32], [r, a + w * 0.55]];
        pts.forEach(([rr, aa], j) => { const x = Math.cos(aa) * rr, y = Math.sin(aa) * rr; i === 0 && j === 0 ? sh.moveTo(x, y) : sh.lineTo(x, y); });
        const a2 = a + w * 2 - w * 0.55;
        sh.absarc(0, 0, r, a + w * 0.55, a2, false);
    }
    const hole = new THREE.Path(); hole.absarc(0, 0, 0.34, 0, Math.PI * 2, true); sh.holes.push(hole);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.1, bevelSize: 0.07, bevelSegments: 6, curveSegments: 12 });
    geo.translate(0, 0, -0.08);
    const g = new THREE.Group(); g.add(mesh(geo, whitePlastic()));
    g.rotation.set(-0.15, 0.2, 0.2);
    return shot(g, k, { w: 64, h: 64, size: 2.45, cy: 0, tilt: 0.05 });
}
export function restart(k = 1) {
    const g = arcArrow(0.78, Math.PI * 0.06, -Math.PI * 1.3, whitePlastic(), 0.17);
    g.rotation.set(-0.15, 0.2, 0);
    const root = new THREE.Group(); root.add(g); root.position.set(-0.04, -0.06, 0);
    return shot(root, k, { w: 64, h: 64, size: 2.5, cy: 0, tilt: 0.05 });
}

// ------------------------------------------------------------------ pad slot to buy (96): the pad socket, faded night blue, dashed edge
export function slotBuy(k = 1) {
    const S = 96, s = stage({ shadows: true, span: 70, key: 2.0, env: 0.4 });
    const rim = mesh(slab(90, 90, 22, 6, 6, { w: 66, h: 66, r: 16 }), soft('#30346a', { sheen: 0.45, sheenColor: new THREE.Color('#8a96e8'), roughness: 0.55, clearcoat: 0.2 }));
    s.add(rim);
    const floor = mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshPhysicalMaterial({ color: '#151838', roughness: 0.9 })); floor.position.z = -6; s.add(floor);
    const c = shoot(s, flat(S, S), S * k, S * k), g = c.getContext('2d');
    g.save(); g.beginPath(); g.roundRect(15 * k, 15 * k, 66 * k, 66 * k, 16 * k); g.clip();
    g.fillStyle = lin(g, 0, 15 * k, 0, 81 * k, [[0, 'rgba(0,0,0,0.5)'], [0.4, 'rgba(0,0,0,0.12)'], [1, 'rgba(160,180,255,0.08)']]); g.fillRect(0, 0, S * k, S * k);
    g.restore();
    // the dashed line: "a place for one more pad"
    g.setLineDash([7 * k, 5 * k]); g.lineCap = 'round'; g.lineWidth = 2.4 * k; g.strokeStyle = 'rgba(255,236,200,0.75)';
    g.beginPath(); g.roundRect(8.5 * k, 8.5 * k, 79 * k, 79 * k, 20 * k); g.stroke();
    return c;
}

// ------------------------------------------------------------------ "Đom Đóm" logo (520 x 160): candy gold letters with depth
// The font is Windows' Segoe UI Black (as the old 2D logo): rebuild the atlas on Windows, or the logo comes out in Arial.
export function logoTitle(k = 1) {
    const W = 520 * k, H = 160 * k, c = cv(W, H), g = c.getContext('2d');
    const text = 'Đom Đóm', font = p => `900 ${p}px "Segoe UI Black", "Segoe UI", Arial, sans-serif`;
    let px = 112 * k; g.font = font(px); px = Math.min(px, px * 452 * k / g.measureText(text).width); g.font = font(px);
    g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    const x = W / 2, y = 112 * k, depth = Math.round(px * 0.09), ol = px * 0.12;
    // letters cut out of a canvas: face, side colours, and the outline round everything
    const layer = (fill, dx, dy, stroke = 0) => {
        const l = cv(W, H), lg = l.getContext('2d');
        lg.font = g.font; lg.textAlign = 'center'; lg.textBaseline = 'alphabetic'; lg.lineJoin = 'round';
        if (stroke) { lg.lineWidth = stroke; lg.strokeStyle = fill; lg.strokeText(text, x + dx, y + dy); }
        lg.fillStyle = fill; lg.fillText(text, x + dx, y + dy);
        return l;
    };
    // warm glow behind
    g.save(); g.filter = `blur(${14 * k}px)`; g.globalAlpha = 0.75; g.drawImage(layer('#ffb22e', 0, depth * 0.6, ol * 1.4), 0, 0); g.restore();
    // dark outline round the letters and their depth
    for (let d = 0; d <= depth; d++) g.drawImage(layer('#3a1a03', 0, d, ol), 0, 0);
    // the sides: deep orange, darker at the bottom
    for (let d = depth; d >= 1; d--) {
        const t = d / depth, l = layer(`rgb(${Math.round(214 - 70 * t)},${Math.round(110 - 50 * t)},${Math.round(10 - 6 * t)})`, 0, d);
        g.drawImage(l, 0, 0);
    }
    // the face: gold, light at the top
    const face = layer('#000', 0, 0), fg = face.getContext('2d');
    fg.globalCompositeOperation = 'source-in';
    fg.fillStyle = lin(fg, 0, y - px * 0.78, 0, y + px * 0.05, [[0, '#fff8d2'], [0.4, '#ffd84e'], [0.75, '#ffb21c'], [1, '#f08a00']]);
    fg.fillRect(0, 0, W, H);
    // bevel: a light edge on the top left, a shade on the bottom right (the face minus itself moved)
    const edge = (dx, dy, col) => {
        const e = layer(col, 0, 0), eg = e.getContext('2d');
        eg.globalCompositeOperation = 'destination-out'; eg.drawImage(layer('#000', dx, dy), 0, 0);
        eg.globalCompositeOperation = 'source-over';
        return e;
    };
    fg.globalCompositeOperation = 'source-atop';
    fg.filter = `blur(${1.2 * k}px)`;
    fg.drawImage(edge(2.2 * k, 3 * k, 'rgba(255,255,240,0.9)'), 0, 0);
    fg.drawImage(edge(-2.2 * k, -3 * k, 'rgba(170,70,0,0.55)'), 0, 0);
    fg.filter = 'none';
    // candy gloss across the upper half
    fg.fillStyle = lin(fg, 0, y - px * 0.72, 0, y - px * 0.3, [[0, 'rgba(255,255,255,0.55)'], [1, 'rgba(255,255,255,0)']]);
    fg.beginPath(); fg.ellipse(x, y - px * 0.62, W * 0.48, px * 0.3, 0, 0, Math.PI * 2); fg.fill();
    g.drawImage(face, 0, 0);
    return c;
}

// ------------------------------------------------------------------ the list
export const LAST = {
    vines: [150, 180, null, vines],
    tag: [64, 64, null, tag],
    badge: [64, 46, null, badge],
    gear: [64, 64, null, gear],
    restart: [64, 64, null, restart],
    slot_buy: [96, 96, null, slotBuy],
    logo_title: [520, 160, null, logoTitle],
};
