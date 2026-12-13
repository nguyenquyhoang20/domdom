import { Pix } from './PixelArt';
import { PLAIN_ORDER, SCENE_ORDER, SHARED, SUBJECTS } from './Pictures';
import { NIGHT, plainPicture } from './Scene';
import { buildSprite } from './Sprite';
import { ART } from './SubjectArt';

// Level data for "Đom Đóm" – every picture is pixel art: one character = one dot to light up.
// pal maps each character to a colour. Rows may be any length; short rows repeat their last char.
//
// 100 levels in 10 tiers of 10. Màn 1-4 are the original hand-drawn pictures; the others show the 48 hand-drawn
// subjects of SubjectArt.ts: first every subject on its own, then every subject as a fuller scene. Each tier draws
// its pictures bigger (more dots), from 20 x 20 in tier 1 to 36 x 36 in tier 10. Subjects not redrawn yet still
// come from the old drawing code (Pictures.ts).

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
        pal: { '.': '#18205a', b: '#452f93', m: '#fff3b0', s: '#ffe066' },
        art: crescentMoon(),
    },
    {
        name: 'Nhà trong đêm', en: 'House at night', jars: 48,
        pal: { s: '#1f2a66', y: '#fff1a8', r: '#c0504d', w: '#dcc4a0', q: '#ffd35c', d: '#6d4c41', g: '#2e7d4f' },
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
export const TIER_SIZE = [20, 21, 22, 24, 25, 26, 28, 30, 33, 36];

/** How a level's picture came out, for tools/picture-test.js. */
export interface LevelStats {
    /** Cells of the main sprite that fell outside the picture (must be 0). */
    clipped: number;
    /** Width or height of the main sprite, whichever is bigger, outline included (0 when not hand-drawn). */
    mainSize: number;
    /** The fuller scene version of its subject. */
    scene: boolean;
    /** Drawn from a hand-drawn subject (SubjectArt.ts). */
    hand: boolean;
}

const ORDER: Array<[string, boolean]> = PLAIN_ORDER.map(k => [k, false] as [string, boolean]).concat(SCENE_ORDER.map(k => [k, true] as [string, boolean]));

/** Keeps the characters a picture uses, each with its colour: the subject's own first, then the shared ones. */
function usedColours(art: string[], own: { [ch: string]: string }, shared: { [ch: string]: string }): { [ch: string]: string } {
    const used: { [ch: string]: string } = {};
    for (const row of art) for (const ch of row) if (!used[ch]) used[ch] = own[ch] || shared[ch] || '#ff00ff';
    return used;
}

/** Draws level i (0-based); jars ≈ one per 6 dots. The same i always gives the same picture. */
export function buildLevel(i: number): { def: LevelDef; stats: LevelStats } {
    if (i < HAND_DRAWN.length) return { def: HAND_DRAWN[i], stats: { clipped: 0, mainSize: 0, scene: false, hand: false } };
    const [key, scene] = ORDER[i - HAND_DRAWN.length];
    const N = TIER_SIZE[Math.floor(i / 10)], seed = 1000 + i * 37, p = new Pix(N);
    const jars = Math.min(52, Math.max(20, Math.round((N * N) / 6)));
    const art = ART[key];
    if (art) {
        const main = buildSprite(art.sprite);
        const clipped = scene ? art.scene(p, main, seed) : art.plain ? art.plain(p, main, seed) : plainPicture(p, art.ground, main, seed);
        const rows = p.rows();
        return {
            def: { name: scene ? art.vi2 : art.vi, en: scene ? art.en2 : art.en, jars, pal: usedColours(rows, art.pal, NIGHT), art: rows },
            stats: { clipped, mainSize: Math.max(main.w, main.h), scene, hand: true },
        };
    }
    const sub = SUBJECTS[key];
    const own = sub.draw(p, Math.floor(i / 10) / 9, scene, seed);
    const rows = p.rows();
    return {
        def: { name: scene ? sub.vi2 : sub.vi, en: scene ? sub.en2 : sub.en, jars, pal: usedColours(rows, own, SHARED), art: rows },
        stats: { clipped: 0, mainSize: 0, scene, hand: false },
    };
}

/** All levels; pictures are drawn the first time they are needed. */
export const LEVELS: LevelDef[] = [];
for (let i = 0; i < LEVEL_COUNT; i++) {
    if (i < HAND_DRAWN.length) { LEVELS.push(HAND_DRAWN[i]); continue; }
    let def: LevelDef | null = null;
    const get = () => def || (def = buildLevel(i).def);
    LEVELS.push({
        get name() { return get().name; }, get en() { return get().en; }, get jars() { return get().jars; },
        get pal() { return get().pal; }, get art() { return get().art; },
    });
}
