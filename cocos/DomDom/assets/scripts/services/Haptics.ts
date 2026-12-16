import { sys } from 'cc';
import { HAPTIC, HapticKind, canVibrate } from '../core/Haptics';
import { getSave } from './Save';

/** Cài đặt shows the "Rung" switch only where a buzz can be felt (Android phones and the app; not iPhones, not computers). */
export function vibrationAvailable(): boolean {
    return canVibrate(sys.isMobile, typeof navigator !== 'undefined' ? navigator : undefined);
}

/** A light buzz for a moment of play, when the phone can and the player left "Rung" on. */
export function haptic(kind: HapticKind) {
    if (!getSave().d.settings.vibrate || !vibrationAvailable()) return;
    try { navigator.vibrate(HAPTIC[kind]); } catch (e) { /* not allowed here: play on without it */ }
}
