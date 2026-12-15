// Đom Đóm – studio 3D: one WebGL renderer, the light rig of the game's night look, and shoot(): render a scene
// with a see-through background, several times larger, then shrink it into a 2D canvas (smooth edges).
// Every 3D picture of the game is built from simple soft shapes (tools/art3d/*.js) and "photographed" here.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export { THREE };
export const TAU = Math.PI * 2;

export const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const pmrem = new THREE.PMREMGenerator(renderer);
/** Soft studio reflections (glossy eyes, gold, glass). */
export const ENV = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

export function cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

/** A scene with the night light rig: warm key light from top left, lavender sky fill, cool moonlight rim from behind. */
export function stage({ env = 0.45, key = 2.5, fill = 0.85, rim = 2.6, shadows = true, span = 4 } = {}) {
    const s = new THREE.Scene();
    s.environment = ENV;
    s.environmentIntensity = env;
    s.add(new THREE.HemisphereLight('#aebcff', '#3c2a66', fill));
    const k = new THREE.DirectionalLight('#fff1dc', key);
    k.position.set(-3, 5, 6);
    if (shadows) {
        k.castShadow = true;
        k.shadow.mapSize.set(2048, 2048);
        k.shadow.radius = 6;
        k.shadow.bias = -0.0006;
        k.shadow.normalBias = 0.02;
        const c = k.shadow.camera; c.left = c.bottom = -span; c.right = c.top = span; c.near = 0.1; c.far = 30;
    }
    s.add(k);
    const r = new THREE.DirectionalLight('#9fc0ff', rim);
    r.position.set(4, 3, -6);
    s.add(r);
    const r2 = new THREE.DirectionalLight('#ffd9a8', rim * 0.35);
    r2.position.set(-5, -1, -4);
    s.add(r2);
    return s;
}

/** Perspective camera looking at (0, cy, 0) from the front, framing a box `size` units tall (narrow lens: little distortion). */
export function front(w, h, size, cy = 0, { fov = 22, tilt = 0.12, yaw = 0 } = {}) {
    const cam = new THREE.PerspectiveCamera(fov, w / h, 0.1, 200);
    const d = size / 2 / Math.tan(THREE.MathUtils.degToRad(fov / 2));
    cam.position.set(Math.sin(yaw) * d, cy + Math.sin(tilt) * d, Math.cos(yaw) * Math.cos(tilt) * d);
    cam.lookAt(0, cy, 0);
    return cam;
}

/** Orthographic camera with 1 unit = 1 output pixel, looking straight at the XY plane (flat UI pieces). */
export function flat(w, h) {
    const cam = new THREE.OrthographicCamera(-w / 2, w / 2, h / 2, -h / 2, 0.1, 5000);
    cam.position.set(0, 0, 1000);
    cam.lookAt(0, 0, 0);
    return cam;
}

/** Renders the scene ss times larger and returns a w x h canvas with a see-through background. */
const MAX_DRAW = 4096;
export function shoot(scene, camera, w, h, ss = 3) {
    // WebGL cannot draw much larger than 4096 px (the picture would come out cropped): supersample less when big
    ss = Math.max(1, Math.min(ss, MAX_DRAW / Math.max(w, h)));
    const rw = Math.round(w * ss), rh = Math.round(h * ss);
    renderer.setSize(rw, rh, false);
    renderer.setClearColor(0x000000, 0);
    renderer.render(scene, camera);
    let src = renderer.domElement, sw = rw, sh = rh;
    while (sw / 2 >= w * 1.5) {                       // halve step by step: sharper than one big shrink
        const t = cv(Math.round(sw / 2), Math.round(sh / 2)), c = t.getContext('2d');
        c.imageSmoothingQuality = 'high';
        c.drawImage(src, 0, 0, t.width, t.height);
        src = t; sw = t.width; sh = t.height;
    }
    const out = cv(w, h), c = out.getContext('2d');
    c.imageSmoothingQuality = 'high';
    c.drawImage(src, 0, 0, w, h);
    return out;
}

/** Shows only the objects for which keep(obj) is true while fn runs (layers of one picture). */
export function only(root, keep, fn) {
    const saved = [];
    root.traverse(o => { if (o.isMesh) { saved.push([o, o.visible]); o.visible = keep(o); } });
    try { return fn(); } finally { for (const [o, v] of saved) o.visible = v; }
}

// ------------------------------------------------------------------ materials
/** Soft, slightly velvety plastic: the skin of the characters. */
export function soft(color, o = {}) {
    return new THREE.MeshPhysicalMaterial({
        color, roughness: 0.5, metalness: 0, clearcoat: 0.25, clearcoatRoughness: 0.35,
        sheen: 0.6, sheenRoughness: 0.5, sheenColor: new THREE.Color('#d8d0ff'), ...o,
    });
}
export function glossy(color, o = {}) {
    return new THREE.MeshPhysicalMaterial({ color, roughness: 0.22, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.08, ...o });
}
export function gold(o = {}) {
    return new THREE.MeshPhysicalMaterial({ color: '#ffc23d', roughness: 0.24, metalness: 1, envMapIntensity: 1.6, ...o });
}
/** Glows by itself (lantern, antenna tips): bright even in shadow. */
export function glowing(color, power = 1.2, o = {}) {
    return new THREE.MeshPhysicalMaterial({ color, emissive: color, emissiveIntensity: power, roughness: 0.35, clearcoat: 0.6, ...o });
}

/**
 * Stylised glass: clear in the middle, bright at the edges (Fresnel), with a soft window highlight. Only light is
 * drawn (white with alpha), so it lies over whatever is inside the jar.
 */
export function glassShader({ edge = 0.85, base = 0.07, tint = '#e4f0ff', power = 2.6 } = {}) {
    return new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, side: THREE.DoubleSide,
        uniforms: { uEdge: { value: edge }, uBase: { value: base }, uTint: { value: new THREE.Color(tint) }, uPow: { value: power } },
        vertexShader: `
            varying vec3 vN; varying vec3 vV; varying vec3 vP;
            void main() {
                vec4 mv = modelViewMatrix * vec4(position, 1.0);
                vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); vP = position;
                gl_Position = projectionMatrix * mv;
            }`,
        fragmentShader: `
            uniform float uEdge; uniform float uBase; uniform vec3 uTint; uniform float uPow;
            varying vec3 vN; varying vec3 vV; varying vec3 vP;
            void main() {
                vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n;
                float f = pow(1.0 - abs(dot(n, normalize(vV))), uPow);
                // window light: a soft vertical band on the upper left, a small spot top right
                vec3 h1 = normalize(vec3(-0.55, 0.35, 0.75)); vec3 h2 = normalize(vec3(0.6, 0.45, 0.65));
                float s1 = pow(max(dot(reflect(-normalize(vV), n), h1), 0.0), 18.0);
                float s2 = pow(max(dot(reflect(-normalize(vV), n), h2), 0.0), 60.0);
                float back = gl_FrontFacing ? 1.0 : 0.45;
                float a = clamp((uBase + f * uEdge) * back + s1 * 0.75 + s2 * 0.9, 0.0, 1.0);
                gl_FragColor = vec4(mix(uTint, vec3(1.0), clamp(s1 + s2, 0.0, 1.0)), a);
            }`,
    });
}

/** Only the shine of a surface (white with alpha): the separate gloss layers that stay white when the rest is tinted. */
export function shineShader({ power = 40, strength = 1, dir = [-0.5, 0.6, 0.65], rim = 0 } = {}) {
    return new THREE.ShaderMaterial({
        transparent: true, depthWrite: true,
        uniforms: { uPow: { value: power }, uStr: { value: strength }, uDir: { value: new THREE.Vector3(...dir).normalize() }, uRim: { value: rim } },
        vertexShader: `
            varying vec3 vN; varying vec3 vV;
            void main() {
                vec4 mv = modelViewMatrix * vec4(position, 1.0);
                vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz);
                gl_Position = projectionMatrix * mv;
            }`,
        fragmentShader: `
            uniform float uPow; uniform float uStr; uniform vec3 uDir; uniform float uRim;
            varying vec3 vN; varying vec3 vV;
            void main() {
                vec3 n = normalize(vN), v = normalize(vV);
                float s = pow(max(dot(reflect(-v, n), uDir), 0.0), uPow) * uStr;
                float r = pow(1.0 - max(dot(n, v), 0.0), 3.0) * uRim;
                gl_FragColor = vec4(1.0, 1.0, 1.0, clamp(s + r, 0.0, 1.0));
            }`,
    });
}

// ------------------------------------------------------------------ 2D helpers on the shot canvases
export function lin(c, x0, y0, x1, y1, stops) { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, col]) => g.addColorStop(o, col)); return g; }
export function rad(c, x, y, r0, r1, stops, x0, y0) {
    const g = c.createRadialGradient(x0 === undefined ? x : x0, y0 === undefined ? y : y0, r0, x, y, r1);
    stops.forEach(([o, col]) => g.addColorStop(o, col)); return g;
}
export function disc(c, x, y, r, fill) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = fill; c.fill(); }
/** Soft oval shadow on the ground under a thing. */
export function groundShadow(c, x, y, rx, ry, a = 0.5) {
    c.save(); c.translate(x, y); c.scale(1, ry / rx);
    disc(c, 0, 0, rx, rad(c, 0, 0, 0, rx, [[0, `rgba(0,0,0,${a})`], [0.55, `rgba(0,0,0,${a * 0.45})`], [1, 'rgba(0,0,0,0)']]));
    c.restore();
}
/** Light added on top (lantern halo). */
export function halo(c, x, y, r, col, a = 0.8, op = 'lighter') {
    c.save(); c.globalCompositeOperation = op;
    disc(c, x, y, r, rad(c, x, y, 0, r, [[0, col.replace('A', a)], [0.35, col.replace('A', a * 0.45)], [1, col.replace('A', 0)]]));
    c.restore();
}
/** Canvas texture for three (sRGB colours). */
export function tex(canvas, repeat = false) {
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
    return t;
}
let seed = 7;
export function reseed(s) { seed = s; }
export function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }

/** Where a 3D point lands on the w x h shot (pixels, y down). */
export function toPx(cam, w, h, v) {
    const p = v.clone().project(cam);
    return [(p.x * 0.5 + 0.5) * w, (0.5 - p.y * 0.5) * h];
}
