// Đom Đóm – 3D pieces of the play screen: glass jar (in layers the game tints), picture bead, coin, wood (picture
// frame, cabinet, shelf board, pad socket), buttons and panels. Sizes are the sprite sizes at scale 1; every builder
// takes k (2 = twice as sharp for the "high" atlas) and returns a canvas.
import { THREE, TAU, cv, stage, flat, shoot, only, soft, glossy, gold, glassShader, shineShader, lin, rad, disc, groundShadow, tex, rnd, reseed } from './studio.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
function mesh(geo, mat, name = '') { const m = new THREE.Mesh(geo, mat); m.name = name; m.castShadow = true; m.receiveShadow = true; return m; }

/** Orthographic camera seeing w x h output pixels of a scene measured in `unit` pixels, tilted down a little. */
function tiltCam(w, h, unit, cy, tilt = 0.2) {
    const cam = new THREE.OrthographicCamera(-w / 2 / unit, w / 2 / unit, h / 2 / unit, -h / 2 / unit, 0.1, 100);
    cam.position.set(0, cy + Math.sin(tilt) * 20, Math.cos(tilt) * 20);
    cam.lookAt(0, cy, 0);
    return cam;
}

// ------------------------------------------------------------------ rounded shapes
export function rrShape(w, h, r, Ctor = THREE.Shape) {
    const s = new Ctor(), x = -w / 2, y = -h / 2;
    r = Math.min(r, w / 2, h / 2);
    s.moveTo(x + r, y);
    s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
    return s;
}
/** A rounded slab w x h (outside of the bevel), `depth` thick, with soft round edges; optional rounded hole. */
export function slab(w, h, r, depth, bevel, hole) {
    const s = rrShape(w - bevel * 2, h - bevel * 2, Math.max(1, r - bevel));
    if (hole) s.holes.push(rrShape(hole.w + bevel * 2, hole.h + bevel * 2, hole.r + bevel, THREE.Path));
    const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 8, curveSegments: 24 });
    g.translate(0, 0, -depth / 2);
    return g;
}

// ------------------------------------------------------------------ wood
let woodCache = null;
/** Warm cartoon wood: orange-brown, soft grain lines, a few knots (a repeating picture). */
export function woodTexture() {
    if (woodCache) return woodCache;
    reseed(11);
    const S = 1024, c = cv(S, S), g = c.getContext('2d');
    g.fillStyle = lin(g, 0, 0, S, 0, [[0, '#9a5a2e'], [0.5, '#b06a36'], [1, '#9a5a2e']]); g.fillRect(0, 0, S, S);
    for (let i = 0; i < 90; i++) {
        const y0 = rnd() * S, amp = 4 + rnd() * 14, m1 = 1 + Math.floor(rnd() * 3), m2 = 5 + Math.floor(rnd() * 6), ph = rnd() * TAU, dark = rnd() < 0.6;
        g.strokeStyle = dark ? `rgba(70,32,12,${0.08 + rnd() * 0.14})` : `rgba(255,200,140,${0.06 + rnd() * 0.1})`;
        g.lineWidth = 1 + rnd() * 3.5;
        for (const dy of [0, S, -S]) {
            g.beginPath();
            for (let x = 0; x <= S; x += 8) g.lineTo(x, y0 + dy + Math.sin(x / S * TAU * m1 + ph) * amp + Math.sin(x / S * TAU * m2 + ph * 2) * 2);
            g.stroke();
        }
    }
    for (let i = 0; i < 5; i++) {
        const x = rnd() * S, y = rnd() * S;
        for (let k = 6; k > 0; k--) { g.strokeStyle = `rgba(70,32,12,${0.1 + k * 0.03})`; g.lineWidth = 2; g.beginPath(); g.ellipse(x, y, k * 7, k * 3, 0, 0, TAU); g.stroke(); }
    }
    woodCache = tex(c, true);
    return woodCache;
}
export function wood(scale = 1 / 300, o = {}) {
    const t = woodTexture().clone(); t.needsUpdate = true; t.repeat.set(scale, scale); t.offset.set(0.5, 0.5);
    return new THREE.MeshPhysicalMaterial({ map: t, color: '#ffffff', roughness: 0.55, clearcoat: 0.35, clearcoatRoughness: 0.4, sheen: 0.3, sheenColor: new THREE.Color('#ffcf9a'), ...o });
}

// ------------------------------------------------------------------ picture frame (200, 9-slice 64), cabinet (192, 62), card (180, 62)
export function frame(k = 1) {
    const S = 200, s = stage({ shadows: true, span: 130, key: 2.6 });
    const f = mesh(slab(S - 4, S - 4, 30, 16, 12, { w: 104, h: 104, r: 10 }), wood(1 / 260), 'wood'); s.add(f);
    // gold lip round the picture
    const lip = mesh(slab(124, 124, 16, 3, 3, { w: 104, h: 104, r: 9 }), gold(), 'gold'); lip.position.z = 15; s.add(lip);
    // night glass behind the picture, a little lower than the wood
    const back = mesh(new THREE.PlaneGeometry(130, 130), new THREE.MeshPhysicalMaterial({ color: '#0d1238', roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.1 }), 'back');
    back.position.z = -4; s.add(back);
    return shoot(s, flat(S, S), S * k, S * k);
}
export function cabinet(k = 1) {
    const S = 192, s = stage({ shadows: true, span: 130, key: 2.6 });
    s.add(mesh(slab(S - 4, S - 4, 30, 18, 12, { w: 86, h: 86, r: 12 }), wood(1 / 240), 'wood'));
    const back = mesh(new THREE.PlaneGeometry(120, 120), new THREE.MeshPhysicalMaterial({ map: (() => { const t = woodTexture().clone(); t.needsUpdate = true; t.repeat.set(1 / 300, 1 / 300); return t; })(), color: '#5a3c40', roughness: 0.8 }), 'back');
    back.position.z = -8; s.add(back);
    const c = shoot(s, flat(S, S), S * k, S * k), g = c.getContext('2d');
    // the back of the cabinet is in shadow: darker towards the top (jars at the back are out of reach)
    g.save(); g.beginPath(); g.rect(53 * k, 53 * k, 86 * k, 86 * k); g.clip();
    g.fillStyle = lin(g, 0, 53 * k, 0, 139 * k, [[0, 'rgba(8,6,24,0.55)'], [0.5, 'rgba(8,6,24,0.2)'], [1, 'rgba(8,6,24,0.05)']]); g.fillRect(0, 0, S * k, S * k);
    g.restore();
    return c;
}
/** The shelf board under each row of jars (128 x 26, stretched sideways). */
export function plank(k = 1) {
    const W = 128, H = 26, s = stage({ shadows: false });
    const b = mesh(slab(W - 2, 16, 7, 10, 5), wood(1 / 200), 'wood'); b.position.y = 3; s.add(b);
    const c = shoot(s, flat(W, H), W * k, H * k), g = c.getContext('2d');
    g.fillStyle = lin(g, 0, 19 * k, 0, 26 * k, [[0, 'rgba(0,0,0,0.45)'], [1, 'rgba(0,0,0,0)']]); g.globalCompositeOperation = 'destination-over'; g.fillRect(4 * k, 18 * k, (W - 8) * k, 8 * k);
    return c;
}
/** The pads shelf (120 x 104, 9-slice 30): a wooden tray. */
export function shelf(k = 1) {
    const W = 120, H = 104, s = stage({ shadows: true, span: 80 });
    s.add(mesh(slab(W - 4, H - 4, 26, 14, 10), wood(1 / 220), 'wood'));
    return shoot(s, flat(W, H), W * k, H * k);
}
/** A socket in the shelf where a jar is put down (96 x 96): a soft round hollow. */
export function slot(k = 1) {
    const S = 96, s = stage({ shadows: true, span: 70, key: 2.2 });
    const rim = mesh(slab(90, 90, 22, 6, 6, { w: 66, h: 66, r: 16 }), wood(1 / 200, { color: '#d9c0a8' }), 'wood'); s.add(rim);
    const floor = mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshPhysicalMaterial({ color: '#2a1a22', roughness: 0.9 }), 'floor'); floor.position.z = -6; s.add(floor);
    const c = shoot(s, flat(S, S), S * k, S * k), g = c.getContext('2d');
    g.save(); g.beginPath(); g.roundRect(15 * k, 15 * k, 66 * k, 66 * k, 16 * k); g.clip();
    g.fillStyle = lin(g, 0, 15 * k, 0, 81 * k, [[0, 'rgba(0,0,0,0.55)'], [0.4, 'rgba(0,0,0,0.1)'], [1, 'rgba(255,220,180,0.06)']]); g.fillRect(0, 0, S * k, S * k);
    g.restore();
    return c;
}

// ------------------------------------------------------------------ glass jar (150 x 180) in layers
// Jar units: radius 1 = 64 px. Base on y = 0, neck lip at 1.8, cork top 2.2.
export const JW = 150, JH = 180, JU = 62, JCY = 1.34;
export function jarProfile(inset = 0) {
    const pts = [[0, 0.02 + inset], [0.82 - inset, 0.02 + inset], [0.97 - inset, 0.1 + inset], [1.0 - inset, 0.28], [1.0 - inset, 1.18], [0.95 - inset, 1.42],
        [0.76 - inset, 1.6], [0.6 - inset, 1.68], [0.58 - inset, 1.84]];
    return pts.map(([r, y]) => new THREE.Vector2(Math.max(0.001, r), y));
}
export function jarCam() { return tiltCam(JW, JH, JU, JCY, 0.2); }
export function jarScene() {
    const s = stage({ shadows: false, key: 2.2, fill: 1.1 });
    return s;
}
/** Two ways of piling the 8 fireflies (bead positions in jar units). */
const PILES = [
    [[-0.58, 0.3, 0.35], [0.02, 0.3, 0.5], [0.6, 0.3, 0.3], [-0.3, 0.3, -0.35], [0.35, 0.3, -0.3], [-0.3, 0.78, 0.2], [0.34, 0.8, 0.25], [0.02, 1.22, 0.05]],
    [[-0.55, 0.3, 0.42], [0.08, 0.3, 0.55], [0.62, 0.3, 0.2], [-0.05, 0.3, -0.4], [-0.62, 0.78, 0.05], [0.0, 0.8, 0.3], [0.6, 0.8, -0.05], [0.25, 1.24, 0.1]],
];
const BEAD_R = 0.29;
function pile(i, mat) {
    const g = new THREE.Group();
    for (const [x, y, z] of PILES[i]) { const m = mesh(new THREE.SphereGeometry(BEAD_R, 40, 28), mat); m.position.set(x, y, z); g.add(m); }
    return g;
}
/** Inside of the jar, grey (tinted with the firefly colour): bright low down where the fireflies glow, darker up to the neck. */
export function jarFill(k = 1) {
    const s = jarScene();
    const mat = new THREE.ShaderMaterial({
        vertexShader: `varying vec3 vN; varying vec3 vV; varying float vY;
            void main(){ vec4 mv = modelViewMatrix*vec4(position,1.0); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); vY = position.y; gl_Position = projectionMatrix*mv; }`,
        fragmentShader: `varying vec3 vN; varying vec3 vV; varying float vY;
            void main(){ float h = clamp(vY / 1.7, 0.0, 1.0); float f = max(dot(normalize(vN), normalize(vV)), 0.0);
                float v = mix(1.0, 0.42, smoothstep(0.1, 1.0, h)) * (0.62 + 0.38 * f);
                gl_FragColor = vec4(vec3(v), 1.0); }`,
    });
    s.add(mesh(new THREE.LatheGeometry(jarProfile(0.07), 64), mat));
    return shoot(s, jarCam(), JW * k, JH * k);
}
/** The fireflies: a pile of round glowing beads (white, shaded; tinted in the game). */
export function jarBeads(i, k = 1) {
    const s = jarScene();
    s.add(pile(i, new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.9, emissive: '#ffffff', emissiveIntensity: 0.28 })));
    return shoot(s, jarCam(), JW * k, JH * k);
}
/** Shine on the beads (white): stays white over any colour. */
export function jarShine(i, k = 1) {
    const s = jarScene();
    s.add(pile(i, shineShader({ power: 9, strength: 1.0, dir: [-0.45, 0.65, 0.6] })));
    return shoot(s, jarCam(), JW * k, JH * k);
}
/** Thin bright ring round each bead, for night-sky colours that would sink into the jar. */
export function jarRims(i, k = 1) {
    const s = jarScene();
    s.add(pile(i, shineShader({ power: 200, strength: 0, rim: 1.6 })));
    return shoot(s, jarCam(), JW * k, JH * k);
}
export function corkMat() {
    const c = cv(256, 256), g = c.getContext('2d'); reseed(5);
    g.fillStyle = '#c98f55'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 900; i++) { g.fillStyle = rnd() < 0.5 ? 'rgba(110,60,20,0.35)' : 'rgba(255,220,170,0.3)'; g.beginPath(); g.arc(rnd() * 256, rnd() * 256, 0.8 + rnd() * 2.2, 0, TAU); g.fill(); }
    return new THREE.MeshPhysicalMaterial({ map: tex(c, true), roughness: 0.85, sheen: 0.4, sheenColor: new THREE.Color('#ffd9a0') });
}
/** Glass, cork and the shadow on the shelf (not tinted): drawn over the fill and the beads. */
export function jarGlass(k = 1) {
    const s = jarScene();
    s.add(mesh(new THREE.LatheGeometry(jarProfile(0), 72), glassShader({ edge: 0.8, base: 0.05 })));
    const lip = mesh(new THREE.TorusGeometry(0.6, 0.06, 16, 72), glossy('#dfefff', { transparent: true, opacity: 0.55, roughness: 0.1 })); lip.rotation.x = Math.PI / 2; lip.position.y = 1.84; s.add(lip);
    const corkP = [[0, 1.74], [0.5, 1.74], [0.54, 1.8], [0.62, 2.12], [0.6, 2.2], [0.5, 2.24], [0, 2.24]].map(([r, y]) => new THREE.Vector2(r, y));
    s.add(mesh(new THREE.LatheGeometry(corkP, 64), corkMat()));
    // twine round the neck
    const tw = mesh(new THREE.TorusGeometry(0.615, 0.04, 10, 72), soft('#e0c98f', { sheen: 0 })); tw.rotation.x = Math.PI / 2; tw.position.y = 1.7; s.add(tw);
    const c = shoot(s, jarCam(), JW * k, JH * k), g = c.getContext('2d');
    g.save(); g.globalCompositeOperation = 'destination-over';
    groundShadow(g, 75 * k, 171 * k, 70 * k, 11 * k, 0.55);
    g.restore();
    return c;
}

/** A bead of the picture (48): round, soft shading, a gentle shine (white; tinted with the dot's colour). */
export function dot(k = 1) {
    const S = 48, s = stage({ shadows: false, key: 2.3, fill: 1.2 });
    s.add(mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.42, clearcoat: 0.6, clearcoatRoughness: 0.25, emissive: '#ffffff', emissiveIntensity: 0.22 })));
    const cam = new THREE.OrthographicCamera(-1.05, 1.05, 1.05, -1.05, 0.1, 50); cam.position.set(0, 0, 10); cam.lookAt(0, 0, 0);
    return shoot(s, cam, S * k, S * k);
}

// ------------------------------------------------------------------ coin (64)
export function coin(k = 1) {
    const S = 64, s = stage({ shadows: false, env: 0.9 });
    const prof = [[0, -0.16], [0.86, -0.16], [0.97, -0.12], [1.0, -0.04], [1.0, 0.04], [0.97, 0.12], [0.88, 0.16], [0.8, 0.12], [0.78, 0.1], [0, 0.1]].map(([r, y]) => new THREE.Vector2(r, y));
    const body = mesh(new THREE.LatheGeometry(prof, 72), gold({ color: '#ffbf2e' })); body.rotation.x = Math.PI / 2; s.add(body);
    // embossed star
    const st = new THREE.Shape();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 0.22 : 0.52; const x = Math.cos(a) * r, y = -Math.sin(a) * r; i ? st.lineTo(x, y) : st.moveTo(x, y); }
    st.closePath();
    const star = mesh(new THREE.ExtrudeGeometry(st, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.04, bevelSegments: 4 }), gold({ color: '#ffd45a' }));
    star.position.z = 0.08; s.add(star);
    const cam = new THREE.OrthographicCamera(-1.08, 1.08, 1.08, -1.08, 0.1, 50); cam.position.set(0, 0.25, 10); cam.lookAt(0, 0, 0);
    s.rotation.y = -0.18;
    return shoot(s, cam, S * k, S * k);
}

// ------------------------------------------------------------------ buttons and panels
/** Candy button body (96 x 66, 9-slice 30/22/30/30): white jelly with a darker base under it (tinted in the game). */
export function btn(k = 1) {
    const W = 96, H = 66, s = stage({ shadows: false, key: 2.2, fill: 1.3, env: 0.3 });
    const base = mesh(slab(W - 4, H - 10, 24, 8, 8), soft('#8a8a8a', { sheen: 0 })); base.position.set(0, -4, -6); s.add(base);
    const top = mesh(slab(W - 4, H - 14, 24, 10, 10), soft('#ffffff', { sheen: 0, roughness: 0.45, clearcoat: 0.3 })); top.position.set(0, 3, 4); s.add(top);
    return shoot(s, flat(W, H), W * k, H * k);
}
/** Gloss of the button (white, separate so it is not tinted). */
export function btnGloss(k = 1) {
    const W = 96, H = 66, s = stage({ shadows: false });
    const top = mesh(slab(W - 4, H - 14, 24, 10, 10), shineShader({ power: 8, strength: 0.75, dir: [-0.1, 0.9, 0.42] })); top.position.set(0, 3, 4); s.add(top);
    const c = shoot(s, flat(W, H), W * k, H * k), g = c.getContext('2d');
    // a soft glass strip on the upper half
    g.save(); g.beginPath(); g.roundRect(12 * k, 12 * k, (W - 24) * k, 14 * k, 7 * k); g.fillStyle = lin(g, 0, 12 * k, 0, 26 * k, [[0, 'rgba(255,255,255,0.55)'], [1, 'rgba(255,255,255,0.05)']]); g.fill(); g.restore();
    return c;
}
/** Round button (128): a soft cushion ball, white (tinted in the game), and its gloss. */
export function orb(k = 1) {
    const S = 128, s = stage({ shadows: false, key: 2.3, fill: 1.3, env: 0.3 });
    const g = new THREE.SphereGeometry(1, 64, 48); g.scale(1, 1, 0.62);
    s.add(mesh(g, soft('#ffffff', { sheen: 0, roughness: 0.4, clearcoat: 0.4 })));
    const cam = new THREE.OrthographicCamera(-1.1, 1.1, 1.1, -1.1, 0.1, 50); cam.position.set(0, 0, 10); cam.lookAt(0, 0, 0);
    const c = shoot(s, cam, S * k, S * k), x = c.getContext('2d');
    x.save(); x.globalCompositeOperation = 'destination-over';
    disc(x, 64 * k, 70 * k, 62 * k, rad(x, 64 * k, 70 * k, 50 * k, 62 * k, [[0, 'rgba(0,0,0,0.4)'], [1, 'rgba(0,0,0,0)']]));
    x.restore();
    return c;
}
export function orbGloss(k = 1) {
    const S = 128, s = stage({ shadows: false });
    const g = new THREE.SphereGeometry(1, 64, 48); g.scale(1, 1, 0.62);
    s.add(mesh(g, shineShader({ power: 14, strength: 0.85, dir: [-0.35, 0.75, 0.55], rim: 0.25 })));
    const cam = new THREE.OrthographicCamera(-1.1, 1.1, 1.1, -1.1, 0.1, 50); cam.position.set(0, 0, 10); cam.lookAt(0, 0, 0);
    return shoot(s, cam, S * k, S * k);
}
/** HUD pill (84 x 58, 9-slice 28/27): dark night glass with a soft light edge. */
export function panel(k = 1) {
    const W = 84, H = 58, s = stage({ shadows: false, env: 0.8 });
    s.add(mesh(slab(W - 4, H - 4, 26, 6, 8), glossy('#1a2160', { transparent: true, opacity: 0.88, roughness: 0.2 })));
    const rim = mesh(slab(W - 4, H - 4, 26, 6, 8), shineShader({ power: 30, strength: 0.6, dir: [-0.2, 0.8, 0.5], rim: 0.5 })); rim.position.z = 0.5; s.add(rim);
    return shoot(s, flat(W, H), W * k, H * k);
}
