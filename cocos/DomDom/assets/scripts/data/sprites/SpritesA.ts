// Hand-drawn subjects, group A (plain levels 5–16): star … mooncake.
// Rows are drawn with the shared characters of Scene.ts (NIGHT) plus each subject's own letters; ' ' = see-through.
// `half` rows are the left half, mirrored to the right; edits put asymmetric things (shines) in place afterwards.

import { Pix } from '../PixelArt';
import { bare, crescent, groundBand, groundTop, nightSky, placeMain } from '../Scene';
import { buildSprite, SpriteImg } from '../Sprite';
import type { SubjectArt } from '../SubjectArt';

/** Sky, stars and (optionally) grass: the usual start of a scene. Returns the first ground row (N when none). */
function night(p: Pix, seed: number, stars: number, ground: 'grass' | 'snow' | 'sand' | 'water' | 'none'): number {
    nightSky(p, seed, stars);
    if (ground === 'none') return p.N;
    const top = groundTop(p.N);
    groundBand(p, ground, top);
    return top;
}

/** Stamps img with its bottom row on row `bottom`, centred on column cx. */
function standAt(p: Pix, img: SpriteImg, cx: number, bottom: number): number {
    return p.stamp(img, Math.round(cx - img.w / 2), bottom - img.h + 1);
}

// ---------------------------------------------------------------- NGÔI SAO (star), 18 x 17
const star: SubjectArt = {
    vi: 'Ngôi sao', en: 'Star', vi2: 'Sao băng', en2: 'Shooting star',
    pal: { p: '#ff94b0', o: '#ffa23a', t: '#ff6b4a' },
    ground: 'none',
    sprite: [{
        half: [
            '       *',
            '       *',
            '      **',
            '      **',
            '     ***',
            '********',
            ' ****k**',
            '  ***k**',
            '   *p*k*',
            '   ****k',
            '  ******',
            '  ***** ',
            ' *****  ',
            ' ****   ',
            '****    ',
        ],
    }],
    // the star flies down from the top right, a warm trail behind it, over a hill
    scene(p, main, seed) {
        const N = p.N;
        nightSky(p, seed, Math.round(N * 0.3));
        p.line('t', 0.0, 1.0, 0.62, 0.36, 0.2);
        p.line('o', 0.0, 1.0, 0.62, 0.36, 0.09);
        groundBand(p, 'grass', groundTop(N));
        return p.stamp(main, N - main.w, 0);
    },
};

// ---------------------------------------------------------------- TRÁI TIM (heart), 18 x 15
const smallHeart = buildSprite([{ half: [' p ', 'ppp', 'ppp', ' pp', '  p'] }]);
const heart: SubjectArt = {
    vi: 'Trái tim', en: 'Heart', vi2: 'Tim lấp lánh', en2: 'Sparkling hearts',
    pal: { r: '#ff4d6d', p: '#ffb3c6', w: '#ffffff' },
    ground: 'none',
    sprite: [{
        half: [
            '  rrrr  ',
            ' rrrrrr ',
            'rrrrrrrr',
            'rrrrkrrr',
            'rrrrkrrr',
            'rrprrrkr',
            ' rrrrrrk',
            '  rrrrrr',
            '   rrrrr',
            '    rrrr',
            '     rrr',
            '      rr',
            '       r',
        ],
        edits: [[2, 1, 'w'], [3, 1, 'w'], [1, 2, 'w']],
    }],
    // a big heart at the top, two little pink ones below, lots of stars
    scene(p, main, seed) {
        const N = p.N;
        nightSky(p, seed, Math.round(N * 0.45));
        const c = p.stamp(main, Math.floor((N - main.w) / 2), 1);
        p.stamp(smallHeart, 2, N - smallHeart.h - 1);
        p.stamp(smallHeart, N - smallHeart.w - 2, N - smallHeart.h - 2);
        return c;
    },
};

// ---------------------------------------------------------------- NẤM ĐỎ (red mushroom), 18 x 16
const smallMushroom = buildSprite([{ half: [' rr', 'rwr', 'rrr', ' cc', ' cc'] }]);
const mushroom: SubjectArt = {
    vi: 'Nấm đỏ', en: 'Red mushroom', vi2: 'Rừng nấm', en2: 'Mushroom forest',
    pal: { r: '#e63946', w: '#ffffff', c: '#dcae7c', p: '#ff94b0' },
    ground: 'grass',
    sprite: [{
        half: [
            '     rrr',
            '   rrrrr',
            '  rrrrrr',
            ' rrrrrrr',
            ' rrrrrrr',
            'rrrrrrrr',
            'rrrrrrrr',
            'rrrrrrrr',
            '   ccccc',
            '   cckcc',
            '   cckcc',
            '   pccck',
            '   ccccc',
            '    cccc',
        ],
        edits: [[9, 2, 'w'], [10, 2, 'w'], [9, 3, 'w'], [10, 3, 'w'], [3, 4, 'w'], [4, 4, 'w'], [3, 5, 'w'], [4, 5, 'w'],
            [12, 5, 'w'], [13, 5, 'w'], [12, 6, 'w'], [13, 6, 'w'], [6, 6, 'w']],
    }],
    // the big mushroom between two little ones, on the grass
    scene(p, main, seed) {
        const N = p.N, top = night(p, seed, Math.round(N * 0.25), 'grass');
        standAt(p, smallMushroom, 4, top);
        standAt(p, smallMushroom, N - 5, top);
        const c = standAt(p, main, N / 2, top);
        crescent(p, 7);
        return c;
    },
};

// ---------------------------------------------------------------- CÁNH DIỀU (kite), 14 x 18
const kite: SubjectArt = {
    vi: 'Cánh diều', en: 'Kite', vi2: 'Thả diều', en2: 'Flying a kite',
    pal: { r: '#ff5d5d', t: '#2ec4b6', w: '#ffffff' },
    ground: 'none',
    sprite: [
        { at: [4, 12], rows: [' w ', '  w', ' rr', 'w  '] },
        {
            rows: [
                '     rt     ',
                '    rrtt    ',
                '   rrrttt   ',
                '  rrrrtttt  ',
                ' rrrrrttttt ',
                'rrrrrrtttttt',
                'ttttttrrrrrr',
                ' tttttrrrrr ',
                '  ttttrrrr  ',
                '   tttrrr   ',
                '    ttrr    ',
                '     tr     ',
            ],
        },
    ],
    // the kite high up on the right, its string down to the hill
    scene(p, main, seed) {
        const N = p.N, top = night(p, seed, Math.round(N * 0.25), 'grass');
        p.wave('_', 0.78, 1, 0.05, 1, 0.1);
        const x = N - main.w - 1, c = p.stamp(main, x, 1);
        p.line('w', (x + 5.5) / N, (1 + main.h - 1) / N, 0.08, (top + 0.5) / N, 0);
        return c;
    },
};

// ---------------------------------------------------------------- QUẢ TÁO (apple), 18 x 17
const apple: SubjectArt = {
    vi: 'Quả táo', en: 'Apple', vi2: 'Giỏ táo', en2: 'Apple basket',
    pal: { r: '#e63946', w: '#ffffff', p: '#ffb3c6', f: '#7f5539', g: '#52b788', b: '#c68b59' },
    ground: 'none',
    sprite: [
        { at: [7, 0], rows: ['f gg', 'fggg', 'f   '] },
        {
            at: [0, 2],
            half: [
                '  rrrr  ',
                ' rrrrrr ',
                'rrrrrrrr',
                'rrrrrrrr',
                'rrrrkrrr',
                'rrrrkrrr',
                'rrprrrkr',
                'rrrrrrrk',
                'rrrrrrrr',
                ' rrrrrrr',
                ' rrrrrrr',
                '  rrrrrr',
                '   rrrr ',
            ],
            edits: [[2, 2, 'w'], [2, 3, 'w'], [3, 1, 'w']],
        },
    ],
    // the apple sits in a woven basket
    scene(p, main, seed) {
        const N = p.N;
        nightSky(p, seed, Math.round(N * 0.25));
        const basket = buildSprite([{ half: ['bbbbbbbbbbb', 'bfbfbfbfbfb', 'bbbbbbbbbbb', ' fbfbfbfbfb', ' bbbbbbbbbb', '  fffffffff'] }]);
        const c = p.stamp(main, Math.floor((N - main.w) / 2), N - basket.h - main.h + 5);
        p.stamp(basket, Math.floor((N - basket.w) / 2), N - basket.h);
        crescent(p, 7);
        return c;
    },
};

// ---------------------------------------------------------------- NGỌN NẾN (candle), 16 x 17
function candle(halfW: number, body: number, face: boolean) {
    const rows: string[] = ['c'.repeat(halfW)];
    for (let y = 1; y < body; y++) rows.push('c'.repeat(halfW));
    if (face) {
        const eye = Math.max(1, halfW - 3);
        rows[2] = rows[3] = 'c'.repeat(eye) + 'k' + 'c'.repeat(2);
        rows[4] = 'c'.repeat(eye - 1) + 'p' + 'c'.repeat(halfW - eye - 1) + 'k';
    }
    return [
        { at: [halfW - 2, 0] as [number, number], half: [' o', 'o*', 'o*', ' o'] },
        { at: [0, 4] as [number, number], half: [' '.repeat(halfW - 1) + 'k'].concat(rows) },
        { at: [-2, 5 + body] as [number, number], half: ['f'.repeat(halfW + 2), ' ' + 'f'.repeat(halfW + 1)] },
    ];
}
const candleArt: SubjectArt = {
    vi: 'Ngọn nến', en: 'Candle', vi2: 'Ba ngọn nến', en2: 'Three candles',
    pal: { c: '#ffb3c1', p: '#ff6f91', o: '#ff9f1c', f: '#a8743f' },
    ground: 'none',
    sprite: candle(4, 9, true).map(l => ({ at: [l.at[0] + 2, l.at[1]] as [number, number], half: l.half })),
    // three candles of different heights on a wooden table
    scene(p, main, seed) {
        const N = p.N;
        nightSky(p, seed, Math.round(N * 0.25));
        p.rect('f', 0, (N - 3) / N, 1, 1);
        const small = buildSprite(candle(3, 5, false).map(l => ({ at: [l.at[0] + 2, l.at[1]] as [number, number], half: l.half })));
        standAt(p, small, 5, N - 3);
        standAt(p, small, N - 5, N - 3);
        const c = standAt(p, main, N / 2, N - 3);
        crescent(p, 7);
        return c;
    },
};

// ---------------------------------------------------------------- CÁ VÀNG (goldfish), 20 x 14
const goldRows = [
    '      rrr        ',
    '     rrrrr       ',
    '   oooooooo    rr',
    '  oooooooooo  rrr',
    ' oowwwooooooorrrr',
    ' oowkkoooooooorrr',
    'ooowkkooooooorrr ',
    'kooooooooooooorr ',
    ' oooppooooooorrrr',
    '  oooooooooo  rrr',
    '    oooooo     rr',
    '     rrr         ',
];
/** Under water: dark water, light rising in bubbles, sand and weed at the bottom. */
function underwater(p: Pix, seed: number) {
    const N = p.N;
    p.rect('~', 0, 0, 1, 1);
    p.scatter('^', Math.round(N * 0.4), seed + 2, '~');
    p.rect(':', 0, (N - 2) / N, 1, 1);
    p.line('g', 0.1, 1, 0.12, 0.72, 0);
    p.line('g', 0.88, 1, 0.9, 0.66, 0);
    p.scatter('w', 4, seed, '~');
}
const goldfish: SubjectArt = {
    vi: 'Cá vàng', en: 'Goldfish', vi2: 'Bể cá', en2: 'Fish bowl',
    pal: { o: '#ff9a2a', r: '#ff5a36', w: '#ffffff', p: '#ffb3c6', g: '#3a9a5b', b: '#8fd3ff', f: '#a8743f' },
    ground: 'water',
    sprite: [{ rows: goldRows }],
    plain(p, main, seed) {
        underwater(p, seed);
        const x = Math.floor((p.N - main.w) / 2), y = Math.floor((p.N - main.h) / 2) - 1, c = p.stamp(main, x, y);
        for (const [dx, dy] of [[-1, 4], [0, 2], [-1, 0]]) p.cells[(y + dy) * p.N + x + dx] = 'w';   // bubbles from the mouth
        return c;
    },
    // a round bowl of water on a table in a dark room
    scene(p, main, seed) {
        const N = p.N;
        nightSky(p, seed, Math.round(N * 0.25));
        p.rect('f', 0, (N - 3) / N, 1, 1);
        p.disc('b', 0.5, 0.52, 0.47);
        p.disc('~', 0.5, 0.52, 0.43);
        p.rect('.', 0, 0, 1, 0.16, '~b');
        p.rect('b', 0.12, 0.16, 0.88, 0.19, '~b.');
        p.scatter('w', 4, seed, '~');
        return p.stamp(main, Math.floor((N - main.w) / 2), Math.floor((N - main.h) / 2) + 1);
    },
};

// ---------------------------------------------------------------- HOA SEN (lotus), 18 x 15
const lotus: SubjectArt = {
    vi: 'Hoa sen', en: 'Lotus', vi2: 'Đầm sen', en2: 'Lotus pond',
    pal: { p: '#ff8fab', d: '#d6336c', g: '#3a9a5b' },
    ground: 'water',
    sprite: [{
        half: [
            '       p',
            '      pp',
            '  d   pp',
            '  dd  pp',
            '  ddd pp',
            'p  ddppp',
            'pp  dppp',
            'ppp dppp',
            ' ppppd**',
            '  ppppp*',
            '   ppppp',
            'gggg ppp',
            ' ggggggg',
        ],
    }],
    plain(p, main, seed) {
        const N = p.N, top = N - 6;
        nightSky(p, seed, Math.round(N * 0.25));
        groundBand(p, 'water', top);
        const c = standAt(p, main, N / 2, top + 2);
        crescent(p, 5);
        return c;
    },
    // the flower in a pond, with lily pads and a bud
    scene(p, main, seed) {
        const N = p.N, top = N - 9;
        nightSky(p, seed, Math.round(N * 0.25));
        groundBand(p, 'water', top);
        p.oval('g', 0.14, 0.9, 0.13, 0.05);
        p.oval('g', 0.84, 0.82, 0.12, 0.05);
        const bud = buildSprite([{ half: [' p', 'pp', 'pp', ' g', ' g'] }]);
        standAt(p, bud, N - 5, top + 1);
        const c = standAt(p, main, N / 2, top + 3);
        crescent(p, 7);
        return c;
    },
};

// ---------------------------------------------------------------- CÂY THÔNG (pine), 18 x 19
const pine: SubjectArt = {
    vi: 'Cây thông', en: 'Pine tree', vi2: 'Đêm tuyết', en2: 'Snowy night',
    pal: { g: '#2f9e5b', r: '#ff4d4d', f: '#8b5a2b' },
    ground: 'snow',
    sprite: [{
        half: [
            '       *',
            '      **',
            '       g',
            '      gg',
            '     ggg',
            '    gggg',
            '   ==ggg',
            '     ggg',
            '    gggg',
            '   ggggg',
            '  ==gggg',
            '    gggg',
            '   ggggg',
            '  gggggg',
            ' ggggggg',
            '===ggggg',
            '      ff',
        ],
        edits: [[5, 8, 'r'], [10, 11, 'r'], [4, 13, 'r'], [11, 14, 'r'], [8, 5, 'r']],
    }],
    // the tree in deep snow, snow falling, a little tree further back
    scene(p, main, seed) {
        const N = p.N, top = N - 4;
        nightSky(p, seed, Math.round(N * 0.15));
        groundBand(p, 'snow', top);
        p.wave('=', 0.8, 1, 0.04, 1.5, 0.2);
        const small = buildSprite([{ half: ['  g', ' gg', '=gg', ' gg', '==g', '  f'] }]);
        standAt(p, small, 4, top - 1);
        standAt(p, small, N - 4, top);
        const c = standAt(p, main, N / 2, top + 1);
        p.scatter('=', Math.round(N * 0.5), seed + 1, '.,;');
        return c;
    },
};

// ---------------------------------------------------------------- BỌ RÙA (ladybug), 18 x 17
const ladybug: SubjectArt = {
    vi: 'Bọ rùa', en: 'Ladybug', vi2: 'Bọ rùa trên lá', en2: 'Ladybug on a leaf',
    pal: { r: '#ff3b30', w: '#ffffff', h: '#4a4e69', g: '#52b788', v: '#2d6a4f' },
    ground: 'none',
    sprite: [{
        half: [
            '  k     ',
            '   k    ',
            '    hhhh',
            '   hwkhh',
            '   hhhhh',
            '  rrrrrr',
            ' rrrrrrr',
            'rrkkrrrk',
            'rrkkrrrk',
            'rrrrrrrk',
            'rkrrkkrk',
            'rrrrkkrk',
            ' rrrrrrk',
            '  rrrrrk',
            '    rrrk',
        ],
        edits: [[3, 6, 'w'], [2, 6, 'w']],
    }],
    // the ladybug walks on a big green leaf
    scene(p, main, seed) {
        const N = p.N;
        nightSky(p, seed, Math.round(N * 0.25));
        p.oval('g', 0.52, 0.5, 0.56, 0.32, -0.75);
        p.line('v', 0.12, 0.9, 0.92, 0.1, 0);
        p.line('v', 0.0, 1.0, 0.14, 0.88, 0.06);
        const c = p.stamp(main, Math.floor((N - main.w) / 2) - 2, Math.floor((N - main.h) / 2) + 2);
        crescent(p, 5);
        return c;
    },
};

// ---------------------------------------------------------------- THỎ NGỌC (white rabbit), 18 x 19
const rabbit: SubjectArt = {
    vi: 'Thỏ ngọc', en: 'Jade rabbit', vi2: 'Cung trăng', en2: 'The moon palace',
    pal: { w: '#ffffff', p: '#ff94b0', g: '#b8bccb', m: '#ffe9a8', c: '#e3b65e' },
    ground: 'grass',
    sprite: [{
        half: [
            '  ww    ',
            ' wpw    ',
            ' wpw    ',
            ' wpw    ',
            ' wpw    ',
            '  wpw   ',
            '  wwwwww',
            ' wwwwwww',
            ' wwwkwww',
            ' wwwkwww',
            ' wpwwwwp',
            '  wwwwwk',
            '   wwwww',
            '  wwwwww',
            ' gwwwwww',
            ' gwwwwww',
            '  gggwww',
        ],
    }],
    // the rabbit sits on a hill in front of a huge full moon
    scene(p, main, seed) {
        const N = p.N;
        nightSky(p, seed, Math.round(N * 0.25));
        p.disc('m', 0.5, 0.42, 0.36);
        p.disc('c', 0.36, 0.3, 0.06, 'm');
        p.disc('c', 0.66, 0.5, 0.05, 'm');
        p.disc('c', 0.56, 0.22, 0.035, 'm');
        const top = groundTop(N);
        groundBand(p, 'grass', top);
        p.wave('_', 0.82, 1, 0.04, 1, 0.25);
        return standAt(p, main, N / 2, top + 1);
    },
};

// ---------------------------------------------------------------- BÁNH TRUNG THU (mooncake), 18 x 16
const mooncake: SubjectArt = {
    vi: 'Bánh trung thu', en: 'Mooncake', vi2: 'Đêm trung thu', en2: 'Mid-autumn night',
    pal: { c: '#e0a458', d: '#9c5a22', p: '#ff94b0', w: '#e9edf5', r: '#e5383b' },
    ground: 'none',
    sprite: [{
        half: [
            '  cc  cc',
            ' ccccccc',
            'ccdddddd',
            ' cdccccc',
            'ccdcckcc',
            ' cdcckcc',
            'ccdpcccc',
            ' cdcccck',
            'ccdccccc',
            ' cdccccc',
            'ccdddddd',
            ' ccccccc',
            '  cc  cc',
        ],
    }],
    // the cake on a plate, a red lantern hanging from the top, the moon above
    scene(p, main, seed) {
        const N = p.N;
        nightSky(p, seed, Math.round(N * 0.25));
        const plate = buildSprite([{ half: ['wwwwwwwwwww', ' wwwwwwwwww'] }]);
        const lantern = buildSprite([{ half: [' k', 'rr', 'rr', '*r', 'rr', ' *'] }]);
        p.line('k', 0.14, 0, 0.14, 0.1, 0);
        p.stamp(lantern, 2, 2);
        p.stamp(plate, Math.floor((N - plate.w) / 2), N - plate.h - 1);
        const c = standAt(p, main, N / 2, N - plate.h);
        crescent(p, 7);
        return c;
    },
};

export const ART_A: { [key: string]: SubjectArt } = {
    star, heart, mushroom, kite, apple, candle: candleArt, goldfish, lotus, pine, ladybug, rabbit, mooncake,
};
