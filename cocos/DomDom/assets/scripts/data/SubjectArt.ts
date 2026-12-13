// The 48 hand-drawn picture subjects. Each one is a sprite (see Sprite.ts) plus its own colours, the ground of its
// plain picture, and a function that draws its scene picture (the second, fuller time the subject comes up).
// The subjects live in sprites/SpritesA..D.ts, 12 per file, in the order the plain levels use them.

import { Pix } from './PixelArt';
import type { Ground } from './Scene';
import type { Pal, SpriteDef, SpriteImg } from './Sprite';
import { ART_A } from './sprites/SpritesA';
import { ART_B } from './sprites/SpritesB';
import { ART_C } from './sprites/SpritesC';
import { ART_D } from './sprites/SpritesD';

export interface SubjectArt {
    /** Names of the plain picture, Vietnamese and English. */
    vi: string;
    en: string;
    /** Names of the scene picture. */
    vi2: string;
    en2: string;
    /** The subject's own colours; shared ones come from NIGHT (Scene.ts). */
    pal: Pal;
    sprite: SpriteDef;
    /** Ground of the plain picture. */
    ground: Ground;
    /** Draws the whole scene picture on p (main = the built sprite); returns how many sprite cells fell outside. */
    scene(p: Pix, main: SpriteImg, seed: number): number;
    /** Draws the plain picture itself, for subjects that do not stand on the ground under a sky (fish in water…). */
    plain?(p: Pix, main: SpriteImg, seed: number): number;
}

export const ART: { [key: string]: SubjectArt } = {};
for (const group of [ART_A, ART_B, ART_C, ART_D]) for (const key in group) ART[key] = group[key];
