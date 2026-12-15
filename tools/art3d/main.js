// Page of tools/art3d: previews the atlas and saves everything into the Cocos project with SAVE().
import { renderAll, pack, background } from './build.js';

const out = document.getElementById('out');
const note = t => { const p = document.createElement('p'); p.textContent = t; out.appendChild(p); };

async function post(name, blob) {
    const r = await fetch('/__save/' + name, { method: 'POST', body: blob });
    if (!r.ok) throw new Error(name + ': HTTP ' + r.status);
    return name + ' ' + blob.size;
}
const png = c => new Promise(r => c.toBlob(r, 'image/png'));
const jpg = (c, q) => new Promise(r => c.toBlob(r, 'image/jpeg', q));

/** Builds one scale: k = 1 (atlas, bg) or 2 (atlas_hd, bg_hd). */
export async function build(k) {
    const t0 = performance.now();
    const sprites = await renderAll(k);
    const { atlas, map } = pack(sprites, 1024 * k, k);
    const bg = background(k);
    note(`scale ${k}: atlas ${map.size.join('x')}, ${Object.keys(map.frames).length} sprites, ${Math.round(performance.now() - t0)} ms`);
    return { atlas, map, bg };
}

window.PREVIEW = async (k = 1) => { const b = await build(k); out.appendChild(b.atlas); out.appendChild(b.bg); return b.map.size; };
window.SAVE = async () => {
    const res = [];
    for (const k of [1, 2]) {
        const { atlas, map, bg } = await build(k);
        const sfx = k === 1 ? '' : '_hd';
        res.push(await post(`atlas${sfx}.png`, await png(atlas)));
        res.push(await post(`atlas${sfx}_map.json`, new Blob([JSON.stringify(map)], { type: 'application/json' })));
        res.push(await post(`bg${sfx}.jpg`, await jpg(bg, k === 1 ? 0.9 : 0.86)));
    }
    return res;
};
window.BUILD = build;
