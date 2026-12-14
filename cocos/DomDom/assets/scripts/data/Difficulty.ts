// Difficulty curve for "Đom Đóm". Level numbers here are 0-based (level 0 = "Màn 1").
//
// What makes a level hard is jars you need being buried under jars you don't, so the pads fill up:
//  - noise : how far (in picture rows) a jar may sit away from the moment it is needed.
//            Low noise = the board is almost in the order you need it. This is the main knob.
//  - pads  : free pads (one more can always be bought with coins).
//  - jars  : how many jars the picture is cut into. More jars = smaller jars = more taps and more pad traffic.
//  - kingCharge : pixels the player must light (with normal fireflies) to charge the next Đom Đóm Chúa.
//            An always-available King made the game impossible to lose, so the King now has to be earned.
//  - kingStart  : how full the King meter is when the level starts (0..1).
//  - hidden/vines : covered "?" jars and vine-locked jars, mostly flavour and a little pressure.
//
// 100 levels in tiers of 10. Every tier makes losing 1.5 times as likely for an average player (15% careless
// taps): 1.2% in Màn 1-10, 1.8%, 2.6%, 4%, 6% … up to 45% in Màn 91-100. The pictures also grow every tier
// (Levels.ts), so the later levels are longer and busier as well as harder to win.
// Every 5th level (Màn 5, 10, 15…) is a "Màn khó" 15 points harder; the level after it is a breather.
//
// The TUNED table was found by bots (tools/level-bot.js): for every level they searched the noise (then fewer
// pads, then smaller jars; or bigger jars for pictures too hard even with the board in order) that makes the
// average player win targetWinRate(level) of the time. Re-run the bots after changing pictures in Levels.ts.

import { LevelDef } from './Levels';

export interface Difficulty {
    jars: number;
    noise: number;
    pads: number;
    hidden: number;
    vines: number;
    kingCharge: number;
    kingStart: number;
    hard: boolean;
}

/** Màn 5, 10, 15, … are hard levels. */
export function isHard(level: number): boolean {
    return level % 5 === 4;
}

/** How often (in %) an average player should win level i: the chance to lose grows 1.5 times every 10 levels. */
export function targetWinRate(level: number): number {
    if (level < 3) return 100;
    const loss = (45 / Math.pow(1.5, 9)) * Math.pow(1.5, Math.floor(level / 10));
    if (isHard(level)) return Math.round(Math.max(40, 100 - loss - 15));
    if (level % 5 === 0) return Math.round(100 - loss * 0.6);
    return Math.round(100 - loss);
}

/** Jars a level's picture is cut into: the picture's own count, a little more on later levels, times jarMul. */
export function jarCount(level: number, artJars: number, jarMul: number): number {
    return Math.min(56, Math.round(Math.round(artJars * (1 + Math.min(level, 30) * 0.01)) * jarMul));
}

/** [noise, free pads, jar-count multiplier] for Màn 1..100, found by tools/level-bot.js. */
const TUNED: Array<[number, number, number]> = [
    [2, 7, 1], [2, 7, 1], [2, 7, 1], [7, 7, 1], [16, 7, 1], [6, 7, 1], [6, 7, 1], [6, 7, 1], [9, 7, 0.75], [16, 7, 1],
    [7, 7, 1], [7, 7, 1], [9, 7, 1], [9, 7, 1], [15, 7, 1], [9, 7, 1], [7, 7, 1], [6, 7, 1], [9, 7, 1], [13, 7, 1],
    [8, 7, 1], [9, 7, 1], [6, 7, 1], [7, 7, 1], [12, 7, 1], [6, 7, 1], [9, 7, 1], [8, 7, 1], [9, 7, 1], [13, 7, 1],
    [9, 7, 1], [10, 7, 1], [6, 7, 1], [6, 7, 1], [14, 7, 1], [9, 7, 1], [9, 7, 1], [9, 7, 0.75], [6, 7, 1], [15, 7, 1],
    [3, 7, 0.75], [6, 7, 1], [9, 7, 1], [10, 7, 1], [14, 7, 1], [6, 7, 1], [3, 7, 1], [5, 7, 1], [2, 7, 0.6], [13, 7, 1],
    [7, 7, 1], [7, 7, 1], [11, 7, 1], [9, 7, 1], [9, 7, 1], [3, 7, 1], [11, 7, 1], [11, 7, 1], [11, 7, 1], [12, 7, 1],
    [3, 7, 0.6], [7, 7, 0.75], [11, 7, 1], [3, 7, 1], [11, 7, 1], [6, 7, 1], [11, 7, 1], [7, 7, 1], [8, 7, 1], [9, 7, 1],
    [7, 7, 0.75], [6, 7, 0.75], [2, 7, 1], [7, 7, 1], [12, 7, 1], [4, 7, 0.75], [6, 7, 1], [6, 7, 1], [4, 7, 1], [9, 7, 1],
    [4, 7, 0.6], [9, 7, 1], [6, 7, 1], [8, 7, 1], [9, 7, 1], [3, 7, 1], [4, 7, 1], [8, 7, 1], [6, 7, 1], [6, 7, 0.6],
    [11, 7, 1], [9, 7, 1], [6, 7, 1], [13, 7, 1], [11, 7, 1], [3, 7, 0.75], [13, 7, 1], [2, 7, 1], [12, 7, 1], [9, 7, 1],
];

/**
 * The tutorial: no noise (the board is always the same, in the order the picture needs it), no covered or vine
 * jars, plenty of pads, and a King meter that never fills by itself — the tutorial fills it when it explains the King.
 */
export function tutorialDifficulty(artJars: number): Difficulty {
    return { jars: artJars, noise: 0, pads: 5, hidden: 0, vines: 0, kingCharge: 999, kingStart: 0, hard: false };
}

export function difficultyFor(level: number, lv: LevelDef): Difficulty {
    const [noise, pads, jarMul] = TUNED[Math.min(level, TUNED.length - 1)];
    const hard = isHard(level);
    const dots = lv.art.length * Math.max(...lv.art.map(r => r.length));
    return {
        jars: jarCount(level, lv.jars, jarMul),
        noise,
        pads,
        hidden: level < 2 ? 0 : Math.min(0.4, 0.1 + level * 0.003),
        vines: level < 2 ? 0 : Math.min(10, 1 + Math.floor(level / 6)),
        kingCharge: Math.round(dots * Math.min(0.4, 0.2 + level * 0.002)) + (hard ? 15 : 0),
        kingStart: level < 3 ? 1 : 0.5,
        hard,
    };
}
