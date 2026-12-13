// Hand-drawn subjects, group C (plain levels 29–40): hot-air balloon … night bloom.
// Rows use the shared characters of Scene.ts (NIGHT) plus each subject's own letters; ' ' = see-through.
// `half` rows are the left half, mirrored to the right; edits put asymmetric things (eye shines) in place.

import { Pix, rng } from '../PixelArt';
import { crescent, groundBand, groundTop, nightSky, standAt } from '../Scene';
import { buildSprite } from '../Sprite';
import type { SubjectArt } from '../SubjectArt';

/** A soft cloud: white puffs with a shaded underside, no outline. (cx, cy, w) are picture fractions. */
function cloud(p: Pix, cx: number, cy: number, w: number) {
    p.oval('c', cx, cy + w * 0.12, w * 0.5, w * 0.16);
    p.disc('w', cx - w * 0.22, cy, w * 0.17);
    p.disc('w', cx + w * 0.02, cy - w * 0.08, w * 0.22);
    p.disc('w', cx + w * 0.26, cy + w * 0.01, w * 0.15);
    p.oval('w', cx, cy + w * 0.06, w * 0.46, w * 0.1);
}

/** Water over the whole picture, sand at the bottom and a few bubbles: the bottom of the sea. */
function seabed(p: Pix, seed: number, sand: number) {
    const N = p.N;
    p.rect('~', 0, 0, 1, 1);
    p.wave(':', (N - sand) / N, 1, 0.02, 2, 0.1);
    p.scatter('^', Math.round(N * 0.5), seed + 2, '~');
}

/** A tall seaweed of grass colour swaying up from (x, bottom row) to height h (fractions). */
function weed(p: Pix, x: number, h: number, ch = '_') {
    p.path(ch, [x, 1, x + 0.02, 1 - h * 0.35, x - 0.02, 1 - h * 0.7, x + 0.01, 1 - h], 0);
}

// ---------------------------------------------------------------- KHINH KHÍ CẦU (hot-air balloon), 18 x 19
const balloon: SubjectArt = {
    vi: 'Khinh khí cầu', en: 'Hot-air balloon', vi2: 'Bay trên mây', en2: 'Above the clouds',
    pal: { r: '#ff595e', w: '#ffffff', g: '#8ac926', b: '#a8743f', f: '#5e3a24', c: '#c3cde6' },
    ground: 'none',
    sprite: [
        {
            half: [
                '    wrrr',
                '   wwrrr',
                '  rwwrrr',
                ' rrwwrrr',
                ' rrwwrrr',
                'rrrwwrrr',
                'rrrwwrrr',
                ' rrwwrrr',
                '  rwwrrr',
                '   wwrrr',
                '    gggg',
                '     rrr',
            ],
        },
        { bare: true, at: [0, 12], half: ['     f  ', '     f  '] },
        { at: [0, 14], half: ['     bbb', '     bfb', '      bb'] },
    ],
    // high over a sea of clouds, a smaller balloon far off
    scene(p, main, seed) {
        const N = p.N;
        nightSky(p, seed, Math.round(N * 0.3));
        cloud(p, 0.2, 0.86, 0.5);
        cloud(p, 0.72, 0.9, 0.6);
        cloud(p, 0.5, 1.0, 0.7);
        const far = buildSprite([{ half: [' wg', 'wwg', 'wwg', ' wg', '  b'] }]);
        p.stamp(far, 2, 4);
        const c = p.stamp(main, N - main.w - 2, 3);
        crescent(p, 5);
        return c;
    },
};

// ---------------------------------------------------------------- TÊN LỬA (rocket), 18 x 20
const rocket: SubjectArt = {
    vi: 'Tên lửa', en: 'Rocket', vi2: 'Bay vào vũ trụ', en2: 'Into space',
    pal: { r: '#e63946', w: '#e9ecef', c: '#8d99ae', b: '#4cc9f0', o: '#ff8c42', g: '#5fbf5a' },
    ground: 'none',
    sprite: [
        { at: [0, 14], half: ['    oo**', '     o**', '      o*', '       o'] },
        {
            half: [
                '       r',
                '      rr',
                '     rrr',
                '    rrrr',
                '   wwwww',
                '   wwwcc',
                '   wwcbb',
                '   wwcbb',
                '   wwwcc',
                '   wwwww',
                '  rwwwww',
                ' rrwwwww',
                'rrrwwwww',
                'rrr cccc',
            ],
            edits: [[6, 6, 'w']],
        },
    ],
    // flying up from the Earth, its trail of smoke behind
    scene(p, main, seed) {
        const N = p.N;
        nightSky(p, seed, Math.round(N * 0.45));
        p.disc('b', 0.15, 1.15, 0.42);
        p.disc('g', 0.05, 0.86, 0.1, 'b');
        p.oval('g', 0.32, 0.92, 0.1, 0.05, 0, 'b');
        for (let k = 0; k < 4; k++) p.disc('w', 0.42 + k * 0.05, 0.9 - k * 0.09, 0.03 + k * 0.006, '.,;*');
        const c = p.stamp(main, N - main.w - 3, 1);
        crescent(p, 5);
        return c;
    },
};

// ---------------------------------------------------------------- GẤU TRÚC (panda), 20 x 22
const panda: SubjectArt = {
    vi: 'Gấu trúc', en: 'Panda', vi2: 'Gấu trúc và tre', en2: 'Panda and bamboo',
    pal: { d: '#4a4a5e', w: '#ffffff', p: '#ff94b0', g: '#a7d65a', h: '#2f7a3d' },
    ground: 'grass',
    sprite: [
        { half: ['  ddd    ', ' ddddd   ', ' ddddd   ', '  ddd    '] },
        {
            at: [0, 12],
            half: [
                '   ddwwww',
                '  dddwwww',
                ' ddddwwww',
                ' dddwwwww',
                '  ddwwwww',
                ' dddddwww',
                'ddpdddwww',
                ' dddd www',
            ],
        },
        {
            at: [0, 2],
            half: [
                '    wwwww',
                '  wwwwwww',
                ' wwwwwwww',
                ' wwdddwww',
                'wwdwkdwww',
                'wwdkkdwww',
                'wwwdddwww',
                'wwpwwwwww',
                'wwwwwwwwk',
                ' wwwwwwkw',
                '  wwwwwww',
                '    wwwww',
            ],
            edits: [[13, 4, 'w'], [14, 4, 'k']],
        },
    ],
    // sitting in the grass between bamboo stalks
    scene(p, main, seed) {
        const N = p.N, top = groundTop(N);
        nightSky(p, seed, Math.round(N * 0.25));
        groundBand(p, 'grass', top);
        for (const x of [0.08, 0.16, 0.86, 0.94]) {
            p.line('g', x, 0.15 + (x * 7 % 0.2), x, 1, 0.05);
            for (let y = 0.25; y < 0.95; y += 0.14) p.line('h', x - 0.03, y + x % 0.05, x + 0.03, y + x % 0.05, 0);
        }
        p.line('h', 0.16, 0.3, 0.27, 0.24, 0);
        p.line('h', 0.86, 0.4, 0.75, 0.33, 0);
        const c = standAt(p, main, N / 2, top + 1);
        crescent(p, 7);
        return c;
    },
};

// ---------------------------------------------------------------- CON SỨA (jellyfish), 20 x 21
const jellyfish: SubjectArt = {
    vi: 'Con sứa', en: 'Jellyfish', vi2: 'Biển sâu', en2: 'Deep sea',
    pal: { v: '#c77dff', l: '#e7c6ff', p: '#ff94b0', w: '#ffffff' },
    ground: 'none',
    sprite: [
        {
            half: [
                '     vvvv',
                '   vvvvvv',
                '  vvvvvvv',
                ' vvvvvvvv',
                ' vvvvvvvv',
                'vvvvvwkvv',
                'vvvvvkkvv',
                'vvvpvvvvv',
                'vvvvvvkvv',
                'vvvvvvvkk',
                'v vv vv v',
            ],
            edits: [[4, 2, 'l'], [3, 3, 'l'], [4, 3, 'l'], [3, 4, 'l'], [11, 5, 'w'], [12, 5, 'k']],
        },
        {
            bare: true,
            at: [0, 11],
            half: [' v  v  v ', 'v  v  v  ', ' v  v  v ', 'v  v  v  ', ' v  v  v ', 'v  v  v  ', ' v  v    ', '    v    '],
        },
    ],
    // deep water, bubbles, seaweed and two little jellyfish
    scene(p, main, seed) {
        const N = p.N;
        seabed(p, seed, 3);
        weed(p, 0.08, 0.5);
        weed(p, 0.92, 0.4);
        const small = buildSprite([{ half: ['  pp', ' ppp', 'pppp', 'p p '] }, { bare: true, at: [0, 4], half: [' p  ', 'p   ', ' p  '] }]);
        p.stamp(small, 1, 3);
        p.stamp(small, N - small.w - 1, Math.round(N * 0.55));
        return p.stamp(main, Math.floor((N - main.w) / 2), 3);
    },
};

// ---------------------------------------------------------------- LỬA TRẠI (campfire), 18 x 18
const campfire: SubjectArt = {
    vi: 'Lửa trại', en: 'Campfire', vi2: 'Cắm trại', en2: 'Camping',
    pal: { r: '#e63946', o: '#ff8c42', f: '#8b5a2b', d: '#5e3a24', c: '#8d99ae', t: '#2a9d8f' },
    ground: 'grass',
    sprite: [
        {
            half: [
                '   r    ',
                '   rr  r',
                '  rrr  r',
                '  rrr rr',
                ' rrorrrr',
                ' rroorro',
                ' roooroo',
                'rrooooo*',
                'rroo****',
                'rroo****',
                ' roo****',
                '  roooo*',
            ],
        },
        { at: [0, 10], half: ['dff     ', ' dfff   ', '   dfff ', '     fff'] },
        { at: [0, 14], half: [' cc  cc ', 'ccc cccc'] },
    ],
    // a tent by the fire, pines behind
    scene(p, main, seed) {
        const N = p.N, top = groundTop(N);
        nightSky(p, seed, Math.round(N * 0.3));
        for (const [x, h] of [[0.06, 0.4], [0.2, 0.3], [0.8, 0.34], [0.95, 0.42]]) p.poly('-', [x - 0.09, top / N, x, top / N - h, x + 0.09, top / N]);
        groundBand(p, 'grass', top);
        const tent = buildSprite([{ half: ['     t', '    tt', '   ttt', '   ttk', '  tttk', '  ttkk', ' tttkk', ' ttkkk', 'tttkkk'] }]);
        standAt(p, tent, 8, top + 1);
        const c = standAt(p, main, N * 0.66, top + 2);
        crescent(p, 7);
        return c;
    },
};

// ---------------------------------------------------------------- RÙA CON (little turtle), 21 x 13
const turtle: SubjectArt = {
    vi: 'Rùa con', en: 'Little turtle', vi2: 'Rùa biển', en2: 'Sea turtle',
    pal: { g: '#52b788', h: '#2d6a4f', s: '#b7e07a', o: '#bc6c25', w: '#ffffff', p: '#ff94b0' },
    ground: 'sand',
    sprite: [
        {
            rows: [
                '                    ',
                '                    ',
                '                    ',
                ' ssss               ',
                'ssssss              ',
                'swksss              ',
                'skksss              ',
                'sspsss              ',
                'kksssss             ',
                '    sss    sss    ss',
                '    sss    sss      ',
            ],
        },
        {
            at: [5, 2],
            rows: [
                '    gggggg    ',
                '  gggghhgggg  ',
                ' gggghgghgggg ',
                ' ghhhggggghhg ',
                'gggghgghgggggg',
                'ggggghhggggggg',
                'oooooooooooooo',
            ],
        },
    ],
    // swimming through the sea, weed and bubbles
    scene(p, main, seed) {
        const N = p.N;
        seabed(p, seed, 3);
        weed(p, 0.07, 0.55, 'h');
        weed(p, 0.15, 0.35, 'h');
        weed(p, 0.88, 0.45, 'h');
        return p.stamp(main, Math.floor((N - main.w) / 2), Math.floor((N - main.h) / 2) - 1);
    },
};

// ---------------------------------------------------------------- SAO THỔ (Saturn), 22 x 17
const saturn: SubjectArt = {
    vi: 'Sao Thổ', en: 'Saturn', vi2: 'Sao Thổ và các mặt trăng', en2: 'Saturn and its moons',
    pal: { y: '#f4a261', o: '#e76f51', c: '#cdb4db', m: '#adb5bd' },
    ground: 'none',
    sprite: [
        { at: [0, 3], rows: [
                '   cccccccccccccc   ',
                ' ccc            ccc ',
                'cc                cc',
        ] },
        { rows: [
                '       yyyyyy       ',
                '      yyyyyyyy      ',
                '     oooooooooo     ',
                '    yyyyyyyyyyyy    ',
                '    yyyyyyyyyyyy    ',
                '    oooooooooooo    ',
                '    yyyyyyyyyyyy    ',
                '    yyyyyyyyyyyy    ',
                '    yyyyyyyyyyyy    ',
                '     yyyyyyyyyy     ',
                '      yyyyyyyy      ',
                '       yyyyyy       ',
        ] },
        { at: [0, 6], rows: [
                'cc                cc',
                ' ccc            ccc ',
                '   cccccccccccccc   ',
        ] },
    ],
    // Saturn with three of its moons
    scene(p, main, seed) {
        const N = p.N;
        nightSky(p, seed, Math.round(N * 0.45));
        const big = buildSprite([{ half: [' m', 'mm', 'mm', ' m'] }]), small = buildSprite([{ half: ['m', 'm'] }]);
        p.stamp(big, 2, 3);
        p.stamp(small, N - 6, N - 7);
        p.stamp(big, 4, N - 8);
        const c = p.stamp(main, Math.floor((N - main.w) / 2), Math.floor((N - main.h) / 2));
        crescent(p, 5);
        return c;
    },
};

// ---------------------------------------------------------------- TRĂNG VÀ MÂY (sleepy moon on a cloud), 22 x 20
const clouds: SubjectArt = {
    vi: 'Trăng và mây', en: 'Moon and clouds', vi2: 'Đêm nhiều mây', en2: 'Cloudy night',
    pal: { m: '#ffe9a8', w: '#ffffff', c: '#c3cde6', p: '#ff94b0' },
    ground: 'none',
    sprite: [
        {
            at: [3, 0],
            rows: [
                '    mmmmmm    ',
                '   mmmmmm     ',
                '  mmmmmm      ',
                ' mmmmmm       ',
                ' mmmmmm       ',
                'mmmmmmm       ',
                'mkmmkmm       ',
                'mmkkmmm       ',
                'mmmmmmm       ',
                'mpmmmmm       ',
                ' mmmkmmm      ',
                ' mmmmmmmm     ',
                '  mmmmmmmmm   ',
                '   mmmmmmmmmm ',
                '    mmmmmmmm  ',
            ],
        },
        {
            at: [0, 13],
            rows: [
                '      www           ',
                '    wwwwwww  www    ',
                '  wwwwwwwwwwwwwwww  ',
                ' wwwwwwwwwwwwwwwwww ',
                'wwwwwwwwwwwwwwwwwwww',
                ' cccccccccccccccccc ',
            ],
        },
    ],
    // the subject is the moon itself, so no second moon in the sky
    plain(p, main, seed) {
        nightSky(p, seed, Math.round(p.N * 0.3));
        return p.stamp(main, Math.floor((p.N - main.w) / 2), Math.floor((p.N - main.h) / 2));
    },
    // many clouds drifting, the moon asleep on one
    scene(p, main, seed) {
        const N = p.N;
        nightSky(p, seed, Math.round(N * 0.35));
        cloud(p, 0.18, 0.2, 0.32);
        cloud(p, 0.86, 0.62, 0.3);
        cloud(p, 0.25, 0.9, 0.5);
        return p.stamp(main, Math.floor((N - main.w) / 2) + 3, Math.floor((N - main.h) / 2));
    },
};

// ---------------------------------------------------------------- CÁO NHỎ (little fox), 20 x 21 (smaller than the sample)
const fox: SubjectArt = {
    vi: 'Cáo nhỏ', en: 'Little fox', vi2: 'Cáo trong rừng', en2: 'Fox in the woods',
    pal: { o: '#f28a2e', d: '#b54a12', w: '#ffffff', p: '#ff8c9e' },
    ground: 'grass',
    sprite: [
        { at: [12, 10], rows: ['   ww ', '  wwww', '  oooo', '  oooo', '  oood', ' ooodd', 'oooodd', 'ooodd ', 'ooo   '] },
        {
            half: [
                ' k      ',
                ' kk     ',
                ' odo    ',
                ' oddoooo',
                'ooddoooo',
                'ooooowko',
                'oooookko',
                'wwwooooo',
                'wwwwpwww',
                ' wwwwwwk',
                '  wwwwww',
                '    wwww',
                '    ooww',
                '   oooww',
                '  ooooww',
                '  ooooww',
                '  ooooww',
                '  oodddw',
                '  oddd  ',
            ],
            edits: [[9, 5, 'w'], [10, 5, 'k']],
        },
    ],
    // a clearing in the woods, dark pines on both sides
    scene(p, main, seed) {
        const N = p.N, top = groundTop(N);
        nightSky(p, seed, Math.round(N * 0.3));
        for (const [x, h] of [[0.05, 0.7], [0.17, 0.55], [0.84, 0.6], [0.96, 0.72]]) {
            p.poly('-', [x - 0.1, top / N, x, top / N - h, x + 0.1, top / N]);
            p.rect('-', x - 0.015, top / N - 0.02, x + 0.015, top / N + 0.02);
        }
        groundBand(p, 'grass', top);
        const c = standAt(p, main, N / 2, top + 1);
        crescent(p, 7);
        return c;
    },
};

// ---------------------------------------------------------------- VIÊN NGỌC (gem), 20 x 15
const gem: SubjectArt = {
    vi: 'Viên ngọc', en: 'Gem', vi2: 'Kho báu', en2: 'Treasure',
    pal: { r: '#e63946', l: '#ff8fa3', d: '#9d0208', w: '#ffffff', f: '#8b5a2b', h: '#5e3a24' },
    ground: 'none',
    sprite: [{
        half: [
            '    lllll',
            '   lwllll',
            '  rrlllrr',
            ' rrrrlrrr',
            'ddddddddd',
            ' ddrrrrll',
            '  ddrrrll',
            '   drrrll',
            '    drrll',
            '     drll',
            '      drl',
            '       dl',
            '        l',
        ],
    }],
    // the gem with a sparkle either side
    plain(p, main, seed) {
        const N = p.N;
        nightSky(p, seed, Math.round(N * 0.25));
        const c = p.stamp(main, Math.floor((N - main.w) / 2), Math.floor((N - main.h) / 2));
        for (const [x, y] of [[2, 3], [N - 3, N - 5]]) for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) p.cells[(y + dy) * N + x + dx] = 'w';
        crescent(p, 5);
        return c;
    },
    // an open treasure chest full of gold, the gem on top
    scene(p, main, seed) {
        const N = p.N;
        nightSky(p, seed, Math.round(N * 0.3));
        p.rect('h', 0, (N - 3) / N, 1, 1);
        const chest = buildSprite([
            { rows: ['fffffffffffffffffff', 'fhhhhhhhhhhhhhhhhhf', 'fffffffffffffffffff'] },
            { at: [0, 3], rows: ['*******************', '*******************'] },
            { at: [0, 5], rows: ['fffffffffffffffffff', 'hhhhhhhhh*hhhhhhhhh', 'ffffffff***ffffffff', 'fffffffff*fffffffff', 'fffffffffffffffffff', 'hhhhhhhhhhhhhhhhhhh'] },
        ]);
        const cx = Math.floor((N - chest.w) / 2), cy = N - 2 - chest.h;
        p.stamp(chest, cx, cy);
        const c = p.stamp(main, Math.floor((N - main.w) / 2), cy - main.h + 6);
        crescent(p, 7);
        return c;
    },
};

// ---------------------------------------------------------------- ỐC SÊN (snail), 21 x 15
const snail: SubjectArt = {
    vi: 'Ốc sên', en: 'Snail', vi2: 'Ốc sên sau mưa', en2: 'Snail after rain',
    pal: { s: '#e76f51', h: '#9c3d2a', b: '#b5e48c', w: '#ffffff', p: '#ff94b0', r: '#e63946' },
    ground: 'grass',
    sprite: [
        { rows: ['ww  ww', 'wk  wk'] },
        {
            at: [0, 5],
            rows: [
                ' bbbb              ',
                'bbbbbb             ',
                'bbbbbb             ',
                'bpbbbb             ',
                'bbbbbb             ',
                'bkkbbbbbbbbbbbbbbb ',
                ' bbbbbbbbbbbbbbbbbb',
                '  bbbbbbbbbbbbbbbb ',
            ],
        },
        {
            at: [5, 0],
            rows: [
                '    sssss    ',
                '   sssssss   ',
                '  sssshhsss  ',
                ' sssshsshhss ',
                ' ssshsssshhs ',
                'sssshssssshss',
                'sssshssssshss',
                ' ssshhhssshs ',
                ' ssssssssshs ',
                ' sssssssshss ',
                '  shsssshhs  ',
                '   shhhhss   ',
            ],
        },
        { bare: true, at: [0, 2], rows: [' b  b', ' b  b', ' b  b'] },
    ],
    // after the rain: drops on the grass, little mushrooms, a puddle
    scene(p, main, seed) {
        const N = p.N, top = groundTop(N);
        nightSky(p, seed, Math.round(N * 0.2));
        groundBand(p, 'grass', top);
        p.oval('~', 0.75, (top + 2) / N, 0.16, 0.035);
        const mush = buildSprite([{ half: [' rr', 'rwr', 'rrr', ' bb', ' bb'] }]);
        standAt(p, mush, 4, top);
        standAt(p, mush, N - 5, top - 1);
        const r = rng(seed + 5);
        for (let k = 0; k < N * 0.4; k++) {
            const x = Math.floor(r() * N), y = Math.floor(r() * (top - 4));
            p.line('^', (x + 0.5) / N, (y + 0.5) / N, (x + 0.5) / N, (y + 1.5) / N, 0, '.,;');
        }
        const c = standAt(p, main, N / 2, top + 1);
        crescent(p, 5);
        return c;
    },
};

// ---------------------------------------------------------------- HOA QUỲNH (night bloom), 20 x 22
const bloom: SubjectArt = {
    vi: 'Hoa quỳnh', en: 'Night bloom', vi2: 'Vườn đêm', en2: 'Night garden',
    pal: { w: '#ffffff', c: '#f8c8dc', h: '#2d6a4f' },
    ground: 'none',
    sprite: [
        { at: [2, 13], rows: ['       h', '      hh', '     hh ', '  hhhh  ', ' hhhhh  ', 'hhhh    ', 'hh      '] },
        {
            half: [
                '        c',
                '       cc',
                '   ccc cc',
                '  ccccwww',
                '   cccwww',
                '   wwwwww',
                ' ccwwwww*',
                'ccccwww**',
                'ccccwww**',
                ' ccwwwww*',
                '   wwwwww',
                '   cccwww',
                '  ccccwww',
                '   ccc cc',
                '       cc',
                '        c',
            ],
        },
    ],
    // open flowers and buds on long leaves
    scene(p, main, seed) {
        const N = p.N;
        nightSky(p, seed, Math.round(N * 0.3));
        p.path('_', [0, 0.95, 0.2, 0.8, 0.35, 0.82, 0.5, 0.7], 0.06);
        p.path('_', [1, 0.9, 0.82, 0.72, 0.68, 0.76], 0.06);
        p.path('h', [0.1, 1, 0.3, 0.9, 0.55, 0.95], 0.05);
        const bud = buildSprite([{ half: [' c', 'cw', 'cw', 'cw', ' c', ' h', ' h'] }]);
        p.stamp(bud, 2, Math.round(N * 0.45));
        p.stamp(bud, N - bud.w - 3, Math.round(N * 0.4));
        const c = p.stamp(main, Math.floor((N - main.w) / 2), 2);
        crescent(p, 5);
        return c;
    },
};

export const ART_C: { [key: string]: SubjectArt } = {
    balloon, rocket, panda, jellyfish, campfire, turtle, saturn, clouds, fox, gem, snail, bloom,
};
