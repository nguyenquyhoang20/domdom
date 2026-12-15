// Every fixed number of "Đom Đóm" in one place: screen, rules, prices, sizes and interface colours.
// Level difficulty (noise, pads, King charge…) is per level and lives in data/Difficulty.ts.

// ------------------------------------------------------------------ screen
/** Design resolution (portrait). Tall phones show more height (up to ~1560), never more width. */
export const DESIGN_W = 720;
export const DESIGN_H = 1280;

// ------------------------------------------------------------------ rules
/** Most pads ever shown: the free ones plus one that can be bought with coins. */
export const MAX_PADS = 8;
/** Picture rows that are "awake" at once: normal fireflies only light dots in these rows. */
export const WINDOW_ROWS = 3;
/** Seconds between two fireflies leaving the same jar (one game tick). */
export const TICK = 0.085;
/** Seconds a firefly flies from its pad to its dot. */
export const FLIGHT_TIME = 0.42;
/** Jars of one colour on the pads that fuse into a King firefly (Đom Đóm Chúa). */
export const KING_SIZE = 3;
/** Seconds the pads must stay full with nothing to light before the level is lost. */
export const STUCK_TIME = 0.5;

// ------------------------------------------------------------------ economy
export const PRICE_HINT = 10;
export const PRICE_PAD = 30;
// Coin helpers (Túi trợ giúp)
export const PRICE_REVEAL = 20;
export const PRICE_VINES = 25;
export const PRICE_SHUFFLE = 30;
export const PRICE_RETURN = 30;
export const PRICE_KING = 50;
/** Extra coins for clearing a hard level ("Màn khó") the first time. */
export const HARD_BONUS = 20;

// ------------------------------------------------------------------ sizes (design pixels)
export const PAD_SIZE = 80;
export const PAD_GAP = 4;
/** Gap between two jars in the cabinet. */
export const CELL_GAP = 2;
/** Shelf board under each row of jars. */
export const PLANK = 10;
/** Cabinet border around the jars. */
export const CAB_SIDE = 24;
export const CAB_TOP = 30;
export const CAB_BOTTOM = 26;
/** The picture frame grows into whatever height the jars do not need, within these bounds. */
export const FRAME_MIN = 400;
export const FRAME_MAX = 500;
/** Frame size minus the square the picture's dots use. */
export const FRAME_BORDER = 76;

// ------------------------------------------------------------------ HUD (design/ux/hud.md, "Tùy chỉnh cho người chơi")
export const HUD = {
    /** Dimmed buttons: brightness and colour saturation kept (text is never dimmed). */
    dimBrightness: 0.7,
    dimSaturation: 0.6,
    /** Seconds without a touch, with no firefly in the air, before the hint button lights up. */
    idleTime: 8,
    /** Free pads left that count as "pads almost full". */
    almostFullFree: 1,
    /** Most buttons pulsing at once (priority: King meter, +1 pad, hint). */
    maxPulses: 2,
    /** Seconds a game tip may wait for its turn (popup time not counted) before it is dropped. */
    tipMaxWait: 5,
    /** Seconds per blink of the orange border on the last free pad. */
    warnBlink: 1,
    /** Smallest HUD text, and toast text. */
    minFont: 24,
    toastFont: 28,
    /** Most floating texts on screen; a new one replaces the oldest. */
    maxFloatTexts: 2,
};

// ------------------------------------------------------------------ colours
/** Interface colours (the picture's colours come from each level's palette). */
export const COLOR = {
    night: '#070a22',
    text: '#ffffff',
    textSoft: '#c9d1ff',
    gold: '#ffe9a3',
    firefly: '#ffd23f',
    accent: '#ff9f43',         // primary buttons, current level
    button: '#4a5cc0',         // secondary buttons in popups
    hudButton: '#3d4fa3',      // buttons on the play screen
    hardText: '#ff9a9a',
    priceShort: '#ff8a8a',     // price the player cannot pay
    warn: '#ff9f43',           // last free pad
    success: '#3fae6a',
    alert: '#ff3b3b',          // notification dot
    overlay: '#02030e',
    titleOutline: '#3a2200',
};
