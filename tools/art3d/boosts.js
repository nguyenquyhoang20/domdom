// Đom Đóm – the 8 icons of the help bag ("Túi trợ giúp"): boost_<id>, 96 x 96 at scale 1, see-through around.
// They must read at 46-54 px on dark buttons: one bold object each, bright colours, a dark soft outline.
import { THREE, TAU, cv, stage, front, shoot, soft, glossy, gold, glowing, glassShader, halo, toPx } from './studio.js';
import { crown } from './firefly.js';
import { wood, slab, corkMat } from './pieces.js';

const S = 96;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
function mesh(geo, mat) { const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; return m; }
const lathe = (pts, mat, seg = 64) => mesh(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(Math.max(0.001, r), y)), seg), mat);

/** Dark soft edge around the picture so it stands out on any button. */
export function outlined(c, k) {
    const o = cv(c.width, c.height), g = o.getContext('2d');
    g.filter = `drop-shadow(0 ${1.2 * k}px ${1.6 * k}px rgba(12,6,34,0.9))`;
    g.drawImage(c, 0, 0);
    return o;
}
/**
 * Renders root, framing a box `size` units tall around (0, cy). glows: [point, radius px at scale 1, colour 'rgba(..,A)',
 * alpha] drawn as soft light behind the objects.
 */
export function shot(root, k, { size = 2.6, cy = 0, tilt = 0.2, yaw = 0, glows = [], env = 0.7, w = S, h = S, outline = true } = {}) {
    const s = stage({ span: 3, env });
    s.add(root);
    const cam = front(w, h, size, cy, { fov: 24, tilt, yaw });
    const c = shoot(s, cam, w * k, h * k), g = c.getContext('2d');
    const u = k * w / S;                                   // glow radii are given for a 96 px picture
    for (const [v, r, col, a] of glows) {
        const [x, y] = toPx(cam, w * k, h * k, v);
        halo(g, x, y, r * u, col, a, 'destination-over');
        halo(g, x, y, r * u * 0.45, 'rgba(255,250,210,A)', a * 0.5);
    }
    return outline ? outlined(c, k) : c;
}

/** A little glowing firefly: bright lantern ball with two clear wings. */
function bug(r = 0.22, col = '#ffe866') {
    const g = new THREE.Group();
    g.add(mesh(new THREE.SphereGeometry(r, 32, 24), glowing(col, 1.4)));
    const head = mesh(new THREE.SphereGeometry(r * 0.62, 24, 16), soft('#4a2fa0', { sheen: 0.2 })); head.position.set(0, r * 0.95, r * 0.1); g.add(head);
    const wm = new THREE.MeshPhysicalMaterial({ color: '#eaf4ff', transparent: true, opacity: 0.7, roughness: 0.2, side: THREE.DoubleSide, emissive: '#bcd6ff', emissiveIntensity: 0.25 });
    for (const s of [-1, 1]) {
        const w = mesh(new THREE.CircleGeometry(r * 0.75, 24), wm); w.scale.set(0.6, 1, 1);
        w.position.set(s * r * 0.75, r * 1.05, -r * 0.2); w.rotation.set(0, s * 0.5, -s * 0.9); g.add(w);
    }
    return g;
}

/** A small glass jar with coloured beads and a cork (the jars of the cabinet). Base at y = 0, about 1.9 tall. */
function jar(col = '#3fb6ff', beads = true) {
    const g = new THREE.Group();
    const prof = [[0, 0.03], [0.62, 0.03], [0.74, 0.1], [0.78, 0.26], [0.78, 1.02], [0.72, 1.24], [0.56, 1.38], [0.45, 1.44], [0.44, 1.56]];
    if (beads) {
        const m = glossy(col, { roughness: 0.35, emissive: col, emissiveIntensity: 0.25 });
        for (const [x, y, z] of [[-0.36, 0.28, 0.3], [0.08, 0.28, 0.42], [0.42, 0.28, 0.2], [-0.12, 0.28, -0.3], [-0.22, 0.68, 0.22], [0.26, 0.7, 0.25], [0.02, 1.06, 0.12]]) {
            const b = mesh(new THREE.SphereGeometry(0.25, 32, 24), m); b.position.set(x, y, z); g.add(b);
        }
    }
    const glass = mesh(new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 64), glassShader({ edge: 0.95, base: 0.08 }));
    glass.renderOrder = 2; g.add(glass);
    g.add(lathe([[0, 1.36], [0.38, 1.36], [0.42, 1.42], [0.48, 1.7], [0.46, 1.78], [0.38, 1.82], [0, 1.82]], corkMat()));
    return g;
}

/** A thick round arrow along an arc (radius r, from angle a0 to a1, in the XY plane), with a cone head at a1. */
export function arcArrow(r, a0, a1, mat, thick = 0.13) {
    const g = new THREE.Group(), pts = [];
    for (let i = 0; i <= 40; i++) { const a = a0 + (a1 - a0) * i / 40; pts.push(V(Math.cos(a) * r, Math.sin(a) * r, 0)); }
    const curve = new THREE.CatmullRomCurve3(pts);
    g.add(mesh(new THREE.TubeGeometry(curve, 64, thick, 16, false), mat));
    const end = pts[pts.length - 1], dir = new THREE.Vector3(-Math.sin(a1), Math.cos(a1), 0).multiplyScalar(Math.sign(a1 - a0));
    const head = mesh(new THREE.ConeGeometry(thick * 2.4, thick * 4, 24), mat);
    head.position.copy(end).addScaledVector(dir, thick * 1.4);
    head.quaternion.setFromUnitVectors(V(0, 1, 0), dir);
    g.add(head);
    const cap = mesh(new THREE.SphereGeometry(thick, 16, 12), mat); cap.position.copy(pts[0]); g.add(cap);
    return g;
}

// ------------------------------------------------------------------ the 8 icons
/** Help bag: a round cloth pouch tied with gold cord, glowing fireflies peeking out of its mouth. */
export function boostBag(k = 1) {
    const g = new THREE.Group();
    const cloth = soft('#e8693a', { sheen: 0.8, sheenColor: new THREE.Color('#ffc59a'), roughness: 0.6 });
    g.add(lathe([[0, -0.95], [0.5, -0.92], [0.82, -0.7], [0.95, -0.35], [0.92, 0.05], [0.72, 0.38], [0.42, 0.55], [0.34, 0.6], [0.4, 0.72], [0.62, 0.86], [0.66, 0.92], [0.5, 0.86], [0.3, 0.74]], cloth));
    // patch with a star on the front
    const st = new THREE.Shape();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 0.13 : 0.3; const x = Math.cos(a) * r, y = -Math.sin(a) * r; i ? st.lineTo(x, y) : st.moveTo(x, y); }
    const star = mesh(new THREE.ExtrudeGeometry(st, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.03, bevelSegments: 3 }), gold({ color: '#ffcf45' }));
    star.position.set(0, -0.3, 0.9); star.rotation.x = -0.12; g.add(star);
    const cord = mesh(new THREE.TorusGeometry(0.37, 0.06, 12, 48), gold({ color: '#ffd35a', roughness: 0.35 })); cord.rotation.x = Math.PI / 2; cord.position.y = 0.6; g.add(cord);
    const knot = mesh(new THREE.SphereGeometry(0.1, 16, 12), gold({ color: '#ffd35a' })); knot.position.set(0.3, 0.56, 0.24); g.add(knot);
    const fl = [[-0.22, 1.02, 0.05, 0.2], [0.2, 1.14, -0.02, 0.24], [0.02, 0.86, 0.22, 0.17]];
    for (const [x, y, z, r] of fl) { const b = bug(r); b.position.set(x, y, z); g.add(b); }
    return shot(g, k, { size: 3.25, cy: 0.26, glows: [[V(0, 1.0, 0), 26, 'rgba(255,220,90,A)', 0.7]] });
}

/** Hint: a warm glowing light bulb on a silver screw base (also the hint button of the HUD: bulb, side 64). */
export function boostHint(k = 1, side = S) {
    const g = new THREE.Group();
    g.add(lathe([[0, -0.2], [0.3, -0.2], [0.34, -0.05], [0.46, 0.25], [0.68, 0.6], [0.78, 0.98], [0.72, 1.32], [0.5, 1.56], [0.24, 1.66], [0, 1.68]], glowing('#ffe25a', 0.9, { clearcoat: 1, clearcoatRoughness: 0.05 })));
    const silver = new THREE.MeshPhysicalMaterial({ color: '#d8dce8', metalness: 1, roughness: 0.28, envMapIntensity: 1.4 });
    for (let i = 0; i < 4; i++) { const t = mesh(new THREE.TorusGeometry(0.33 - i * 0.012, 0.055, 12, 40), silver); t.rotation.x = Math.PI / 2; t.position.y = -0.22 - i * 0.12; g.add(t); }
    g.add(lathe([[0, -0.72], [0.18, -0.72], [0.3, -0.62], [0.32, -0.2], [0, -0.2]], silver));
    g.add(lathe([[0, -0.82], [0.1, -0.8], [0.14, -0.72], [0, -0.72]], soft('#3a2f50')));
    // filament
    const fil = new THREE.CatmullRomCurve3([V(-0.2, 0.55, 0), V(-0.1, 0.8, 0), V(0, 0.65, 0), V(0.1, 0.8, 0), V(0.2, 0.55, 0)]);
    g.add(mesh(new THREE.TubeGeometry(fil, 32, 0.03, 8, false), glowing('#fff7d0', 2)));
    // rays
    const rays = new THREE.Group(), rm = glowing('#fff1a0', 1.2);
    for (let i = 0; i < 7; i++) {
        const a = Math.PI * (0.05 + i * 0.15), r = mesh(new THREE.CapsuleGeometry(0.045, 0.22, 4, 8), rm);
        r.position.set(Math.cos(a) * 1.08, 0.75 + Math.sin(a) * 1.08, 0); r.rotation.z = a - Math.PI / 2; rays.add(r);
    }
    g.add(rays);
    return shot(g, k, { w: side, h: side, size: 3.15, cy: 0.48, tilt: 0.12, glows: [[V(0, 0.8, 0), 42, 'rgba(255,214,80,A)', 0.75]] });
}

/** Extra pad: a wooden pad socket with a big green plus on it. */
export function boostPad(k = 1) {
    const g = new THREE.Group();
    const rim = mesh(slab(1.8, 1.8, 0.44, 0.22, 0.12, { w: 1.2, h: 1.2, r: 0.3 }), wood(1 / 4, { color: '#ffd9b5' }));
    rim.rotation.x = -Math.PI / 2 + 0.05; g.add(rim);
    const floor = mesh(new THREE.BoxGeometry(1.4, 0.05, 1.4), new THREE.MeshPhysicalMaterial({ color: '#3a2228', roughness: 0.9 }));
    floor.position.y = -0.1; g.add(floor);
    const plus = new THREE.Shape(), a = 0.2, b = 0.6;
    plus.moveTo(-a, b); plus.lineTo(a, b); plus.lineTo(a, a); plus.lineTo(b, a); plus.lineTo(b, -a); plus.lineTo(a, -a); plus.lineTo(a, -b);
    plus.lineTo(-a, -b); plus.lineTo(-a, -a); plus.lineTo(-b, -a); plus.lineTo(-b, a); plus.lineTo(-a, a); plus.closePath();
    const p = mesh(new THREE.ExtrudeGeometry(plus, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.1, bevelSize: 0.09, bevelSegments: 6 }), glossy('#4fd45a', { emissive: '#1f8a2a', emissiveIntensity: 0.25 }));
    p.position.set(0.5, 0.72, 0.3); p.rotation.set(-0.2, 0, 0); p.scale.setScalar(0.72); g.add(p);
    return shot(g, k, { size: 2.85, cy: 0.25, tilt: 0.55 });
}

/** Reveal: a glowing paper lantern shining on a dark jar with a big question mark. */
export function boostReveal(k = 1) {
    const g = new THREE.Group();
    const j = new THREE.Group();
    j.add(lathe([[0, 0.03], [0.62, 0.03], [0.74, 0.1], [0.78, 0.26], [0.78, 1.02], [0.72, 1.24], [0.56, 1.38], [0.45, 1.44], [0.44, 1.56]], soft('#2c2350', { sheen: 0.4 })));
    const glass = mesh(new THREE.LatheGeometry([[0, 0.03], [0.64, 0.03], [0.76, 0.1], [0.8, 0.26], [0.8, 1.02], [0.74, 1.24], [0.58, 1.38], [0.47, 1.44], [0.46, 1.56]].map(([r, y]) => new THREE.Vector2(r, y)), 64), glassShader({ edge: 1, base: 0.1 }));
    glass.renderOrder = 2; j.add(glass);
    j.add(lathe([[0, 1.36], [0.38, 1.36], [0.42, 1.42], [0.48, 1.7], [0.46, 1.78], [0.38, 1.82], [0, 1.82]], corkMat()));
    // question mark painted bright on the front
    const q = cv(256, 256), qg = q.getContext('2d');
    qg.font = 'bold 210px Arial Rounded MT Bold, Arial, sans-serif'; qg.textAlign = 'center'; qg.textBaseline = 'middle';
    qg.lineWidth = 22; qg.strokeStyle = '#7a3c00'; qg.strokeText('?', 128, 140); qg.fillStyle = '#ffd84a'; qg.fillText('?', 128, 140);
    const qt = new THREE.CanvasTexture(q); qt.colorSpace = THREE.SRGBColorSpace;
    const qm = mesh(new THREE.PlaneGeometry(1.05, 1.05), new THREE.MeshBasicMaterial({ map: qt, transparent: true, toneMapped: false }));
    qm.position.set(0, 0.66, 0.84); qm.renderOrder = 3; j.add(qm);
    j.position.set(0.28, -0.95, 0); g.add(j);
    // paper lantern, hanging top left, tilted towards the jar
    const L = new THREE.Group();
    L.add(lathe([[0, -0.42], [0.22, -0.4], [0.36, -0.25], [0.4, 0], [0.36, 0.25], [0.22, 0.4], [0, 0.42]], glowing('#ff9a3a', 1.1, { roughness: 0.6, clearcoat: 0 })));
    for (const y of [-0.42, 0.42]) { const cap = mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.1, 24), soft('#5a2a1a', { sheen: 0 })); cap.position.y = y; L.add(cap); }
    for (const y of [-0.2, 0, 0.2]) { const rib = mesh(new THREE.TorusGeometry(Math.sqrt(Math.max(0, 0.4 * 0.4 - y * y * 0.6)), 0.018, 8, 40), soft('#b8451e', { sheen: 0 })); rib.rotation.x = Math.PI / 2; rib.position.y = y; L.add(rib); }
    const handle = mesh(new THREE.TorusGeometry(0.16, 0.03, 8, 24, Math.PI), soft('#5a2a1a', { sheen: 0 })); handle.position.y = 0.47; L.add(handle);
    L.position.set(-0.58, 0.55, 0.2); L.rotation.z = -0.35; g.add(L);
    const c = shot(g, k, { size: 3.15, cy: -0.08, tilt: 0.12, glows: [[V(-0.58, 0.55, 0.2), 26, 'rgba(255,170,70,A)', 0.8]] });
    // beam of light from the lantern onto the jar (drawn behind)
    const cg = c.getContext('2d');
    cg.save(); cg.globalCompositeOperation = 'destination-over';
    const grd = cg.createLinearGradient(28 * k, 34 * k, 62 * k, 66 * k);
    grd.addColorStop(0, 'rgba(255,214,120,0.55)'); grd.addColorStop(1, 'rgba(255,214,120,0)');
    cg.fillStyle = grd; cg.beginPath(); cg.moveTo(26 * k, 30 * k); cg.lineTo(86 * k, 46 * k); cg.lineTo(56 * k, 90 * k); cg.closePath(); cg.fill();
    cg.restore();
    return c;
}

/** Cut the vines: open scissors (silver blades, red handles) snipping a green vine with leaves. */
export function boostVines(k = 1) {
    const g = new THREE.Group();
    // vine across, with leaves
    const vineCurve = new THREE.CatmullRomCurve3([V(-1.25, -0.55, -0.1), V(-0.6, -0.2, 0.05), V(0, -0.38, 0.1), V(0.6, -0.12, 0.05), V(1.25, -0.4, -0.1)]);
    const green = soft('#3cbf4e', { sheen: 0.5, sheenColor: new THREE.Color('#c8ffb0') });
    g.add(mesh(new THREE.TubeGeometry(vineCurve, 64, 0.09, 12, false), green));
    const leaf = new THREE.Shape(); leaf.moveTo(0, 0); leaf.bezierCurveTo(0.22, 0.1, 0.24, 0.42, 0, 0.6); leaf.bezierCurveTo(-0.24, 0.42, -0.22, 0.1, 0, 0);
    const lg = new THREE.ExtrudeGeometry(leaf, { depth: 0.02, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 3 });
    const lm = soft('#5ad65a', { sheen: 0.5, sheenColor: new THREE.Color('#e0ffc8') });
    for (const [t, rot, s] of [[0.12, 0.9, 1], [0.38, -0.5, 0.9], [0.62, 2.6, 0.85], [0.86, -2.2, 1]]) {
        const p = vineCurve.getPoint(t), l = mesh(lg, lm); l.position.copy(p); l.rotation.set(0.3, 0, rot); l.scale.setScalar(s); g.add(l);
    }
    // scissors: two blades crossing at the pivot, ring handles below
    const steel = new THREE.MeshPhysicalMaterial({ color: '#e8ecf6', metalness: 1, roughness: 0.18, envMapIntensity: 1.6 });
    const red = glossy('#ff4d5e');
    const blade = new THREE.Shape(); blade.moveTo(-0.09, 0); blade.lineTo(0.11, 0); blade.quadraticCurveTo(0.12, 0.8, 0.0, 1.25); blade.quadraticCurveTo(-0.1, 0.7, -0.09, 0);
    const bg = new THREE.ExtrudeGeometry(blade, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.025, bevelSegments: 3 });
    const sc = new THREE.Group();
    for (const s of [-1, 1]) {
        const arm = new THREE.Group();
        const b = mesh(bg, steel); b.position.z = s * 0.04; arm.add(b);
        const shank = mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.5, 16), red); shank.position.set(0, -0.25, s * 0.04); arm.add(shank);
        const ring = mesh(new THREE.TorusGeometry(0.22, 0.075, 16, 40), red); ring.position.set(0, -0.68, s * 0.04); ring.scale.set(1, 1.25, 1); arm.add(ring);
        arm.rotation.z = s * 0.36;
        sc.add(arm);
    }
    const pin = mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.2, 16), gold()); pin.rotation.x = Math.PI / 2; sc.add(pin);
    sc.position.set(0, 0.02, 0.25); sc.rotation.z = -0.25; sc.scale.setScalar(0.9); g.add(sc);
    return shot(g, k, { size: 3.05, cy: 0.05, tilt: 0.1 });
}

/** Shuffle the cabinet: two orange arrows chasing each other round a jar. */
export function boostShuffle(k = 1) {
    const g = new THREE.Group();
    const j = jar('#ff5fa2'); j.position.set(0, -0.9, 0); j.scale.setScalar(0.78); g.add(j);
    const m = glossy('#ffb02e', { emissive: '#ff8a00', emissiveIntensity: 0.25 });
    const a1 = arcArrow(1.05, Math.PI * 0.62, Math.PI * 1.32, m), a2 = arcArrow(1.05, -Math.PI * 0.38, Math.PI * 0.32, m);
    for (const a of [a1, a2]) { a.position.z = 0.25; a.rotation.x = 0.25; g.add(a); }
    return shot(g, k, { size: 3.1, cy: -0.06, tilt: 0.1 });
}

/** Send a jar back to the cabinet: a jar with a green arrow curling back behind it. */
export function boostReturn(k = 1) {
    const g = new THREE.Group();
    const j = jar('#3fb6ff'); j.position.set(0.32, -0.92, 0); j.scale.setScalar(0.82); g.add(j);
    const m = glossy('#36d17a', { emissive: '#109a48', emissiveIntensity: 0.25 });
    const a = arcArrow(0.6, Math.PI * 0.05, Math.PI * 1.15, m, 0.14); a.position.set(-0.36, 0.0, 0.35); a.rotation.set(0.2, 0, 0.35); g.add(a);
    return shot(g, k, { size: 2.95, cy: -0.12, tilt: 0.1 });
}

/** Charge the crown: the gold crown with a glowing lightning bolt and sparks. */
export function boostKing(k = 1) {
    const g = new THREE.Group();
    const c = crown(); c.position.set(-0.08, -0.5, 0); c.rotation.set(0.28, 0, 0); c.scale.setScalar(1.15); g.add(c);
    const bolt = new THREE.Shape();
    bolt.moveTo(0.08, 0.62); bolt.lineTo(-0.26, 0.02); bolt.lineTo(-0.02, 0.02); bolt.lineTo(-0.14, -0.6); bolt.lineTo(0.26, 0.12); bolt.lineTo(0.02, 0.12); bolt.lineTo(0.2, 0.62); bolt.closePath();
    const bm = mesh(new THREE.ExtrudeGeometry(bolt, { depth: 0.08, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.05, bevelSegments: 4 }), glowing('#fff04a', 1.1, { clearcoat: 1 }));
    bm.position.set(0.5, 0.36, 0.55); bm.rotation.z = -0.2; bm.scale.setScalar(0.85); g.add(bm);
    const sp = glowing('#fff6b0', 1.6);
    for (const [x, y, r] of [[-0.85, 0.55, 0.07], [-0.55, 0.95, 0.05], [0.95, -0.2, 0.06]]) { const s = mesh(new THREE.OctahedronGeometry(r * 1.6, 0), sp); s.position.set(x, y, 0.3); s.scale.set(0.6, 1.4, 0.6); g.add(s); }
    return shot(g, k, { size: 2.95, cy: 0.02, tilt: 0.12, glows: [[V(0.5, 0.36, 0.55), 26, 'rgba(255,230,80,A)', 0.7]] });
}

const LABELS = { boost_bag: 'Trợ giúp', boost_hint: 'Gợi ý', boost_pad: 'Thêm bệ', boost_reveal: 'Soi lọ', boost_vines: 'Gỡ dây leo', boost_shuffle: 'Xáo tủ', boost_return: 'Trả lọ', boost_king: 'Nạp vương miện' };
export const BOOSTS = {
    boost_bag: boostBag, boost_hint: boostHint, boost_pad: boostPad, boost_reveal: boostReveal,
    boost_vines: boostVines, boost_shuffle: boostShuffle, boost_return: boostReturn, boost_king: boostKing,
};

/** Sheet to look at them: each icon big, then at 54 px on a card and 46 px on a round dark button. */
export function boostSheet(k = 2) {
    const names = Object.keys(BOOSTS), W = 8 * 230 + 20, H = 372, c = cv(W, H), g = c.getContext('2d');
    g.fillStyle = '#121838'; g.fillRect(0, 0, W, H);
    names.forEach((n, i) => {
        const img = BOOSTS[n](k), x = 20 + i * 230;
        g.drawImage(img, x, 10, 192, 192);
        g.fillStyle = '#2a2350'; g.beginPath(); g.roundRect(x + 10, 220, 90, 90, 18); g.fill();
        g.drawImage(img, x + 28, 238, 54, 54);
        g.fillStyle = '#1d2a6a'; g.beginPath(); g.arc(x + 160, 265, 46, 0, TAU); g.fill();
        g.drawImage(img, x + 137, 242, 46, 46);
        g.fillStyle = '#ccd'; g.font = '13px sans-serif'; g.fillText(n, x + 10, 336); g.fillText(LABELS[n] || '', x + 10, 356);
    });
    return c;
}
