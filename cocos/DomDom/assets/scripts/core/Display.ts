// How the game is drawn, as plain logic (no 'cc' here, so tools/picture-test.js can check it):
// the player's graphics choice (Cài đặt → Đồ hoạ) and how a number is laid out with the digit pictures.

/** What the player picked: 'auto' follows the device (view/Gfx.ts autoTier). */
export type GfxChoice = 'auto' | 'high' | 'low';
/** What is actually drawn: 'high' = sharp pictures and winged fireflies, 'low' = normal pictures and glowing dots. */
export type Tier = 'high' | 'low';

/** The saved choice; anything else (old saves, broken values) means 'auto'. */
export function parseGfxChoice(v: unknown): GfxChoice {
    return v === 'high' || v === 'low' || v === 'auto' ? v : 'auto';
}

/** The button in Settings goes round: auto → high → low → auto. */
export function nextGfxChoice(c: GfxChoice): GfxChoice {
    return c === 'auto' ? 'high' : c === 'high' ? 'low' : 'auto';
}

/** The tier drawn for a choice; auto = the device's guess. */
export function resolveTier(c: GfxChoice, auto: Tier): Tier {
    return c === 'auto' ? auto : c;
}

/** One digit of a laid-out number: which digit, the x of its centre, its width. */
/**
 * Whether the next launch will show different pictures from the ones loaded now: wantHd = the chosen tier asks for the
 * sharp ones, loadedHd = they are the ones loaded, hdBlocked = this device was found unable to hold them (then asking
 * for them changes nothing).
 */
export function sharpnessPending(wantHd: boolean, loadedHd: boolean, hdBlocked: boolean): boolean {
    return (wantHd && !hdBlocked) !== loadedHd;
}

export interface DigitPlace { d: string; x: number; w: number; }

/**
 * Places the digits of text side by side, each h tall and aspect(d) * h wide, gap apart, the whole row centred on
 * x = 0. aspect(d) is the width / height of the digit's picture.
 */
export function digitLayout(text: string, h: number, aspect: (d: string) => number, gap = 0): DigitPlace[] {
    const ws = text.split('').map(d => aspect(d) * h);
    const total = ws.reduce((s, w) => s + w, 0) + gap * Math.max(0, ws.length - 1);
    let x = -total / 2;
    return text.split('').map((d, i) => {
        const place = { d, x: x + ws[i] / 2, w: ws[i] };
        x += ws[i] + gap;
        return place;
    });
}
