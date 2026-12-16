// Light vibration on phones (Cài đặt → Rung). Pure data (no 'cc'), checked by tools/picture-test.js.

export type HapticKind = 'pick' | 'row' | 'king' | 'win' | 'lose';

/** navigator.vibrate patterns in ms: one buzz, or buzz-pause-buzz… */
export const HAPTIC: { [k in HapticKind]: number | number[] } = {
    pick: 15,                       // a jar tapped onto a pad (shorter is not felt on cheap vibration motors)
    row: 25,                        // a row of the picture fully lit
    king: 45,                       // the Firefly King summoned
    win: [30, 70, 30, 70, 60],      // a little clap
    lose: 80,
};

/** Only phones that can vibrate (desktop Chrome has navigator.vibrate but nothing to shake; iPhones have no vibrate). */
export function canVibrate(mobile: boolean, nav: { vibrate?: unknown } | undefined): boolean {
    return mobile && !!nav && typeof nav.vibrate === 'function';
}
