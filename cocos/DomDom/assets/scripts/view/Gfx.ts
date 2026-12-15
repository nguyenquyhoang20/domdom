import { sys } from 'cc';
import { GfxChoice, Tier, resolveTier } from '../core/Display';

// How much the device draws. 'high': the sharp pictures (atlas_hd, bg_hd) and fireflies that fly with beating wings
// and a tail of light. 'low': the normal pictures and glowing dots, for small or old phones.

export type GfxTier = Tier;

export const gfx = { tier: 'high' as GfxTier, fancy: true, hd: true };

/** A guess from the device: few cores or little memory means 'low'. */
export function autoTier(): GfxTier {
    const nav: any = typeof navigator !== 'undefined' ? navigator : null;
    const cores = (nav && nav.hardwareConcurrency) || 4;
    const mem = (nav && nav.deviceMemory) || 4;               // GB, Chrome only
    if (cores <= 2 || mem <= 2) return 'low';
    if (sys.isMobile && cores <= 4 && mem <= 3) return 'low';
    return 'high';
}

/** Draws with the player's choice (Cài đặt → Đồ hoạ). The sharp pictures only change when the art is loaded again. */
export function applyChoice(c: GfxChoice) { setTier(resolveTier(c, autoTier())); }

export function setTier(t: GfxTier) {
    gfx.tier = t;
    gfx.fancy = t === 'high';
    gfx.hd = t === 'high';
}
