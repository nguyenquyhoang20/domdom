// Level data for "Đom Đóm" – every picture is pixel art: one character = one dot to light up.
// pal maps each character to a colour. Rows may be any length; short rows repeat their last char.

export interface LevelDef {
    name: string;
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
    name: 'Hướng dẫn', jars: 16,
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

export const LEVELS: LevelDef[] = [
    {
        name: 'Đèn lồng', jars: 24,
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
        name: 'Mèo đêm', jars: 40,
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
        name: 'Trăng khuyết', jars: 44,
        pal: { '.': '#18205a', b: '#26337f', m: '#fff3b0', s: '#ffe066' },
        art: crescentMoon(),
    },
    {
        name: 'Nhà trong đêm', jars: 48,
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
