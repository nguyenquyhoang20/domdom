// Đom Đóm – the mascot: a small firefly with a big round head, huge glossy eyes, an orange collar (the firefly's
// shield), dark wing cases, see-through wings and a glowing lantern belly. Built from soft shapes, see studio.js.
// The King (Đom Đóm Chúa) is the same firefly with a gold crown; its lantern is drawn white so the game tints it.
import { THREE, TAU, cv, soft, glossy, gold, glowing } from './studio.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const Z = V(0, 0, 1);

export const LOOKS = {
    violet:   { skin: '#5530b4', collar: '#ff8a3a', shell: '#2a1f5e', edge: '#ffcf5a', lantern: '#ffec6a', iris: '#8a4b16' },
    blue:     { skin: '#2350c8', collar: '#ff8a3a', shell: '#1d2a66', edge: '#ffcf5a', lantern: '#ffec6a', iris: '#8a4b16' },
    charcoal: { skin: '#2e2a3a', collar: '#ff7a3a', shell: '#25202e', edge: '#ffcf5a', lantern: '#f4ff6e', iris: '#4a7fd0' },
};

// head: an ellipsoid (radii below) centred at HEAD
const HEAD = V(0, 0.62, 0), HR = V(1.08, 0.97, 0.98);

/** Point on the head surface towards (u, v) (front-projected, -1..1 of the radii), lifted along the normal. */
function onHead(u, v, lift = 0) {
    const z = Math.sqrt(Math.max(0, 1 - u * u - v * v));
    const p = V(u * HR.x, v * HR.y, z * HR.z);
    const n = V(p.x / (HR.x * HR.x), p.y / (HR.y * HR.y), p.z / (HR.z * HR.z)).normalize();
    return { p: p.add(HEAD).addScaledVector(n, lift), n };
}
function face(mesh, n) { mesh.quaternion.setFromUnitVectors(Z, n); return mesh; }

/** Sphere whose UVs are a front projection (x, y), so a flat picture lies on its front without stretching. */
function planarSphere(rx, ry, rz, seg = 48) {
    const g = new THREE.SphereGeometry(1, seg, seg);
    const p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) * 0.5 + 0.5, p.getY(i) * 0.5 + 0.5);
    g.scale(rx, ry, rz);
    return g;
}

function texOf(c) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }

/** The eye picture: white, a big iris (looking dx, dy), pupil, two catch-lights; a soft lid shadow at the top. */
function eyeTexture(iris, dx = 0, dy = -0.04) {
    const S = 512, c = cv(S, S), g = c.getContext('2d'), m = S / 2;
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, S, S);
    const cx = m + dx * S, cy = m - dy * S, rx = S * 0.36, ry = S * 0.38;
    let gr = g.createRadialGradient(cx, cy, 0, cx, cy, ry);
    const col = new THREE.Color(iris), light = col.clone().lerp(new THREE.Color('#ffe9b0'), 0.55).getStyle(), dark = col.clone().multiplyScalar(0.45).getStyle();
    gr.addColorStop(0, light); gr.addColorStop(0.55, col.getStyle()); gr.addColorStop(0.92, dark); gr.addColorStop(1, '#1a0d05');
    g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, TAU); g.fillStyle = gr; g.fill();
    g.beginPath(); g.ellipse(cx, cy + S * 0.01, rx * 0.52, ry * 0.54, 0, 0, TAU); g.fillStyle = '#0d0604'; g.fill();
    // catch-lights: a big one top left, a small one bottom right
    g.beginPath(); g.ellipse(cx - rx * 0.34, cy - ry * 0.36, rx * 0.3, ry * 0.27, -0.5, 0, TAU); g.fillStyle = '#ffffff'; g.fill();
    g.beginPath(); g.arc(cx + rx * 0.36, cy + ry * 0.32, rx * 0.12, 0, TAU); g.fillStyle = 'rgba(255,255,255,0.9)'; g.fill();
    // lid shadow
    gr = g.createLinearGradient(0, 0, 0, S * 0.35);
    gr.addColorStop(0, 'rgba(40,20,60,0.35)'); gr.addColorStop(1, 'rgba(40,20,60,0)');
    g.fillStyle = gr; g.fillRect(0, 0, S, S * 0.35);
    return texOf(c);
}

/**
 * The head's skin picture (sphere UVs), made from a flat front drawing: the face is drawn with Canvas 2D in
 * front-projected coordinates (x, y in -1..1), then wrapped onto the sphere. Cheeks blush; mouth and brows by mood.
 */
function headTexture(skin, mood) {
    const F = 512, fc = cv(F, F), f = fc.getContext('2d');
    const P = (x, y) => [F / 2 + x * F / 2, F / 2 - y * F / 2];
    const ink = '#2a0f0a';
    // blush
    for (const s of [-1, 1]) {
        const [x, y] = P(s * 0.56, -0.2);
        const gr = f.createRadialGradient(x, y, 0, x, y, F * 0.13);
        gr.addColorStop(0, 'rgba(255,120,150,0.75)'); gr.addColorStop(1, 'rgba(255,120,150,0)');
        f.fillStyle = gr; f.fillRect(0, 0, F, F);
    }
    f.lineCap = 'round'; f.lineJoin = 'round';
    if (mood === 'joy') {
        // closed happy eyes (^ ^) and a big open smile
        f.strokeStyle = ink; f.lineWidth = F * 0.035;
        for (const s of [-1, 1]) { const [x, y] = P(s * 0.37, 0.12); f.beginPath(); f.arc(x, y + F * 0.04, F * 0.085, Math.PI * 1.15, Math.PI * 1.85); f.stroke(); }
        const [mx, my] = P(0, -0.32);
        f.beginPath(); f.moveTo(mx - F * 0.12, my - F * 0.02); f.quadraticCurveTo(mx, my + F * 0.2, mx + F * 0.12, my - F * 0.02); f.closePath();
        f.fillStyle = '#5a1420'; f.fill(); f.strokeStyle = ink; f.lineWidth = F * 0.014; f.stroke();
        f.save(); f.clip(); f.beginPath(); f.ellipse(mx, my + F * 0.11, F * 0.075, F * 0.045, 0, 0, TAU); f.fillStyle = '#ff6f86'; f.fill(); f.restore();
    } else if (mood === 'sad') {
        f.strokeStyle = ink; f.lineWidth = F * 0.022;
        for (const s of [-1, 1]) { const [x, y] = P(s * 0.38, 0.55); f.beginPath(); f.moveTo(x - s * F * 0.07, y - F * 0.02); f.lineTo(x + s * F * 0.06, y + F * 0.025); f.stroke(); }
        const [mx, my] = P(0, -0.36);
        f.lineWidth = F * 0.02; f.beginPath(); f.arc(mx, my + F * 0.05, F * 0.06, Math.PI * 1.2, Math.PI * 1.8); f.stroke();
    } else if (mood === 'wow') {
        const [mx, my] = P(0, -0.34);
        f.beginPath(); f.ellipse(mx, my, F * 0.045, F * 0.06, 0, 0, TAU); f.fillStyle = '#5a1420'; f.fill();
        f.strokeStyle = ink; f.lineWidth = F * 0.012; f.stroke();
    } else {
        // happy: a wide smile with a little lift at the corners
        const [mx, my] = P(0, -0.3);
        f.strokeStyle = ink; f.lineWidth = F * 0.024;
        f.beginPath(); f.moveTo(mx - F * 0.1, my - F * 0.005); f.quadraticCurveTo(mx, my + F * 0.085, mx + F * 0.1, my - F * 0.005); f.stroke();
    }
    // wrap: equirectangular sphere picture, lighter on the face, darker at the back
    const W = 1024, H = 512, c = cv(W, H), g = c.getContext('2d');
    const base = new THREE.Color(skin), lightC = base.clone().lerp(new THREE.Color('#ffd9f0'), 0.08), darkC = base.clone().multiplyScalar(0.62);
    g.fillStyle = base.getStyle(); g.fillRect(0, 0, W, H);
    const img = g.getImageData(0, 0, W, H), fd = f.getImageData(0, 0, F, F).data, d = img.data;
    for (let py = 0; py < H; py++) {
        const th = (py + 0.5) / H * Math.PI, y = Math.cos(th), st = Math.sin(th);
        for (let px = 0; px < W; px++) {
            const ph = (px + 0.5) / W * TAU, x = -Math.cos(ph) * st, z = Math.sin(ph) * st;
            const k = Math.max(0, Math.min(1, z * 0.6 + 0.45 - Math.max(0, y) * 0.15));
            let r = darkC.r + (lightC.r - darkC.r) * k, gg = darkC.g + (lightC.g - darkC.g) * k, b = darkC.b + (lightC.b - darkC.b) * k;
            r = Math.pow(r, 1 / 2.2) * 255; gg = Math.pow(gg, 1 / 2.2) * 255; b = Math.pow(b, 1 / 2.2) * 255;   // linear -> sRGB
            if (z > 0) {
                const fx = Math.min(F - 1, Math.max(0, Math.round(F / 2 + x * F / 2))), fy = Math.min(F - 1, Math.max(0, Math.round(F / 2 - y * F / 2)));
                const j = (fy * F + fx) * 4, a = fd[j + 3] / 255 * Math.min(1, z * 4);
                r = r * (1 - a) + fd[j] * a; gg = gg * (1 - a) + fd[j + 1] * a; b = b * (1 - a) + fd[j + 2] * a;
            }
            const i = (py * W + px) * 4; d[i] = r; d[i + 1] = gg; d[i + 2] = b; d[i + 3] = 255;
        }
    }
    g.putImageData(img, 0, 0);
    return texOf(c);
}

/** Wing case: dark shell, gold rim (sphere-part UVs run 0..1 across the piece). */
function shellTexture(shell, edge) {
    const c = cv(256, 256), g = c.getContext('2d');
    g.fillStyle = shell; g.fillRect(0, 0, 256, 256);
    let gr = g.createLinearGradient(0, 0, 256, 0);
    gr.addColorStop(0, edge); gr.addColorStop(0.1, edge); gr.addColorStop(0.16, 'rgba(0,0,0,0)'); gr.addColorStop(0.84, 'rgba(0,0,0,0)'); gr.addColorStop(0.9, edge); gr.addColorStop(1, edge);
    g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    return texOf(c);
}
function wingTexture() {
    const c = cv(256, 512), g = c.getContext('2d');
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, 256, 512);
    g.strokeStyle = 'rgba(120,140,200,0.55)'; g.lineWidth = 4; g.lineCap = 'round';
    for (const [x0, x1] of [[128, 70], [128, 128], [128, 190], [128, 40], [128, 220]]) {
        g.beginPath(); g.moveTo(x0, 512); g.quadraticCurveTo(x0 + (x1 - x0) * 0.3, 260, x1, 30); g.stroke();
    }
    return texOf(c);
}

function mesh(geo, mat, name) { const m = new THREE.Mesh(geo, mat); m.name = name; m.castShadow = true; m.receiveShadow = true; return m; }

/**
 * Builds the firefly. Options: look (colours), mood ('happy' | 'joy' | 'sad' | 'wow'), crown, lanternWhite (for tinting),
 * look direction of the eyes (eyeX, eyeY), wing angle (flap 0..1) and size (wingScale). Mesh names start with the layer they belong to:
 * 'wing' (see-through wings), 'lantern' (belly), 'crown', 'top' (everything else).
 */
export function firefly(o = {}) {
    const L = { ...LOOKS.violet, ...(LOOKS[o.look] || {}), ...(o.colors || {}) };
    const mood = o.mood || 'happy', root = new THREE.Group();
    const sheen = { sheen: 0.3, sheenColor: new THREE.Color(L.skin).lerp(new THREE.Color('#ffffff'), 0.35) };
    const skin = soft(L.skin, sheen), dark = soft(new THREE.Color(L.skin).multiplyScalar(0.78), sheen);

    // head with painted face
    const head = mesh(new THREE.SphereGeometry(1, 96, 64), soft('#ffffff', { map: headTexture(L.skin, mood), ...sheen }), 'top_head');
    head.scale.copy(HR); head.position.copy(HEAD); root.add(head);
    // eyes: glossy bulges with the eye picture
    if (mood !== 'joy') {
        const et = eyeTexture(L.iris, o.eyeX || 0, o.eyeY === undefined ? -0.03 : o.eyeY);
        for (const s of [-1, 1]) {
            const { p, n } = onHead(s * 0.36, 0.1, -0.05);
            const e = mesh(planarSphere(0.3, 0.36, 0.16), glossy('#ffffff', { map: et, roughness: 0.15, clearcoatRoughness: 0.02 }), 'top_eye');
            e.position.copy(p); face(e, n.clone().lerp(Z, 0.55).normalize()); e.castShadow = false; root.add(e);
        }
    }
    // antennae with glowing tips
    for (const s of [-1, 1]) {
        const pts = [V(s * 0.3, 1.45, 0.05), V(s * 0.48, 1.95, 0.12), V(s * 0.82, 2.3, 0.08), V(s * 1.05, 2.38, 0.02)];
        const curve = new THREE.CatmullRomCurve3(pts);
        root.add(mesh(new THREE.TubeGeometry(curve, 40, 0.05, 12), dark, 'top_antenna'));
        const tip = mesh(new THREE.SphereGeometry(0.13, 32, 24), glowing(L.lantern, 1.1), 'top_tip');
        tip.position.copy(pts[3]); root.add(tip);
    }
    // collar: the firefly's orange shield, round like a scarf under the head
    const cape = [[0.3, 0.05], [0.52, 0.02], [0.78, -0.08], [0.9, -0.2], [0.86, -0.3], [0.7, -0.36], [0.5, -0.38], [0.3, -0.36]]
        .map(([r, y]) => new THREE.Vector2(r, y));
    const collar = mesh(new THREE.LatheGeometry(cape, 72), soft(L.collar, { sheen: 0.3, sheenColor: new THREE.Color('#ffe0b0'), side: THREE.DoubleSide }), 'top_collar');
    collar.position.set(0, -0.26, -0.04); collar.rotation.x = 0.22; collar.scale.set(1, 1, 0.9); root.add(collar);
    // body
    const body = mesh(new THREE.SphereGeometry(0.56, 48, 32), skin, 'top_body');
    body.scale.set(1, 0.9, 0.86); body.position.set(0, -0.66, -0.05); root.add(body);
    // arms and little feet
    for (const s of [-1, 1]) {
        const arm = mesh(new THREE.CapsuleGeometry(0.085, 0.34, 8, 16), dark, 'top_arm');
        arm.position.set(s * 0.6, -0.68, 0.18); arm.rotation.z = s * (o.cheer ? -2.3 : 0.75); arm.rotation.x = 0.2;
        root.add(arm);
        const hand = mesh(new THREE.SphereGeometry(0.13, 24, 16), skin, 'top_hand');
        const reach = o.cheer ? V(s * 0.92, -0.38, 0.2) : V(s * 0.76, -0.94, 0.26);
        hand.position.copy(reach); root.add(hand);
        const foot = mesh(new THREE.CapsuleGeometry(0.08, 0.16, 8, 12), dark, 'top_foot');
        foot.position.set(s * 0.3, -1.12, 0.42); foot.rotation.set(1.2, 0, s * 0.35); if (!o.flier) root.add(foot);
    }
    // wing cases, lifted open behind the body
    const st = shellTexture(L.shell, L.edge);
    for (const s of [-1, 1]) {
        const g = new THREE.SphereGeometry(1, 40, 24, 0, Math.PI, 0, Math.PI);
        const sh = mesh(g, glossy('#ffffff', { map: st, side: THREE.DoubleSide, roughness: 0.3 }), 'top_shell');
        sh.scale.set(0.4, 0.92, 0.2);
        sh.position.set(s * 0.58, -1.05, -0.55); sh.rotation.set(0.15, s * 0.55, s * 0.42);
        if (!o.flier) root.add(sh);
    }
    // see-through wings: a big and a small one each side, a little rainbow sheen
    const wt = wingTexture(), flap = o.flap === undefined ? 0.5 : o.flap;
    const wingMat = new THREE.MeshPhysicalMaterial({
        color: '#eef4ff', map: wt, transparent: true, opacity: 0.55, roughness: 0.15, metalness: 0, emissive: '#7d8fd0', emissiveIntensity: 0.45,
        iridescence: 1, iridescenceIOR: 1.35, side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 1.4,
    });
    const leaf = new THREE.Shape();
    leaf.moveTo(0, 0); leaf.bezierCurveTo(0.55, 0.25, 0.62, 1.25, 0.08, 1.7); leaf.bezierCurveTo(-0.38, 1.3, -0.32, 0.3, 0, 0);
    const leafGeo = new THREE.ShapeGeometry(leaf, 32);
    leafGeo.computeBoundingBox();
    { const uv = leafGeo.attributes.uv, p = leafGeo.attributes.position; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + 0.4) / 1.05, p.getY(i) / 1.7); }
    for (const s of [-1, 1]) {
        for (const [len, up, back] of [[1.0, 0.95 - flap * 0.5, -0.75], [0.7, 0.35 - flap * 0.2, -0.62]]) {
            const w = mesh(leafGeo, wingMat, 'wing'); w.castShadow = false; w.receiveShadow = false;
            const ws = (o.wingScale || 1) * len * 1.15;
            w.scale.set(ws, ws, 1);
            w.position.set(s * 0.35, -0.45, back);
            w.rotation.set(-0.35, s * 0.25, s * -up - (s < 0 ? 0 : 0));
            w.rotation.z = -s * (Math.PI / 2 - up);
            root.add(w);
        }
    }
    // lantern belly
    const prof = [[0, -0.78], [0.3, -0.82], [0.5, -0.96], [0.6, -1.18], [0.61, -1.42], [0.54, -1.68], [0.38, -1.9], [0.16, -2.03], [0, -2.06]]
        .map(([r, y]) => new THREE.Vector2(r, y));
    const lanternMat = o.lanternWhite ? soft('#ffffff', { emissive: '#ffffff', emissiveIntensity: 0.25, sheen: 0, clearcoat: 0.8 })
        : glowing(L.lantern, 0.85, { clearcoat: 0.8 });
    const lantern = mesh(new THREE.LatheGeometry(prof, 64), lanternMat, 'lantern');
    lantern.position.set(0, 0.02, -0.18); lantern.rotation.x = -0.18; root.add(lantern);
    if (o.flier) { lantern.scale.setScalar(1.22); lantern.position.set(0, 0.2, 0.02); lantern.rotation.x = -0.45; }
    for (const y of [-1.12, -1.4, -1.66]) {
        const r = new THREE.TorusGeometry(1, 0.022, 8, 64);
        const ring = mesh(r, o.lanternWhite ? soft('#c8c8c8', { sheen: 0 }) : glowing(new THREE.Color(L.lantern).multiplyScalar(0.8), 0.5), 'lantern_ring');
        const rr = prof.reduce((best, v) => Math.abs(v.y - y) < Math.abs(best.y - y) ? v : best).x + 0.005;
        ring.scale.set(rr, rr, 1); ring.rotation.x = Math.PI / 2;
        const grp = new THREE.Group(); grp.position.copy(lantern.position); grp.rotation.copy(lantern.rotation); grp.scale.copy(lantern.scale);
        ring.position.y = y; grp.add(ring); root.add(grp);
    }
    // warm light from the lantern onto the arms and the chin
    const lamp = new THREE.PointLight(o.lanternWhite ? '#ffffff' : L.lantern, 3.5, 4, 1.6);
    lamp.position.set(0, -1.1, 0.9); root.add(lamp);
    // crown
    if (o.crown) root.add(crown());
    root.userData.lanternAt = V(0, -1.35, 0.3);
    return root;
}

/** Gold crown: a band with eight points (taller at the front), pearl tips and three gems; sits a little tilted on the head. */
export function crown() {
    const g = new THREE.Group(), m = gold({ side: THREE.DoubleSide });
    const band = mesh(new THREE.CylinderGeometry(0.6, 0.54, 0.34, 72, 1, true), m, 'crown');
    g.add(band);
    for (const [y, r, t] of [[-0.17, 0.545, 0.055], [0.17, 0.6, 0.045]]) {
        const rim = mesh(new THREE.TorusGeometry(r, t, 12, 72), m, 'crown'); rim.rotation.x = Math.PI / 2; rim.position.y = y; g.add(rim);
    }
    for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4, tall = i === 0 ? 0.56 : i % 2 ? 0.34 : 0.44;
        const x = Math.sin(a) * 0.58, z = Math.cos(a) * 0.58;
        const spike = mesh(new THREE.ConeGeometry(0.16, tall, 24), m, 'crown');
        spike.position.set(x, 0.17 + tall / 2, z); spike.rotation.set(Math.cos(a) * 0.12, 0, -Math.sin(a) * 0.12); g.add(spike);
        const pearl = mesh(new THREE.SphereGeometry(0.08, 20, 16), glossy('#fff4dc', { roughness: 0.12 }), 'crown');
        pearl.position.set(x * 1.05, 0.17 + tall + 0.03, z * 1.05); g.add(pearl);
    }
    const gems = [['#ff3b6b', -0.62], ['#36c6ff', 0], ['#ff3b6b', 0.62]];
    for (const [col, a] of gems) {
        const gem = mesh(new THREE.SphereGeometry(0.095, 24, 16), glossy(col, { roughness: 0.04, emissive: col, emissiveIntensity: 0.2 }), 'crown');
        gem.scale.set(1, 1, 0.55);
        gem.position.set(Math.sin(a) * 0.6, 0, Math.cos(a) * 0.6);
        gem.lookAt(gem.position.clone().multiplyScalar(2));
        g.add(gem);
    }
    g.position.set(0.08, 1.5, 0); g.rotation.set(-0.08, 0, -0.12); g.scale.setScalar(1.05);
    return g;
}
