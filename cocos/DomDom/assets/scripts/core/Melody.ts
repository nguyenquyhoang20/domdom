// Tranh biết hát: reads the tunes of data/Melodies.ts. Pure (no 'cc'), checked by tools/picture-test.js.
//
// A tune is written as notes separated by spaces: a note name with its octave and its length in beats after "/",
// e.g. "C5/1 D#5/0.5", "-/1" for a rest, and one "|" where the first phrase ends (played when a picture is finished).

export interface Note { f: number; beats: number; }      // f = 0: a rest

/** Seconds per beat when a phrase is played (the rows lit play one note each, as they come). */
export const BEAT = 0.2;

const STEP: { [n: string]: number } = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** "A4" → 440 Hz; "-" → 0. Throws on anything else, so a typo in a tune fails the tests. */
function freq(name: string): number {
    if (name === '-') return 0;
    const m = /^([A-G])(#?)(\d)$/.exec(name);
    if (!m) throw new Error(`Bad note "${name}"`);
    const midi = 12 * (Number(m[3]) + 1) + STEP[m[1]] + (m[2] ? 1 : 0);
    return Math.round(440 * Math.pow(2, (midi - 69) / 12) * 100) / 100;
}

/** A tune read from its text: its notes, and how many of them make the first phrase. */
export interface Tune { notes: Note[]; phrase: number; }

export function parseSong(s: string): Tune {
    const notes: Note[] = [];
    let phrase = -1;
    for (const tok of s.trim().split(/\s+/)) {
        if (tok === '|') { if (phrase < 0) phrase = notes.length; continue; }
        const [name, beats] = tok.split('/');
        const b = Number(beats);
        if (!(b > 0)) throw new Error(`Bad length in "${tok}"`);
        notes.push({ f: freq(name), beats: b });
    }
    return { notes, phrase };
}

/** The tune of a level: one per group of 10 levels; the tutorial (−1) sings the first. */
export function songFor(level: number): number {
    return level < 0 ? 0 : Math.floor(level / 10) % 10;
}

/** The note a lit row plays: the i-th sounding note of the tune (rests skipped), round and round. */
export function rowNote(t: Tune, i: number): number {
    const sounding = t.notes.filter(n => n.f > 0);
    return sounding[i % sounding.length].f;
}

/** The first phrase, to schedule when a picture is finished: start and length in seconds; rests leave gaps. */
export function phraseNotes(t: Tune): Array<{ f: number; at: number; dur: number }> {
    const out: Array<{ f: number; at: number; dur: number }> = [];
    let at = 0;
    for (const n of t.notes.slice(0, t.phrase)) {
        const dur = n.beats * BEAT;
        if (n.f > 0) out.push({ f: n.f, at, dur });
        at += dur;
    }
    return out;
}
