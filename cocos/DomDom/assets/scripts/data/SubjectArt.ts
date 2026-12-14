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

/** Order of the plain pictures (roughly simple to complex): Màn 5–52. */
export const PLAIN_ORDER = [
    'star', 'heart', 'mushroom', 'kite', 'apple', 'candle', 'goldfish', 'lotus', 'pine', 'ladybug',
    'rabbit', 'mooncake', 'lantern', 'bell', 'firefly', 'frog', 'sailboat', 'mountains', 'butterfly', 'snowman',
    'umbrella', 'owl', 'penguin', 'whale', 'balloon', 'rocket', 'panda', 'jellyfish', 'campfire', 'turtle',
    'saturn', 'clouds', 'fox', 'gem', 'snail', 'bloom', 'blossom', 'windmill', 'lighthouse', 'bicycle',
    'koi', 'octopus', 'rainbow', 'cat', 'city', 'tree', 'pagoda', 'castle',
];

/** Order of the scene pictures: Màn 53–100. */
export const SCENE_ORDER = [
    'star', 'heart', 'kite', 'apple', 'mushroom', 'candle', 'ladybug', 'lotus', 'goldfish', 'pine',
    'mooncake', 'bell', 'rabbit', 'frog', 'lantern', 'firefly', 'butterfly', 'umbrella', 'snowman', 'sailboat',
    'mountains', 'penguin', 'owl', 'balloon', 'whale', 'rocket', 'panda', 'campfire', 'jellyfish', 'turtle',
    'clouds', 'saturn', 'gem', 'fox', 'snail', 'bloom', 'windmill', 'blossom', 'bicycle', 'lighthouse',
    'octopus', 'koi', 'rainbow', 'cat', 'tree', 'city', 'pagoda', 'castle',
];
