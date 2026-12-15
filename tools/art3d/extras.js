// Đom Đóm – the small pictures redrawn in 3D after the first set: the covered jar (jar_hidden), the hint bulb, the
// popup card, the stars of a level (star, star_off), the daily gift, the lock of the map and the pointing hand of the
// tutorial. Same names, sizes and 9-slice as the old 2D ones, so the game code does not change.
import { THREE, TAU, cv, stage, flat, front, shoot, soft, glossy, gold, glassShader, shineShader, lin, rad, disc, groundShadow, tex, rnd, reseed } from './studio.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { slab, corkMat, jarProfile, jarCam, jarScene, JW, JH } from './pieces.js';
import { boostHint, shot } from './boosts.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
function mesh(geo, mat) { const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; return m; }
const lathe = (pts, mat, seg = 72, phiStart = 0) => mesh(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(Math.max(0.001, r), y)), seg, phiStart), mat);

// ------------------------------------------------------------------ covered jar (150 x 180, same framing as the jars)
/** Burlap with a big cream question mark on the front (u = 0.5 faces the camera). */
function burlap(yMin, yMax) {
    const W = 1024, H = 512, c = cv(W, H), g = c.getContext('2d'); reseed(19);
    g.fillStyle = '#946436'; g.fillRect(0, 0, W, H);
    for (let y = 0; y < H; y += 5) { g.fillStyle = `rgba(60,32,10,${0.16 + rnd() * 0.14})`; g.fillRect(0, y, W, 2); }
    for (let x = 0; x < W; x += 5) { g.fillStyle = `rgba(255,214,150,${0.08 + rnd() * 0.1})`; g.fillRect(x, 0, 2, H); }
    for (let i = 0; i < 1600; i++) { g.fillStyle = rnd() < 0.5 ? 'rgba(80,44,16,0.25)' : 'rgba(255,226,170,0.2)'; g.fillRect(rnd() * W, rnd() * H, 2 + rnd() * 4, 1 + rnd() * 2); }
    // the question mark: the surface is 6.9 units round and (yMax - yMin) tall, so squeeze it sideways to stay round
    const vy = v => (1 - (v - yMin) / (yMax - yMin)) * H, sx = (H / (yMax - yMin)) / (W / 6.9);
    g.save(); g.translate(W / 2, vy(0.98)); g.scale(1 / sx * 0.95, 1);
    g.font = `bold ${H * 0.5}px "Arial Rounded MT Bold", Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineJoin = 'round'; g.lineWidth = H * 0.05; g.strokeStyle = '#5a3412'; g.strokeText('?', 0, 0);
    g.fillStyle = '#fff3d6'; g.fillText('?', 0, 0);
    g.restore();
    // stitched hem
    g.strokeStyle = 'rgba(255,240,210,0.75)'; g.setLineDash([10, 8]); g.lineWidth = 3;
    g.beginPath(); g.moveTo(0, vy(0.5)); g.lineTo(W, vy(0.5)); g.stroke();
    return tex(c, true);
}
export function jarHidden(k = 1) {
    const s = jarScene();
    // the jar under the cloth: dark glass, its fireflies hidden
    s.add(mesh(new THREE.LatheGeometry(jarProfile(0.07), 64), soft('#1c1d4a', { sheen: 0.3 })));
    s.add(mesh(new THREE.LatheGeometry(jarProfile(0), 72), glassShader({ edge: 0.85, base: 0.06 })));
    // the cloth: over the cork, tied at the neck, hanging down to a scalloped hem
    const prof = [[0, 2.36], [0.3, 2.35], [0.56, 2.3], [0.7, 2.16], [0.72, 1.98], [0.69, 1.8], [0.72, 1.7], [0.92, 1.56], [1.07, 1.3], [1.12, 0.98], [1.14, 0.66], [1.16, 0.42]];
    const geo = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(Math.max(0.001, r), y)), 96, -Math.PI);
    const pos = geo.attributes.position, uv = geo.attributes.uv, yMin = 0.26, yMax = 2.36;
    for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i), z = pos.getZ(i), y = pos.getY(i), a = Math.atan2(x, z);
        // scallops along the hem and soft folds lower down
        const low = Math.max(0, (1.3 - y) / 0.9), fold = 1 + 0.04 * Math.sin(a * 9) * low;
        pos.setX(i, x * fold); pos.setZ(i, z * fold);
        if (y < 0.45) pos.setY(i, y - 0.12 * Math.pow(Math.abs(Math.sin(a * 4.5)), 0.7));
        uv.setY(i, (pos.getY(i) - yMin) / (yMax - yMin));
    }
    geo.computeVertexNormals();
    const cloth = mesh(geo, new THREE.MeshPhysicalMaterial({ map: burlap(yMin, yMax), roughness: 0.95, sheen: 0.35, sheenColor: new THREE.Color('#e8b878'), side: THREE.DoubleSide }));
    s.add(cloth);
    // twine and a little bow at the neck
    const tw = soft('#f0d9a0', { sheen: 0 });
    const tie = mesh(new THREE.TorusGeometry(0.71, 0.045, 10, 72), tw); tie.rotation.x = Math.PI / 2; tie.position.y = 1.72; s.add(tie);
    for (const side of [-1, 1]) {
        const loop = mesh(new THREE.TorusGeometry(0.12, 0.035, 8, 24), tw); loop.position.set(side * 0.13, 1.74, 0.72); loop.rotation.set(0, 0, side * 0.5); loop.scale.set(1.2, 0.8, 1); s.add(loop);
        const end = mesh(new THREE.CapsuleGeometry(0.03, 0.18, 4, 8), tw); end.position.set(side * 0.08, 1.6, 0.74); end.rotation.z = side * 0.35; s.add(end);
    }
    const knot = mesh(new THREE.SphereGeometry(0.05, 12, 8), tw); knot.position.set(0, 1.73, 0.74); s.add(knot);
    const c = shoot(s, jarCam(), JW * k, JH * k), g = c.getContext('2d');
    g.save(); g.globalCompositeOperation = 'destination-over';
    groundShadow(g, 75 * k, 171 * k, 70 * k, 11 * k, 0.55);
    g.restore();
    return c;
}

// ------------------------------------------------------------------ popup card (180, 9-slice 62)
/** Night-blue jelly panel with a gold rim: the background of every popup (stretched by its 9-slice). */
export function card(k = 1) {
    const S = 180, s = stage({ shadows: true, span: 120, key: 1.1, fill: 0.5, env: 0.35 });
    s.add(mesh(slab(S - 6, S - 6, 46, 8, 10), glossy('#1a2166', { roughness: 0.4, clearcoat: 0.5, clearcoatRoughness: 0.35 })));
    const rim = mesh(slab(S - 6, S - 6, 46, 3, 4, { w: S - 26, h: S - 26, r: 36 }), gold({ color: '#ffc947', roughness: 0.3 })); rim.position.z = 10; s.add(rim);
    const c = shoot(s, flat(S, S), S * k, S * k), g = c.getContext('2d');
    // inner surface: a little lighter at the top, deeper at the bottom (only vertical, so stretching keeps it)
    g.save(); g.beginPath(); g.roundRect(14 * k, 14 * k, (S - 28) * k, (S - 28) * k, 34 * k); g.clip();
    g.globalCompositeOperation = 'color'; g.fillStyle = '#2a3290'; g.fillRect(0, 0, S * k, S * k);
    g.globalCompositeOperation = 'multiply'; g.fillStyle = '#6a70a8'; g.fillRect(0, 0, S * k, S * k);
    g.globalCompositeOperation = 'source-over';
    g.fillStyle = lin(g, 0, 14 * k, 0, (S - 14) * k, [[0, 'rgba(140,150,255,0.14)'], [0.35, 'rgba(140,150,255,0)'], [1, 'rgba(6,6,30,0.25)']]);
    g.fillRect(0, 0, S * k, S * k);
    g.restore();
    return c;
}

// ------------------------------------------------------------------ stars (96)
function starShape(outer = 1, inner = 0.5) {
    const st = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
        const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? inner : outer;
        const x = Math.cos(a) * r, y = Math.sin(a) * r;
        i ? st.lineTo(x, y) : st.moveTo(x, y);
    }
    st.closePath();
    return st;
}
function puffyStar(mat, rimMat) {
    const t = new THREE.Group();
    const g = new THREE.ExtrudeGeometry(starShape(0.8, 0.41), { depth: 0.06, bevelEnabled: true, bevelThickness: 0.26, bevelSize: 0.12, bevelSegments: 12, curveSegments: 4 });
    g.translate(0, 0, -0.03);
    t.add(mesh(g, mat));
    const r = new THREE.ExtrudeGeometry(starShape(1.05, 0.53), { depth: 0.1, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.05, bevelSegments: 6, curveSegments: 4 });
    r.translate(0, 0, -0.26);
    t.add(mesh(r, rimMat));
    t.rotation.set(-0.1, 0.16, 0);
    return t;
}
/** Earned star: candy gold (also tinted light colours by the game for sparkles). */
export function star(k = 1) {
    const s = new THREE.Group();
    s.add(puffyStar(glossy('#ffcc1a', { roughness: 0.3, clearcoat: 0.6, emissive: '#ffa000', emissiveIntensity: 0.12 }), glossy('#d06a00', { roughness: 0.4, clearcoat: 0.3 })));
    return shot(s, k, { size: 2.3, cy: 0.02, tilt: 0.04, env: 0.35 });
}
/** Star not earned: the same star, deep night blue. */
export function starOff(k = 1) {
    const s = new THREE.Group();
    s.add(puffyStar(soft('#222a6c', { sheen: 0.4, sheenColor: new THREE.Color('#6c78e0'), roughness: 0.5 }), soft('#11153f', { sheen: 0 })));
    return shot(s, k, { size: 2.3, cy: 0.02, tilt: 0.04, env: 0.5 });
}

// ------------------------------------------------------------------ gift (96)
export function gift(k = 1) {
    const g = new THREE.Group();
    const red = glossy('#ff4b62', { roughness: 0.3 }), rib = glossy('#ffd24a', { roughness: 0.25, emissive: '#ff9d00', emissiveIntensity: 0.12 });
    const box = mesh(new RoundedBoxGeometry(1.3, 1.0, 1.3, 4, 0.1), red); box.position.y = -0.35; g.add(box);
    const lid = mesh(new RoundedBoxGeometry(1.46, 0.32, 1.46, 4, 0.1), red); lid.position.y = 0.28; g.add(lid);
    // ribbons across the front and the side, on box and lid
    for (const [w, d] of [[0.26, 1.33], [1.33, 0.26]]) { const b = mesh(new THREE.BoxGeometry(w, 1.0, d), rib); b.position.y = -0.35; g.add(b); }
    for (const [w, d] of [[0.28, 1.49], [1.49, 0.28]]) { const b = mesh(new THREE.BoxGeometry(w, 0.34, d), rib); b.position.y = 0.28; g.add(b); }
    // bow: two loops and a knot
    for (const side of [-1, 1]) {
        const loop = mesh(new THREE.TorusGeometry(0.28, 0.09, 16, 40), rib);
        loop.position.set(side * 0.3, 0.68, 0); loop.rotation.set(0, side * 0.35, side * 0.5); loop.scale.set(1.15, 0.85, 1.3); g.add(loop);
    }
    const knot = mesh(new THREE.SphereGeometry(0.15, 20, 14), rib); knot.position.y = 0.56; g.add(knot);
    g.rotation.y = 0.6;
    return shot(g, k, { size: 2.55, cy: 0.12, tilt: 0.42 });
}

// ------------------------------------------------------------------ lock (64)
export function lock(k = 1) {
    const g = new THREE.Group();
    const body = mesh(new RoundedBoxGeometry(1.35, 1.05, 0.55, 5, 0.18), gold({ color: '#ffc23d', roughness: 0.28 })); body.position.y = -0.38; g.add(body);
    const steel = new THREE.MeshPhysicalMaterial({ color: '#dfe4f0', metalness: 1, roughness: 0.25, envMapIntensity: 1.5 });
    const arc = mesh(new THREE.TorusGeometry(0.42, 0.14, 16, 48, Math.PI), steel); arc.position.y = 0.32; g.add(arc);
    for (const x of [-0.42, 0.42]) { const leg = mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.3, 20), steel); leg.position.set(x, 0.17, 0); g.add(leg); }
    const dark = soft('#3a2208', { sheen: 0 });
    const hole = mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.06, 24), dark); hole.rotation.x = Math.PI / 2; hole.position.set(0, -0.3, 0.28); g.add(hole);
    const slit = mesh(new THREE.BoxGeometry(0.1, 0.26, 0.06), dark); slit.position.set(0, -0.46, 0.28); g.add(slit);
    g.rotation.y = -0.3;
    return shot(g, k, { w: 64, h: 64, size: 2.05, cy: -0.1, tilt: 0.15 });
}

// ------------------------------------------------------------------ pointing hand (100 x 128): fingertip at the top
export function hand(k = 1) {
    const g = new THREE.Group();
    const skin = soft('#ffffff', { sheen: 0.5, sheenColor: new THREE.Color('#d6dcff'), roughness: 0.45, clearcoat: 0.25 });
    const palm = mesh(new RoundedBoxGeometry(1.12, 1.0, 0.66, 6, 0.3), skin); palm.position.set(0.14, 0, 0); g.add(palm);
    // index finger pointing up
    const idx = mesh(new THREE.CapsuleGeometry(0.235, 0.74, 10, 24), skin); idx.position.set(-0.16, 0.84, 0.04); g.add(idx);
    // the other three fingers curled over: knuckles along the top front of the palm
    for (const [x, r] of [[0.16, 0.2], [0.43, 0.19], [0.68, 0.17]]) {
        const f = mesh(new THREE.CapsuleGeometry(r, 0.18, 8, 16), skin); f.position.set(x, 0.38, 0.26); f.rotation.x = Math.PI / 2 - 0.35; g.add(f);
    }
    // thumb along the left side, tip up and out
    const th = mesh(new THREE.CapsuleGeometry(0.2, 0.36, 8, 16), skin); th.position.set(-0.5, 0.0, 0.2); th.rotation.set(0.3, 0, 0.6); g.add(th);
    // seams on the back of the glove
    const seam = soft('#c7cdf0', { sheen: 0 });
    for (const x of [0.14, 0.42]) { const l = mesh(new THREE.CapsuleGeometry(0.02, 0.34, 4, 8), seam); l.position.set(x, -0.1, 0.34); g.add(l); }
    // cuff
    const cuff = mesh(new THREE.CylinderGeometry(0.62, 0.58, 0.36, 40), soft('#eef0ff', { sheen: 0.3 })); cuff.position.set(0.14, -0.62, 0); cuff.scale.z = 0.66; g.add(cuff);
    const band = mesh(new THREE.TorusGeometry(0.625, 0.06, 10, 48), soft('#8fa4ff', { sheen: 0.2 })); band.rotation.x = Math.PI / 2; band.scale.y = 0.66; band.position.set(0.14, -0.5, 0); g.add(band);
    g.rotation.set(0.05, 0.18, 0);
    g.position.x = 0.05;
    return shot(g, k, { w: 100, h: 128, size: 2.72, cy: 0.4, tilt: 0.06 });
}

// ------------------------------------------------------------------ the list
export const EXTRAS = {
    jar_hidden: [150, 180, null, jarHidden],
    bulb: [64, 64, null, k => boostHint(k, 64)],
    card: [180, 180, [62, 62, 62, 62], card],
    star: [96, 96, null, star],
    star_off: [96, 96, null, starOff],
    gift: [96, 96, null, gift],
    lock: [64, 64, null, lock],
    hand: [100, 128, null, hand],
};
