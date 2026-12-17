// Scratch page: renders pieces one by one to look at them while modelling. window.SAVE_PNG(name, canvas) keeps one.
import { stage, front, shoot, cv, halo, toPx } from './studio.js';
import { firefly } from './firefly.js';

const out = document.getElementById('out');
function show(c, label) { const d = document.createElement('div'); d.style.display = 'inline-block'; d.appendChild(c); d.appendChild(document.createTextNode(label || '')); out.appendChild(d); return c; }

window.SAVE_PNG = async (name, canvas) => {
    const b = await new Promise(r => canvas.toBlob(r, 'image/png'));
    const r = await fetch('/__save/' + name + '.png', { method: 'POST', body: b });
    return r.status + ' ' + b.size;
};

window.mascot = (o = {}, w = 384, h = 384) => {
    const s = stage({ span: 3.5 });
    const f = firefly(o); s.add(f);
    const cam = front(w, h, 5.2, 0.15, { fov: 22, tilt: 0.1, yaw: o.yaw || 0 });
    const c = shoot(s, cam, w, h);
    if (!o.noGlow) {
        const [x, y] = toPx(cam, w, h, f.userData.lanternAt), g = c.getContext('2d');
        halo(g, x, y, w * 0.34, 'rgba(255,236,110,A)', 0.55, 'destination-over');
        halo(g, x, y, w * 0.12, 'rgba(255,250,200,A)', 0.35);
    }
    return c;
};

window.sheet = async () => {
    const W = 384, list = [['violet', 'happy'], ['blue', 'happy'], ['charcoal', 'happy'], ['violet', 'joy'], ['blue', 'sad'], ['charcoal', 'wow']];
    const sh = cv(W * 3, W * 2), g = sh.getContext('2d');
    g.fillStyle = '#121838'; g.fillRect(0, 0, sh.width, sh.height);
    list.forEach(([look, mood], i) => {
        const c = window.mascot({ look, mood, crown: i === 0, cheer: mood === 'joy' });
        const x = (i % 3) * W, y = Math.floor(i / 3) * W;
        g.drawImage(c, x, y);
    });
    show(sh);
    return await window.SAVE_PNG('mascot-sheet', sh);
};

import * as P from './pieces.js';
window.P = P;
window.pieces = async (k = 2) => {
    const items = [
        ['frame', P.frame(k)], ['cabinet', P.cabinet(k)], ['shelf', P.shelf(k)], ['slot', P.slot(k)], ['plank', P.plank(k)],
        ['jar_fill', P.jarFill(k)], ['jar_beads', P.jarBeads(0, k)], ['jar_shine', P.jarShine(0, k)], ['jar_rims', P.jarRims(0, k)], ['jar_glass', P.jarGlass(k)],
        ['dot', P.dot(k)], ['coin', P.coin(k)], ['btn', P.btn(k)], ['btn_gloss', P.btnGloss(k)], ['orb', P.orb(k)], ['orb_gloss', P.orbGloss(k)], ['panel', P.panel(k)],
    ];
    const W = 1600, sh = cv(W, 1500), g = sh.getContext('2d');
    g.fillStyle = '#2a2d48'; g.fillRect(0, 0, W, sh.height);
    let x = 10, y = 10, rowH = 0;
    for (const [n, c] of items) {
        if (x + c.width > W) { x = 10; y += rowH + 30; rowH = 0; }
        g.drawImage(c, x, y); g.fillStyle = '#fff'; g.font = '14px sans-serif'; g.fillText(n, x, y + c.height + 16);
        x += c.width + 14; rowH = Math.max(rowH, c.height);
    }
    // tinted jars as the game draws them
    const tintTo = (src, col, a = 1) => { const b = cv(src.width, src.height), c = b.getContext('2d'); c.drawImage(src, 0, 0); c.globalCompositeOperation = 'multiply'; c.fillStyle = col; c.fillRect(0, 0, b.width, b.height); c.globalCompositeOperation = 'destination-in'; c.globalAlpha = a; c.drawImage(src, 0, 0); return b; };
    const fill = P.jarFill(k), beads = [P.jarBeads(0, k), P.jarBeads(1, k)], shine = [P.jarShine(0, k), P.jarShine(1, k)], rims = [P.jarRims(0, k), P.jarRims(1, k)], glass = P.jarGlass(k);
    const mixN = (hex, t) => { const n = parseInt(hex.slice(1), 16), a = [n >> 16, (n >> 8) & 255, n & 255], b = [11, 16, 48]; return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(',')})`; };
    const cols = ['#ffd23f', '#ff5a5f', '#2e7d4f', '#1b2550', '#a1887f', '#ff7aa8', '#5ab0ff', '#fff4e0'];
    y += rowH + 40; x = 10;
    cols.forEach((col, i) => {
        for (const dim of [false, true]) {
            const X = x + i * 190, Y = y + (dim ? 200 : 0), two = i % 2, n = parseInt(col.slice(1), 16), dark = ((n >> 16) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11) < 80;
            g.globalAlpha = 1;
            g.drawImage(tintTo(fill, mixN(col, dim ? 0.6 : 0.18)), X, Y, 150, 180);
            g.drawImage(tintTo(beads[two], dim ? mixN(col, 0.45) : col), X, Y, 150, 180);
            if (!dim && !dark) { g.globalAlpha = 0.78; g.drawImage(shine[two], X, Y, 150, 180); }
            if (dark) { g.globalAlpha = dim ? 0.24 : 0.5; g.drawImage(rims[two], X, Y, 150, 180); }
            g.globalAlpha = 1;
            g.drawImage(dim ? tintTo(glass, '#808080') : glass, X, Y, 150, 180);
        }
    });
    show(sh);
    return await window.SAVE_PNG('pieces-sheet', sh);
};

import { background } from './scenery.js';
window.bg = async (k = 1) => { const c = background(k); show(c); return await window.SAVE_PNG('bg-test', c); };

import { renderAll } from './build.js';
window.fliers = async (k = 2) => {
    const all = await renderAll(k);
    const tintTo = (src, col) => { const b = cv(src.width, src.height), c = b.getContext('2d'); c.drawImage(src, 0, 0); c.globalCompositeOperation = 'multiply'; c.fillStyle = col; c.fillRect(0, 0, b.width, b.height); c.globalCompositeOperation = 'destination-in'; c.drawImage(src, 0, 0); return b; };
    const cols = ['#ffd23f', '#ff5a5f', '#2e7d4f', '#5ab0ff', '#ff7aa8', '#fff4e0'];
    const sh = cv(1200, 420), g = sh.getContext('2d');
    g.fillStyle = '#121838'; g.fillRect(0, 0, sh.width, sh.height);
    cols.forEach((col, i) => {
        const x = 100 + i * 190, y = 220, S = 120;
        g.save(); g.translate(x, y); g.rotate(i % 2 ? 0.5 : -0.3);
        g.globalCompositeOperation = 'lighter';
        g.globalAlpha = 0.8; g.drawImage(tintTo(all.trail.canvas, col), -S * 0.25, -S * 0.15, S * 0.5, S * 1.6);
        g.globalAlpha = 0.6; g.drawImage(tintTo(all.glow.canvas, col), -S, -S * 0.9, S * 2, S * 2);
        g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
        g.drawImage(all.ff_wings.canvas, -S / 2, -S / 2, S, S);
        g.drawImage(tintTo(all.ff_tail.canvas, col), -S / 2, -S / 2, S, S);
        g.drawImage(all.ff_body.canvas, -S / 2, -S / 2, S, S);
        g.restore();
        // small, as in the game (36 px)
        const s = 36; g.save(); g.translate(x, 380);
        g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.6; g.drawImage(tintTo(all.glow.canvas, col), -s, -s * 0.9, s * 2, s * 2);
        g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
        g.drawImage(all.ff_wings.canvas, -s / 2, -s / 2, s, s); g.drawImage(tintTo(all.ff_tail.canvas, col), -s / 2, -s / 2, s, s); g.drawImage(all.ff_body.canvas, -s / 2, -s / 2, s, s);
        g.restore();
    });
    show(sh);
    return await window.SAVE_PNG('fliers', sh);
};

import { boostSheet } from './boosts.js';
window.boosts = async (k = 2) => { const c = boostSheet(k); show(c); return await window.SAVE_PNG('boosts', c); };

// the small pictures redrawn in 3D (extras.js) next to the old 2D ones, and a win popup made of them
import { EXTRAS } from './extras.js';
function nine(g, img, sl, x, y, w, h, k) {
    const s = sl * k, W = img.width, H = img.height, d = sl;
    const src = [[0, s], [s, W - 2 * s], [W - s, s]], srcY = [[0, s], [s, H - 2 * s], [H - s, s]];
    const dst = [[x, d], [x + d, w - 2 * d], [x + w - d, d]], dstY = [[y, d], [y + d, h - 2 * d], [y + h - d, d]];
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) g.drawImage(img, src[i][0], srcY[j][0], src[i][1], srcY[j][1], dst[i][0], dstY[j][0], dst[i][1], dstY[j][1]);
}
window.extras = async (k = 2) => {
    const map = await (await fetch('legacy/atlas_map.json')).json();
    const img = new Image(); img.src = 'legacy/atlas.png'; await img.decode();
    const old = n => { const f = map.frames[n], c = cv(f.w * k, f.h * k); c.getContext('2d').drawImage(img, f.x, f.y, f.w, f.h, 0, 0, f.w * k, f.h * k); return c; };
    const neu = {}; for (const n in EXTRAS) neu[n] = EXTRAS[n][3](k);
    const sh = cv(1900, 900), g = sh.getContext('2d');
    g.fillStyle = '#141a44'; g.fillRect(0, 0, sh.width, sh.height);
    g.fillStyle = '#ccd'; g.font = '16px sans-serif';
    // row of pairs: old | new, at 1.4x the size the game shows them
    const show2 = { jar_hidden: [104, 125], bulb: [64, 64], card: [150, 150], star: [96, 96], star_off: [96, 96], gift: [80, 80], lock: [64, 64], hand: [78, 100] };
    let x = 20;
    for (const n in EXTRAS) {
        const [w, h] = show2[n];
        g.fillText(n, x, 26);
        g.drawImage(old(n), x, 40, w, h); g.drawImage(neu[n], x + w + 8, 40, w, h);
        g.fillText('cũ', x, 60 + 140 + 4); g.fillText('mới', x + w + 8, 60 + 140 + 4);
        x += w * 2 + 34;
    }
    // win popup mock-ups at half size: old and new
    for (const [ox, pick, label] of [[20, old, 'cũ'], [700, n => neu[n], 'mới']]) {
        const W = 620 / 2, H = 540 / 2, y0 = 260;
        g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(ox, y0, W + 40, H + 40);
        nine(g, pick('card'), 62 / 2, ox + 20, y0 + 20, W, H, k * 2);
        g.fillStyle = '#ffd24a'; g.font = 'bold 22px sans-serif'; g.textAlign = 'center'; g.fillText('Thắp sáng xong!', ox + 20 + W / 2, y0 + 62);
        for (let i = 0; i < 3; i++) { const big = i === 1 ? 1.15 : 1, sz = 55 * big; g.drawImage(pick(i < 2 ? 'star' : 'star_off'), ox + 20 + W / 2 - 62 + i * 62 - sz / 2, y0 + 20 + H / 2 - 50 - (i === 1 ? 7 : 0) - sz / 2, sz, sz); }
        g.drawImage(pick('gift'), ox + 20 + W - 70, y0 + 20 + H - 80, 40, 40);
        g.drawImage(pick('lock'), ox + 20 + 30, y0 + 20 + H - 76, 30, 30);
        g.drawImage(pick('hand'), ox + 20 + W / 2 - 20, y0 + 20 + H - 100, 39, 50);
        g.textAlign = 'left'; g.fillStyle = '#ccd'; g.font = '16px sans-serif'; g.fillText(label, ox, y0 - 8);
    }
    // jars on a shelf: hidden jar old/new next to a real jar position
    g.drawImage(old('jar_hidden'), 1420, 300, 150, 180); g.drawImage(neu.jar_hidden, 1600, 300, 150, 180);
    g.drawImage(neu.jar_hidden, 1600, 520, 150, 180);
    g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = 'rgb(140,140,150)'; g.fillRect(1600, 520, 150, 180); g.restore();
    g.fillText('lọ "?" cũ / mới, dưới: mới khi chưa với tới (tô xám)', 1420, 290);
    show(sh);
    return await window.SAVE_PNG('extras', sh);
};

// the digit sprites (digits.js): big, then as the game shows them on jar badges, vine tags and pads
import { DIGITS } from './digits.js';
window.digits = async (k = 2) => {
    const map = await (await fetch('legacy/atlas_map.json')).json();
    const img = new Image(); img.src = 'legacy/atlas.png'; await img.decode();
    const old = n => { const f = map.frames[n], c = cv(f.w * k, f.h * k); c.getContext('2d').drawImage(img, f.x, f.y, f.w, f.h, 0, 0, f.w * k, f.h * k); return c; };
    const D = {}; for (let n = 0; n < 10; n++) D[n] = DIGITS['digit_' + n][3](k);
    const tint = (c, col) => {
        const t = cv(c.width, c.height), g = t.getContext('2d');
        g.drawImage(c, 0, 0); g.globalCompositeOperation = 'multiply'; g.fillStyle = col; g.fillRect(0, 0, t.width, t.height);
        g.globalCompositeOperation = 'destination-in'; g.drawImage(c, 0, 0); return t;
    };
    // a number of height h (px) centred on (x, y), like the game will lay them out
    const num = (g, str, x, y, h, col) => {
        const cs = [...str].map(ch => tint(D[ch], col)), ws = cs.map(c => c.width / c.height * h), tw = ws.reduce((a, b) => a + b, 0) - (cs.length - 1) * h * 0.06;
        let cx = x - tw / 2;
        cs.forEach((c, i) => { g.drawImage(c, cx, y - h / 2, ws[i], h); cx += ws[i] - h * 0.06; });
    };
    const sh = cv(1500, 620), g = sh.getContext('2d');
    g.fillStyle = '#141a44'; g.fillRect(0, 0, sh.width, sh.height);
    g.fillStyle = '#ccd'; g.font = '16px sans-serif';
    g.fillText('digit_0 … digit_9 ở cỡ HD (cao 128), khung mỗi chữ vẽ viền đỏ mảnh', 20, 24);
    let x = 20;
    for (let n = 0; n < 10; n++) { g.drawImage(D[n], x, 40); g.strokeStyle = 'rgba(255,80,80,0.5)'; g.strokeRect(x + 0.5, 40.5, D[n].width - 1, D[n].height - 1); x += D[n].width + 14; }
    // in game: badge on a jar (number #1b2550), vine tag (white), next to the old text labels
    g.fillText('Trong game, cỡ thật: trái là nhãn chữ cũ, phải là chữ số hình (×1 và phóng ×3 để soi)', 20, 210);
    const rows = [['8', 15], ['12', 15], ['47', 18], ['5', 20], ['105', 14]];
    for (const [z, zoom] of [[1, 250], [3, 360]]) {
        let bx = 20;
        rows.forEach(([str, fs]) => {
            // jar badge
            const bw = 32 * z, bh = 23 * z, by = zoom - (z === 1 ? 20 : 0);
            g.drawImage(old('badge'), bx, by, bw, bh);
            g.fillStyle = '#1b2550'; g.font = `bold ${fs * z}px Arial`; g.textAlign = 'center'; g.textBaseline = 'middle';
            g.fillText(str, bx + bw / 2, by + bh / 2 + 1);
            g.drawImage(old('badge'), bx + bw + 6 * z, by, bw, bh);
            num(g, str, bx + bw * 1.5 + 6 * z, by + bh / 2, fs * z * 0.95, '#1b2550');
            // vine tag
            const t = 30 * z, tx = bx + 2 * bw + 18 * z;
            g.drawImage(old('tag'), tx, by - 4 * z, t, t);
            g.fillStyle = '#fff'; g.font = `bold ${(fs + 3) * z}px Arial`; g.fillText(str, tx + t / 2, by - 4 * z + t / 2 + 1);
            g.drawImage(old('tag'), tx + t + 6 * z, by - 4 * z, t, t);
            num(g, str, tx + t * 1.5 + 6 * z, by - 4 * z + t / 2, (fs + 3) * z * 0.95, '#ffffff');
            g.textAlign = 'left'; g.textBaseline = 'alphabetic';
            bx += (2 * bw + 2 * t + 40) * z * (z === 1 ? 1.6 : 1) / (z === 1 ? 1 : 1.0) + (z === 1 ? 40 : 30);
        });
        if (z === 3) break;
    }
    g.fillStyle = '#ccd'; g.font = '16px sans-serif';
    show(sh);
    return await window.SAVE_PNG('digits', sh);
};

// the last small pictures (last.js): old | new, then as the game shows them (jar with vines and tag, count badge,
// round buttons, the pad to buy next to a pad, the logo on the title background)
import { LAST } from './last.js';
import * as PC from './pieces.js';
import { DIGITS as DG } from './digits.js';
import { background as BG } from './scenery.js';
window.last = async (k = 2) => {
    const map = await (await fetch('legacy/atlas_map.json')).json();
    const img = new Image(); img.src = 'legacy/atlas.png'; await img.decode();
    const old = n => { const f = map.frames[n], c = cv(f.w * k, f.h * k); c.getContext('2d').drawImage(img, f.x, f.y, f.w, f.h, 0, 0, f.w * k, f.h * k); return c; };
    const neu = {}; for (const n in LAST) neu[n] = LAST[n][3](k);
    const tint = (c, col, a = 1) => { const o = cv(c.width, c.height), g = o.getContext('2d'); g.drawImage(c, 0, 0); g.globalCompositeOperation = 'multiply'; g.fillStyle = col; g.fillRect(0, 0, o.width, o.height); g.globalCompositeOperation = 'destination-in'; g.globalAlpha = a; g.drawImage(c, 0, 0); return o; };
    const num = (g, n, h, cx, cy, col) => {                       // digits as the game draws them (mkCount)
        const ds = String(n).split('').map(d => tint(DG['digit_' + d][3](k), col));
        const ws = ds.map(d => d.width / d.height * h), gap = h * 0.04, tw = ws.reduce((a, b) => a + b, 0) + gap * (ds.length - 1);
        let x = cx - tw / 2; ds.forEach((d, i) => { g.drawImage(d, x, cy - h / 2, ws[i], h); x += ws[i] + gap; });
    };
    const sh = cv(1500, 980), g = sh.getContext('2d');
    g.fillStyle = '#141a44'; g.fillRect(0, 0, sh.width, sh.height);
    g.fillStyle = '#ccd'; g.font = '16px sans-serif';
    // old | new at 1.5x the size the game uses on a 720-wide screen
    const show = { vines: [120, 138], tag: [62, 62], badge: [62, 44], gear: [62, 62], restart: [62, 62], slot_buy: [96, 96], logo_title: [390, 120] };
    let x = 20, y = 30;
    for (const n in LAST) {
        const [w, h] = show[n];
        if (x + w * 2 + 30 > sh.width) { x = 20; y += 190; }
        g.fillText(n, x, y);
        const bgc = n === 'gear' || n === 'restart' ? '#5b6bd6' : null;
        for (const [i, c] of [[0, old(n)], [1, neu[n]]]) {
            const px = x + i * (w + 8);
            if (bgc) { g.fillStyle = bgc; g.beginPath(); g.arc(px + w / 2, y + 14 + h / 2, w * 0.62, 0, 7); g.fill(); g.fillStyle = '#ccd'; }
            g.drawImage(c, px, y + 14, w, h);
            g.fillText(i ? 'mới' : 'cũ', px, y + 14 + h + 18);
        }
        x += w * 2 + 44;
    }
    // in the game: jars 110 px (s), as on a phone at 1.5x
    const jar = (col, s, cx, by) => {                           // like makeJar, bottom at by
        const jw = s * 0.86, jh = jw * 1.2, top = by - jh;
        g.drawImage(tint(PC.jarFill(k), col), cx - jw / 2, top, jw, jh);
        g.drawImage(tint(PC.jarBeads(0, k), col), cx - jw / 2, top, jw, jh);
        g.drawImage(PC.jarShine(0, k), cx - jw / 2, top, jw, jh);
        g.drawImage(PC.jarGlass(k), cx - jw / 2, top, jw, jh);
    };
    y = 470;
    g.fillText('trong game', 20, y - 10);
    for (const [vi, VN] of [[0, old], [1, n => neu[n]]]) {
        const ox = 20 + vi * 560, s = 150;
        g.fillStyle = '#3a2416'; g.fillRect(ox, y, 540, 210);              // the cabinet shelf
        // 1) jar with vines and tag
        let cx = ox + 90, by = y + 190;
        jar('#ff5fa2', s, cx, by);
        { const jw = s * 0.92, jh = jw * 1.15; g.drawImage(VN('vines'), cx - jw / 2, by - jh, jw, jh); }
        { const t = s * 0.4, ty = by - s / 2 + s * 0.04; g.drawImage(VN('tag'), cx - t / 2, ty - t / 2, t, t); num(g, 3, s * 0.24 * 0.9, cx, ty + s * 0.01, '#ffffff'); }
        // 2) jar with its count badge
        cx = ox + 260; jar('#3fb6ff', s, cx, by);
        { const bx = cx + s * 0.29, byy = by - s / 2 + s * 0.33; g.drawImage(VN('badge'), bx - s * 0.21, byy - s * 0.15, s * 0.42, s * 0.3); num(g, 9, s * 0.2 * 0.9, bx, byy - s * 0.008, '#1b2550'); }
        // 3) the pad to buy next to a pad
        cx = ox + 440; const P = 96 * 1.1;
        g.drawImage(VN('slot_buy'), cx - P / 2, y + 20, P, P);
        g.fillStyle = '#ffe9c8'; g.font = 'bold 28px sans-serif'; g.textAlign = 'center'; g.fillText('+1', cx, y + 20 + P / 2 - 4);
        g.drawImage(PC.coin(k), cx - 16 * 1.1 - 12, y + 20 + P / 2 + 8, 24, 24); g.fillStyle = '#ffd24a'; g.font = 'bold 20px sans-serif'; g.fillText('30', cx + 14, y + 20 + P / 2 + 27);
        g.drawImage(PC.slot(k), cx - P / 2, y + 20 + P + 6, P * 0.6, P * 0.6);
        g.textAlign = 'left'; g.font = '16px sans-serif'; g.fillStyle = '#ccd';
        // 4) round buttons with the icons
        for (const [i, n] of [[0, 'gear'], [1, 'restart']]) {
            const r = 76, bx = ox + 380 + i * 90, byy = y + 160;
            g.drawImage(tint(PC.orb(k), '#5b6bd6'), bx - r / 2, byy - r / 2, r, r); g.drawImage(PC.orbGloss(k), bx - r / 2, byy - r / 2, r, r);
            g.drawImage(VN(n), bx - r * 0.25, byy - r * 0.27, r * 0.5, r * 0.5);
        }
        g.fillText(vi ? 'mới' : 'cũ', ox, y + 230);
    }
    // the logo on the title background
    const bg = BG(1), lw = 520, lh = 160;
    for (const [vi, VN] of [[0, old], [1, n => neu[n]]]) {
        const ox = 20 + vi * 740, oy = 720;
        g.drawImage(bg, 0, bg.height * 0.3, bg.width, bg.height * 0.22, ox, oy, 700, 230);
        g.drawImage(VN('logo_title'), ox + 90, oy + 35, lw, lh);
    }
    document.getElementById('out').innerHTML = ''; show2(sh);
    function show2(c) { c.style.width = '100%'; document.getElementById('out').appendChild(c); }
    window.__last = sh;                                        // SAVE_PNG would write into the game's art folder
    return 'ok';
};

// the title screen's forest (forest.js): the title screen with the stand-ins of today | with the new pictures, then each
// picture at 2x and the round buttons (old icon | new). Saved by an art3d-preview server (SaveDir downloads), never
// into the game's art folder.
import { FOREST } from './forest.js';
window.forest = async (k = 2) => {
    const neu = {}; for (const n in FOREST) neu[n] = FOREST[n][3](k);
    const ART = '/cocos/DomDom/assets/resources/art/';
    const { lights, decors } = await (await fetch('/downloads/forest-lights.json')).json();
    const map = await (await fetch(ART + 'atlas_hd_map.json')).json();
    const atlas = new Image(); atlas.src = ART + 'atlas_hd.png'; await atlas.decode();
    const bg = new Image(); bg.src = ART + 'bg_hd.jpg'; await bg.decode();
    const A = n => { const f = map.frames[n], c = cv(f.w, f.h); c.getContext('2d').drawImage(atlas, f.x, f.y, f.w, f.h, 0, 0, f.w, f.h); return c; };
    const tint = (c, col, a = 1) => { const o = cv(c.width, c.height), g = o.getContext('2d'); g.drawImage(c, 0, 0); g.globalCompositeOperation = 'multiply'; g.fillStyle = col; g.fillRect(0, 0, o.width, o.height); g.globalCompositeOperation = 'destination-in'; g.globalAlpha = a; g.drawImage(c, 0, 0); return o; };
    const glow = A('glow'), dot = A('dot'), orb = A('orb'), gloss = A('orb_gloss'), gift = A('gift');
    const sh = cv(1900, 1010), g = sh.getContext('2d');
    g.fillStyle = '#141a44'; g.fillRect(0, 0, sh.width, sh.height);
    const text = (t, x, y, size = 16, col = '#ccd', align = 'left') => { g.font = `${size}px sans-serif`; g.fillStyle = col; g.textAlign = align; g.fillText(t, x, y); g.textAlign = 'left'; };
    const roundBtn = (icon, size, x, y, col) => {                 // like roundButton(): orb tinted, gloss, the icon at half size
        g.drawImage(tint(orb, col), x - size / 2, y - size / 2, size, size); g.drawImage(gloss, x - size / 2, y - size / 2, size, size);
        g.drawImage(icon, x - size * 0.25, y - size * 0.27, size * 0.5, size * 0.5);
    };
    // the title screen as a 1440-tall phone shows it (picture row r at screen row r - 18), at 0.6x
    const STAND = { lanterns: '#ff7a59', mushrooms: '#9b7bff', lamp: '#ffe27a', swing: '#8bd17c', bridge: '#c98a4b', pond: '#5cc8ff', house: '#e0a060', peach: '#ff9ecb' };
    const scene = (ox, oy, s, isNew) => {
        g.save(); g.beginPath(); g.rect(ox, oy, 720 * s, 1440 * s); g.clip(); g.translate(ox, oy); g.scale(s, s);
        g.drawImage(bg, 0, -18, 720, 1560);
        for (const d of decors) {
            const x = d.x, y = d.y - 18;
            if (isNew) g.drawImage(neu['decor_' + d.id], x - d.w / 2, y - d.h / 2, d.w, d.h);
            else { const w = d.w * 1.2, h = d.h * 1.2; g.drawImage(tint(glow, STAND[d.id], 200 / 255), x - w / 2, y - h / 2, w, h); }
        }
        const gl = tint(glow, '#ffe27a', 170 / 255), core = tint(dot, '#fff6c8');
        lights.slice(0, 40).forEach(p => { g.drawImage(gl, p.x - 27, p.y - 18 - 27, 54, 54); g.drawImage(core, p.x - 7, p.y - 18 - 7, 14, 14); });
        g.drawImage(A('glow'), 360 - 210, 470 - 210 + 60, 420, 420);
        g.drawImage(A('mascot_king'), 360 - 165, 470 - 165, 330, 330);
        g.drawImage(A('logo_title'), 360 - 280, 690 - 86, 560, 172);
        text('Thắp sáng bức tranh đêm', 360, 795, 30, '#ffeccb', 'center');
        g.fillStyle = '#f0923a'; g.beginPath(); g.roundRect(160, 950 - 56, 400, 112, 30); g.fill(); text('Chơi  ·  Màn 15', 360, 962, 40, '#fff', 'center');
        [-218, 0, 218].forEach((x, i) => { g.fillStyle = '#4a5ad0'; g.beginPath(); g.roundRect(360 + x - 100, 1092 - 40, 200, 80, 22); g.fill(); text(['Nhiệm vụ', 'Bộ sưu tập', 'Cài đặt'][i], 360 + x, 1102, 28, '#fff', 'center'); });
        text('Chính sách bảo mật', 360, 1376, 22, '#ccd', 'center');
        roundBtn(isNew ? neu.decor_btn : gift, 92, 70, 90, '#4a5ad0');
        text('Trang trí', 70, 172, 24, '#fff', 'center');
        g.restore();
        text(isNew ? 'mới: hình 3D' : 'đang tạm: vầng sáng màu', ox, oy - 10, 18, '#ffe9a8');
    };
    scene(20, 60, 0.6, false);
    scene(468, 60, 0.6, true);
    // each picture at 2x the size the game draws it, on the night blue of the forest
    const VI = { lanterns: 'Dây đèn lồng', mushrooms: 'Vòng nấm phát sáng', lamp: 'Cột đèn đom đóm', swing: 'Xích đu trên cây', bridge: 'Cầu gỗ nhỏ', pond: 'Ao sen', house: 'Nhà gỗ nhỏ', peach: 'Cây đào nở hoa' };
    const rows = [['lamp', 'swing', 'peach', 'house'], ['lanterns', 'mushrooms', 'bridge'], ['pond']];
    let y = 60;
    for (const row of rows) {
        let x = 940, hmax = 0;
        for (const id of row) {
            const d = decors.find(e => e.id === id), w = d.w * 2, h = d.h * 2;
            g.fillStyle = '#1b2350'; g.fillRect(x - 6, y - 6, w + 12, h + 12);
            g.drawImage(neu['decor_' + id], x, y, w, h);
            text(VI[id], x, y + h + 22, 15); text(`${d.price} xu`, x, y + h + 40, 15, '#ffd24a');
            x += w + 40; hmax = Math.max(hmax, h);
        }
        y += hmax + 66;
    }
    // medals tinted as the badges' tiers, next to the pond
    const MEDAL = ['#5d6582', '#c98a4b', '#cfd8e6', '#ffd23f'];
    MEDAL.forEach((c, i) => { g.drawImage(tint(neu.medal, c), 1240 + i * 100, y - 56 - 150, 88, 88); });
    text('huân chương: chưa có · đồng · bạc · vàng', 1240, y - 56 - 40, 16);
    // the round buttons: old icon | new
    text('nút Trang trí (cũ | mới)', 940, y + 10, 16); roundBtn(gift, 138, 1010, y + 100, '#4a5ad0'); roundBtn(neu.decor_btn, 138, 1170, y + 100, '#4a5ad0');
    text('nút Trang chủ trên Bản đồ (cũ | mới)', 1300, y + 10, 16); roundBtn(gift, 120, 1370, y + 100, '#f0923a'); roundBtn(neu.home_btn, 120, 1520, y + 100, '#f0923a');
    document.getElementById('out').innerHTML = ''; sh.style.width = '100%'; document.getElementById('out').appendChild(sh);
    window.__forest = sh;
    return await window.SAVE_PNG('khu-rung-3d', sh);
};
