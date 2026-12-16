// "Bộ sưu tập": the pictures of the levels already won, 12 to a page. Pure logic (no 'cc'), checked by tools/picture-test.js.

/** Pictures on one page of the collection (3 columns × 4 rows). */
export const GALLERY_PER_PAGE = 12;

export function galleryPageCount(total: number, per = GALLERY_PER_PAGE): number {
    return Math.max(1, Math.ceil(total / per));
}

/** The levels (0-based) shown on a page; empty past the last page. */
export function galleryPageLevels(page: number, total: number, per = GALLERY_PER_PAGE): number[] {
    const out: number[] = [];
    for (let i = page * per; i < Math.min(total, (page + 1) * per); i++) out.push(i);
    return out;
}

/** Levels won at least once (one star or more), among levels 0..total-1. */
export function collectedCount(stars: { [level: string]: number }, total: number): number {
    let n = 0;
    for (let i = 0; i < total; i++) if ((stars[i] || 0) > 0) n++;
    return n;
}

/** The collection opens on the page of the furthest picture won (page 0 when none). */
export function galleryStartPage(stars: { [level: string]: number }, total: number, per = GALLERY_PER_PAGE): number {
    for (let i = total - 1; i >= 0; i--) if ((stars[i] || 0) > 0) return Math.floor(i / per);
    return 0;
}

/** A picture's dots as colours, row by row; short rows repeat their last character, as in the game. */
export function pictureColours(art: string[], pal: { [ch: string]: string }): { w: number; h: number; colours: string[] } {
    const h = art.length, w = Math.max(...art.map(r => r.length));
    const colours: string[] = [];
    for (const row of art) for (let x = 0; x < w; x++) colours.push(pal[row[x] || row[row.length - 1]]);
    return { w, h, colours };
}

/** Night-sky colours are dark: their lit beads get no halo and no shine. */
export function isNightColour(colour: string): boolean {
    const v = (i: number) => parseInt(colour.slice(i, i + 2), 16);
    return v(1) * 0.3 + v(3) * 0.59 + v(5) * 0.11 < 80;
}
