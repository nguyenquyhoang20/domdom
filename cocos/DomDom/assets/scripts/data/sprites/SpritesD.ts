// Hand-drawn subjects, group D (plain levels 41–52): peach blossom … castle.
// Rows use the shared characters of Scene.ts (NIGHT) plus each subject's own letters; ' ' = see-through.
// `half` rows are the left half, mirrored to the right; edits put asymmetric things (eye shines) in place.

import { Pix, rng } from '../PixelArt';
import { bare, crescent, groundBand, groundTop, nightSky, placeMain, standAt } from '../Scene';
import { buildSprite, SpriteImg } from '../Sprite';
import type { SubjectArt } from '../SubjectArt';

/** The same picture seen in a mirror (left and right swapped). */
function flipX(img: SpriteImg): SpriteImg {
    return { w: img.w, h: img.h, cells: img.cells.map(r => (r + ' '.repeat(img.w - r.length)).split('').reverse().join('')) };
}

/** Rows top..N-1 filled with one character. */
function fillRows(p: Pix, ch: string, top: number) {
    for (let y = Math.max(0, top); y < p.N; y++) for (let x = 0; x < p.N; x++) p.cells[y * p.N + x] = ch;
}

/** A beam of light across the sky: inside the wedge every sky band turns one band lighter. */
function beam(p: Pix, pts: number[]) {
    p.poly(';', pts, ',');
    p.poly(',', pts, '.');
}

/** Water everywhere, `sand` rows of sand along the bottom and a few bubbles: the floor of the sea. */
function seaFloor(p: Pix, seed: number, sand: number) {
    const N = p.N;
    p.rect('~', 0, 0, 1, 1);
    p.wave(':', (N - sand) / N, 1, 0.02, 2, 0.3);
    p.scatter('^', Math.round(N * 0.5), seed + 2, '~');
}

/** A round lily pad with its notch at (cx, cy), radius r (fractions); with a pink lotus on it if asked. */
function lilyPad(p: Pix, cx: number, cy: number, r: number, lotus: boolean) {
    p.disc('g', cx, cy, r, '~^');
    p.poly('~', [cx, cy, cx + r * 1.3, cy - r * 0.45, cx + r * 1.3, cy + r * 0.25], 'g');
    if (lotus) p.disc('p', cx - r * 0.25, cy - r * 0.1, r * 0.5, 'g');
}

// ---------------------------------------------------------------- CÀNH ĐÀO (peach blossom branch), 22 x 22
const FLOWER = [' pkp ', 'ppmpp', 'km*mk', 'ppmpp', ' pkp '];
const blossom: SubjectArt = {
    vi: 'Cành đào', en: 'Peach blossom', vi2: 'Hoa đào nở', en2: 'Blossom night',
    pal: { p: '#ffafcc', m: '#e0457b', f: '#6b3e26', g: '#52b788' },
    ground: 'none',
    sprite: [
        {
            rows: [
                '                    ',
                '                    ',
                '      f            f',
                '      f          fff',
                '      ff        fff ',
                '       f       fff  ',
                '       f      fff   ',
                '       f     fff    ',
                '       ff   ffff    ',
                '        f ffff f    ',
                '        ffff    f   ',
                '        fff         ',
                '       fff          ',
                '      fff           ',
                '     fff            ',
                '    fff             ',
                '  fff               ',
                ' fff                ',
                'fff                 ',
                'ff                  ',
            ],
        },
        // leaves and buds
        { at: [9, 12], rows: [' gg', 'gg '] },
        { at: [4, 6], rows: ['gg ', ' gg'] },
        { at: [0, 15], rows: ['pp', 'mp'] },
        { at: [16, 8], rows: ['pp', 'pm'] },
        // open flowers: four petals round a red heart
        { at: [15, 0], rows: FLOWER },
        { at: [4, 0], rows: FLOWER },
        { at: [10, 4], rows: FLOWER },
        { at: [2, 9], rows: FLOWER },
        { at: [13, 10], rows: FLOWER },
    ],
    // a second branch reaches in from the top right corner; petals drift down
    scene(p, main, seed) {
        const N = p.N;
        nightSky(p, seed, Math.round(N * 0.3));
        p.scatter('p', Math.round(N * 0.6), seed + 3, '.,');
        p.stamp(flipX(main), N - main.w + 6, -6);
        const c = p.stamp(main, 1, N - main.h);
        crescent(p, 5);
        return c;
    },
};

// ---------------------------------------------------------------- CỐI XAY GIÓ (windmill), 19 x 22
const windmill: SubjectArt = {
    vi: 'Cối xay gió', en: 'Windmill', vi2: 'Cánh đồng đêm', en2: 'Night fields',
    pal: { r: '#c8553d', d: '#5e3a24', w: '#ffffff', b: '#a8743f' },
    ground: 'grass',
    sprite: [
        // the brick tower with its round cap, a lit window and the door
        {
            at: [0, 6],
            rows: [
                '        ddddd        ',
                '       ddddddd       ',
                '       ddddddd       ',
                '      ddddddddd      ',
                '       rrrrrrr       ',
                '       rrr*rrr       ',
                '      rrrr*rrrr      ',
                '      rrrrrrrrr      ',
                '     rrrrrrrrrrr     ',
                '     rrrrrrrrrrr     ',
                '     rrrrrdrrrrr     ',
                '    rrrrrdddrrrrr    ',
                '    rrrrrdddrrrrr    ',
                '    rrrrrdddrrrrr    ',
            ],
        },
        // four latticed sails crossing in front, on a hub
        {
            rows: [
                '  bw             wb  ',
                '  wbw           wbw  ',
                '   wbw         wbw   ',
                '    wbw       wbw    ',
                '     wbw     wbw     ',
                '      wbw   wbw      ',
                '       wbw wbw       ',
                '        wbdbw        ',
                '         ddd         ',
                '        wbdbw        ',
                '       wbw wbw       ',
                '      wbw   wbw      ',
                '     wbw     wbw     ',
                '    wbw       wbw    ',
                '   wbw         wbw   ',
                '  wbw           wbw  ',
                '  bw             wb  ',
            ],
        },
    ],
    // ploughed fields behind a wooden fence
    scene(p, main, seed) {
        const N = p.N, top = Math.round(N * 0.74);
        nightSky(p, seed, Math.round(N * 0.3));
        groundBand(p, 'grass', top);
        for (let y = top + 2; y < N; y += 2) for (let x = 0; x < N; x++) p.cells[y * N + x] = '-';
        for (let x = 0; x < N; x++) {
            p.cells[(top - 2) * N + x] = 'b';
            if (x % 4 === 1) for (let y = top - 3; y < top; y++) p.cells[y * N + x] = 'b';
        }
        const c = standAt(p, main, N * 0.42, top + 1);
        crescent(p, 7);
        return c;
    },
};

// ---------------------------------------------------------------- HẢI ĐĂNG (lighthouse), 20 x 22
/** The lighthouse on its rock in the sea at column fraction cx, sweeping two beams over the sky. */
function seaside(p: Pix, main: SpriteImg, seed: number, cx: number, boat: boolean): number {
    const N = p.N, top = groundTop(N) - (boat ? 3 : 0);
    nightSky(p, seed, Math.round(N * 0.25));
    const x = Math.round(cx * N - main.w / 2), y = top + 3 - main.h;
    // the lamp room is on sprite rows 5–6 (frame margin included)
    const lx = (x + main.w / 2) / N, ly = (y + 6) / N;
    beam(p, [lx, ly, -0.05, ly - 0.3, -0.05, ly - 0.17]);
    beam(p, [lx, ly, 1.05, ly - 0.27, 1.05, ly - 0.14]);
    groundBand(p, 'water', top);
    if (boat) {
        const sail = buildSprite([{ rows: ['   w   ', '   ww  ', '   www ', '   wwww', '   f   ', 'fffffff', ' fffff '] }]);
        p.stamp(sail, N - sail.w - 2, top - sail.h + 4);
    }
    const c = p.stamp(main, x, y);
    crescent(p, boat ? 7 : 5);
    return c;
}
const lighthouse: SubjectArt = {
    vi: 'Hải đăng', en: 'Lighthouse', vi2: 'Đêm bên biển', en2: 'Night by the sea',
    pal: { r: '#e63946', w: '#ffffff', g: '#7d8597', f: '#8b5a2b' },
    ground: 'water',
    sprite: [
        {
            half: [
                '        r',
                '       rr',
                '      rrr',
                '     rrrr',
                '     k***',
                '     k***',
                '    kkkkk',
                '     rrrr',
                '     rrrr',
                '     wwww',
                '     wwwk',
                '    rrrrr',
                '    rrrrr',
                '    wwwww',
                '    wwwww',
                '   rrrrrr',
                '   rrrrrf',
                '   rrrrrf',
            ],
        },
        { at: [0, 18], rows: ['  gggggggggggggg  ', 'gggggggggggggggggg'] },
    ],
    plain(p, main, seed) { return seaside(p, main, seed, 0.5, false); },
    // the same coast, wider, with a sailing boat out at sea
    scene(p, main, seed) { return seaside(p, main, seed, 0.3, true); },
};

// ---------------------------------------------------------------- XE ĐẠP (bicycle), 22 x 14
const bicycle: SubjectArt = {
    vi: 'Xe đạp', en: 'Bicycle', vi2: 'Đạp xe dưới trăng', en2: 'Moonlight ride',
    pal: { d: '#4a4e69', c: '#adb5bd', r: '#e63946', f: '#5e3a24' },
    ground: 'grass',
    sprite: [
        // two spoked wheels with black tyres
        {
            bare: true,
            at: [0, 3],
            rows: [
                '  kkkkk      kkkkk  ',
                ' kk c kk    kk c kk ',
                'kkc c ckk  kkc c ckk',
                'k  ccc  k  k  ccc  k',
                'kccccccck  kccccccck',
                'k  ccc  k  k  ccc  k',
                'kkc c ckk  kkc c ckk',
                ' kk c kk    kk c kk ',
                '  kkkkk      kkkkk  ',
            ],
        },
        // red frame, brown saddle, grey handlebar
        {
            bare: true,
            rows: [
                '    ffff      ccc   ',
                '      ff      cr    ',
                '       rrrrrrrr     ',
                '      r r    rr     ',
                '      r r   r r     ',
                '     r   r  r  r    ',
                '     r   r r   r    ',
                '    rrrrrrr    r    ',
            ],
        },
    ],
    // a road over the hill under a big full moon
    scene(p, main, seed) {
        const N = p.N, top = Math.round(N * 0.8);
        nightSky(p, seed, Math.round(N * 0.3));
        p.disc('@', 0.7, 0.22, 0.125, '.,;*');
        p.wave('_', top / N - 0.06, 1, 0.025, 1, 0.2);
        for (let y = top; y < top + 2; y++) for (let x = 0; x < N; x++) p.cells[y * N + x] = ':';
        return standAt(p, main, N / 2, top + 1);
    },
};

// ---------------------------------------------------------------- CÁ KOI (koi), 22 x 13
const koi: SubjectArt = {
    vi: 'Cá Koi', en: 'Koi', vi2: 'Hồ cá Koi', en2: 'Koi pond',
    pal: { w: '#ffffff', o: '#ff5d2a', f: '#ffc8a8', g: '#3f9e5f', p: '#ff8fab', y: '#ffb703' },
    ground: 'water',
    sprite: [
        // seen from the side, swimming left: white with red-orange patches, peach fins, a whisker, a wide tail
        {
            rows: [
                '      ffffff        ',
                '     ffffffff     ff',
                '   wwwoooowwww   fff',
                ' wwwwooooowwwww ffff',
                'wwkwwwoooowwoowwfff ',
                'wwwwwwwwwwwooowwff  ',
                'fwwwwwwwwwwwwoow fff',
                ' wwwwwwwwwwwww  ffff',
                '   wwwwwwwww     fff',
                '    fff ff        ff',
                '     ff             ',
            ],
        },
    ],
    plain(p, main, seed) {
        const N = p.N;
        p.rect('~', 0, 0, 1, 1);
        p.scatter('^', Math.round(N * 0.4), seed + 2, '~');
        lilyPad(p, 0.1, 0.12, 0.1, true);
        lilyPad(p, 0.88, 0.86, 0.12, false);
        return p.stamp(main, Math.floor((N - main.w) / 2), Math.floor((N - main.h) / 2));
    },
    // a white koi and a golden one among lily pads
    scene(p, main, seed) {
        const N = p.N;
        p.rect('~', 0, 0, 1, 1);
        p.scatter('^', Math.round(N * 0.5), seed + 2, '~');
        lilyPad(p, 0.1, 0.12, 0.09, true);
        lilyPad(p, 0.86, 0.16, 0.1, true);
        lilyPad(p, 0.12, 0.86, 0.1, false);
        // a golden koi swimming the other way
        const turned = flipX(main);
        const gold: SpriteImg = { w: turned.w, h: turned.h, cells: turned.cells.map(r => r.replace(/[wo]/g, c => (c === 'w' ? 'y' : 'w'))) };
        p.stamp(gold, N - gold.w - 1, N - gold.h - 3);
        return p.stamp(main, 1, Math.round(N * 0.22));
    },
};

// ---------------------------------------------------------------- BẠCH TUỘC (octopus), 22 x 16
const octopus: SubjectArt = {
    vi: 'Bạch tuộc', en: 'Octopus', vi2: 'Rạn san hô', en2: 'Coral reef',
    pal: { p: '#ff6b8a', l: '#ffb3c6', w: '#ffffff', c: '#ff9f1c', v: '#9d4edd', g: '#2a9d8f' },
    ground: 'sand',
    sprite: [
        {
            half: [
                '      pppp',
                '    pppppp',
                '   ppplppp',
                '  pppppppp',
                '  pppppppp',
                ' pppwkpppp',
                ' pppkkpppp',
                ' pllpppppp',
                ' ppppppppk',
                ' ppppppppp',
                ' pp pp pp ',
                ' pl pl pl ',
                'pp pp pp  ',
                'p  p  p   ',
            ],
            edits: [[14, 5, 'w'], [15, 5, 'k']],
        },
    ],
    plain(p, main, seed) {
        seaFloor(p, seed, 3);
        return standAt(p, main, p.N / 2, p.N - 1);
    },
    // orange branching coral, a purple sea fan and swaying weed round the octopus
    scene(p, main, seed) {
        const N = p.N;
        seaFloor(p, seed, 4);
        for (const x of [0.1, 0.22]) {
            p.path('c', [x, 1, x, 0.78, x - 0.05, 0.66], 0.025);
            p.path('c', [x, 0.84, x + 0.06, 0.74, x + 0.07, 0.64], 0.025);
        }
        p.paint('v', (u, v) => {
            const d = Math.hypot(u - 0.84, v - 0.86);
            return d < 0.16 && v < 0.86 && (Math.floor(u * N) + Math.floor(v * N)) % 2 === 0;
        }, '~^');
        p.line('v', 0.84, 0.86, 0.84, 1, 0.02);
        for (const x of [0.04, 0.68, 0.96]) p.path('g', [x, 1, x + 0.03, 0.85, x - 0.02, 0.72, x + 0.01, 0.6], 0);
        return standAt(p, main, N / 2, N - 2);
    },
};

// ---------------------------------------------------------------- CẦU VỒNG (rainbow), 23 x 13
const CLOUD = ['  www   ', ' wwwwww ', 'wwwwwwww', ' cccccc '];
const rainbow: SubjectArt = {
    vi: 'Cầu vồng', en: 'Rainbow', vi2: 'Cầu vồng đêm', en2: 'Moonbow',
    pal: { r: '#ff595e', o: '#ff924c', g: '#8ac926', b: '#4cc9f0', v: '#9d4edd', w: '#ffffff', c: '#c3cde6' },
    ground: 'grass',
    sprite: [
        {
            rows: [
                '      rrrrrrrrr      ',
                '     rooooooooor     ',
                '   rroo*******oorr   ',
                '  rro**ggggggg**orr  ',
                '  ro**gbbbbbbbg**or  ',
                ' ro**gbbvvvvvbbg**or ',
                ' ro*gbvv     vvbg*or ',
                'ro**gbv       vbg**or',
                'ro*gbv         vbg*or',
                'ro*gbv         vbg*or',
            ],
        },
        // a cloud at each foot
        { at: [0, 7], rows: CLOUD },
        { at: [13, 7], rows: CLOUD.map(r => r.split('').reverse().join('')) },
    ],
    // over a still lake between two green banks
    scene(p, main, seed) {
        const N = p.N, top = Math.round(N * 0.72);
        nightSky(p, seed, Math.round(N * 0.35));
        fillRows(p, '~', top);
        p.disc('_', 0, 1, 0.3);
        p.disc('_', 1, 1.02, 0.26);
        const c = standAt(p, main, N / 2, top + 1);
        crescent(p, 7);
        return c;
    },
};

// ---------------------------------------------------------------- MÈO TAM THỂ (calico cat), 20 x 19 with outline
const cat: SubjectArt = {
    vi: 'Mèo tam thể', en: 'Calico cat', vi2: 'Mèo bên cửa sổ', en2: 'Cat at the window',
    pal: { w: '#ffffff', o: '#f59a3c', d: '#626878', p: '#ff94b0', q: '#5c2f3f', f: '#a8743f' },
    ground: 'grass',
    sprite: [
        // the tail curls up beside the body: grey at the tip, orange below
        { at: [13, 8], rows: ['   dd', '    d', '    o', '    o', '   oo', '   o ', '  oo ', ' oo  ', 'oo   '] },
        // head and body in one layer, so no outline between them; calico: right ear and cheek patch grey
        {
            rows: [
                ' o            d ',
                ' oo          dd ',
                ' opo  wwww  opo ',
                ' oppowwwwwwodpd ',
                ' ooowwwwwwwwddd ',
                'oooowwwwwwwwoddd',
                'owwwkkwwwwkkwwwo',
                'wwwwkkwwwwkkwwww',
                'wwppwwwwwwwwppww',
                'wwwwwwwppwwwwwww',
                ' wwwwkkwwkkwwww ',
                '  wwwwwwwwwwww  ',
                '  oowwwwwwwwww  ',
                '  ooowwwwwwwdd  ',
                ' oooowwwwwwddww ',
                ' ooowwwwwwwwwww ',
                '  oowwwkkwwwww  ',
            ],
        },
    ],
    // a dark room; through the window: the night sky with its moon; the cat sits on the wooden sill
    scene(p: Pix, main, seed) {
        const N = p.N, sill = N - 6, x0 = 4, x1 = N - 5, y0 = 1;
        nightSky(p, seed, Math.round(N * 0.3));
        for (let y = 0; y < N; y++) {
            for (let x = 0; x < N; x++) {
                const inPane = x > x0 + 1 && x < x1 - 1 && y > y0 + 1 && y < sill;
                const inFrame = x >= x0 && x <= x1 && y >= y0 && y < sill;
                const mullion = inPane && (x === Math.floor(N / 2) - 1 || x === Math.floor(N / 2) || y === Math.floor((y0 + sill) / 2));
                if (y >= sill && y <= sill + 1 && x >= x0 - 2 && x <= x1 + 2) p.cells[y * N + x] = 'f';   // the sill
                else if (!inFrame) p.cells[y * N + x] = 'q';                                                 // the wall
                else if (!inPane || mullion) p.cells[y * N + x] = 'f';                                       // frame and bars
            }
        }
        const { clipped } = placeMain(p, main, 'grass', sill);
        crescent(p, 7);
        return clipped;
    },
};

// ---------------------------------------------------------------- PHỐ ĐÊM (night city), 23 x 19
const city: SubjectArt = {
    vi: 'Phố đêm', en: 'Night city', vi2: 'Thành phố lên đèn', en2: 'City lights',
    pal: { a: '#e07a5f', b: '#81b29a', c: '#f2cc8f', d: '#9a8cd0', g: '#6c757d' },
    ground: 'none',
    // four houses side by side, windows lit ('*') or dark ('k')
    sprite: [
        { at: [0, 7], rows: ['aaaa', 'a*ka', 'aaaa', 'ak*a', 'aaaa', 'a**a', 'aaaa', 'a*ka', 'aaaa', 'aaaa'] },
        {
            at: [5, 0],
            rows: [
                '  g  ', '  g  ', 'ddddd', 'd*d*d', 'ddddd', 'd*dkd', 'ddddd', 'dkd*d', 'ddddd',
                'd*d*d', 'ddddd', 'd*dkd', 'ddddd', 'dkd*d', 'ddddd', 'd*d*d', 'ddddd',
            ],
        },
        { at: [11, 8], rows: [' cc ', 'cccc', 'c*kc', 'cccc', 'ck*c', 'cccc', 'c*kc', 'cccc', 'cckc'] },
        {
            at: [16, 3],
            rows: [
                ' bbb ', 'bbbbb', 'b*b*b', 'bbbbb', 'bkb*b', 'bbbbb', 'b*b*b',
                'bbbbb', 'b*bkb', 'bbbbb', 'bkb*b', 'bbbbb', 'b*b*b', 'bbbbb',
            ],
        },
    ],
    // the street in front
    plain(p, main, seed) {
        const N = p.N, top = groundTop(N);
        nightSky(p, seed, Math.round(N * 0.25));
        fillRows(p, 'g', top);
        const c = standAt(p, main, N / 2, top);
        crescent(p, 5);
        return c;
    },
    // grey towers far behind, the river in front shining with the lights
    scene(p, main, seed) {
        const N = p.N, top = N - 8, r = rng(seed + 9);
        nightSky(p, seed, Math.round(N * 0.3));
        for (let x0 = 0; x0 < N; x0 += 4) {
            const h = 7 + Math.floor(r() * 9);
            for (let y = top - h; y < top; y++) {
                for (let x = x0; x < Math.min(N, x0 + 3); x++) p.cells[y * N + x] = (top - y) % 3 === 1 && x === x0 + 1 ? '*' : 'g';
            }
        }
        fillRows(p, '~', top);
        for (let y = top + 1; y < N; y += 2) for (let x = 1; x < N; x += 3) p.cells[y * N + x] = (x + y) % 2 ? '*' : '^';
        const c = standAt(p, main, N / 2, top);
        crescent(p, 7);
        return c;
    },
};

// ---------------------------------------------------------------- CÂY CỔ THỤ (old tree), 23 x 21
const tree: SubjectArt = {
    vi: 'Cây cổ thụ', en: 'Old tree', vi2: 'Cây đom đóm', en2: 'Firefly tree',
    pal: { g: '#b5e48c', h: '#3f8f6b', f: '#7f5539' },
    ground: 'grass',
    sprite: [
        // thick trunk with a hollow, roots spreading
        {
            at: [0, 11],
            rows: [
                '        fffff        ',
                '        fffff        ',
                '       ffffkff       ',
                '       ffffkff       ',
                '       fffffff       ',
                '      fffffffff      ',
                '    fffffffffffff    ',
                '   fff  fffff  fff   ',
            ],
        },
        // the round crown: light leaves on top, a bumpy shaded underside
        {
            rows: [
                '      gggg  ggggg    ',
                '    gggggggggggggggg ',
                '   ggggggggggggggggg ',
                '  gggggggggggggggggg ',
                ' gggggggggggggggggggg',
                ' gggggggggggggggggggg',
                'gggggggggggggggggggg ',
                'gghgggggghggggghggggg',
                'ghhhgggghhhgggghhhggg',
                ' hhhhhhhhhhhhhhhhhhh ',
                ' hhhhhhhhhhhhhhhhhhh ',
                '  hhhhh hhhhh hhhhh  ',
            ],
        },
    ],
    // fireflies all over the crown and in the air
    scene(p, main, seed) {
        const N = p.N, top = groundTop(N);
        nightSky(p, seed, Math.round(N * 0.25));
        groundBand(p, 'grass', top);
        const c = standAt(p, main, N / 2, top + 1);
        p.scatter('*', Math.round(N * 0.9), seed + 6, 'gh');
        p.scatter('*', 6, seed + 8, '_');
        crescent(p, 7);
        return c;
    },
};

// ---------------------------------------------------------------- NGÔI CHÙA (pagoda), 24 x 23
const pagoda: SubjectArt = {
    vi: 'Ngôi chùa', en: 'Pagoda', vi2: 'Chùa dưới trăng', en2: 'Temple by moonlight',
    pal: { r: '#b5523b', y: '#e9a23b', d: '#5e3a24', b: '#8d99ae', o: '#ff5d5d' },
    ground: 'grass',
    // three tiers of curled roofs, red lanterns at the lowest eaves
    sprite: [
        {
            half: [
                '          *',
                '          *',
                '        rrr',
                '     r rrrr',
                '     rrrrrr',
                '       yyyy',
                '       yydy',
                '       yyyy',
                '      rrrrr',
                '   r rrrrrr',
                '   rrrrrrrr',
                '     yyyyyy',
                '     ydyydy',
                '     yyyyyy',
                '    rrrrrrr',
                ' r rrrrrrrr',
                ' rrrrrrrrrr',
                '  o yyyyyyy',
                '  o ydyyydd',
                '    ydyyydd',
                ' bbbbbbbbbb',
            ],
        },
    ],
    // pines on both sides and stepping stones up to the door
    scene(p, main, seed) {
        const N = p.N, top = groundTop(N);
        nightSky(p, seed, Math.round(N * 0.3));
        groundBand(p, 'grass', top);
        const pine = bare(['   -   ', '  ---  ', '   -   ', '  ---  ', ' ----- ', '  ---  ', ' ----- ', '-------', '   d   ', '   d   ']);
        standAt(p, pine, 4, top);
        standAt(p, pine, N - 5, top);
        for (let y = top + 1; y < N; y += 2) for (let x = N / 2 - 2; x < N / 2 + 2; x++) p.cells[y * N + x] = 'b';
        const c = standAt(p, main, N / 2, top + 1);
        crescent(p, 7);
        return c;
    },
};

// ---------------------------------------------------------------- LÂU ĐÀI (castle), 24 x 22
const castle: SubjectArt = {
    vi: 'Lâu đài', en: 'Castle', vi2: 'Lâu đài cổ tích', en2: 'Fairytale castle',
    pal: { w: '#dee2e6', v: '#9d4edd', r: '#e63946', f: '#5e3a24' },
    ground: 'grass',
    sprite: [
        // a red pennant on the tallest spire
        { at: [10, 0], rows: ['frr', 'fr ', 'f  '] },
        // white walls and towers under purple cone roofs, a wooden gate
        {
            at: [0, 3],
            half: [
                '          v',
                '          v',
                '         vv',
                '         vv',
                '  v     vvv',
                '  v     vvv',
                ' vvv   vvvv',
                ' vvv    www',
                'vvvvv   ww*',
                ' www    ww*',
                ' w*w w wwww',
                ' wwwwwwwwww',
                ' w*www*wwww',
                ' wwwwwwwwwf',
                ' wwwwwwwwff',
                ' wwwwwwwwff',
                ' wwwwwwwwff',
            ],
        },
    ],
    // on a round green hill, a sandy path winding up to the gate
    scene(p, main, seed) {
        const N = p.N, top = Math.round(N * 0.78);
        nightSky(p, seed, Math.round(N * 0.35));
        p.disc('_', 0.5, top / N + 0.62, 0.62);
        groundBand(p, 'grass', top + 4);
        p.path(':', [0.5, top / N + 0.02, 0.42, 0.88, 0.58, 0.94, 0.5, 1], 0.04);
        const c = standAt(p, main, N / 2, top + 1);
        crescent(p, 7);
        return c;
    },
};

export const ART_D: { [key: string]: SubjectArt } = {
    blossom, windmill, lighthouse, bicycle, koi, octopus, rainbow, cat, city, tree, pagoda, castle,
};
