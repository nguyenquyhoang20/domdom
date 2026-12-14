// Đom Đóm – every picture of the game, drawn with Canvas 2D.
// Sprites drawn in white/grey are tinted in the game (Sprite.color multiplies), e.g. jar_fill takes the firefly colour.
// SAVE() packs all sprites into atlas.png + atlas_map.json and renders bg.jpg, then posts them to tools/serve.ps1.
'use strict';

const TAU = Math.PI * 2;
const S = {};                       // name -> { w, h, draw, slice: [left, top, right, bottom] | undefined }
let seed = 7;
function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
function cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function rr(c, x, y, w, h, r, begin = true) {
    if (begin) c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r);
    c.closePath();
}
function lin(c, x0, y0, x1, y1, stops) { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, col]) => g.addColorStop(o, col)); return g; }
function rad(c, x, y, r0, r1, stops, x0, y0) {
    const g = c.createRadialGradient(x0 === undefined ? x : x0, y0 === undefined ? y : y0, r0, x, y, r1);
    stops.forEach(([o, col]) => g.addColorStop(o, col)); return g;
}
function disc(c, x, y, r, fill) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = fill; c.fill(); }
function ellipse(c, x, y, rx, ry, fill) { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fillStyle = fill; c.fill(); }
function sprite(name, w, h, draw, slice) { S[name] = { w, h, draw, slice }; }

// ------------------------------------------------------------------ light
sprite('glow', 128, 128, c => disc(c, 64, 64, 64, rad(c, 64, 64, 0, 64,
    [[0, 'rgba(255,255,255,1)'], [0.18, 'rgba(255,255,255,0.75)'], [0.45, 'rgba(255,255,255,0.25)'], [1, 'rgba(255,255,255,0)']])));
sprite('core', 32, 32, c => disc(c, 16, 16, 16, rad(c, 16, 16, 0, 16,
    [[0, 'rgba(255,255,255,1)'], [0.35, 'rgba(255,255,255,0.95)'], [0.7, 'rgba(255,255,255,0.35)'], [1, 'rgba(255,255,255,0)']])));
sprite('ring', 128, 128, c => disc(c, 64, 64, 64, rad(c, 64, 64, 0, 64,
    [[0, 'rgba(255,255,255,0)'], [0.6, 'rgba(255,255,255,0.12)'], [0.82, 'rgba(255,255,255,0.95)'], [0.9, 'rgba(255,255,255,0.6)'], [1, 'rgba(255,255,255,0)']])));
sprite('band', 32, 32, c => { c.fillStyle = lin(c, 0, 0, 0, 32, [[0, 'rgba(255,255,255,0)'], [0.5, 'rgba(255,255,255,1)'], [1, 'rgba(255,255,255,0)']]); c.fillRect(0, 0, 32, 32); });
sprite('spark', 64, 64, c => {
    disc(c, 32, 32, 14, rad(c, 32, 32, 0, 14, [[0, 'rgba(255,255,255,0.9)'], [1, 'rgba(255,255,255,0)']]));
    c.fillStyle = '#fff';
    for (const [ax, ay] of [[1, 0], [0, 1]]) {
        c.beginPath();
        c.moveTo(32 - ax * 31, 32 - ay * 31); c.quadraticCurveTo(32, 32, 32 + ay * 4, 32 + ax * 4);
        c.lineTo(32 + ax * 31, 32 + ay * 31); c.quadraticCurveTo(32, 32, 32 - ay * 4, 32 - ax * 4);
        c.closePath(); c.fill();
    }
});
// a bead of the picture: tinted with the pixel colour (dim when unlit, bright when lit)
sprite('dot', 48, 48, c => {
    disc(c, 24, 24, 22, rad(c, 24, 24, 0, 22, [[0, '#ffffff'], [0.55, '#e2e2e2'], [0.9, '#a8a8a8'], [1, '#8a8a8a']], 19, 18));
    disc(c, 18, 16, 6, rad(c, 18, 16, 0, 6, [[0, 'rgba(255,255,255,0.9)'], [1, 'rgba(255,255,255,0)']]));
});

// ------------------------------------------------------------------ jar (150 x 180)
const JW = 150, JH = 180;
function jarPath(c, i, begin = true) {
    const L = 11 + i, R = 139 - i, B = 172 - i, NL = 35 + i, NR = 115 - i, T = 38;
    if (begin) c.beginPath();
    c.moveTo(NL, T);
    c.lineTo(NL, 52);
    c.bezierCurveTo(NL, 64 + i * 0.3, L, 62 + i * 0.3, L, 86);
    c.lineTo(L, B - 24);
    c.quadraticCurveTo(L, B, L + 24, B);
    c.lineTo(R - 24, B);
    c.quadraticCurveTo(R, B, R, B - 24);
    c.lineTo(R, 86);
    c.bezierCurveTo(R, 62 + i * 0.3, NR, 64 + i * 0.3, NR, 52);
    c.lineTo(NR, T);
    c.closePath();
}
function contactShadow(c, x, y, rx, a = 0.6) {
    c.save(); c.translate(x, y); c.scale(1, 0.16);
    disc(c, 0, 0, rx, rad(c, 0, 0, 0, rx, [[0, `rgba(0,0,0,${a})`], [0.6, `rgba(0,0,0,${a * 0.5})`], [1, 'rgba(0,0,0,0)']]));
    c.restore();
}
function lid(c) {
    // brass screw lid
    rr(c, 24, 10, 102, 32, 7);
    c.fillStyle = lin(c, 0, 10, 0, 42, [[0, '#ffe6a0'], [0.22, '#e8b24a'], [0.6, '#b0711f'], [1, '#61400f']]); c.fill();
    rr(c, 24, 10, 102, 32, 7);
    c.fillStyle = lin(c, 24, 0, 126, 0, [[0, 'rgba(0,0,0,0.5)'], [0.14, 'rgba(0,0,0,0)'], [0.28, 'rgba(255,255,255,0.45)'],
        [0.42, 'rgba(255,255,255,0)'], [0.8, 'rgba(0,0,0,0.08)'], [1, 'rgba(0,0,0,0.55)']]); c.fill();
    c.lineCap = 'round';
    for (const y of [19, 26, 33]) {
        c.strokeStyle = 'rgba(70,38,4,0.55)'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(27, y); c.lineTo(123, y); c.stroke();
        c.strokeStyle = 'rgba(255,236,180,0.35)'; c.lineWidth = 1; c.beginPath(); c.moveTo(28, y + 1.8); c.lineTo(122, y + 1.8); c.stroke();
    }
    rr(c, 21, 6, 108, 9, 4.5);
    c.fillStyle = lin(c, 0, 6, 0, 15, [[0, '#fff3c9'], [0.5, '#e2ab48'], [1, '#8f5d17']]); c.fill();
    rr(c, 21, 6, 108, 9, 4.5);
    c.fillStyle = lin(c, 21, 0, 129, 0, [[0, 'rgba(0,0,0,0.4)'], [0.25, 'rgba(255,255,255,0.35)'], [0.5, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,0.45)']]); c.fill();
    c.strokeStyle = 'rgba(50,28,4,0.75)'; c.lineWidth = 1.3;
    rr(c, 24, 10, 102, 32, 7); c.stroke(); rr(c, 21, 6, 108, 9, 4.5); c.stroke();
}
// the inside of the jar, grey (tinted with the firefly colour in the game): white at the bottom, greyer up to the
// shoulder, a soft light in the lower two thirds
sprite('jar_fill', JW, JH, c => {
    c.save(); jarPath(c, 5); c.clip();
    c.fillStyle = lin(c, 0, 40, 0, 172, [[0, '#7a7a7a'], [0.35, '#bdbdbd'], [1, '#ffffff']]);
    c.fillRect(0, 0, JW, JH);
    c.save(); c.translate(75, 126); c.scale(1, 1.15);
    disc(c, 0, 0, 52, rad(c, 0, 0, 0, 52, [[0, 'rgba(255,255,255,0.55)'], [1, 'rgba(255,255,255,0)']]));
    c.restore();
    c.restore();
});
// the fireflies inside: a pile of 8 round beads, like the lit beads of the picture (two ways of piling them)
const PILES = [
    [[38, 149], [74, 150], [109, 149], [55, 119], [91, 121], [74, 91], [116, 102], [34, 84]],
    [[41, 150], [79, 149], [113, 147], [59, 121], [97, 117], [30, 107], [82, 89], [112, 82]],
];
const BEAD = 17;
function beads(c, pile) {
    for (const [x, y] of pile) disc(c, x, y, BEAD, rad(c, x - 5, y - 6, 0, BEAD * 1.35, [[0, '#ffffff'], [0.55, '#f0f0f0'], [1, '#b4b4b4']]));
}
function shines(c, pile) { for (const [x, y] of pile) disc(c, x - BEAD * 0.33, y - BEAD * 0.35, BEAD * 0.36, '#ffffff'); }
function rims(c, pile) {
    c.strokeStyle = '#ffffff'; c.lineWidth = 2.4;
    for (const [x, y] of pile) { c.beginPath(); c.arc(x, y, BEAD - 1.2, 0, TAU); c.stroke(); }
}
sprite('jar_beads', JW, JH, c => beads(c, PILES[0]));
sprite('jar_beads2', JW, JH, c => beads(c, PILES[1]));
sprite('jar_shine', JW, JH, c => shines(c, PILES[0]));
sprite('jar_shine2', JW, JH, c => shines(c, PILES[1]));
sprite('jar_rims', JW, JH, c => rims(c, PILES[0]));
sprite('jar_rims2', JW, JH, c => rims(c, PILES[1]));
// a cork lid
function cork(c) {
    rr(c, 30, 8, 90, 32, 7);
    c.fillStyle = lin(c, 0, 8, 0, 40, [[0, '#e0aa62'], [1, '#94622e']]); c.fill();
    rr(c, 30, 8, 90, 32, 7);
    c.fillStyle = lin(c, 30, 0, 120, 0, [[0, 'rgba(0,0,0,0.3)'], [0.2, 'rgba(255,255,255,0.25)'], [0.45, 'rgba(255,255,255,0)'], [1, 'rgba(0,0,0,0.35)']]); c.fill();
    c.fillStyle = 'rgba(106,64,28,0.7)'; c.fillRect(31, 23, 88, 2);
    for (const [x, y] of [[46, 15], [70, 31], [96, 13], [104, 29], [58, 27]]) disc(c, x, y, 1.6, 'rgba(90,52,20,0.55)');
    c.strokeStyle = 'rgba(40,22,8,0.8)'; c.lineWidth = 1.6; rr(c, 30, 8, 90, 32, 7); c.stroke();
}
// glass, highlights, cork lid and the shadow on the shelf (not tinted)
function glassOver(c) {
    contactShadow(c, 75, 172, 74);
    c.globalCompositeOperation = 'destination-out'; jarPath(c, 0); c.fill(); c.globalCompositeOperation = 'source-over';
    c.save(); jarPath(c, 0); c.clip();
    jarPath(c, 0); jarPath(c, 5, false);
    c.fillStyle = 'rgba(214,232,255,0.28)'; c.fill('evenodd');
    c.restore();
    // the long highlight down the left side, a small one top right
    rr(c, 20, 92, 11, 62, 5.5); c.fillStyle = lin(c, 0, 92, 0, 154, [[0, 'rgba(255,255,255,0)'], [0.2, 'rgba(255,255,255,0.6)'], [0.8, 'rgba(255,255,255,0.5)'], [1, 'rgba(255,255,255,0)']]); c.fill();
    disc(c, 116, 96, 6, 'rgba(255,255,255,0.55)');
    c.lineCap = 'round'; c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(21, 82); c.bezierCurveTo(23, 70, 32, 64, 40, 62); c.stroke();
    jarPath(c, 0); c.strokeStyle = 'rgba(6,10,32,0.8)'; c.lineWidth = 3; c.stroke();
    cork(c);
}
sprite('jar_glass', JW, JH, glassOver);
// a jar covered with a burlap cloth
sprite('jar_hidden', JW, JH, c => {
    contactShadow(c, 75, 172, 74);
    jarPath(c, 0); c.fillStyle = lin(c, 0, 40, 0, 172, [[0, '#2c315f'], [1, '#151936']]); c.fill();
    c.strokeStyle = 'rgba(6,10,32,0.7)'; c.lineWidth = 2.4; c.stroke();
    rr(c, 20, 96, 8, 56, 4); c.fillStyle = 'rgba(255,255,255,0.18)'; c.fill();
    lid(c);
    const cloth = () => {
        c.beginPath();
        c.moveTo(10, 64);
        c.bezierCurveTo(8, 18, 42, 0, 75, 0);
        c.bezierCurveTo(108, 0, 142, 18, 140, 64);
        c.lineTo(145, 120);
        c.quadraticCurveTo(132, 136, 118, 124); c.quadraticCurveTo(104, 140, 88, 128);
        c.quadraticCurveTo(74, 142, 60, 128); c.quadraticCurveTo(46, 140, 32, 126); c.quadraticCurveTo(18, 138, 5, 122);
        c.closePath();
    };
    c.save(); c.shadowColor = 'rgba(0,0,0,0.5)'; c.shadowBlur = 8; c.shadowOffsetY = 4;
    cloth(); c.fillStyle = lin(c, 0, 0, 0, 140, [[0, '#c29a6a'], [0.55, '#9a754d'], [1, '#6f5032']]); c.fill(); c.restore();
    c.save(); cloth(); c.clip();
    for (const [x, w, a] of [[24, 16, 0.22], [52, 12, 0.18], [86, 14, 0.2], [116, 16, 0.22]]) {
        c.fillStyle = lin(c, x - w, 0, x + w, 0, [[0, 'rgba(40,24,8,0)'], [0.5, `rgba(40,24,8,${a})`], [1, 'rgba(40,24,8,0)']]);
        c.fillRect(x - w, 0, w * 2, 150);
    }
    for (const [x, w] of [[38, 10], [70, 9], [102, 10]]) {
        c.fillStyle = lin(c, x - w, 0, x + w, 0, [[0, 'rgba(255,235,200,0)'], [0.5, 'rgba(255,235,200,0.16)'], [1, 'rgba(255,235,200,0)']]);
        c.fillRect(x - w, 0, w * 2, 150);
    }
    c.globalAlpha = 0.07; c.strokeStyle = '#2b1a08'; c.lineWidth = 1;
    for (let y = 0; y < 150; y += 3) { c.beginPath(); c.moveTo(0, y); c.lineTo(150, y + 2); c.stroke(); }
    for (let x = 0; x < 150; x += 3) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 1, 150); c.stroke(); }
    c.globalAlpha = 1;
    for (let i = 0; i < 700; i++) { c.fillStyle = rnd() < 0.5 ? 'rgba(50,30,10,0.18)' : 'rgba(255,240,210,0.12)'; c.fillRect(rnd() * 150, rnd() * 145, 1.4, 1.4); }
    c.restore();
    c.setLineDash([5, 4]); c.strokeStyle = 'rgba(255,236,200,0.45)'; c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(9, 114); c.quadraticCurveTo(18, 128, 32, 118); c.quadraticCurveTo(46, 132, 60, 120); c.quadraticCurveTo(74, 134, 88, 120);
    c.quadraticCurveTo(104, 132, 118, 116); c.quadraticCurveTo(132, 128, 141, 112); c.stroke(); c.setLineDash([]);
    // twine around the neck
    c.lineCap = 'round';
    c.strokeStyle = '#6e5527'; c.lineWidth = 5; c.beginPath(); c.moveTo(14, 50); c.quadraticCurveTo(75, 62, 136, 50); c.stroke();
    c.strokeStyle = '#e4cf96'; c.lineWidth = 3; c.beginPath(); c.moveTo(14, 49); c.quadraticCurveTo(75, 61, 136, 49); c.stroke();
    c.strokeStyle = '#e4cf96'; c.lineWidth = 3;
    c.beginPath(); c.ellipse(66, 56, 9, 5, -0.4, 0, TAU); c.stroke();
    c.beginPath(); c.ellipse(84, 56, 9, 5, 0.4, 0, TAU); c.stroke();
    c.beginPath(); c.moveTo(74, 58); c.quadraticCurveTo(70, 70, 64, 78); c.moveTo(76, 58); c.quadraticCurveTo(82, 70, 86, 80); c.stroke();
    disc(c, 75, 57, 4, '#cdb272');
    c.save(); c.font = 'bold 60px Georgia, "Times New Roman", serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.shadowColor = 'rgba(0,0,0,0.45)'; c.shadowBlur = 3; c.shadowOffsetY = 2;
    c.fillStyle = '#f7ecd2'; c.fillText('?', 75, 98); c.restore();
});
// vines wrapped round a jar (an overlay)
function leaf(c, x, y, a, s) {
    c.save(); c.translate(x, y); c.rotate(a);
    c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(9 * s, -9 * s, 22 * s, 0); c.quadraticCurveTo(9 * s, 9 * s, 0, 0); c.closePath();
    c.fillStyle = lin(c, 0, -8 * s, 0, 8 * s, [[0, '#9be27a'], [0.5, '#4fae4a'], [1, '#22672c']]); c.fill();
    c.strokeStyle = 'rgba(10,50,15,0.7)'; c.lineWidth = 1; c.stroke();
    c.beginPath(); c.moveTo(1, 0); c.lineTo(19 * s, 0); c.strokeStyle = 'rgba(220,255,200,0.55)'; c.stroke();
    c.restore();
}
sprite('vines', JW, JH, c => {
    c.lineCap = 'round';
    const v1 = () => { c.beginPath(); c.moveTo(2, 70); c.bezierCurveTo(50, 40, 96, 150, 148, 110); };
    const v2 = () => { c.beginPath(); c.moveTo(4, 150); c.bezierCurveTo(56, 168, 88, 60, 146, 64); };
    for (const v of [v1, v2]) {
        c.save(); c.shadowColor = 'rgba(0,0,0,0.55)'; c.shadowBlur = 5; c.shadowOffsetY = 3;
        v(); c.strokeStyle = '#1f5a26'; c.lineWidth = 8; c.stroke(); c.restore();
        v(); c.strokeStyle = '#3d8c3a'; c.lineWidth = 5; c.stroke();
        c.save(); c.translate(-1, -1.5); v(); c.strokeStyle = 'rgba(190,240,150,0.55)'; c.lineWidth = 1.6; c.stroke(); c.restore();
    }
    c.strokeStyle = '#3d8c3a'; c.lineWidth = 2;
    c.beginPath(); c.arc(40, 66, 6, 0, 4.5); c.stroke();
    c.beginPath(); c.arc(116, 126, 5, 2, 6.5); c.stroke();
    leaf(c, 30, 60, -2.4, 1.1); leaf(c, 66, 92, 0.6, 1); leaf(c, 112, 118, -0.6, 1.15); leaf(c, 136, 108, 0.9, 0.8);
    leaf(c, 30, 158, 2.6, 1); leaf(c, 72, 120, -1.2, 1.05); leaf(c, 104, 72, -2.2, 1); leaf(c, 140, 62, -0.3, 0.9);
});
// round wooden tag for the vine counter
sprite('tag', 64, 64, c => {
    disc(c, 32, 34, 29, 'rgba(0,0,0,0.45)');
    disc(c, 32, 31, 28, rad(c, 32, 31, 2, 28, [[0, '#e0b077'], [0.7, '#a8723f'], [1, '#6a4120']], 26, 24));
    c.strokeStyle = 'rgba(60,32,10,0.8)'; c.lineWidth = 2.5; c.beginPath(); c.arc(32, 31, 27, 0, TAU); c.stroke();
    c.strokeStyle = 'rgba(255,225,170,0.35)'; c.lineWidth = 1.2; c.beginPath(); c.arc(32, 31, 21, 0, TAU); c.stroke();
});
// the count badge of a jar
sprite('badge', 64, 46, c => {
    c.save(); c.shadowColor = 'rgba(0,0,0,0.55)'; c.shadowBlur = 4; c.shadowOffsetY = 2;
    rr(c, 4, 4, 56, 36, 18); c.fillStyle = '#ffffff'; c.fill(); c.restore();
    rr(c, 4, 4, 56, 36, 18); c.fillStyle = lin(c, 0, 4, 0, 40, [[0, '#ffffff'], [1, '#dfe4f6']]); c.fill();
    c.strokeStyle = 'rgba(30,40,90,0.35)'; c.lineWidth = 1.5; c.stroke();
});

// ------------------------------------------------------------------ wood: pads shelf, cabinet, planks, picture frame
function grain(c, x, y, w, h, n, dark = 'rgba(30,14,4,', light = 'rgba(255,214,160,') {
    for (let i = 0; i < n; i++) {
        const yy = y + rnd() * h, a = 0.05 + rnd() * 0.12, amp = 0.5 + rnd() * 1.6, ph = rnd() * 6;
        c.strokeStyle = (rnd() < 0.7 ? dark : light) + a + ')'; c.lineWidth = 0.6 + rnd() * 1.4;
        c.beginPath();
        for (let xx = x; xx <= x + w; xx += 6) {
            const py = yy + Math.sin(xx / 23 + ph) * amp;
            if (xx === x) c.moveTo(xx, py); else c.lineTo(xx, py);
        }
        c.stroke();
    }
}
sprite('shelf', 120, 104, c => {
    c.save(); c.shadowColor = 'rgba(0,0,0,0.6)'; c.shadowBlur = 10; c.shadowOffsetY = 5;
    rr(c, 6, 4, 108, 92, 18); c.fillStyle = '#4b2d16'; c.fill(); c.restore();
    c.save(); rr(c, 6, 4, 108, 92, 18); c.clip();
    c.fillStyle = lin(c, 0, 4, 0, 96, [[0, '#7a4c28'], [0.5, '#603a1e'], [1, '#3f2410']]); c.fillRect(0, 0, 120, 104);
    grain(c, 0, 4, 120, 92, 40);
    c.fillStyle = lin(c, 0, 4, 0, 18, [[0, 'rgba(255,220,170,0.3)'], [1, 'rgba(255,220,170,0)']]); c.fillRect(0, 4, 120, 14);
    c.fillStyle = lin(c, 0, 80, 0, 96, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,0.4)']]); c.fillRect(0, 80, 120, 16);
    c.restore();
    rr(c, 6, 4, 108, 92, 18); c.strokeStyle = 'rgba(20,8,0,0.8)'; c.lineWidth = 2; c.stroke();
    rr(c, 8, 6, 104, 88, 16); c.strokeStyle = 'rgba(255,220,170,0.16)'; c.lineWidth = 1.2; c.stroke();
}, [30, 30, 30, 30]);
// a socket in the shelf where a jar is put down
sprite('slot', 96, 96, c => {
    rr(c, 5, 5, 86, 86, 20); c.fillStyle = rad(c, 48, 60, 4, 62, [[0, '#3a2516'], [1, '#170c05']]); c.fill();
    c.save(); rr(c, 5, 5, 86, 86, 20); c.clip();
    c.fillStyle = lin(c, 0, 5, 0, 34, [[0, 'rgba(0,0,0,0.6)'], [1, 'rgba(0,0,0,0)']]); c.fillRect(0, 0, 96, 34);
    ellipse(c, 48, 74, 32, 9, 'rgba(255,210,150,0.05)');
    c.restore();
    rr(c, 5, 5, 86, 86, 20); c.strokeStyle = lin(c, 0, 5, 0, 91, [[0, 'rgba(0,0,0,0.7)'], [1, 'rgba(255,205,150,0.4)']]); c.lineWidth = 2.5; c.stroke();
});
sprite('slot_buy', 96, 96, c => {
    rr(c, 6, 6, 84, 84, 20); c.fillStyle = 'rgba(255,240,210,0.06)'; c.fill();
    c.setLineDash([9, 6]); c.strokeStyle = 'rgba(255,232,190,0.6)'; c.lineWidth = 3; c.stroke(); c.setLineDash([]);
});
// cabinet that holds the board of jars (9-sliced)
sprite('cabinet', 192, 192, c => {
    c.save(); c.shadowColor = 'rgba(0,0,0,0.7)'; c.shadowBlur = 14; c.shadowOffsetY = 6;
    rr(c, 8, 6, 176, 176, 26); c.fillStyle = '#4a2b14'; c.fill(); c.restore();
    c.save(); rr(c, 8, 6, 176, 176, 26); c.clip();
    c.fillStyle = lin(c, 0, 6, 0, 182, [[0, '#82522b'], [1, '#4c2c14']]); c.fillRect(0, 0, 192, 192);
    grain(c, 0, 6, 192, 176, 50);
    c.restore();
    rr(c, 8, 6, 176, 176, 26); c.strokeStyle = 'rgba(20,8,0,0.85)'; c.lineWidth = 2; c.stroke();
    rr(c, 10, 8, 172, 172, 24); c.strokeStyle = 'rgba(255,220,170,0.25)'; c.lineWidth = 1.5; c.stroke();
    // dark back wall with an inner shadow
    rr(c, 26, 24, 140, 140, 12); c.fillStyle = '#1d120a'; c.fill();
    c.save(); rr(c, 26, 24, 140, 140, 12); c.clip();
    c.fillStyle = lin(c, 0, 24, 0, 60, [[0, 'rgba(0,0,0,0.65)'], [1, 'rgba(0,0,0,0)']]); c.fillRect(0, 0, 192, 60);
    c.fillStyle = lin(c, 26, 0, 56, 0, [[0, 'rgba(0,0,0,0.45)'], [1, 'rgba(0,0,0,0)']]); c.fillRect(0, 0, 60, 192);
    c.fillStyle = lin(c, 166, 0, 136, 0, [[0, 'rgba(0,0,0,0.45)'], [1, 'rgba(0,0,0,0)']]); c.fillRect(132, 0, 60, 192);
    c.restore();
    rr(c, 26, 24, 140, 140, 12); c.strokeStyle = 'rgba(0,0,0,0.8)'; c.lineWidth = 2; c.stroke();
    rr(c, 25, 23, 142, 142, 13); c.strokeStyle = 'rgba(255,215,160,0.22)'; c.lineWidth = 1; c.stroke();
}, [62, 62, 62, 62]);
// the shelf board a row of jars stands on (stretched sideways)
sprite('plank', 128, 26, c => {
    c.fillStyle = lin(c, 0, 18, 0, 26, [[0, 'rgba(0,0,0,0.55)'], [1, 'rgba(0,0,0,0)']]); c.fillRect(2, 18, 124, 8);
    rr(c, 2, 0, 124, 19, 3); c.fillStyle = lin(c, 0, 0, 0, 19, [[0, '#a8743f'], [0.3, '#7b4f29'], [1, '#4a2c14']]); c.fill();
    c.save(); rr(c, 2, 0, 124, 19, 3); c.clip(); grain(c, 0, 4, 128, 15, 8); c.restore();
    c.fillStyle = 'rgba(255,226,180,0.35)'; c.fillRect(4, 1, 120, 1.5);
    rr(c, 2, 0, 124, 19, 3); c.strokeStyle = 'rgba(25,10,0,0.7)'; c.lineWidth = 1.2; c.stroke();
}, [16, 0, 16, 0]);
// picture frame: carved wood, a gold lip, dark night glass inside (9-sliced)
sprite('frame', 200, 200, c => {
    c.save(); c.shadowColor = 'rgba(0,0,0,0.75)'; c.shadowBlur = 16; c.shadowOffsetY = 8;
    rr(c, 8, 6, 184, 184, 24); c.fillStyle = '#4a2b14'; c.fill(); c.restore();
    c.save(); rr(c, 8, 6, 184, 184, 24); c.clip();
    c.fillStyle = lin(c, 0, 6, 200, 190, [[0, '#9a6434'], [0.5, '#6e4220'], [1, '#43260f']]); c.fillRect(0, 0, 200, 200);
    grain(c, 0, 6, 200, 184, 46);
    c.restore();
    rr(c, 8, 6, 184, 184, 24); c.strokeStyle = 'rgba(20,8,0,0.85)'; c.lineWidth = 2; c.stroke();
    rr(c, 11, 9, 178, 178, 21); c.strokeStyle = 'rgba(255,220,170,0.3)'; c.lineWidth = 1.5; c.stroke();
    // bevel towards the opening
    rr(c, 22, 20, 156, 156, 14); c.strokeStyle = 'rgba(20,8,0,0.55)'; c.lineWidth = 4; c.stroke();
    // gold lip
    rr(c, 27, 25, 146, 146, 11); c.strokeStyle = lin(c, 0, 25, 0, 171, [[0, '#fff0b0'], [0.3, '#e0a93c'], [0.65, '#a86c18'], [1, '#f0c25a']]); c.lineWidth = 5; c.stroke();
    // glass with the night behind it
    rr(c, 30, 28, 140, 140, 9); c.fillStyle = '#0a0f2c'; c.fill();
    c.save(); rr(c, 30, 28, 140, 140, 9); c.clip();
    c.fillStyle = lin(c, 0, 28, 0, 64, [[0, 'rgba(0,0,0,0.6)'], [1, 'rgba(0,0,0,0)']]); c.fillRect(0, 0, 200, 64);
    c.fillStyle = lin(c, 30, 0, 60, 0, [[0, 'rgba(0,0,0,0.45)'], [1, 'rgba(0,0,0,0)']]); c.fillRect(0, 0, 60, 200);
    c.fillStyle = lin(c, 170, 0, 140, 0, [[0, 'rgba(0,0,0,0.45)'], [1, 'rgba(0,0,0,0)']]); c.fillRect(140, 0, 60, 200);
    c.restore();
}, [64, 64, 64, 64]);

// ------------------------------------------------------------------ interface
// dark glass pill (HUD, toast)
sprite('panel', 84, 58, c => {
    rr(c, 2, 2, 80, 54, 26); c.fillStyle = lin(c, 0, 2, 0, 56, [[0, 'rgba(22,28,72,0.92)'], [1, 'rgba(8,11,34,0.92)']]); c.fill();
    c.strokeStyle = 'rgba(150,170,255,0.38)'; c.lineWidth = 1.6; c.stroke();
    c.save(); rr(c, 2, 2, 80, 54, 26); c.clip();
    c.strokeStyle = 'rgba(255,255,255,0.16)'; c.lineWidth = 1.2; rr(c, 4, 4, 76, 60, 24); c.stroke();
    c.restore();
}, [28, 27, 28, 27]);
// modal card
sprite('card', 180, 180, c => {
    rr(c, 4, 4, 172, 172, 34); c.fillStyle = lin(c, 0, 4, 0, 176, [[0, '#2c3780'], [1, '#141a46']]); c.fill();
    c.strokeStyle = lin(c, 0, 4, 0, 176, [[0, '#ffe9a0'], [0.4, '#d9a440'], [1, '#9a6a1c']]); c.lineWidth = 4.5; c.stroke();
    rr(c, 11, 11, 158, 158, 28); c.strokeStyle = 'rgba(255,255,255,0.12)'; c.lineWidth = 1.2; c.stroke();
    c.save(); rr(c, 4, 4, 172, 172, 34); c.clip();
    c.fillStyle = lin(c, 0, 4, 0, 60, [[0, 'rgba(255,255,255,0.10)'], [1, 'rgba(255,255,255,0)']]); c.fillRect(0, 0, 180, 60);
    c.restore();
}, [62, 62, 62, 62]);
// button: grey body (tinted) + separate white gloss
sprite('btn', 96, 66, c => {
    rr(c, 3, 11, 90, 53, 19); c.fillStyle = '#5a5a5a'; c.fill();
    rr(c, 3, 3, 90, 53, 19); c.fillStyle = lin(c, 0, 3, 0, 56, [[0, '#ffffff'], [0.55, '#dadada'], [1, '#b4b4b4']]); c.fill();
    c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = 1.5; c.stroke();
}, [30, 22, 30, 30]);
sprite('btn_gloss', 96, 66, c => {
    c.save(); rr(c, 3, 3, 90, 53, 19); c.clip();
    rr(c, 8, 5, 80, 22, 11); c.fillStyle = lin(c, 0, 5, 0, 27, [[0, 'rgba(255,255,255,0.5)'], [1, 'rgba(255,255,255,0.06)']]); c.fill();
    c.restore();
    rr(c, 4, 4, 88, 51, 18); c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 1.2; c.stroke();
}, [30, 22, 30, 30]);
// glossy ball (level buttons, round tool buttons)
sprite('orb', 128, 128, c => {
    disc(c, 64, 68, 60, 'rgba(0,0,0,0.5)');
    disc(c, 64, 63, 58, rad(c, 64, 63, 4, 58, [[0, '#ffffff'], [0.5, '#d4d4d4'], [0.9, '#8c8c8c'], [1, '#6c6c6c']], 50, 44));
});
sprite('orb_gloss', 128, 128, c => {
    c.beginPath(); c.ellipse(60, 34, 34, 18, -0.15, 0, TAU);
    c.fillStyle = lin(c, 0, 16, 0, 52, [[0, 'rgba(255,255,255,0.75)'], [1, 'rgba(255,255,255,0.05)']]); c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.55)'; c.lineWidth = 2.5; c.beginPath(); c.arc(64, 63, 56, 0.35, Math.PI - 0.35); c.stroke();
    c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = 2; c.beginPath(); c.arc(64, 63, 57.5, 0, TAU); c.stroke();
});
sprite('coin', 64, 64, c => {
    disc(c, 32, 34, 28, 'rgba(0,0,0,0.4)');
    disc(c, 32, 32, 28, rad(c, 32, 32, 2, 28, [[0, '#fff2a8'], [0.6, '#f3b82c'], [1, '#b8770c']], 24, 22));
    disc(c, 32, 32, 20, lin(c, 0, 12, 0, 52, [[0, '#e9a21a'], [1, '#ffe27a']]));
    disc(c, 32, 32, 17, rad(c, 32, 32, 2, 17, [[0, '#fff0a0'], [1, '#f2b52a']], 27, 26));
    c.fillStyle = 'rgba(160,96,6,0.85)';
    star5(c, 32, 33, 9.5, 4.2); c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.6)'; c.lineWidth = 2; c.beginPath(); c.arc(32, 32, 24, 3.6, 4.6); c.stroke();
});
function star5(c, cx, cy, r, ri) {
    c.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? ri : r; c.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q); }
    c.closePath();
}
sprite('star', 96, 96, c => {
    c.save(); c.shadowColor = 'rgba(0,0,0,0.5)'; c.shadowBlur = 6; c.shadowOffsetY = 3;
    star5(c, 48, 50, 44, 20); c.fillStyle = '#c27a00'; c.fill(); c.restore();
    star5(c, 48, 50, 40, 18); c.fillStyle = lin(c, 0, 10, 0, 90, [[0, '#fff6b8'], [0.45, '#ffc928'], [1, '#e08a00']]); c.fill();
    star5(c, 48, 52, 22, 10); c.fillStyle = 'rgba(255,255,255,0.28)'; c.fill();
    c.strokeStyle = 'rgba(120,60,0,0.6)'; c.lineWidth = 2; star5(c, 48, 50, 40, 18); c.stroke();
});
sprite('star_off', 96, 96, c => {
    star5(c, 48, 50, 42, 19); c.fillStyle = lin(c, 0, 10, 0, 90, [[0, '#3f4784'], [1, '#232858']]); c.fill();
    c.strokeStyle = 'rgba(10,12,40,0.8)'; c.lineWidth = 2.5; c.stroke();
    star5(c, 48, 52, 22, 10); c.fillStyle = 'rgba(255,255,255,0.06)'; c.fill();
});
sprite('crown', 96, 76, c => {
    const path = () => {
        c.beginPath(); c.moveTo(12, 62); c.lineTo(8, 22); c.lineTo(30, 40); c.lineTo(48, 10); c.lineTo(66, 40); c.lineTo(88, 22); c.lineTo(84, 62); c.closePath();
    };
    c.save(); c.shadowColor = 'rgba(0,0,0,0.5)'; c.shadowBlur = 5; c.shadowOffsetY = 3;
    path(); c.fillStyle = '#9a5c00'; c.fill(); c.restore();
    path(); c.fillStyle = lin(c, 0, 10, 0, 62, [[0, '#fff3b0'], [0.45, '#ffc83a'], [1, '#d98500']]); c.fill();
    c.strokeStyle = 'rgba(110,55,0,0.8)'; c.lineWidth = 2; c.stroke();
    rr(c, 10, 54, 76, 14, 5); c.fillStyle = lin(c, 0, 54, 0, 68, [[0, '#ffd75a'], [1, '#b06d00']]); c.fill(); c.stroke();
    for (const [x, y, col] of [[8, 22, '#ffffff'], [48, 10, '#ffffff'], [88, 22, '#ffffff']]) disc(c, x, y, 5.5, rad(c, x, y, 0, 5.5, [[0, col], [1, '#ffd23f']], x - 1.5, y - 1.5));
    for (const [x, col] of [[30, '#4fb3ff'], [48, '#ff4d6d'], [66, '#4fb3ff']]) {
        disc(c, x, 61, 4.6, rad(c, x, 61, 0, 4.6, [[0, '#ffffff'], [0.4, col], [1, col]], x - 1.5, 59.5));
    }
    c.fillStyle = 'rgba(255,255,255,0.35)'; c.beginPath(); c.moveTo(16, 50); c.lineTo(14, 30); c.lineTo(26, 42); c.closePath(); c.fill();
});
sprite('gift', 96, 96, c => {
    c.save(); c.shadowColor = 'rgba(0,0,0,0.5)'; c.shadowBlur = 6; c.shadowOffsetY = 4;
    rr(c, 16, 42, 64, 46, 6); c.fillStyle = '#a3182c'; c.fill(); c.restore();
    rr(c, 16, 42, 64, 46, 6); c.fillStyle = lin(c, 16, 0, 80, 0, [[0, '#d22a42'], [0.5, '#ff5a6e'], [1, '#b81d34']]); c.fill();
    rr(c, 10, 30, 76, 18, 5); c.fillStyle = lin(c, 0, 30, 0, 48, [[0, '#ff7b8b'], [1, '#c8233b']]); c.fill();
    c.fillStyle = lin(c, 40, 0, 56, 0, [[0, '#d99a1a'], [0.5, '#ffe27a'], [1, '#c98a10']]); c.fillRect(41, 30, 14, 58);
    c.fillStyle = 'rgba(255,255,255,0.25)'; c.fillRect(12, 32, 72, 3);
    for (const s of [-1, 1]) {
        c.beginPath(); c.moveTo(48, 30); c.bezierCurveTo(48 + s * 6, 8, 48 + s * 30, 6, 48 + s * 26, 22); c.bezierCurveTo(48 + s * 22, 30, 48 + s * 8, 30, 48, 30);
        c.fillStyle = lin(c, 0, 8, 0, 30, [[0, '#ffe27a'], [1, '#c98a10']]); c.fill(); c.strokeStyle = 'rgba(120,70,0,0.6)'; c.lineWidth = 1.5; c.stroke();
    }
    disc(c, 48, 29, 6, rad(c, 48, 29, 0, 6, [[0, '#fff3b0'], [1, '#d99a1a']], 46, 27));
});
sprite('lock', 64, 64, c => {
    c.lineCap = 'round'; c.strokeStyle = '#8e95b8'; c.lineWidth = 7; c.beginPath(); c.arc(32, 28, 12, Math.PI, 0); c.lineTo(44, 34); c.moveTo(20, 28); c.lineTo(20, 34); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,0.4)'; c.lineWidth = 2; c.beginPath(); c.arc(32, 28, 13, Math.PI * 1.1, Math.PI * 1.5); c.stroke();
    rr(c, 13, 31, 38, 28, 6); c.fillStyle = lin(c, 0, 31, 0, 59, [[0, '#ffe08a'], [1, '#c48a12']]); c.fill();
    c.strokeStyle = 'rgba(90,55,0,0.7)'; c.lineWidth = 1.5; c.stroke();
    disc(c, 32, 42, 4.5, '#5a3a06'); c.fillStyle = '#5a3a06'; c.fillRect(30.5, 43, 3, 9);
});
sprite('bulb', 64, 64, c => {
    disc(c, 32, 26, 26, rad(c, 32, 26, 0, 26, [[0, 'rgba(255,240,150,0.6)'], [1, 'rgba(255,240,150,0)']]));
    c.beginPath(); c.arc(32, 25, 15, Math.PI * 0.8, Math.PI * 0.2); c.lineTo(38, 44); c.lineTo(26, 44); c.closePath();
    c.fillStyle = rad(c, 32, 25, 1, 17, [[0, '#ffffff'], [0.5, '#fff3a0'], [1, '#ffc928']], 28, 20); c.fill();
    c.strokeStyle = 'rgba(150,90,0,0.6)'; c.lineWidth = 1.5; c.stroke();
    c.strokeStyle = '#d07a00'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(28, 40); c.lineTo(30, 28); c.lineTo(32, 33); c.lineTo(34, 28); c.lineTo(36, 40); c.stroke();
    rr(c, 25, 44, 14, 12, 3); c.fillStyle = lin(c, 25, 0, 39, 0, [[0, '#7c84a8'], [0.4, '#e6e9f5'], [1, '#6b7398']]); c.fill();
    c.strokeStyle = 'rgba(40,45,70,0.7)'; c.lineWidth = 1; for (const y of [48, 52]) { c.beginPath(); c.moveTo(25, y); c.lineTo(39, y); c.stroke(); }
});
sprite('restart', 64, 64, c => {
    c.save(); c.shadowColor = 'rgba(0,0,0,0.45)'; c.shadowBlur = 3; c.shadowOffsetY = 2;
    c.lineCap = 'round'; c.strokeStyle = '#ffffff'; c.lineWidth = 7;
    c.beginPath(); c.arc(32, 33, 17, -0.6, Math.PI * 1.45); c.stroke();
    c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(40, 6); c.lineTo(54, 22); c.lineTo(34, 26); c.closePath(); c.fill();
    c.restore();
});
// King firefly: wings (white glass), head + thorax (dark), abdomen (grey, tinted), plus crown/glow sprites in the game
sprite('king_wings', 160, 120, c => {
    for (const s of [-1, 1]) {
        c.save(); c.translate(80 + s * 8, 58); c.rotate(s * -0.45);
        c.beginPath(); c.ellipse(s * 34, -6, 38, 19, 0, 0, TAU);
        c.fillStyle = rad(c, s * 34, -6, 2, 40, [[0, 'rgba(240,248,255,0.65)'], [1, 'rgba(190,215,255,0.28)']]); c.fill();
        c.strokeStyle = 'rgba(235,245,255,0.85)'; c.lineWidth = 1.6; c.stroke();
        c.strokeStyle = 'rgba(220,235,255,0.5)'; c.lineWidth = 1;
        c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(s * 30, -14, s * 68, -8); c.moveTo(s * 10, -2); c.quadraticCurveTo(s * 34, 4, s * 62, 2); c.stroke();
        c.restore();
        c.save(); c.translate(80 + s * 6, 70); c.rotate(s * 0.35);
        c.beginPath(); c.ellipse(s * 26, 4, 28, 13, 0, 0, TAU);
        c.fillStyle = 'rgba(215,232,255,0.38)'; c.fill(); c.strokeStyle = 'rgba(235,245,255,0.7)'; c.lineWidth = 1.3; c.stroke();
        c.restore();
    }
});
sprite('king_abdomen', 96, 96, c => {
    c.beginPath(); c.ellipse(48, 50, 24, 34, 0, 0, TAU);
    c.fillStyle = rad(c, 48, 56, 2, 36, [[0, '#ffffff'], [0.45, '#f2f2f2'], [0.85, '#b8b8b8'], [1, '#8a8a8a']]); c.fill();
    c.strokeStyle = 'rgba(80,80,80,0.5)'; c.lineWidth = 1.2;
    for (const y of [34, 46, 58, 70]) { c.beginPath(); c.ellipse(48, y, 22 - Math.abs(y - 52) * 0.25, 4, 0, 0.15, Math.PI - 0.15); c.stroke(); }
});
sprite('king_top', 96, 96, c => {
    c.lineCap = 'round'; c.strokeStyle = '#2a1d16'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(42, 22); c.quadraticCurveTo(34, 8, 24, 6); c.moveTo(54, 22); c.quadraticCurveTo(62, 8, 72, 6); c.stroke();
    disc(c, 24, 6, 3.5, '#2a1d16'); disc(c, 72, 6, 3.5, '#2a1d16');
    c.beginPath(); c.ellipse(48, 52, 21, 16, 0, 0, TAU); c.fillStyle = lin(c, 0, 36, 0, 68, [[0, '#ff8a5c'], [1, '#c2402a']]); c.fill();
    c.strokeStyle = 'rgba(60,15,5,0.7)'; c.lineWidth = 1.5; c.stroke();
    disc(c, 48, 52, 7, 'rgba(40,10,5,0.55)');
    c.beginPath(); c.ellipse(48, 30, 14, 12, 0, 0, TAU); c.fillStyle = lin(c, 0, 18, 0, 42, [[0, '#4a3628'], [1, '#1d140e']]); c.fill();
    disc(c, 42, 30, 4.5, '#ffffff'); disc(c, 54, 30, 4.5, '#ffffff'); disc(c, 43, 31, 2.4, '#1a1a2a'); disc(c, 55, 31, 2.4, '#1a1a2a');
    disc(c, 42, 29, 1, '#ffffff'); disc(c, 54, 29, 1, '#ffffff');
    c.fillStyle = 'rgba(255,255,255,0.3)'; c.beginPath(); c.ellipse(42, 46, 8, 4, -0.4, 0, TAU); c.fill();
});

// pointing hand of the tutorial (white glove, index finger up; its fingertip is at the top centre)
sprite('hand', 100, 128, c => {
    const parts = [
        () => rr(c, 38, 6, 22, 74, 11),                                   // index finger
        () => rr(c, 28, 54, 60, 58, 20),                                  // palm
        () => rr(c, 57, 50, 17, 26, 8.5),                                 // folded fingers
        () => rr(c, 71, 56, 16, 24, 8),
        () => { c.beginPath(); c.ellipse(29, 80, 10, 19, -0.45, 0, TAU); },  // thumb
        () => rr(c, 34, 104, 48, 20, 6),                                  // cuff
    ];
    c.save(); c.shadowColor = 'rgba(0,0,0,0.45)'; c.shadowBlur = 6; c.shadowOffsetY = 3;
    for (const p of parts) { p(); c.lineWidth = 8; c.strokeStyle = '#2a2140'; c.lineJoin = 'round'; c.stroke(); }
    c.restore();
    for (const p of parts) { p(); c.fillStyle = lin(c, 20, 0, 90, 0, [[0, '#ffffff'], [0.7, '#f1f1f6'], [1, '#cfd0dc']]); c.fill(); }
    c.strokeStyle = 'rgba(42,33,64,0.55)'; c.lineWidth = 2; c.lineCap = 'round';
    c.beginPath(); c.moveTo(60, 58); c.lineTo(60, 70); c.moveTo(73, 62); c.lineTo(73, 74); c.moveTo(36, 106); c.lineTo(80, 106); c.stroke();
    rr(c, 43, 12, 6, 30, 3); c.fillStyle = 'rgba(255,255,255,0.9)'; c.fill();
});
// gear of the settings button (white, drawn on an orb like 'bulb' and 'restart')
sprite('gear', 64, 64, c => {
    c.save(); c.shadowColor = 'rgba(0,0,0,0.45)'; c.shadowBlur = 3; c.shadowOffsetY = 2;
    c.beginPath();
    for (let i = 0; i < 8; i++) {
        const a = i * TAU / 8;
        for (const [da, r] of [[-0.24, 20], [-0.15, 27], [0.15, 27], [0.24, 20]]) c.lineTo(32 + Math.cos(a + da) * r, 33 + Math.sin(a + da) * r);
    }
    c.closePath(); c.moveTo(41, 33); c.arc(32, 33, 9, 0, TAU, true);
    c.fillStyle = '#ffffff'; c.fill('evenodd'); c.restore();
});
// the game's name for the title screen: gold letters, brown outline, warm glow (same style as the store art)
sprite('logo_title', 520, 160, c => {
    const text = 'Đom Đóm', x = 260, y = 118, font = p => `900 ${p}px "Segoe UI Black", "Segoe UI", Arial, sans-serif`;
    let px = 120; c.font = font(px); px = Math.min(px, px * 470 / c.measureText(text).width); c.font = font(px);
    c.textAlign = 'center'; c.lineJoin = 'round';
    c.save(); c.shadowColor = 'rgba(255,180,50,0.8)'; c.shadowBlur = 26; c.fillStyle = '#ffc83a'; c.fillText(text, x, y); c.restore();
    c.lineWidth = px * 0.13; c.strokeStyle = '#3d1d02'; c.strokeText(text, x, y);
    c.fillStyle = lin(c, 0, y - px * 0.75, 0, y, [[0, '#fff7cc'], [0.45, '#ffd24d'], [1, '#e48c00']]); c.fillText(text, x, y);
});

// ------------------------------------------------------------------ background (bg.jpg, 720 x 1560)
function drawBackground() {
    const W = 720, H = 1560, b = cv(W, H), c = b.getContext('2d');
    seed = 99;
    c.fillStyle = lin(c, 0, 0, 0, H, [[0, '#03061a'], [0.28, '#0b1442'], [0.5, '#1a1d5c'], [0.62, '#2b2266'], [0.75, '#121540'], [1, '#05071a']]);
    c.fillRect(0, 0, W, H);
    // milky way: soft diagonal haze
    c.save(); c.translate(W / 2, 420); c.rotate(-0.5);
    for (let i = 0; i < 160; i++) {
        const x = (rnd() - 0.5) * 1400, y = (rnd() - 0.5) * 220 * (1 - Math.abs(x) / 900), r = 30 + rnd() * 90;
        disc(c, x, y, r, rad(c, x, y, 0, r, [[0, `rgba(150,140,255,${0.025 + rnd() * 0.03})`], [1, 'rgba(150,140,255,0)']]));
    }
    c.restore();
    // stars
    for (let i = 0; i < 520; i++) {
        const x = rnd() * W, y = rnd() * H * 0.72, s = rnd();
        const a = 0.25 + rnd() * 0.75, r = s < 0.9 ? 0.5 + rnd() * 1.1 : 1.4 + rnd() * 1.2;
        disc(c, x, y, r, `rgba(${220 + rnd() * 35 | 0},${225 + rnd() * 30 | 0},255,${a})`);
        if (s > 0.975) {
            disc(c, x, y, r * 6, rad(c, x, y, 0, r * 6, [[0, 'rgba(200,210,255,0.35)'], [1, 'rgba(200,210,255,0)']]));
            c.strokeStyle = 'rgba(230,235,255,0.5)'; c.lineWidth = 0.8;
            c.beginPath(); c.moveTo(x - r * 7, y); c.lineTo(x + r * 7, y); c.moveTo(x, y - r * 7); c.lineTo(x, y + r * 7); c.stroke();
        }
    }
    // moon
    const mx = 600, my = 196;
    disc(c, mx, my, 260, rad(c, mx, my, 40, 260, [[0, 'rgba(255,236,190,0.28)'], [0.3, 'rgba(255,226,170,0.1)'], [1, 'rgba(255,226,170,0)']]));
    disc(c, mx, my, 50, rad(c, mx, my, 2, 50, [[0, '#fffbe8'], [0.7, '#f7ecc4'], [1, '#e8d79c']], mx - 14, my - 16));
    c.save(); c.beginPath(); c.arc(mx, my, 50, 0, TAU); c.clip();
    for (const [x, y, r] of [[-16, -10, 9], [14, 12, 12], [-6, 22, 6], [20, -20, 5], [-26, 14, 5]]) disc(c, mx + x, my + y, r, 'rgba(190,170,120,0.25)');
    disc(c, mx + 22, my + 8, 54, 'rgba(120,100,70,0.12)');
    c.restore();
    // distant hills and two rows of pine trees
    const hills = (y0, amp, col) => {
        c.beginPath(); c.moveTo(0, H);
        for (let x = 0; x <= W; x += 10) c.lineTo(x, y0 + Math.sin(x / 140) * amp + Math.sin(x / 47 + 1) * amp * 0.3);
        c.lineTo(W, H); c.closePath(); c.fillStyle = col; c.fill();
    };
    const pines = (base, minH, maxH, col, n) => {
        c.fillStyle = col;
        for (let i = 0; i < n; i++) {
            const x = rnd() * (W + 80) - 40, h = minH + rnd() * (maxH - minH), w = h * (0.28 + rnd() * 0.1), y = base + rnd() * 30;
            c.beginPath(); c.moveTo(x, y - h);
            for (let k = 1; k <= 5; k++) { const yy = y - h + h * k / 5, ww = w * k / 5; c.lineTo(x + ww, yy); c.lineTo(x + ww * 0.45, yy - h * 0.04); }
            c.lineTo(x + w * 0.1, y + 40); c.lineTo(x - w * 0.1, y + 40);
            for (let k = 5; k >= 1; k--) { const yy = y - h + h * k / 5, ww = w * k / 5; c.lineTo(x - ww * 0.45, yy - h * 0.04); c.lineTo(x - ww, yy); }
            c.closePath(); c.fill();
        }
    };
    hills(560, 26, '#1b1a4c');
    disc(c, W / 2, 620, 420, rad(c, W / 2, 620, 0, 420, [[0, 'rgba(120,90,200,0.12)'], [1, 'rgba(120,90,200,0)']]));
    pines(620, 70, 150, '#141640', 26);
    hills(650, 18, '#0d0f30');
    pines(700, 90, 190, '#090a24', 22);
    c.fillStyle = '#06071a'; c.fillRect(0, 760, W, H - 760);
    // mist
    for (let i = 0; i < 30; i++) {
        const x = rnd() * W, y = 600 + rnd() * 160, r = 60 + rnd() * 120;
        c.save(); c.translate(x, y); c.scale(1, 0.3);
        disc(c, 0, 0, r, rad(c, 0, 0, 0, r, [[0, 'rgba(170,160,255,0.07)'], [1, 'rgba(170,160,255,0)']]));
        c.restore();
    }
    // a few fireflies in the trees
    for (let i = 0; i < 28; i++) {
        const x = rnd() * W, y = 560 + rnd() * 220, col = rnd() < 0.5 ? '255,226,120' : '190,255,140';
        disc(c, x, y, 9, rad(c, x, y, 0, 9, [[0, `rgba(${col},0.5)`], [1, `rgba(${col},0)`]]));
        disc(c, x, y, 1.6, `rgba(255,255,220,0.95)`);
    }
    return b;
}

// ------------------------------------------------------------------ render, preview, pack, save
const R = {};
for (const name in S) {
    const d = S[name], b = cv(d.w, d.h), c = b.getContext('2d');
    seed = 7 + name.length * 31;
    d.draw(c, d.w, d.h);
    R[name] = b;
}
const BG = drawBackground();

function tint(src, col, alpha = 1) {
    const b = cv(src.width, src.height), c = b.getContext('2d');
    c.drawImage(src, 0, 0);
    c.globalCompositeOperation = 'multiply'; c.fillStyle = col; c.fillRect(0, 0, b.width, b.height);
    c.globalCompositeOperation = 'destination-in'; c.globalAlpha = alpha; c.drawImage(src, 0, 0);
    return b;
}
function nine(c, name, x, y, w, h, col) {
    let src = R[name]; if (col) src = tint(src, col);
    const [l, t, r, bt] = S[name].slice, sw = src.width, sh = src.height;
    const xs = [[0, l, x, l], [l, sw - l - r, x + l, w - l - r], [sw - r, r, x + w - r, r]];
    const ys = [[0, t, y, t], [t, sh - t - bt, y + t, h - t - bt], [sh - bt, bt, y + h - bt, bt]];
    for (const [sx, swd, dx, dw] of xs) for (const [sy, shd, dy, dh] of ys) if (swd > 0 && shd > 0 && dw > 0 && dh > 0) c.drawImage(src, sx, sy, swd, shd, dx, dy, dw, dh);
}
function put(c, name, x, y, w, h, col, alpha = 1) {
    const src = col ? tint(R[name], col) : R[name];
    c.globalAlpha = alpha; c.drawImage(src, x - w / 2, y - h / 2, w, h); c.globalAlpha = 1;
}
function mixw(hex, k) {
    const n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    return `rgb(${Math.round(r + (255 - r) * k)},${Math.round(g + (255 - g) * k)},${Math.round(b + (255 - b) * k)})`;
}
// a colour mixed k of the way to the night blue of the game (#0b1030)
function mixn(hex, k) {
    const n = parseInt(hex.slice(1), 16), a = [n >> 16, (n >> 8) & 255, n & 255], b = [11, 16, 48];
    return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k)).join(',')})`;
}
// a firefly jar as the game draws it (Widgets.makeJar): dim = not reachable yet
function jar(c, x, y, s, col, n, dim) {
    const jw = s * 0.86, jh = jw * 1.2, cy = y + s / 2 - jh / 2;
    const k = parseInt(col.slice(1), 16), dark = ((k >> 16) * 0.3 + ((k >> 8) & 255) * 0.59 + (k & 255) * 0.11) < 80;
    const mixN = t => mixn(col, t);
    const two = n % 2 ? '2' : '';
    if (!dim) put(c, 'glow', x, cy - jh * 0.08, s * 1.32, s * 1.32, col, 0.55);
    put(c, 'jar_fill', x, cy, jw, jh, mixN(dim ? 0.6 : 0.18));
    put(c, 'jar_beads' + two, x, cy, jw, jh, dim ? mixN(0.45) : col);
    if (!dim && !dark) put(c, 'jar_shine' + two, x, cy, jw, jh, null, 0.78);
    if (dark) put(c, 'jar_rims' + two, x, cy, jw, jh, null, dim ? 0.24 : 0.5);
    put(c, 'jar_glass', x, cy, jw, jh, dim ? '#808080' : null);
    if (n) { put(c, 'badge', x + s * 0.3, y + s * 0.36, s * 0.42, s * 0.3); c.fillStyle = '#1b2550'; c.font = `bold ${s * 0.19 | 0}px Arial`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(n, x + s * 0.3, y + s * 0.37); }
}
function mock() {
    const m = document.getElementById('mock'), c = m.getContext('2d');
    c.drawImage(BG, 0, 0, 720, 1560, 0, 0, 720, 1560);
    nine(c, 'panel', 14, 14, 216, 56); nine(c, 'panel', 260, 14, 200, 56); nine(c, 'panel', 490, 14, 216, 56);
    put(c, 'coin', 520, 42, 38, 38);
    nine(c, 'frame', 160, 90, 400, 400);
    const pal = ['#ffd23f', '#ff5a5f', '#c2364a', '#a1887f', '#1b2550', '#ff9f43', '#ff7aa8', '#fff4e0', '#2e7d4f'];
    for (let yy = 0; yy < 14; yy++) for (let xx = 0; xx < 14; xx++) {
        const col = pal[(xx * 3 + yy * 5) % pal.length], px = 200 + xx * 23 + 11, py = 130 + yy * 23 + 11, lit = yy > 9;
        if (lit) { put(c, 'glow', px, py, 46, 46, col, 0.55); put(c, 'dot', px, py, 19, 19, col); put(c, 'core', px, py, 9, 9, null, 0.8); }
        else put(c, 'dot', px, py, 11, 11, col, 0.4);
    }
    put(c, 'orb', 70, 220, 96, 96, '#3d4fa3'); put(c, 'orb_gloss', 70, 220, 96, 96); put(c, 'bulb', 70, 218, 50, 50);
    put(c, 'orb', 70, 380, 96, 96, '#3d4fa3'); put(c, 'orb_gloss', 70, 380, 96, 96); put(c, 'restart', 70, 380, 44, 44);
    put(c, 'gift', 650, 220, 80, 80); put(c, 'glow', 650, 380, 120, 120, '#ffd23f', 0.5); put(c, 'crown', 650, 380, 56, 44);
    nine(c, 'shelf', 12, 500, 696, 104);
    for (let i = 0; i < 8; i++) {
        const x = 52 + i * 88;
        put(c, i === 7 ? 'slot_buy' : 'slot', x, 552, 82, 82);
        if (i < 3) jar(c, x, 549, 80, pal[i], 7 - i);
    }
    nine(c, 'cabinet', 6, 612, 708, 300);
    for (let r = 0; r < 2; r++) {
        const y0 = 640 + r * 108;
        for (let i = 0; i < 6; i++) {
            const x = 100 + i * 104;
            if (r === 1 && i === 2) { put(c, 'jar_hidden', x, y0 + 44, 76, 91, '#666'); continue; }
            jar(c, x, y0 + 46, 96, pal[(i + r * 3) % pal.length], 6 + i % 3, r === 1);
            if (r === 0 && i === 4) { put(c, 'vines', x, y0 + 44, 84, 100); put(c, 'tag', x, y0 + 48, 34, 34); }
        }
        nine(c, 'plank', 34, y0 + 92, 652, 18);
    }
    put(c, 'glow', 360, 470, 160, 160, '#ff5a5f', 0.55);
    put(c, 'king_wings', 360, 462, 120, 90); put(c, 'king_abdomen', 360, 492, 52, 52, '#ff5a5f'); put(c, 'king_top', 360, 462, 72, 72); put(c, 'crown', 360, 418, 40, 32);
}
mock();
const list = document.getElementById('list');
for (const name in R) {
    const d = document.createElement('div'); d.className = 'item';
    d.appendChild(R[name]); d.appendChild(document.createTextNode(`${name} ${S[name].w}x${S[name].h}`));
    list.appendChild(d);
}

function pack() {
    const names = Object.keys(R).sort((a, b) => S[b].h - S[a].h || S[b].w - S[a].w);
    const W = 1024, PAD = 3, frames = {};
    let x = PAD, y = PAD, rowH = 0;
    for (const n of names) {
        const { w, h } = S[n];
        if (x + w + PAD > W) { x = PAD; y += rowH + PAD; rowH = 0; }
        frames[n] = { x, y, w, h };
        if (S[n].slice) frames[n].slice = S[n].slice;
        x += w + PAD; rowH = Math.max(rowH, h);
    }
    let H = 64; while (H < y + rowH + PAD) H *= 2;
    const a = cv(W, H), c = a.getContext('2d');
    for (const n of names) c.drawImage(R[n], frames[n].x, frames[n].y);
    return { atlas: a, map: { size: [W, H], frames } };
}
async function post(name, blob) {
    const r = await fetch('/__save/' + name, { method: 'POST', body: blob });
    if (!r.ok) throw new Error(name + ': HTTP ' + r.status);
    return name + ' ' + blob.size;
}
window.SAVE = async function () {
    const { atlas, map } = pack();
    const png = await new Promise(r => atlas.toBlob(r, 'image/png'));
    const jpg = await new Promise(r => BG.toBlob(r, 'image/jpeg', 0.9));
    return [
        await post('atlas.png', png),
        await post('atlas_map.json', new Blob([JSON.stringify(map)], { type: 'application/json' })),
        await post('bg.jpg', jpg),
        `atlas ${map.size.join('x')}, ${Object.keys(map.frames).length} sprites`,
    ];
};
