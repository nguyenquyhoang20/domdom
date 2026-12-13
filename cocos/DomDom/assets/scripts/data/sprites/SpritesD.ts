// Hand-drawn subjects, group D (plain levels 41–52): blossom … castle.
// Rows are drawn with the shared characters of Scene.ts (NIGHT) plus each subject's own letters; ' ' = see-through.

import { Pix } from '../PixelArt';
import { nightSky, placeMain, crescent } from '../Scene';
import type { SubjectArt } from '../SubjectArt';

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

export const ART_D: { [key: string]: SubjectArt } = { cat };
