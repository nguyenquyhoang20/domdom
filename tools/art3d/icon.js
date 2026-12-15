// Đom Đóm – the app icon: the 3D mascot (the King firefly, crowned, lantern glowing) on a starry night sky.
// Open tools/art3d/icon.html through tools/serve.ps1 -Root . -SaveDir design/icon, then in the Console:
//   PREVIEW_ICON()  -> the icon at 512, 192, 64 and 48 px, to check it still reads when small
//   SAVE_ICONS()    -> the whole set into design/icon (names below); copy web-*.png into
//                      cocos/DomDom/build-templates/web-mobile/icons (without the "web-" prefix)
import { cv, lin, rad, disc, halo, rnd, reseed } from './studio.js';
import { mascot } from './build.js';

const KING = { crown: true, mood: 'happy', cheer: true };

/** Night sky with stars, a warm glow behind the mascot and dark hills with a few fireflies. n = side in pixels. */
function sky(n) {
    const c = cv(n, n), g = c.getContext('2d');
    g.fillStyle = lin(g, 0, 0, 0, n, [[0, '#0a1038'], [0.6, '#16206a'], [1, '#202c80']]);
    g.fillRect(0, 0, n, n);
    reseed(7);
    for (let i = 0; i < 70; i++) {
        const x = rnd() * n, y = rnd() * n * 0.7, r = (0.6 + rnd() * 1.6) * n / 512;
        disc(g, x, y, r, `rgba(255,255,255,${0.35 + rnd() * 0.5})`);
    }
    halo(g, n * 0.5, n * 0.4, n * 0.42, 'rgba(120,150,255,A)', 0.35);     // moonlit haze behind the head
    halo(g, n * 0.5, n * 0.74, n * 0.46, 'rgba(255,190,80,A)', 0.8);      // the lantern lights the sky
    // two rows of soft hills
    const hill = (y0, amp, col, ph) => {
        g.beginPath(); g.moveTo(0, n);
        for (let x = 0; x <= n; x += n / 64) g.lineTo(x, y0 + Math.sin(x / n * Math.PI * 2 + ph) * amp + Math.sin(x / n * 9 + ph) * amp * 0.3);
        g.lineTo(n, n); g.closePath(); g.fillStyle = col; g.fill();
    };
    hill(n * 0.83, n * 0.03, '#17205a', 1.3);
    hill(n * 0.9, n * 0.025, '#0b1034', 4.1);
    reseed(11);
    for (let i = 0; i < 9; i++) {
        const x = n * (0.06 + rnd() * 0.88), y = n * (0.12 + rnd() * 0.7), r = n * (0.006 + rnd() * 0.006);
        halo(g, x, y, r * 5, 'rgba(255,230,120,A)', 0.5);
        disc(g, x, y, r, '#fff6c8');
    }
    return c;
}

/** The mascot alone (transparent around it), filling about `zoom` of the side. */
function king(n, zoom) {
    return mascot(KING, n, n, 1, { size: 5.5 / zoom, cy: 0.22 });
}

/** layers: 'both' (finished icon), 'fg' (mascot only) or 'bg' (sky only). */
export function iconPicture(n = 1024, zoom = 1, layers = 'both') {
    const c = cv(n, n), g = c.getContext('2d');
    if (layers !== 'fg') g.drawImage(sky(n), 0, 0);
    if (layers !== 'bg') {
        g.drawImage(king(n, zoom), 0, 0);
        halo(g, n * 0.5, n * (0.5 + 0.255 * zoom), n * 0.13 * zoom, 'rgba(255,245,190,A)', 0.45);   // light spilling from the belly
    }
    return c;
}

/** Halves step by step (sharper than one big jump). */
export function shrink(src, size) {
    let cur = src;
    while (cur.width / 2 >= size) { const h = cv(cur.width / 2, cur.height / 2); h.getContext('2d').drawImage(cur, 0, 0, h.width, h.height); cur = h; }
    const o = cv(size, size); o.getContext('2d').drawImage(cur, 0, 0, size, size);
    return o;
}
// rounded corners with transparent outside, for icons shown as they are (browser tab, desktop shortcut)
function rounded(img, size) {
    const o = cv(size, size), g = o.getContext('2d'), r = size * 0.22;
    g.beginPath(); g.roundRect(0, 0, size, size, r); g.clip();
    g.drawImage(shrink(img, size), 0, 0);
    return o;
}
async function post(name, canvas) {
    const blob = await new Promise(r => canvas.toBlob(r, 'image/png'));
    const res = await fetch('/__save/' + name, { method: 'POST', body: blob });
    if (!res.ok) throw new Error(name + ': HTTP ' + res.status);
    return `${name} ${canvas.width}x${canvas.height} ${blob.size}`;
}

window.PREVIEW_ICON = async (save = true) => {
    const full = iconPicture(1024);
    const sh = cv(512 + 192 + 64 + 48 + 4 * 24, 560), g = sh.getContext('2d');
    g.fillStyle = '#e9e9ee'; g.fillRect(0, 0, sh.width, sh.height);
    let x = 24;
    for (const s of [512, 192, 64, 48]) { g.drawImage(rounded(full, s), x, 24); x += s + 24; }
    document.getElementById('out').appendChild(sh);
    return save ? await post('icon-preview.png', sh) : sh;
};

// The final set, saved into design/icon:
//   icon-1024.png        master picture (feature graphic, social posts, later sizes)
//   play-icon-512.png    Google Play listing and the APK: square, full bleed; Android rounds the corners itself
//   adaptive-fg-432.png  Android adaptive icon, foreground layer (subject inside the 66 dp safe circle)
//   adaptive-bg-432.png  Android adaptive icon, background layer
//   web-*.png            the web build: maskable-512 (subject inside the 80 % safe circle), icon-512/192 (rounded),
//                        apple-touch-icon 180 (full bleed, iOS rounds it), favicon 64 (rounded)
window.SAVE_ICONS = async () => {
    const full = iconPicture(1024), maskable = iconPicture(1024, 0.82);
    return [
        await post('icon-1024.png', full),
        await post('play-icon-512.png', shrink(full, 512)),
        await post('adaptive-fg-432.png', shrink(iconPicture(1024, 0.6, 'fg'), 432)),
        await post('adaptive-bg-432.png', shrink(iconPicture(1024, 1, 'bg'), 432)),
        await post('web-maskable-512.png', shrink(maskable, 512)),
        await post('web-icon-512.png', rounded(full, 512)),
        await post('web-icon-192.png', rounded(full, 192)),
        await post('web-apple-touch-icon.png', shrink(full, 180)),
        await post('web-favicon-64.png', rounded(full, 64)),
    ];
};
