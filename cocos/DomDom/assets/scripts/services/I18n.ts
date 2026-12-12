import { sys } from 'cc';

// Language of the game's text: Vietnamese or English. Every string on screen is written in both languages where
// it is used, L('Chơi lại', 'Replay'), so a text and its translation stay side by side.
// The player picks the language in Cài đặt / Settings (saved with the other settings, services/Save.ts);
// a new player gets Vietnamese when the device is set to Vietnamese, English otherwise.

export type Lang = 'vi' | 'en';

let current: Lang = 'vi';
const subs: Array<() => void> = [];

export function getLang(): Lang { return current; }

/** Switches the language and tells the screens that keep text on display (HUD, title screen) to redraw it. */
export function setLang(l: Lang) {
    if (l === current) return;
    current = l;
    subs.forEach(f => f());
}

/** f runs after every language switch. */
export function onLangChange(f: () => void) { subs.push(f); }

/** The text in the current language. */
export function L(vi: string, en: string): string { return current === 'en' ? en : vi; }

/** The device's language: Vietnamese for vi / vi-VN, English for everything else. */
export function deviceLang(): Lang {
    let code = '';
    try { code = String(sys.languageCode || ''); } catch (e) { code = ''; }
    if (!code && typeof navigator !== 'undefined') code = navigator.language || '';
    return code.toLowerCase().indexOf('vi') === 0 ? 'vi' : 'en';
}
