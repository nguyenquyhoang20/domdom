// Đom Đóm – service worker: the game keeps working offline and loads instantly on return visits.
//
//  - Files whose name carries a content hash (the build uses MD5 Cache: index.5f69c.js, cocos-js/_virtual_cc-KNrylkGS.js,
//    assets/.../uuid.39daa.json…) never change: served from the cache first, fetched and kept the first time.
//  - Everything else (index.html, sw.js, icons, privacy.html…) goes to the network first, so a new version shows up
//    at once, with the cached copy as the offline fallback.
// tools/build-domdom.ps1 stamps CACHE with the build time (every build gets a fresh cache and old ones are deleted)
// and fills PRECACHE with every file of the build, so the game works offline from the first visit (those files are
// already in the browser's HTTP cache by then: installing costs no extra download).
// (Avoid writing a bare dot-slash path in this file: the Cocos build rewrites it.)

const CACHE = 'domdom-__BUILD__';
const PRECACHE = ['index.html' /*__FILES__*/];
const HASHED = /[.-][0-9a-zA-Z_-]{5,8}\.(js|json|css|png|jpg|webp|bin|wasm|webmanifest|cconb|mp3|ogg)$/;

// Some hosts redirect an address to a shorter one (Cloudflare Pages: index.html -> /, privacy.html -> /privacy).
// A response that went through a redirect cannot answer a page load, so the cache keeps a plain copy of it.
async function plain(res) {
    if (!res.redirected) return res;
    return new Response(await res.blob(), { status: res.status, statusText: res.statusText, headers: res.headers });
}

async function keep(cache, key, res) {
    try {
        const copy = await plain(res);
        if (res.redirected) await cache.put(res.url, copy.clone());     // the short address works offline too
        await cache.put(key, copy);
    } catch (e) { /* storage full: play on without it */ }
}

self.addEventListener('install', event => {
    // one file at a time, so a single missing file does not leave the whole game uncached
    event.waitUntil(caches.open(CACHE)
        .then(cache => Promise.all(PRECACHE.map(url =>
            fetch(url).then(res => res.ok ? keep(cache, url, res) : undefined).catch(() => {}))))
        .then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
    event.waitUntil(caches.keys()
        .then(keys => Promise.all(keys.filter(k => k.startsWith('domdom-') && k !== CACHE).map(k => caches.delete(k))))
        .then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
    const req = event.request;
    if (req.method !== 'GET') return;
    const url = new URL(req.url);
    if (url.origin !== self.location.origin) return;
    if (url.pathname.endsWith('.apk')) return;      // the Android app download goes straight to the server, never cached
    const hashed = HASHED.test(url.pathname) && !url.pathname.endsWith('/sw.js');
    event.respondWith(hashed ? cacheFirst(req) : networkFirst(req));
});

async function cacheFirst(req) {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(req);
    if (hit) return hit;
    const res = await fetch(req);
    if (res.ok) keep(cache, req, res.clone());
    return res;
}

async function networkFirst(req) {
    const cache = await caches.open(CACHE);
    try {
        const res = await fetch(req);
        if (res.ok) keep(cache, req, res.clone());
        return res;
    } catch (e) {
        const hit = await cache.match(req, { ignoreSearch: true });
        if (hit) return hit;
        if (req.mode === 'navigate') {
            const home = await cache.match('index.html');
            if (home) return home;
        }
        throw e;
    }
}
