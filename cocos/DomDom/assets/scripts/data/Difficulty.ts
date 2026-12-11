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
// Shape: a slow ramp, a "Màn khó" spike every 5th level (Màn 5, 10, 15…), then an easier breather level.
//
// The TUNED table was found by bots (tools/balance-bot.js): for every level they searched the noise
// (then fewer pads, then smaller jars when noise alone was not enough) that makes an average player
// (15% careless taps) win about:  Màn 1-3: 100%,  normal levels 97% falling to 85% by Màn 31,
// breather levels 96%,  hard levels 80% falling to 65%.
// Pictures differ a lot ("Đèn lồng" is small and easy, "Nhà trong đêm" is hard), which is why this is a
// table and not a formula. Re-run the bots after adding or changing pictures in Levels.ts.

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

/**
 * [noise, free pads, jar-count multiplier] for Màn 1..40. Later levels repeat Màn 21..40.
 * Màn 5 ("Đèn lồng", a small 14-row picture): noise is already saturated, so it takes 4 pads; with 5 pads it
 * was won 96% of the time. 4 pads (2026-12-11): average 77%, expert 94%, new player 55%.
 */
const TUNED: Array<[number, number, number]> = [
    [2, 7, 1], [2, 7, 1], [2, 7, 1], [9, 7, 1], [28, 4, 1.4],            // Màn 1-5
    [15, 7, 1], [11, 7, 1], [10, 7, 1], [27, 7, 1], [12, 5, 1.4],        // Màn 6-10
    [11, 7, 1], [8, 7, 1], [25, 7, 1], [17, 7, 1], [13, 6, 1],           // Màn 11-15
    [7, 7, 1], [27, 7, 1], [13, 7, 1], [13, 7, 1], [12, 6, 1],           // Màn 16-20
    [30, 7, 1], [14, 7, 1], [13, 7, 1], [10, 7, 1], [30, 5, 1.4],        // Màn 21-25
    [10, 7, 1], [13, 7, 1], [10, 7, 1], [29, 6, 1.4], [16, 5, 1],        // Màn 26-30
    [10, 7, 1], [11, 7, 1], [26, 6, 1.4], [13, 7, 1], [12, 6, 1],        // Màn 31-35
    [9, 7, 1], [26, 6, 1.4], [16, 7, 1], [12, 7, 1], [11, 6, 1],         // Màn 36-40
];

/**
 * The tutorial: no noise (the board is always the same, in the order the picture needs it), no covered or vine
 * jars, plenty of pads, and a King meter that never fills by itself — the tutorial fills it when it explains the King.
 */
export function tutorialDifficulty(artJars: number): Difficulty {
    return { jars: artJars, noise: 0, pads: 5, hidden: 0, vines: 0, kingCharge: 999, kingStart: 0, hard: false };
}

export function difficultyFor(level: number, artJars: number): Difficulty {
    // the table period (20) is a multiple of both the picture cycle (4) and the hard-level cycle (5)
    const j = level < TUNED.length ? level : 20 + (level % 20);
    const [noise, pads, jarMul] = TUNED[j];
    const p = Math.min(j, 30);
    const hard = isHard(level);
    return {
        jars: Math.min(56, Math.round(Math.round(artJars * (1 + p * 0.01)) * jarMul)),
        noise,
        pads,
        hidden: j < 2 ? 0 : Math.min(0.35, 0.1 + p * 0.008),
        vines: j < 2 ? 0 : Math.min(8, 1 + Math.floor(p / 4)),
        kingCharge: Math.round(40 + p * 2 + (hard ? 20 : 0)),
        kingStart: j < 3 ? 1 : 0.5,
        hard,
    };
}
