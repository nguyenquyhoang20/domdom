// Đom Đóm – the app icon, drawn with Canvas 2D on top of the game's own sprites and helpers (../art/art.js).
// Each direction has a background (night sky) and a foreground (the subject) that can be zoomed out, because
// Android adaptive icons and web "maskable" icons crop the edges: the subject must then fit a smaller safe circle.
//   SAVE_CONCEPTS()   -> design/icon/concepts.png (comparison sheet) + concept-a/b/c.png (512)
//   SAVE_ICONS('b')   -> the final icon set of one direction (see SAVE_ICONS below)
//   SAVE_FEATURE()    -> design/icon/feature-graphic.jpg, the Google Play feature graphic (1024 x 500)
'use strict';

// ------------------------------------------------------------------ helpers
// a sprite of art.js rendered on its own canvas at the size it is drawn (so it stays sharp, and sprites that erase
// part of themselves, like jar_glass, do not erase what is under them), then drawn centred at (x, y), w x h
function sharp(name, w, h, c) {
    const d = S[name], t = c.getTransform(), k = Math.max(w / d.w, h / d.h) * Math.hypot(t.a, t.b);   // x the zoom c is under
    const b = cv(Math.ceil(d.w * k), Math.ceil(d.h * k)), bc = b.getContext('2d');
    bc.scale(k, k); seed = 7 + name.length * 31; d.draw(bc, d.w, d.h);
    return b;
}
function vec(c, name, x, y, w, h, alpha = 1) {
    c.save(); c.globalAlpha *= alpha; c.drawImage(sharp(name, w, h, c), x - w / 2, y - h / 2, w, h); c.restore();
}
// a grey sprite tinted with a colour
function vtint(c, name, x, y, w, h, col, alpha = 1) {
    c.save(); c.globalAlpha *= alpha; c.drawImage(tint(sharp(name, w, h, c), col), x - w / 2, y - h / 2, w, h); c.restore();
}
function firefly(c, x, y, r, rgb = '255,226,120') {
    disc(c, x, y, r * 5, rad(c, x, y, 0, r * 5, [[0, `rgba(${rgb},0.55)`], [0.35, `rgba(${rgb},0.17)`], [1, `rgba(${rgb},0)`]]));
    disc(c, x, y, r, rad(c, x, y, 0, r, [[0, '#ffffff'], [0.55, '#fffbd6'], [1, `rgba(${rgb},0.9)`]]));
}
// a fading light trail along a cubic curve [x0, y0, x1, y1, x2, y2, x3, y3]; the firefly sits at the end
function trail(c, p, r, rgb = '255,226,120') {
    const [x0, y0, x1, y1, x2, y2, x3, y3] = p, N = 60;
    c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
    let px = x0, py = y0;
    for (let i = 1; i <= N; i++) {
        const t = i / N, m = 1 - t, a = m * m * m, b = 3 * m * m * t, d = 3 * m * t * t, e = t * t * t;
        const x = a * x0 + b * x1 + d * x2 + e * x3, y = a * y0 + b * y1 + d * y2 + e * y3;
        c.strokeStyle = `rgba(${rgb},${0.05 * t})`; c.lineWidth = r * 1.6 * t;
        c.beginPath(); c.moveTo(px, py); c.lineTo(x, y); c.stroke();
        c.strokeStyle = `rgba(255,250,215,${0.55 * t * t})`; c.lineWidth = r * 0.35 * (0.3 + 0.7 * t);
        c.beginPath(); c.moveTo(px, py); c.lineTo(x, y); c.stroke();
        px = x; py = y;
    }
    c.restore();
    firefly(c, x3, y3, r, rgb);
}
function pines(c, u, base, minH, maxH, col, count) {
    c.fillStyle = col;
    for (let i = 0; i < count; i++) {
        const x = (rnd() * 1104 - 40) * u, h = (minH + rnd() * (maxH - minH)) * u, w = h * (0.28 + rnd() * 0.1), y = (base + rnd() * 30) * u;
        c.beginPath(); c.moveTo(x, y - h);
        for (let k = 1; k <= 5; k++) { const yy = y - h + h * k / 5, ww = w * k / 5; c.lineTo(x + ww, yy); c.lineTo(x + ww * 0.45, yy - h * 0.04); }
        c.lineTo(x + w * 0.1, y + 80 * u); c.lineTo(x - w * 0.1, y + 80 * u);
        for (let k = 5; k >= 1; k--) { const yy = y - h + h * k / 5, ww = w * k / 5; c.lineTo(x - ww * 0.45, yy - h * 0.04); c.lineTo(x - ww, yy); }
        c.closePath(); c.fill();
    }
}
// the night sky of the game: deep blue, stars, optional forest, a warm light behind the subject
function night(c, n, { glow = [0.5, 0.55, '255,200,90', 0.45], forest = false, starCount = 60 } = {}) {
    const u = n / 1024;
    c.fillStyle = lin(c, 0, 0, 0, n, [[0, '#060a28'], [0.45, '#121a52'], [0.75, '#272266'], [1, '#14123e']]);
    c.fillRect(0, 0, n, n);
    seed = 2024;
    for (let i = 0; i < starCount; i++) {
        const x = rnd() * n, y = rnd() * n * 0.8, r = (1.2 + rnd() * 2.4) * u;
        disc(c, x, y, r, `rgba(225,232,255,${0.25 + rnd() * 0.5})`);
    }
    const [gx, gy, rgb, a] = glow, R = 0.56 * n;
    disc(c, gx * n, gy * n, R, rad(c, gx * n, gy * n, 0, R, [[0, `rgba(${rgb},${a})`], [0.45, `rgba(${rgb},${a * 0.32})`], [1, `rgba(${rgb},0)`]]));
    if (forest) {
        seed = 77;
        pines(c, u, 900, 90, 190, '#16184a', 16);
        pines(c, u, 960, 110, 220, '#0a0b28', 14);
        c.fillStyle = '#0a0b28'; c.fillRect(0, 1000 * u, n, n);
    }
}
function zoomed(c, n, zoom, draw) {
    c.save(); c.translate(n / 2, n / 2); c.scale(zoom, zoom); c.translate(-n / 2, -n / 2); draw(); c.restore();
}

// ------------------------------------------------------------------ A: the jar of fireflies
const jarIcon = {
    name: 'A · Lọ đom đóm',
    bg: (c, n) => night(c, n, { glow: [0.5, 0.58, '255,200,90', 0.55] }),
    fg: (c, n, zoom = 1) => zoomed(c, n, zoom, () => {
        const u = n / 1024, cx = n / 2, jw = 560 * u, jh = jw * 1.2, jy = 590 * u;
        vtint(c, 'jar_fill', cx, jy, jw, jh, mixn('#ffd23f', 0.18));
        c.save(); c.globalCompositeOperation = 'lighter';
        disc(c, cx, 700 * u, 220 * u, rad(c, cx, 700 * u, 0, 220 * u, [[0, 'rgba(255,236,160,0.35)'], [1, 'rgba(255,236,160,0)']]));
        c.restore();
        vtint(c, 'jar_beads', cx, jy, jw, jh, '#ffd23f');
        vec(c, 'jar_shine', cx, jy, jw, jh, 0.78);
        vec(c, 'jar_glass', cx, jy, jw, jh);
        // fireflies leaving the jar
        trail(c, [512, 300, 470, 190, 600, 170, 700, 120].map(v => v * u), 15 * u);
        firefly(c, 318 * u, 178 * u, 12 * u, '210,255,140');
        firefly(c, 812 * u, 268 * u, 10 * u);
        firefly(c, 210 * u, 330 * u, 8 * u);
        firefly(c, 846 * u, 470 * u, 7 * u, '210,255,140');
        firefly(c, 560 * u, 96 * u, 7 * u);
    }),
};

// ------------------------------------------------------------------ B: the King firefly (mascot)
// head and thorax, in the coordinates of the 96 x 96 king_top sprite but drawn for the icon: a bigger head with a
// face, smooth thorax (no dark spot), antennae out to the sides so the crown does not hide them
function kingBody(c) {
    c.lineCap = 'round'; c.strokeStyle = '#2a1d16'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(41, 20); c.quadraticCurveTo(24, 2, 5, 0); c.moveTo(55, 20); c.quadraticCurveTo(72, 2, 91, 0); c.stroke();
    for (const x of [5, 91]) {
        disc(c, x, 0, 9, rad(c, x, 0, 0, 9, [[0, 'rgba(255,220,110,0.6)'], [1, 'rgba(255,220,110,0)']]));
        disc(c, x, 0, 3.8, rad(c, x, 0, 0, 3.8, [[0, '#fffbe0'], [1, '#ffc23a']], x - 1, -1));
    }
    c.beginPath(); c.ellipse(48, 53, 21, 15.5, 0, 0, TAU);
    c.fillStyle = rad(c, 48, 53, 2, 24, [[0, '#ff9e6a'], [0.6, '#ea5a3c'], [1, '#b53424']], 43, 45); c.fill();
    c.strokeStyle = 'rgba(60,15,5,0.7)'; c.lineWidth = 1.5; c.stroke();
    c.fillStyle = 'rgba(255,255,255,0.32)'; c.beginPath(); c.ellipse(39, 47, 7.5, 3.6, -0.45, 0, TAU); c.fill();
    kingHead(c);
}
function kingHead(c) {
    c.beginPath(); c.ellipse(48, 29, 16.5, 14, 0, 0, TAU);
    c.fillStyle = lin(c, 0, 15, 0, 43, [[0, '#5a4432'], [1, '#1d140e']]); c.fill();
    c.strokeStyle = 'rgba(0,0,0,0.5)'; c.lineWidth = 1; c.stroke();
    for (const ex of [41.4, 54.6]) {
        disc(c, ex, 28.4, 5.9, '#ffffff');
        disc(c, ex + 0.7, 29.5, 3.7, '#16162a');
        disc(c, ex - 0.7, 27.4, 1.6, '#ffffff');
    }
    c.strokeStyle = '#f6cfa6'; c.lineWidth = 1.4; c.lineCap = 'round';
    c.beginPath(); c.arc(48, 34.2, 3.1, 0.3, Math.PI - 0.3); c.stroke();
    ellipse(c, 36.8, 35, 2.7, 1.7, 'rgba(255,120,120,0.5)'); ellipse(c, 59.2, 35, 2.7, 1.7, 'rgba(255,120,120,0.5)');
}
// the whole King (glow, wings, lit abdomen, body, crown), laid out as in the game (King at x 360) and centred at
// (cx, cy); s = pixels per game unit (the King is 120 units wide, 122 tall)
function drawKing(c, cx, cy, s) {
    const X = g => cx + (g - 360) * s, Y = g => cy + (g - 458) * s;
    vtint(c, 'glow', X(360), Y(486), 170 * s, 170 * s, '#ffc93a', 0.6);
    vec(c, 'king_wings', X(360), Y(462), 120 * s, 90 * s);
    vtint(c, 'king_abdomen', X(360), Y(492), 52 * s, 52 * s, '#ffd23f');
    c.save(); c.globalCompositeOperation = 'lighter';
    disc(c, X(360), Y(500), 24 * s, rad(c, X(360), Y(500), 0, 24 * s, [[0, 'rgba(255,244,180,0.8)'], [0.5, 'rgba(255,205,80,0.25)'], [1, 'rgba(255,205,80,0)']]));
    c.restore();
    c.save(); c.translate(X(324), Y(426)); c.scale(s * 0.75, s * 0.75); kingBody(c); c.restore();
    c.save(); c.translate(X(361), Y(420)); c.rotate(-0.1); vec(c, 'crown', 0, 0, 44 * s, 35 * s); c.restore();
}
const kingIcon = {
    name: 'B · Đom Đóm Chúa',
    bg: (c, n) => night(c, n, { glow: [0.5, 0.52, '255,190,80', 0.5], forest: true }),
    fg: (c, n, zoom = 1) => zoomed(c, n, zoom, () => {
        const u = n / 1024;
        drawKing(c, n / 2, n / 2, 6.4 * u);
        firefly(c, 150 * u, 210 * u, 9 * u, '210,255,140');
        firefly(c, 880 * u, 170 * u, 10 * u);
        firefly(c, 905 * u, 640 * u, 7 * u, '210,255,140');
        firefly(c, 120 * u, 600 * u, 7 * u);
    }),
};

// ------------------------------------------------------------------ C: the picture being lit (the puzzle itself)
const HEART = ['.XX...XX.', 'XXXX.XXXX', 'XXXXXXXXX', 'XXXXXXXXX', '.XXXXXXX.', '..XXXXX..', '...XXX...', '....X....'];
const pictureIcon = {
    name: 'C · Bức tranh thắp sáng',
    bg: (c, n) => night(c, n, { glow: [0.5, 0.6, '255,90,110', 0.4] }),
    fg: (c, n, zoom = 1) => zoomed(c, n, zoom, () => {
        const u = n / 1024, st = 98 * u, x0 = n / 2 - 4 * st, y0 = 560 * u - 3.5 * st;
        HEART.forEach((row, r) => [...row].forEach((ch, k) => {
            if (ch !== 'X') return;
            const x = x0 + k * st, y = y0 + r * st, lit = r >= 3 || (r === 2 && k <= 4);
            const col = (r === 1 && (k === 1 || k === 6)) || (r === 2 && (k === 1 || k === 2)) ? '#ff9db2' : '#ff5a6e';
            if (lit) {
                vtint(c, 'glow', x, y, st * 1.15, st * 1.15, col, 0.55);
                vtint(c, 'dot', x, y, st * 0.8, st * 0.8, col);
                vec(c, 'core', x, y, st * 0.38, st * 0.38, 0.8);
            } else vtint(c, 'dot', x, y, st * 0.5, st * 0.5, col, 0.38);
        }));
        trail(c, [930, 120, 860, 220, 700, 160, x0 / u + 5 * 98, y0 / u + 2 * 98 - 6].map(v => v * u), 15 * u);
        firefly(c, 140 * u, 150 * u, 8 * u, '210,255,140');
        firefly(c, 870 * u, 860 * u, 7 * u);
    }),
};

const CONCEPTS = { a: jarIcon, b: kingIcon, c: pictureIcon };

// ------------------------------------------------------------------ render, preview, save
function render(k, n = 1024, zoom = 1, layers = 'both') {
    const b = cv(n, n), c = b.getContext('2d'), d = CONCEPTS[k];
    if (layers !== 'fg') d.bg(c, n);
    if (layers !== 'bg') d.fg(c, n, zoom);
    return b;
}
// good downscaling: halve step by step, then the last step
function shrink(src, size) {
    let b = src;
    while (b.width / 2 >= size) {
        const h = cv(b.width / 2, b.height / 2), hc = h.getContext('2d');
        hc.imageSmoothingQuality = 'high'; hc.drawImage(b, 0, 0, h.width, h.height); b = h;
    }
    const o = cv(size, size), oc = o.getContext('2d');
    oc.imageSmoothingQuality = 'high'; oc.drawImage(b, 0, 0, size, size);
    return o;
}
// 'play' = Google Play (corners 20%), 'squircle' = many Android/iOS launchers, 'circle' = Pixel-style launchers
function shapePath(c, x, y, s, shape) {
    if (shape === 'circle') { c.beginPath(); c.arc(x + s / 2, y + s / 2, s / 2, 0, TAU); return; }
    rr(c, x, y, s, s, s * (shape === 'play' ? 0.2 : 0.3));
}
function masked(c, img, x, y, s, shape) {
    c.save(); shapePath(c, x, y, s, shape); c.clip(); c.drawImage(shrink(img, s), x, y, s, s); c.restore();
}
function label(c, text, x, y, ink, px = 20) {
    c.fillStyle = ink; c.font = `${px}px "Segoe UI", Roboto, sans-serif`; c.textAlign = 'center'; c.fillText(text, x, y);
}
function drawSheet() {
    const keys = Object.keys(CONCEPTS), CW = 450, W = 20 + keys.length * CW, H = 1080;
    const el = document.getElementById('sheet'); el.width = W; el.height = H;
    const c = el.getContext('2d');
    c.fillStyle = '#1d1d22'; c.fillRect(0, 0, W, H);
    keys.forEach((k, i) => {
        const x0 = 20 + i * CW, full = render(k), adaptive = render(k, 1024, 0.8);
        c.fillStyle = '#f2f2f2'; c.font = 'bold 26px "Segoe UI", sans-serif'; c.textAlign = 'left'; c.fillText(CONCEPTS[k].name, x0 + 25, 44);
        c.fillStyle = '#9aa'; c.font = '16px "Segoe UI", sans-serif'; c.fillText('Google Play', x0 + 25, 444);
        c.save(); c.shadowColor = 'rgba(0,0,0,0.6)'; c.shadowBlur = 18; c.shadowOffsetY = 6;
        shapePath(c, x0 + 25, 64, 360, 'play'); c.fillStyle = '#000'; c.fill(); c.restore();
        masked(c, full, x0 + 25, 64, 360, 'play');
        [['#34507a', '#101a2e', '#ffffff'], ['#eef2f8', '#c6d3e6', '#20242c']].forEach(([top, bottom, ink], j) => {
            const y = 470 + j * 300;
            c.fillStyle = lin(c, 0, y, 0, y + 280, [[0, top], [1, bottom]]); rr(c, x0 + 10, y, 400, 280, 22); c.fill();
            masked(c, adaptive, x0 + 34, y + 22, 112, 'circle'); label(c, 'Đom Đóm', x0 + 90, y + 160, ink);
            masked(c, adaptive, x0 + 168, y + 22, 112, 'squircle'); label(c, 'Đom Đóm', x0 + 224, y + 160, ink);
            masked(c, full, x0 + 302, y + 22, 84, 'play');
            masked(c, adaptive, x0 + 40, y + 196, 56, 'circle'); masked(c, adaptive, x0 + 120, y + 196, 48, 'squircle');
            masked(c, full, x0 + 188, y + 204, 32, 'play'); masked(c, full, x0 + 236, y + 208, 24, 'play');
            label(c, '56 · 48 · 32 · 24 px', x0 + 336, y + 228, ink, 14);
        });
    });
    return el;
}
async function post(name, canvas) {
    const blob = await new Promise(r => name.endsWith('.jpg') ? canvas.toBlob(r, 'image/jpeg', 0.92) : canvas.toBlob(r, 'image/png'));
    const r = await fetch('/__save/' + name, { method: 'POST', body: blob });
    if (!r.ok) throw new Error(name + ': HTTP ' + r.status);
    return `${name} ${canvas.width}x${canvas.height} ${blob.size}`;
}
window.SAVE_CONCEPTS = async function () {
    const out = [await post('concepts.png', drawSheet())];
    for (const k in CONCEPTS) out.push(await post(`concept-${k}.png`, shrink(render(k), 512)));
    return out;
};
// rounded corners with transparent outside, for icons shown as they are (browser tab, desktop shortcut)
function rounded(img, size) {
    const o = cv(size, size), c = o.getContext('2d');
    shapePath(c, 0, 0, size, 'play'); c.clip(); c.drawImage(shrink(img, size), 0, 0);
    return o;
}
// The final set of one direction, saved into design/icon:
//   icon-1024.png        master picture (feature graphic, social posts, later sizes)
//   play-icon-512.png    Google Play listing: square, full bleed; Google rounds the corners itself
//   adaptive-fg-432.png  Android adaptive icon, foreground layer (subject inside the 66 dp safe circle)
//   adaptive-bg-432.png  Android adaptive icon, background layer
//   web-*.png            the web build (copied into cocos/DomDom/build-templates/web-mobile/icons):
//                        maskable-512 (subject inside the 80 % safe circle), icon-512/192 (rounded),
//                        apple-touch-icon 180 (full bleed, iOS rounds it), favicon 64 (rounded)
window.SAVE_ICONS = async function (k = 'b') {
    const full = render(k), maskable = render(k, 1024, 0.82);
    return [
        await post('icon-1024.png', full),
        await post('play-icon-512.png', shrink(full, 512)),
        await post('adaptive-fg-432.png', shrink(render(k, 1024, 0.6, 'fg'), 432)),
        await post('adaptive-bg-432.png', shrink(render(k, 1024, 1, 'bg'), 432)),
        await post('web-maskable-512.png', shrink(maskable, 512)),
        await post('web-icon-512.png', rounded(full, 512)),
        await post('web-icon-192.png', rounded(full, 192)),
        await post('web-apple-touch-icon.png', shrink(full, 180)),
        await post('web-favicon-64.png', rounded(full, 64)),
    ];
};

// ------------------------------------------------------------------ Google Play feature graphic (1024 x 500)
// Play shows it on top of the listing, sometimes cropped at the sides: keep the King and the title away from the edges.
function jarLit(c, x, bottom, w, col) {
    const h = w * 1.2, y = bottom - h / 2;
    vtint(c, 'glow', x, y + h * 0.1, w * 2, w * 2, col, 0.65);
    vtint(c, 'jar_fill', x, y, w, h, mixn(col, 0.18));
    vtint(c, 'jar_beads', x, y, w, h, col);
    vec(c, 'jar_shine', x, y, w, h, 0.78);
    vec(c, 'jar_glass', x, y, w, h);
}
function title(c, text, x, y, px, maxW) {
    const font = p => `900 ${p}px "Segoe UI Black", "Segoe UI", Arial, sans-serif`;
    c.save(); c.textAlign = 'center'; c.lineJoin = 'round';
    c.font = font(px); px = Math.min(px, px * maxW / c.measureText(text).width); c.font = font(px);
    c.shadowColor = 'rgba(255,180,50,0.8)'; c.shadowBlur = 34; c.fillStyle = '#ffc83a'; c.fillText(text, x, y);
    c.shadowColor = 'rgba(0,0,0,0)';
    c.lineWidth = px * 0.13; c.strokeStyle = '#3d1d02'; c.strokeText(text, x, y);
    c.fillStyle = lin(c, 0, y - px * 0.75, 0, y, [[0, '#fff7cc'], [0.45, '#ffd24d'], [1, '#e48c00']]); c.fillText(text, x, y);
    c.restore();
}
function drawFeature(c, W = 1024, H = 500) {
    c.fillStyle = lin(c, 0, 0, 0, H, [[0, '#060a28'], [0.5, '#141b55'], [0.8, '#29236a'], [1, '#14123e']]);
    c.fillRect(0, 0, W, H);
    seed = 31;
    for (let i = 0; i < 150; i++) {
        const x = rnd() * W, y = rnd() * H * 0.78, r = 0.6 + rnd() * 1.5;
        disc(c, x, y, r, `rgba(225,232,255,${0.25 + rnd() * 0.55})`);
    }
    const mx = 944, my = 80;
    disc(c, mx, my, 160, rad(c, mx, my, 20, 160, [[0, 'rgba(255,236,190,0.26)'], [1, 'rgba(255,226,170,0)']]));
    disc(c, mx, my, 30, rad(c, mx, my, 1, 30, [[0, '#fffbe8'], [0.7, '#f7ecc4'], [1, '#e8d79c']], mx - 8, my - 9));
    disc(c, 290, 265, 300, rad(c, 290, 265, 0, 300, [[0, 'rgba(255,190,80,0.45)'], [0.45, 'rgba(255,190,80,0.14)'], [1, 'rgba(255,190,80,0)']]));
    disc(c, 708, 240, 330, rad(c, 708, 240, 0, 330, [[0, 'rgba(255,200,120,0.13)'], [1, 'rgba(255,200,120,0)']]));
    seed = 5;
    pines(c, 1, 392, 70, 150, '#17194c', 22);
    for (let i = 0; i < 14; i++) {
        const x = rnd() * W, y = 400 + rnd() * 60, r = 70 + rnd() * 110;
        c.save(); c.translate(x, y); c.scale(1, 0.3);
        disc(c, 0, 0, r, rad(c, 0, 0, 0, r, [[0, 'rgba(170,160,255,0.08)'], [1, 'rgba(170,160,255,0)']]));
        c.restore();
    }
    pines(c, 1, 446, 80, 160, '#0a0b28', 20);
    c.fillStyle = '#0a0b28'; c.fillRect(0, 486, W, H - 486);
    // lit jars on a plank under the title, fireflies rising from them
    nine(c, 'plank', 540, 430, 336, 18);
    [['#ffd23f', 582], ['#ff5a5f', 666], ['#6fd3ff', 750], ['#7be08a', 834]].forEach(([col, x]) => jarLit(c, x, 434, 72, col));
    trail(c, [666, 346, 656, 324, 632, 312, 624, 292], 6);
    trail(c, [834, 346, 844, 326, 870, 316, 878, 294], 5, '210,255,140');
    for (const [x, y, r, rgb] of [[468, 96, 6], [70, 120, 5, '210,255,140'], [520, 360, 4], [985, 300, 5, '210,255,140'], [110, 410, 4], [450, 440, 5]]) firefly(c, x, y, r, rgb);
    drawKing(c, 288, 262, 3.15);
    title(c, 'Đom Đóm', 708, 214, 118, 430);
    c.save(); c.font = '600 30px "Segoe UI", Arial, sans-serif'; c.textAlign = 'center';
    c.shadowColor = 'rgba(0,0,0,0.6)'; c.shadowBlur = 6; c.shadowOffsetY = 2;
    c.fillStyle = '#ffeccb'; c.fillText('Thắp sáng bức tranh đêm', 708, 268); c.restore();
}
// feature-graphic.jpg: what to upload (Play wants JPEG or a PNG without alpha, exactly 1024 x 500)
window.SAVE_FEATURE = async function () {
    const b = cv(1024, 500); drawFeature(b.getContext('2d'));
    const el = document.getElementById('sheet'); el.width = 1024; el.height = 500; el.getContext('2d').drawImage(b, 0, 0);
    return [await post('feature-graphic.jpg', b)];
};
drawSheet();
