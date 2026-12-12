import { Pix } from './PixelArt';
import { PLAIN_ORDER, SCENE_ORDER, SHARED, SUBJECTS } from './Pictures';

// Level data for "Đom Đóm" – every picture is pixel art: one character = one dot to light up.
// pal maps each character to a colour. Rows may be any length; short rows repeat their last char.
//
// 100 levels in 10 tiers of 10. Màn 1-4 are the original hand-drawn pictures; the others are drawn by code
// (Pictures.ts): first every subject on its own, then every subject as a fuller scene. Each tier draws its pictures
// bigger (more dots) and with more detail (more colours), from 15 x 15 in tier 1 to 28 x 28 in tier 10.

export interface LevelDef {
    name: string;
    /** English name. */
    en: string;
    /** Rough number of firefly jars on the board (more jars = smaller jars = harder). */
    jars: number;
    pal: { [ch: string]: string };
    art: string[];
}

/** Crescent moon with a few stars, generated so it stays perfectly round. */
function crescentMoon(): string[] {
    const N = 16;
    const stars = ['1,1', '12,2', '14,6', '13,12', '10,15'];
    const out: string[] = [];
    for (let y = 0; y < N; y++) {
        let row = '';
        for (let x = 0; x < N; x++) {
            const inA = Math.pow(x - 6, 2) + Math.pow(y - 8, 2) <= 6.2 * 6.2;
            const inB = Math.pow(x - 9, 2) + Math.pow(y - 6, 2) <= 5.6 * 5.6;
            if (inA && !inB) row += 'm';
            else if (stars.indexOf(`${x},${y}`) >= 0) row += 's';
            else row += y >= 12 ? 'b' : '.';
        }
        out.push(row);
    }
    return out;
}

/**
 * The tutorial picture (played before Màn 1, level index TUTORIAL_LEVEL): a small firefly in 4 colours, cut into
 * 16 jars of 4 so the guided steps always find the same board — wings ('w') come in exactly 3 jars, which the
 * tutorial uses to show the King. The background is a brighter blue than usual so lit dots of it are easy to see.
 */
export const TUTORIAL: LevelDef = {
    name: 'Hướng dẫn', en: 'Tutorial', jars: 16,
    pal: { '.': '#4a62d8', k: '#8a5a40', w: '#e3f1ff', y: '#ffd23f' },
    art: [
        '.k....k.',
        '..k..k..',
        '...kk...',
        'ww.kk.ww',
        'wwwyywww',
        '.wyyyyw.',
        '..yyyy..',
        '...yy...',
    ],
};

/** Level index of the tutorial (FireflyGame.startLevel(TUTORIAL_LEVEL)); "next level" after it is Màn 1 (index 0). */
export const TUTORIAL_LEVEL = -1;

const HAND_DRAWN: LevelDef[] = [
    {
        name: 'Đèn lồng', en: 'Lantern', jars: 24,
        pal: { '.': '#1b2550', k: '#a1887f', y: '#ffd23f', r: '#ff5a5f', d: '#c2364a' },
        art: [
            '......kk......',
            '......kk......',
            '....yyyyyy....',
            '...rrdrrdrr...',
            '..rrrdrrdrrr..',
            '.rrrrdrrdrrrr.',
            '.rrrrdyydrrrr.',
            '.rrrrdyydrrrr.',
            '.rrrrdrrdrrrr.',
            '..rrrdrrdrrr..',
            '...rrdrrdrr...',
            '....yyyyyy....',
            '......yy......',
            '.....y..y.....',
        ],
    },
    {
        name: 'Mèo đêm', en: 'Night cat', jars: 40,
        pal: { b: '#2a2f6b', o: '#ff9f43', k: '#2b1d3a', w: '#fff4e0', n: '#ff7aa8' },
        art: [
            'bbbbbbbbbbbbbbbb',
            'bbobbbbbbbbbbobb',
            'bboobbbbbbbboobb',
            'bbooobbbbbbooobb',
            'bboooooooooooobb',
            'bboooooooooooobb',
            'bbookkooookkoobb',
            'bbookkooookkoobb',
            'bboooooooooooobb',
            'bboowwwnnwwwoobb',
            'bbowwwkwwkwwwobb',
            'bbowwwwkkwwwwobb',
            'bbboowwwwwwoobbb',
            'bbbboooooooobbbb',
            'bbbbbbbbbbbbbbbb',
            'bbbbbbbbbbbbbbbb',
        ],
    },
    {
        name: 'Trăng khuyết', en: 'Crescent moon', jars: 44,
        pal: { '.': '#18205a', b: '#26337f', m: '#fff3b0', s: '#ffe066' },
        art: crescentMoon(),
    },
    {
        name: 'Nhà trong đêm', en: 'House at night', jars: 48,
        pal: { s: '#1f2a66', y: '#fff1a8', r: '#c0504d', w: '#e9d8b4', q: '#ffd35c', d: '#6d4c41', g: '#2e7d4f' },
        art: [
            'ssssssssssssyyss',
            'sssssssssssyyyys',
            'sssssssssssyyyys',
            'ssssssrrssssyyss',
            'sssssrrrrsssssss',
            'ssssrrrrrrssssss',
            'sssrrrrrrrrsssss',
            'ssrrrrrrrrrrssss',
            'ssswwwwwwwwsssss',
            'ssswqqwwqqwsssss',
            'ssswqqwwqqwsssss',
            'ssswwwddwwwsssss',
            'gggwwwddwwwggggg',
            'gggwwwddwwwggggg',
            'gggggggggggggggg',
            'gggggggggggggggg',
        ],
    },
];

/** Number of levels in the game. */
export const LEVEL_COUNT = 100;

/** Picture size of each tier of 10 levels. */
const TIER_SIZE = [15, 16, 17, 18, 20, 21, 22, 24, 26, 28];

/** Draws level i (0-based) from its subject; jars ≈ one per 6 dots. */
function drawn(i: number, key: string, scene: boolean): LevelDef {
    const t = Math.floor(i / 10), N = TIER_SIZE[t], sub = SUBJECTS[key];
    const p = new Pix(N);
    const own = sub.draw(p, t / 9, scene, 1000 + i * 37);
    if (i % 2 === 1 && key !== 'city' && key !== 'castle' && key !== 'pagoda') p.flip();
    const art = p.rows();
    const used: { [ch: string]: string } = {};
    for (const row of art) for (const ch of row) if (!used[ch]) used[ch] = own[ch] || SHARED[ch] || '#ff00ff';
    return {
        name: scene ? sub.vi2 : sub.vi, en: scene ? sub.en2 : sub.en,
        jars: Math.min(52, Math.max(20, Math.round((N * N) / 6))),
        pal: used, art,
    };
}

/** All levels; pictures are drawn the first time they are needed. */
export const LEVELS: LevelDef[] = [];
const ORDER: Array<[string, boolean]> = PLAIN_ORDER.map(k => [k, false] as [string, boolean]).concat(SCENE_ORDER.map(k => [k, true] as [string, boolean]));
for (let i = 0; i < LEVEL_COUNT; i++) {
    if (i < HAND_DRAWN.length) { LEVELS.push(HAND_DRAWN[i]); continue; }
    const [key, scene] = ORDER[i - HAND_DRAWN.length];
    let def: LevelDef | null = null;
    const get = () => def || (def = drawn(i, key, scene));
    LEVELS.push({
        get name() { return get().name; }, get en() { return get().en; }, get jars() { return get().jars; },
        get pal() { return get().pal; }, get art() { return get().art; },
    });
}
