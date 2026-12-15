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
