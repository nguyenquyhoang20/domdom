// Tranh biết hát: 10 cheerful tunes written for this game (C major, bouncy), one per group of 10 levels.
// Notation (read by core/Melody.ts): note + octave / length in beats, one beat = an eighth note (BEAT seconds);
// "-" is a rest; "|" ends the first phrase, which plays when a picture is finished. Each line below is one 4/4 bar
// (8 beats), except Bướm vàng, which is in 6/8 (6 beats a bar). Kept within C4–C6 (checked by the tests).

import { Tune, parseSong, songFor } from '../core/Melody';

export interface Song { vi: string; en: string; notes: string; }

export const SONGS: Song[] = [
    {
        vi: 'Đom đóm nhảy', en: 'Firefly Hop', notes: `
        C5/1 E5/1 G5/1 -/1 E5/1 G5/1 C6/2
        B5/1 A5/1 G5/1 E5/1 F5/1 D5/1 G5/2
        C5/1 E5/1 G5/1 -/1 A5/1 G5/1 E5/1 C5/1
        D5/1 E5/1 D5/1 B4/1 C5/4 |
        E5/1 E5/1 F5/1 G5/1 A5/2 G5/2
        F5/1 F5/1 E5/1 D5/1 E5/2 C5/2
        A4/1 C5/1 E5/1 A5/1 G5/1 E5/1 D5/2
        G4/1 B4/1 D5/1 F5/1 E5/2 C5/2`,
    },
    {
        vi: 'Đèn lồng nhỏ', en: 'Little Lantern', notes: `
        G4/1.5 C5/0.5 E5/1.5 C5/0.5 G5/2 E5/2
        F5/1.5 E5/0.5 D5/1.5 C5/0.5 D5/4
        G4/1.5 C5/0.5 E5/1.5 G5/0.5 A5/2 G5/2
        F5/1.5 D5/0.5 B4/1.5 D5/0.5 C5/4 |
        A5/1.5 G5/0.5 F5/1.5 E5/0.5 F5/2 A5/2
        G5/1.5 F5/0.5 E5/1.5 D5/0.5 E5/2 G5/2
        C6/1.5 B5/0.5 A5/1.5 G5/0.5 F5/2 D5/2
        E5/1 G5/1 D5/1 B4/1 C5/4`,
    },
    {
        vi: 'Bướm vàng', en: 'Yellow Butterfly', notes: `
        E5/2 G5/1 C6/2 G5/1
        A5/2 F5/1 D5/3
        E5/2 G5/1 B5/2 G5/1
        C6/2 B5/1 C6/3 |
        A5/2 C6/1 A5/2 F5/1
        G5/2 E5/1 C5/3
        D5/2 F5/1 A5/2 F5/1
        G5/2 B4/1 C5/3`,
    },
    {
        vi: 'Mưa rơi tí tách', en: 'Pitter Patter', notes: `
        E5/0.5 E5/0.5 G5/1 E5/0.5 E5/0.5 G5/1 C6/1 B5/1 A5/2
        F5/0.5 F5/0.5 A5/1 F5/0.5 F5/0.5 A5/1 G5/1 F5/1 E5/2
        D5/0.5 D5/0.5 F5/1 D5/0.5 D5/0.5 F5/1 E5/1 D5/1 C5/1 E5/1
        D5/1 G4/1 B4/1 D5/1 C5/4 |
        C6/1 -/1 G5/1 -/1 A5/1 G5/1 E5/2
        F5/1 -/1 D5/1 -/1 E5/1 D5/1 C5/2
        A4/0.5 B4/0.5 C5/1 D5/0.5 E5/0.5 F5/1 G5/2 A5/2
        G5/1 E5/1 D5/1 B4/1 C5/4`,
    },
    {
        vi: 'Chú ếch xanh', en: 'Green Frog', notes: `
        C5/1 C6/1 -/1 C5/1 G5/1 -/1 E5/2
        B4/1 B5/1 -/1 B4/1 G5/1 -/1 D5/2
        A4/1 A5/1 -/1 A4/1 F5/1 E5/1 D5/1 C5/1
        G4/1 G5/1 F5/1 D5/1 C5/4 |
        E5/1 F5/1 G5/2 G5/1 A5/1 G5/2
        F5/1 G5/1 A5/2 A5/1 B5/1 C6/2
        C6/1 G5/1 E5/1 G5/1 F5/1 D5/1 B4/2
        C5/1 G4/1 C5/1 E5/1 C5/4`,
    },
    {
        vi: 'Trăng tròn', en: 'Round Moon', notes: `
        G4/1 C5/1 E5/2 G5/1 E5/1 C6/2
        A5/1 G5/1 E5/2 F5/1 E5/1 D5/2
        G4/1 B4/1 D5/2 F5/1 D5/1 B5/2
        A5/1 G5/1 F5/1 D5/1 C5/4 |
        E5/2 G5/2 C6/3 B5/1
        A5/2 F5/2 D5/4
        F5/2 E5/1 F5/1 G5/2 B4/2
        D5/2 B4/2 C5/4`,
    },
    {
        vi: 'Gió đồng', en: 'Field Breeze', notes: `
        E5/3 G5/3 A5/2
        G5/1 E5/1 D5/1 C5/1 D5/2 E5/2
        F5/3 A5/3 C6/2
        B5/1 A5/1 G5/1 F5/1 G5/4 |
        A5/3 G5/3 E5/2
        F5/1 E5/1 D5/1 C5/1 A4/2 C5/2
        D5/3 F5/3 B5/2
        A5/1 G5/1 D5/1 E5/1 C5/4`,
    },
    {
        vi: 'Sóc nâu', en: 'Brown Squirrel', notes: `
        C5/0.5 D5/0.5 E5/0.5 F5/0.5 G5/1 G5/1 A5/0.5 G5/0.5 F5/0.5 E5/0.5 D5/2
        D5/0.5 E5/0.5 F5/0.5 G5/0.5 A5/1 A5/1 B5/0.5 A5/0.5 G5/0.5 F5/0.5 E5/2
        E5/0.5 F5/0.5 G5/0.5 A5/0.5 B5/1 C6/1 G5/1 E5/1 A5/2
        G5/1 F5/1 E5/1 D5/1 C5/4 |
        C6/1 -/1 B5/1 -/1 A5/0.5 B5/0.5 C6/1 G5/2
        A5/1 -/1 G5/1 -/1 F5/0.5 G5/0.5 A5/1 E5/2
        F5/0.5 E5/0.5 D5/0.5 E5/0.5 F5/1 A5/1 G5/0.5 F5/0.5 E5/0.5 F5/0.5 G5/2
        E5/1 C5/1 D5/1 B4/1 C5/4`,
    },
    {
        vi: 'Chợ hoa', en: 'Flower Market', notes: `
        G4/1 A4/1 C5/2 D5/1 E5/1 G5/2
        E5/1 D5/1 E5/1 G5/1 A5/2 G5/2
        C6/1 A5/1 G5/1 E5/1 D5/1 E5/1 G5/2
        A5/1 G5/1 E5/1 D5/1 C5/4 |
        E5/1 G5/1 A5/2 C6/1 A5/1 G5/2
        A5/1 G5/1 E5/1 D5/1 E5/2 G5/2
        D5/1 E5/1 G5/1 A5/1 G5/1 E5/1 D5/2
        C5/1 D5/1 E5/1 D5/1 C5/4`,
    },
    {
        vi: 'Sao đêm', en: 'Night Stars', notes: `
        C6/1 G5/1 E5/1 G5/1 A5/2 F5/2
        B5/1 G5/1 D5/1 G5/1 C6/2 G5/2
        A5/1 F5/1 C5/1 F5/1 G5/1 E5/1 C5/1 E5/1
        F5/1 D5/1 B4/1 D5/1 C5/4 |
        E5/1 F5/1 G5/1 A5/1 G5/2 C6/2
        D5/1 E5/1 F5/1 G5/1 F5/2 B5/2
        C6/1 B5/1 A5/1 G5/1 F5/1 E5/1 D5/1 C5/1
        D5/1 G5/1 B4/1 D5/1 C5/4`,
    },
];

const tunes: Tune[] = [];
/** The tune a level sings (one per group of 10 levels; the tutorial sings the first), read once. */
export function tuneFor(level: number): Tune {
    const k = songFor(level);
    return tunes[k] || (tunes[k] = parseSong(SONGS[k].notes));
}
