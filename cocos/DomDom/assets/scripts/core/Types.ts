// Data shapes shared by the game rules (core/GameModel) and the views.

/** One dot of the picture. */
export interface Px {
    x: number;
    y: number;
    /** Palette key: one character of the level art. */
    c: string;
    /** A firefly has been sent to it, so it counts as lit for the rules (it shows lit once the firefly lands). */
    f: boolean;
    /** Order in which the picture lights up: bottom row first, left to right. */
    o: number;
}

/** A jar in the cabinet. */
export interface Jar {
    c: string;
    /** Fireflies inside. */
    n: number;
    /** Covered with a cloth ("?") until it can be reached. */
    hidden: boolean;
    /** Vine-wrapped: jars still to pick before this one is free (0 = free). */
    lock: number;
}

/** A jar standing on a release pad. */
export interface PadJar {
    c: string;
    n: number;
}

/** play → done (every dot has a firefly, waiting for the last ones to land) → win; or play → lose. */
export type GameState = 'play' | 'done' | 'win' | 'lose';
