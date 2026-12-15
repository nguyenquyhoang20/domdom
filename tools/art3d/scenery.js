// Đom Đóm – the night meadow behind the game (bg.jpg, 720 x 1560 at scale 1): a painted sky with stars and the moon,
// then soft 3D hills, round trees, mushrooms and clouds in blue mist, and fireflies everywhere.
import { THREE, TAU, cv, shoot, soft, glowing, lin, rad, disc, halo, rnd, reseed } from './studio.js';

const W = 720, H = 1560;
function mesh(geo, mat) { const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; return m; }

function sky(k) {
    const c = cv(W * k, H * k), g = c.getContext('2d');
    g.scale(k, k);
    g.fillStyle = lin(g, 0, 0, 0, H, [[0, '#050822'], [0.18, '#0b1446'], [0.36, '#1c2470'], [0.46, '#3a3590'], [0.52, '#5b4aa6'], [0.58, '#2a2a72'], [1, '#0a0c2a']]);
    g.fillRect(0, 0, W, H);
    // milky way haze
    reseed(41);
    g.save(); g.translate(W * 0.45, 330); g.rotate(-0.55);
    for (let i = 0; i < 140; i++) {
        const x = (rnd() - 0.5) * 1300, y = (rnd() - 0.5) * 170 * (1 - Math.abs(x) / 900), r = 30 + rnd() * 80;
        disc(g, x, y, r, rad(g, x, y, 0, r, [[0, `rgba(150,140,255,${0.035 + rnd() * 0.03})`], [1, 'rgba(150,140,255,0)']]));
    }
    g.restore();
    // stars: many small ones, a few big twinkles
    for (let i = 0; i < 520; i++) {
        const x = rnd() * W, y = rnd() * 760, r = rnd() < 0.92 ? 0.5 + rnd() * 1.1 : 1.4 + rnd() * 1.2, a = 0.35 + rnd() * 0.65;
        disc(g, x, y, r, `rgba(${230 + rnd() * 25 | 0},${230 + rnd() * 25 | 0},255,${a * (1 - y / 900)})`);
    }
    for (let i = 0; i < 9; i++) {
        const x = 30 + rnd() * (W - 60), y = 30 + rnd() * 520, r = 8 + rnd() * 10;
        halo(g, x, y, r * 1.6, 'rgba(200,210,255,A)', 0.35);
        g.save(); g.translate(x, y); g.fillStyle = 'rgba(255,255,255,0.9)';
        for (const [ax, ay] of [[1, 0], [0, 1]]) { g.beginPath(); g.moveTo(-ax * r, -ay * r); g.lineTo(ay * 1.2, ax * 1.2); g.lineTo(ax * r, ay * r); g.lineTo(-ay * 1.2, -ax * 1.2); g.closePath(); g.fill(); }
        g.restore();
    }
    // the moon: soft glow, warm ball, faint craters, a lighter rim on the lit side
    const mx = 560, my = 180, mr = 60;
    halo(g, mx, my, 300, 'rgba(255,236,190,A)', 0.2);
    halo(g, mx, my, 120, 'rgba(255,240,200,A)', 0.35);
    disc(g, mx, my, mr, rad(g, mx, my, 0, mr, [[0, '#fffbe6'], [0.7, '#fbeec0'], [1, '#eed39a']], mx - 18, my - 20));
    reseed(9);
    g.save(); g.beginPath(); g.arc(mx, my, mr, 0, TAU); g.clip();
    for (let i = 0; i < 9; i++) { const x = mx - 40 + rnd() * 80, y = my - 40 + rnd() * 80, r = 5 + rnd() * 12; disc(g, x, y, r, rad(g, x, y, 0, r, [[0, 'rgba(210,180,120,0.35)'], [0.8, 'rgba(210,180,120,0.22)'], [1, 'rgba(210,180,120,0)']], x + r * 0.3, y + r * 0.3)); }
    disc(g, mx + 14, my + 16, mr, rad(g, mx + 14, my + 16, mr * 0.75, mr * 1.05, [[0, 'rgba(160,120,90,0)'], [1, 'rgba(160,120,90,0.25)']]));
    g.restore();
    return c;
}

function moonTexture() {
    const c = cv(512, 256), g = c.getContext('2d'); reseed(9);
    g.fillStyle = '#fff3cf'; g.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 40; i++) { const x = rnd() * 512, y = 40 + rnd() * 176, r = 6 + rnd() * 22; disc(g, x, y, r, rad(g, x, y, 0, r, [[0, 'rgba(214,190,140,0.55)'], [0.8, 'rgba(214,190,140,0.35)'], [1, 'rgba(214,190,140,0)']])); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/** A round tree: short trunk, foliage of a few soft balls. */
function roundTree(x, z, s, col) {
    const g = new THREE.Group();
    const trunk = mesh(new THREE.CylinderGeometry(0.18, 0.26, 1.6, 12), soft('#3a2433', { sheen: 0 })); trunk.position.y = 0.8; g.add(trunk);
    const leaf = soft(col, { sheen: 0.5, sheenColor: new THREE.Color('#9fc8ff'), roughness: 0.7 });
    for (const [dx, dy, dz, r] of [[0, 2.3, 0, 1.15], [-0.75, 1.8, 0.2, 0.8], [0.8, 1.9, 0.1, 0.85], [0.2, 3.1, -0.1, 0.8]]) {
        const b = mesh(new THREE.SphereGeometry(r, 32, 24), leaf); b.position.set(dx, dy, dz); g.add(b);
    }
    g.position.set(x, 0, z); g.scale.setScalar(s); g.rotation.y = rnd() * TAU;
    return g;
}
/** A soft pine: three stacked rounded cones. */
function pine(x, z, s, col) {
    const g = new THREE.Group();
    const trunk = mesh(new THREE.CylinderGeometry(0.15, 0.22, 1.2, 10), soft('#33202e', { sheen: 0 })); trunk.position.y = 0.6; g.add(trunk);
    const leaf = soft(col, { sheen: 0.5, sheenColor: new THREE.Color('#9fc8ff'), roughness: 0.7 });
    for (const [y, r, h] of [[1.6, 1.25, 1.9], [2.6, 0.98, 1.7], [3.5, 0.7, 1.4]]) {
        const prof = [[0, 0], [r * 0.95, 0.05], [r, 0.18], [r * 0.6, h * 0.55], [0.08, h * 0.98], [0, h]].map(([a, b]) => new THREE.Vector2(a, b));
        const c = mesh(new THREE.LatheGeometry(prof, 28), leaf); c.position.y = y - 0.6; g.add(c);
    }
    g.position.set(x, 0, z); g.scale.setScalar(s);
    return g;
}
function mushroom(x, z, s, cap) {
    const g = new THREE.Group();
    const stem = mesh(new THREE.CylinderGeometry(0.12, 0.17, 0.55, 16), soft('#f3e6d6', { sheen: 0 })); stem.position.y = 0.27; g.add(stem);
    const top = mesh(new THREE.SphereGeometry(0.42, 32, 16, 0, TAU, 0, Math.PI / 2), glowing(cap, 0.55, { roughness: 0.4 })); top.scale.set(1, 0.7, 1); top.position.y = 0.5; g.add(top);
    for (let i = 0; i < 5; i++) { const a = i * 1.3, d = mesh(new THREE.SphereGeometry(0.06, 12, 8), soft('#fff6e8', { sheen: 0 })); d.position.set(Math.cos(a) * 0.27, 0.68 + (i % 2) * 0.04, Math.sin(a) * 0.27); g.add(d); }
    g.position.set(x, 0, z); g.scale.setScalar(s);
    return g;
}
function cloud(x, y, z, s) {
    const g = new THREE.Group(), m = soft('#6c6fc4', { sheen: 0.8, sheenColor: new THREE.Color('#ffe6c8'), roughness: 0.9, transparent: true, opacity: 0.85 });
    for (const [dx, dy, r] of [[0, 0, 1.2], [1.3, -0.25, 0.95], [-1.3, -0.3, 0.9], [0.6, 0.5, 0.85], [-0.55, 0.45, 0.8], [2.3, -0.45, 0.6], [-2.2, -0.5, 0.55]]) {
        const b = new THREE.Mesh(new THREE.SphereGeometry(r, 28, 20), m); b.position.set(dx, dy, 0); g.add(b);
    }
    g.position.set(x, y, z); g.scale.set(s, s * 0.8, s * 0.6);
    return g;
}

function land(k) {
    reseed(77);
    const s = new THREE.Scene();
    s.fog = new THREE.Fog('#3b3a8e', 22, 90);
    s.add(new THREE.HemisphereLight('#8c9cff', '#1a1440', 1.15));
    const moon = new THREE.DirectionalLight('#e4e8ff', 2.4); moon.position.set(10, 14, -30); moon.castShadow = true;
    moon.shadow.mapSize.set(2048, 2048); moon.shadow.radius = 4;
    Object.assign(moon.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 1, far: 120 });
    s.add(moon);
    const front = new THREE.DirectionalLight('#ffd7a8', 0.55); front.position.set(-6, 5, 12); s.add(front);

    // clouds lit by the moon
    s.add(cloud(9, 13.2, -52, 2.4)); s.add(cloud(-9, 15.5, -58, 2.8)); s.add(cloud(-1, 20, -70, 1.8));
    // hills: far (misty) to near
    const hill = (x, z, rx, ry, col) => { const h = mesh(new THREE.SphereGeometry(1, 48, 24, 0, TAU, 0, Math.PI / 2), soft(col, { sheen: 0.4, sheenColor: new THREE.Color('#8fa8ff'), roughness: 0.85 })); h.position.set(x, -0.2, z); h.scale.set(rx, ry, rx * 0.5); s.add(h); };
    hill(-22, -80, 34, 9, '#2b3a8a'); hill(24, -78, 32, 10, '#283584'); hill(0, -66, 26, 6, '#26357e');
    hill(-16, -44, 18, 4.2, '#1f3a70'); hill(17, -42, 16, 4.6, '#203c72');
    const ground = mesh(new THREE.PlaneGeometry(300, 300), soft('#16295a', { sheen: 0.5, sheenColor: new THREE.Color('#6f9cff'), roughness: 0.95 }));
    ground.rotation.x = -Math.PI / 2; s.add(ground);
    // the forest: a band of round trees and pines along the meadow
    const leafCols = ['#1f6b6a', '#235f78', '#1c5566', '#2a6c5a', '#2b5d86'];
    const spots = [];
    for (let i = 0; i < 46; i++) spots.push([(rnd() - 0.5) * 34, -30 - rnd() * 34, 1.3 + rnd() * 1.5]);
    spots.sort((p, q) => p[1] - q[1]);
    spots.forEach(([x, z, sc], i) => s.add(rnd() < 0.5 ? roundTree(x, z, sc, leafCols[i % 5]) : pine(x, z, sc * 1.1, leafCols[(i + 2) % 5])));
    // tall trees at both sides, framing the sky
    s.add(pine(-10.5, -24, 3.4, '#1c5566')); s.add(roundTree(-7.6, -27, 2.6, '#2a6c5a'));
    s.add(roundTree(10.2, -25, 3.0, '#1f6b6a')); s.add(pine(12.5, -30, 3.6, '#235f78'));
    // mushrooms glowing softly at the edge of the wood
    for (const [x, z, sc, col] of [[-4.2, -18, 1.5, '#ff7a8a'], [-3.3, -18.6, 1.0, '#ffb15a'], [3.6, -19, 1.4, '#9f86ff'], [4.5, -18.2, 0.9, '#ff7a8a'], [-6.8, -21, 1.2, '#ffb15a'], [7.2, -20.5, 1.1, '#ffb15a']]) s.add(mushroom(x, z, sc, col));
    // grass tufts
    const blade = soft('#21507a', { sheen: 0.6, sheenColor: new THREE.Color('#7fb0ff') });
    for (let i = 0; i < 420; i++) {
        const x = (rnd() - 0.5) * 34, z = -11 - rnd() * 22, h = 0.3 + rnd() * 0.6;
        const bl = mesh(new THREE.ConeGeometry(0.07, h, 5), blade); bl.position.set(x, h / 2, z); bl.rotation.z = (rnd() - 0.5) * 0.6; bl.castShadow = false; s.add(bl);
    }
    const cam = new THREE.PerspectiveCamera(52, W / H, 0.1, 400);
    cam.position.set(0, 6, 6);
    cam.lookAt(0, 2.6, -40);
    return shoot(s, cam, W * k, H * k, 2);
}

function fireflies(c, k) {
    const g = c.getContext('2d'); reseed(123);
    g.save(); g.scale(k, k);
    for (let i = 0; i < 60; i++) {
        const x = rnd() * W, y = 440 + rnd() * 1000, r = 1.6 + rnd() * 3.2, near = y > 900;
        const col = rnd() < 0.7 ? 'rgba(255,236,120,A)' : 'rgba(200,255,140,A)';
        halo(g, x, y, r * (near ? 7 : 5), col, near ? 0.35 : 0.45);
        disc(g, x, y, r * 0.5, 'rgba(255,255,230,0.95)');
    }
    g.restore();
}

/** The whole background, scale k (1 = 720 x 1560). Lower half darker: the cabinet of jars stands there. */
export function background(k = 1) {
    const c = sky(k), g = c.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0);                          // sky() leaves its scale on the context
    g.drawImage(land(k), 0, 0);
    fireflies(c, k);
    g.save(); g.scale(k, k);
    g.fillStyle = lin(g, 0, 820, 0, H, [[0, 'rgba(6,8,28,0)'], [0.35, 'rgba(6,8,28,0.55)'], [1, 'rgba(6,8,28,0.85)']]);
    g.fillRect(0, 820, W, H - 820);
    g.restore();
    return c;
}
