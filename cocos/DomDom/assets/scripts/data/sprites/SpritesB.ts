// Hand-drawn subjects, group B (plain levels 17–28): star lantern … whale.
// Rows use the shared characters of Scene.ts (NIGHT) plus each subject's own letters; ' ' = see-through.
// `half` rows are the left half, mirrored to the right; edits put asymmetric things (eye shines, a nose) in place.

import { Pix } from '../PixelArt';
import { crescent, groundBand, groundTop, nightSky, standAt } from '../Scene';
import { buildSprite } from '../Sprite';
import type { SubjectArt } from '../SubjectArt';

/** Water from row `top` down, with no light on it (for pictures whose own colours clash with '^'). */
function stillWater(p: Pix, top: number) {
    for (let y = Math.max(0, top); y < p.N; y++) for (let x = 0; x < p.N; x++) p.cells[y * p.N + x] = '~';
}

// ---------------------------------------------------------------- ĐÈN ÔNG SAO (star lantern), 18 x 19
const lantern: SubjectArt = {
    vi: 'Đèn ông sao', en: 'Star lantern', vi2: 'Rước đèn', en2: 'Lantern parade',
    pal: { r: '#e5383b', o: '#ffa23a', f: '#a8743f' },
    ground: 'none',
    sprite: [
        { at: [7, 9], rows: ['ff', 'ff', 'ff', 'ff', 'ff', 'ff', 'ff', 'ff'] },
        {
            half: [
                '       r',
                '       r',
                '      rr',
                '      rr',
                '     rrr',
                'rrrrrrrr',
                ' rrrrroo',
                '  rrro**',
                '   rro**',
                '   rrroo',
                '  rrrrrr',
                '  rrrrr ',
                ' rrrrr  ',
                ' rrrr   ',
                'rrrr    ',
            ],
            // a little yellow tassel on every point
            edits: [[7, 0, '*'], [8, 0, '*'], [0, 5, '*'], [15, 5, '*'], [0, 14, '*'], [15, 14, '*']],
        },
    ],
    // the star lantern held high over the grass, a string of round lanterns above
    scene(p, main, seed) {
        const N = p.N, top = groundTop(N);
        nightSky(p, seed, Math.round(N * 0.25));
        groundBand(p, 'grass', top);
        p.path('f', [0, 0.1, 0.25, 0.17, 0.5, 0.2, 0.75, 0.17, 1, 0.1], 0);
        const small = buildSprite([{ half: ['  k', ' rr', 'rrr', 'rrr', ' rr', '  *'] }]);
        p.stamp(small, 2, Math.round(N * 0.15));
        p.stamp(small, N - small.w - 2, Math.round(N * 0.15));
        const c = standAt(p, main, N / 2, top + 1);
        crescent(p, 5);
        return c;
    },
};

// ---------------------------------------------------------------- CHUÔNG VÀNG (golden bell), 18 x 19
const bellRows = [
    '       h',
    '     yyy',
    '    yyyy',
    '   yyyyy',
    '   yyyyy',
    '   yyyyy',
    '  yyyyyy',
    '  yyyyyy',
    '  yyyyyy',
    ' yyyyyyy',
    'yyyyyyyy',
    'hhhhhhhh',
    '       f',
    '       f',
];
// light on the left, shade down the right edge
const bellEdits: Array<[number, number, string]> = [[5, 3, 'w'], [4, 4, 'w'], [4, 5, 'w'], [3, 7, 'w'],
    [11, 2, 'h'], [12, 3, 'h'], [12, 4, 'h'], [12, 5, 'h'], [13, 6, 'h'], [13, 7, 'h'], [13, 8, 'h'], [14, 9, 'h'], [15, 10, 'h']];
const bow = { half: [' rr  ', 'rrrr ', 'rrrrr', 'rrrr ', '  r  ', ' r   '] };
const bell: SubjectArt = {
    vi: 'Chuông vàng', en: 'Golden bell', vi2: 'Đôi chuông', en2: 'Twin bells',
    pal: { y: '#f2a541', h: '#b86e00', r: '#e5383b', w: '#ffffff', f: '#5e3a24' },
    ground: 'none',
    sprite: [
        { at: [0, 3], half: bellRows, edits: bellEdits },
        { at: [3, 0], half: bow.half },
    ],
    // two bells hung from one ribbon, holly at the knot
    scene(p, main, seed) {
        const N = p.N;
        nightSky(p, seed, Math.round(N * 0.3));
        const small = buildSprite([{ at: [0, 0], half: ['    h', '  yyy', ' yyyy', ' yyyy', ' yyyy', 'yyyyy', 'hhhhh', '    f'] }]);
        const x1 = N - main.w - 1, y1 = 7, x2 = 2, y2 = 11;
        p.line('r', 0.5, 0.02, (x1 + main.w / 2) / N, (y1 + 2) / N, 0);
        p.line('r', 0.5, 0.02, (x2 + small.w / 2) / N, (y2 + 1) / N, 0);
        p.stamp(small, x2, y2);
        const c = p.stamp(main, x1, y1);
        p.stamp(buildSprite([{ half: ['__ ', '___', ' _r'] }]), Math.round(N / 2) - 3, 0);
        crescent(p, 5);
        return c;
    },
};

// ---------------------------------------------------------------- ĐOM ĐÓM (firefly), 18 x 18
const firefly: SubjectArt = {
    vi: 'Đom đóm', en: 'Firefly', vi2: 'Đàn đom đóm', en2: 'Firefly swarm',
    pal: { r: '#ff6b4a', f: '#7f5539', b: '#bde0fe', l: '#c6f432', w: '#ffffff', p: '#ff94b0' },
    ground: 'grass',
    sprite: [
        { bare: true, half: ['   k    ', '    k   '] },
        {
            at: [0, 1],
            half: [
                ' bbb    ',
                'bbbbb   ',
                'bbbbbb  ',
                'bbbbbb  ',
                'bbbbbb  ',
                ' bbbbb  ',
                '  bbb   ',
                ' bbbb   ',
                'bbbbb   ',
                'bbbb    ',
                ' bb     ',
            ],
        },
        {
            at: [0, 2],
            half: [
                '     rrr',
                '    rrrr',
                '    rwkr',
                '    rkkr',
                '    prrr',
                '     rrk',
                '     fff',
                '     fff',
                '    llll',
                '    ll**',
                '    l***',
                '    ll**',
                '     lll',
                '      ll',
            ],
            edits: [[9, 2, 'w'], [10, 2, 'k']],
        },
    ],
    // it flies over the grass, a few far-off fireflies glowing
    plain(p, main, seed) {
        const N = p.N, top = groundTop(N);
        nightSky(p, seed, Math.round(N * 0.2));
        groundBand(p, 'grass', top);
        const c = p.stamp(main, Math.floor((N - main.w) / 2), top - main.h);
        p.scatter('l', 4, seed + 3, '.,;');
        crescent(p, 5);
        return c;
    },
    // a swarm: the big one in front, glowing dots all over, tall grass
    scene(p, main, seed) {
        const N = p.N, top = groundTop(N);
        nightSky(p, seed, Math.round(N * 0.15));
        groundBand(p, 'grass', top);
        for (const x of [0.08, 0.2, 0.8, 0.92]) p.line('-', x, 1, x + 0.03, 0.72, 0);
        const c = p.stamp(main, Math.floor((N - main.w) / 2), Math.round(N * 0.22));
        p.scatter('l', Math.round(N * 0.45), seed + 3, '.,;');
        crescent(p, 5);
        return c;
    },
};

// ---------------------------------------------------------------- CHÚ ẾCH (frog), 16 x 15
const frog: SubjectArt = {
    vi: 'Chú ếch', en: 'Frog', vi2: 'Ếch trên lá sen', en2: 'Frog on a lily pad',
    pal: { g: '#9be15d', c: '#f4f19a', w: '#ffffff', p: '#ff94b0', h: '#3f9e5f' },
    ground: 'grass',
    sprite: [{
        half: [
            '  gggg  ',
            ' gwwwwg ',
            ' gwwkkg ',
            ' gwwkkgg',
            'gggggggg',
            'gggggggg',
            'ggpggggg',
            'gggkgggg',
            ' gggkkkk',
            '  gccccc',
            ' ggccccc',
            'gggccccc',
            'gg gcccc',
            'gggggccc',
            'ggg  ggg',
        ],
    }],
    // the frog sits on a lily pad in a pond, a lotus bud beside it
    scene(p, main, seed) {
        const N = p.N, top = Math.round(N * 0.55);
        nightSky(p, seed, Math.round(N * 0.25));
        groundBand(p, 'water', top);
        p.oval('h', 0.5, 0.86, 0.44, 0.11);
        p.oval('h', 0.1, 0.66, 0.1, 0.035);
        const bud = buildSprite([{ half: [' p', 'pp', 'pp', ' h', ' h'] }]);
        p.stamp(bud, N - 6, top - 3);
        const c = standAt(p, main, N / 2, Math.round(N * 0.86));
        crescent(p, 7);
        return c;
    },
};

// ---------------------------------------------------------------- THUYỀN BUỒM (sailboat), 19 x 17
const sailboat: SubjectArt = {
    vi: 'Thuyền buồm', en: 'Sailboat', vi2: 'Thuyền dưới trăng', en2: 'Boat under the moon',
    pal: { w: '#ffffff', o: '#ff8c42', s: '#3a86ff', h: '#b5523b', f: '#7f5539', r: '#ff4d6d' },
    ground: 'water',
    sprite: [
        {
            rows: [
                '        frr      ',
                '        frrr     ',
                '        f        ',
                '       ofw       ',
                '      oofww      ',
                '     ooofwww     ',
                '    oooofwwww    ',
                '   ooooofwwwww   ',
                '  oooooofssssss  ',
                ' ooooooofwwwwwww ',
                '        f        ',
            ],
        },
        {
            at: [0, 11],
            rows: [
                'hhhhhhhhhhhhhhhhh',
                ' hhwhhhwhhhwhhhh ',
                '  hhhhhhhhhhhhh  ',
                '   hhhhhhhhhhh   ',
            ],
        },
    ],
    // the boat rides on the water, its hull half under
    plain(p, main, seed) {
        const N = p.N, top = N - 6;
        nightSky(p, seed, Math.round(N * 0.25));
        groundBand(p, 'water', top);
        const c = p.stamp(main, Math.floor((N - main.w) / 2), top + 3 - main.h);
        crescent(p, 5);
        return c;
    },
    // sailing under the moon, the moon's light laid on the waves below it
    scene(p, main, seed) {
        const N = p.N, top = Math.round(N * 0.64);
        nightSky(p, seed, Math.round(N * 0.25));
        groundBand(p, 'water', top);
        const c = p.stamp(main, 2, top + 3 - main.h);
        crescent(p, 7);
        let x0 = N, x1 = -1;
        p.cells.forEach((ch, i) => { if (ch === '@') { x0 = Math.min(x0, i % N); x1 = Math.max(x1, i % N); } });
        for (let y = top; y < N; y++) {
            const w = 1 + Math.floor(((y - top) * (x1 - x0)) / (N - top));
            for (let x = x0 + 1; x <= Math.min(N - 1, x0 + w); x++) if ((x + y) % 2 === 0 && p.cells[y * N + x] === '~') p.cells[y * N + x] = '^';
        }
        return c;
    },
};

// ---------------------------------------------------------------- NÚI TRĂNG (moon mountains), 20 x 12
const mountains: SubjectArt = {
    vi: 'Núi trăng', en: 'Moon mountains', vi2: 'Hồ trên núi', en2: 'Mountain lake',
    pal: { m: '#a9b8cf', n: '#717c96', q: '#8b6bb0' },
    ground: 'none',
    sprite: [
        {
            at: [1, 0],
            rows: [
                '        =        ',
                '       ===       ',
                '      =====      ',
                '     ==m==n=     ',
                '    =mmm=nn=n    ',
                '   mmmmmmnnnnn   ',
                '  mmmmmmmnnnnnn  ',
                ' mmmmmmmmnnnnnnn ',
                'mmmmmmmmmnnnnnnnn',
                'mmmmmmmmmnnnnnnnn',
            ],
        },
        {
            at: [0, 4],
            rows: [
                '    =     ',
                '   ===    ',
                '  ==q==   ',
                ' qqqqqqq  ',
                'qqqqqqqqq ',
                'qqqqqqqqqq',
            ],
        },
    ],
    // the range stands on the bottom edge, the moon over it
    plain(p, main, seed) {
        const N = p.N;
        nightSky(p, seed, Math.round(N * 0.3));
        const c = p.stamp(main, Math.floor((N - main.w) / 2), N - main.h);
        crescent(p, 7);
        return c;
    },
    // the mountains and their upside-down picture in a still lake
    scene(p, main, seed) {
        const N = p.N, shore = Math.round(N * 0.6);
        nightSky(p, seed, Math.round(N * 0.3));
        stillWater(p, shore);
        const x = Math.floor((N - main.w) / 2), y = shore - main.h + 1, c = p.stamp(main, x, y);
        for (let dy = 1; shore + dy < N && shore - dy >= 0; dy++) {
            if (dy % 3 === 0) continue;   // ripples break the picture
            for (let xx = 0; xx < N; xx++) {
                const up = p.cells[(shore - dy) * N + xx];
                const ch = up === '=' ? '^' : up === 'm' || up === 'q' ? 'n' : '';
                if (ch) p.cells[(shore + dy) * N + xx] = ch;
            }
        }
        crescent(p, 7);
        return c;
    },
};

// ---------------------------------------------------------------- CON BƯỚM (butterfly), 20 x 16
const butterfly: SubjectArt = {
    vi: 'Con bướm', en: 'Butterfly', vi2: 'Bướm và hoa', en2: 'Butterfly and flowers',
    pal: { p: '#ff70a6', v: '#9b5de5', f: '#5e3a24', w: '#ffffff' },
    ground: 'none',
    sprite: [
        {
            at: [0, 2],
            half: [
                ' pppp    ',
                'pppppp   ',
                'ppp*ppp  ',
                'pp***ppp ',
                'ppp*pppp ',
                'pppppppp ',
                ' ppppppp ',
                '  pppppp ',
                '   vvvvv ',
                '  vvvvvv ',
                ' vvv*vvv ',
                ' vvvvvvv ',
                '  vvvvv  ',
                '   vvv   ',
            ],
        },
        { bare: true, half: ['  k      ', '   k     ', '    k    ', '     k   '] },
        {
            at: [0, 3],
            half: [
                '      fff',
                '     fwkf',
                '     fkkf',
                '      fpf',
                '       ff',
                '       ff',
                '       ff',
                '       ff',
                '       ff',
                '        f',
                '        f',
            ],
            edits: [[10, 1, 'w'], [11, 1, 'k']],
        },
    ],
    // the butterfly over a flower bed
    scene(p, main, seed) {
        const N = p.N, top = groundTop(N);
        nightSky(p, seed, Math.round(N * 0.25));
        groundBand(p, 'grass', top);
        const daisy = buildSprite([{ half: [' w', 'w*', ' w', ' -', ' -', ' -'] }]);
        const tulip = buildSprite([{ half: ['p ', 'pp', 'pp', ' -', ' -', ' -', ' -'] }]);
        standAt(p, daisy, 3, top + 1);
        standAt(p, tulip, 9, top + 1);
        standAt(p, daisy, N - 9, top + 1);
        standAt(p, tulip, N - 3, top + 1);
        const c = p.stamp(main, Math.floor((N - main.w) / 2), 2);
        crescent(p, 5);
        return c;
    },
};

// ---------------------------------------------------------------- NGƯỜI TUYẾT (snowman), 20 x 20
const snowman: SubjectArt = {
    vi: 'Người tuyết', en: 'Snowman', vi2: 'Đêm đông', en2: 'Winter night',
    pal: { c: '#a9b8d6', h: '#3a86ff', r: '#e63946', o: '#ff8c42', f: '#7f5539', p: '#ff94b0', g: '#2f9e5b' },
    ground: 'snow',
    sprite: [
        {
            at: [0, 8],
            rows: [
                'f f            f f',
                ' f              f ',
                '  f            f  ',
                '   f          f   ',
            ],
        },
        {
            at: [2, 0],
            half: [
                '   hhhh',
                '   hhhh',
                '   rrrr',
                ' hhhhhh',
                '  =====',
                ' ======',
                ' ==kk==',
                ' ==kk==',
                ' =p====',
                '  =====',
                ' rrrrrr',
                ' ======',
                '=======',
                '======k',
                '=======',
                '======k',
                '=======',
                ' ======',
            ],
            // carrot nose pointing right, a scarf end, shade on the right, shines in the eyes
            edits: [[6, 8, 'o'], [7, 8, 'o'], [8, 8, 'o'], [10, 11, 'r'], [10, 12, 'r'], [3, 6, '='], [9, 6, '='],
                [12, 12, 'c'], [13, 13, 'c'], [13, 14, 'c'], [13, 15, 'c'], [12, 16, 'c'], [11, 17, 'c'], [11, 5, 'c'], [11, 6, 'c']],
        },
    ],
    // snow falling on the snowman and two little pines
    scene(p, main, seed) {
        const N = p.N, top = groundTop(N);
        nightSky(p, seed, Math.round(N * 0.15));
        groundBand(p, 'snow', top);
        const pine = buildSprite([{ half: ['  g', ' gg', '=gg', ' gg', 'ggg', '==g', '  f'] }]);
        standAt(p, pine, 4, top);
        standAt(p, pine, N - 4, top + 1);
        const c = standAt(p, main, N / 2, top + 1);
        p.scatter('=', Math.round(N * 0.6), seed + 1, '.,;');
        crescent(p, 7);
        return c;
    },
};

// ---------------------------------------------------------------- CHIẾC Ô (umbrella), 20 x 20
const umbrella: SubjectArt = {
    vi: 'Chiếc ô', en: 'Umbrella', vi2: 'Mưa đêm', en2: 'Rainy night',
    pal: { r: '#ef476f', t: '#06d6a0', f: '#7f5539' },
    ground: 'none',
    sprite: [
        { at: [6, 8], rows: ['   f', '   f', '   f', '   f', '   f', '   f', '   f', 'f  f', 'f  f', ' ff '] },
        {
            half: [
                '        f',
                '     rttr',
                '   rrttrr',
                '  rrrttrr',
                ' rrrtttrr',
                ' rrrttrrr',
                'rrrrttrrr',
                'rrrtttrrr',
                ' r  tt  r',
            ],
        },
    ],
    // rain everywhere but under the umbrella, puddles in the grass
    scene(p, main, seed) {
        const N = p.N, top = groundTop(N);
        nightSky(p, seed, Math.round(N * 0.12));
        groundBand(p, 'grass', top);
        p.oval('~', 0.25, 0.95, 0.14, 0.03);
        p.oval('~', 0.78, 0.97, 0.12, 0.025);
        for (let k = 0; k < N * 0.7; k++) {
            const x = (k * 7 + (k % 3) * 5) % N, y = (k * 11) % (top - 2);
            p.line('^', x / N, y / N, (x - 1) / N, (y + 2) / N, 0, '.,;');
        }
        const c = standAt(p, main, N / 2, top);
        crescent(p, 5);
        return c;
    },
};

// ---------------------------------------------------------------- CÚ MÈO (owl), 20 x 20 (smaller than the sample)
const owlDef = [{
    half: [
        ' oo      ',
        ' ooo     ',
        ' oooo ooo',
        ' oooooooo',
        'oollllloo',
        'olll**llo',
        'oll*wk*lo',
        'oll*kk*ln',
        'olll**lln',
        'oollllloo',
        'ooooooooo',
        'voooollll',
        'vooolllll',
        'vooollvll',
        'vooolllll',
        ' voollvll',
        '  voollll',
        '     nnn ',
    ],
    edits: [[12, 6, 'w'], [13, 6, 'k']] as Array<[number, number, string]>,
}];
/** A branch across the picture at row y with a few leaf tufts. */
function branch(p: Pix, y: number) {
    const N = p.N;
    for (let x = 0; x < N - 2; x++) { p.cells[y * N + x] = 'v'; p.cells[(y + 1) * N + x] = 'v'; }
    for (const [x, dy] of [[N - 4, -1], [N - 3, -1], [N - 3, 0], [N - 2, 0], [N - 2, -1], [N - 1, -2], [2, 2], [3, 2], [4, 2]]) {
        if (y + dy >= 0 && y + dy < N) p.cells[(y + dy) * N + x] = '_';
    }
}
const owl: SubjectArt = {
    vi: 'Cú mèo', en: 'Owl', vi2: 'Cú trên cành', en2: 'Owl on a branch',
    pal: { o: '#a0693f', v: '#5e3a24', l: '#e3c08f', w: '#ffffff', n: '#f39a2b' },
    ground: 'none',
    sprite: owlDef,
    // perched on a branch
    plain(p, main, seed) {
        const N = p.N, y = N - 3;
        nightSky(p, seed, Math.round(N * 0.25));
        branch(p, y);
        const c = standAt(p, main, N / 2, y);
        crescent(p, 5);
        return c;
    },
    // a big branch from the left, more leaves, the moon behind
    scene(p, main, seed) {
        const N = p.N, y = N - 6;
        nightSky(p, seed, Math.round(N * 0.3));
        branch(p, y);
        p.line('v', 0, (y + 4) / N, 0.25, (y + 1) / N, 0);
        p.oval('_', 0.12, (y - 2) / N, 0.1, 0.05, -0.4);
        const c = standAt(p, main, N / 2 + 2, y);
        crescent(p, 7);
        return c;
    },
};

// ---------------------------------------------------------------- CHIM CÁNH CỤT (penguin), 18 x 18
const penguin: SubjectArt = {
    vi: 'Chim cánh cụt', en: 'Penguin', vi2: 'Xứ băng', en2: 'Ice land',
    pal: { b: '#4f4a6e', o: '#ffa62b', p: '#ff94b0', i: '#8ecae6' },
    ground: 'snow',
    sprite: [{
        half: [
            '    bbbb',
            '   bbbbb',
            '  bbbbbb',
            '  bb====',
            ' bb=====',
            ' bb=kk==',
            ' bb=kk=o',
            ' bbp===o',
            'bbbb====',
            'bbb=====',
            'bb======',
            'bb======',
            'bb======',
            ' b======',
            '  ======',
            '  ooo   ',
        ],
        edits: [[4, 5, '='], [10, 5, '=']],
    }],
    // on an ice floe in a dark sea, icebergs behind
    scene(p, main, seed) {
        const N = p.N, sea = Math.round(N * 0.62);
        nightSky(p, seed, Math.round(N * 0.25));
        stillWater(p, sea);
        p.poly('=', [0.0, sea / N, 0.06, 0.42, 0.14, 0.36, 0.22, sea / N]);
        p.poly('i', [0.14, 0.36, 0.22, sea / N, 0.12, sea / N], '=');
        p.poly('=', [0.72, sea / N, 0.82, 0.46, 0.9, 0.5, 1, sea / N]);
        p.rect('=', 0.12, (sea + 4) / N, 0.88, (sea + 7) / N);
        p.rect('i', 0.16, (sea + 7) / N, 0.84, (sea + 8) / N);
        const c = standAt(p, main, N / 2, sea + 4);
        crescent(p, 7);
        return c;
    },
};

// ---------------------------------------------------------------- CÁ VOI (whale), 20 x 16
const whale: SubjectArt = {
    vi: 'Cá voi', en: 'Whale', vi2: 'Cá voi và trăng', en2: 'Whale and moon',
    pal: { b: '#5c7cfa', c: '#b9d3ff', p: '#ff94b0' },
    ground: 'water',
    sprite: [
        { at: [3, 0], rows: ['^ ^ ^', ' ^^^ ', '  ^  '] },
        {
            at: [0, 2],
            rows: [
                '              b  b',
                '              bbbb',
                '   bbbbbb      bb ',
                ' bbbbbbbbbbb   bb ',
                'bbbbbbbbbbbbbbbb  ',
                'bbkkbbbbbbbbbbbb  ',
                'bbkkbbbbbbbbbbb   ',
                'bbbbpbbbbbbbbbb   ',
                'kkkbbbbbbbbbbb    ',
                'cckkkcccbbbbb     ',
                ' cccccccccc       ',
            ],
            edits: [[2, 5, 'c']],
        },
    ],
    // the whale rises out of the sea, blowing
    plain(p, main, seed) {
        const N = p.N, top = N - 7;
        nightSky(p, seed, Math.round(N * 0.25));
        groundBand(p, 'water', top);
        const c = p.stamp(main, Math.floor((N - main.w) / 2), top + 5 - main.h);
        crescent(p, 5);
        return c;
    },
    // a big moon, the whale and the waves
    scene(p, main, seed) {
        const N = p.N, top = Math.round(N * 0.58);
        nightSky(p, seed, Math.round(N * 0.3));
        groundBand(p, 'water', top);
        p.wave('~', (top - 1) / N, (top + 1) / N, 0.02, 3, 0.3, '.,;');
        const c = p.stamp(main, 2, top + 5 - main.h);
        crescent(p, 7);
        return c;
    },
};

export const ART_B: { [key: string]: SubjectArt } = {
    lantern, bell, firefly, frog, sailboat, mountains, butterfly, snowman, umbrella, owl, penguin, whale,
};
