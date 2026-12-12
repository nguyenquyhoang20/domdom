import { EventKeyboard, Input, KeyCode, game, input, sys } from 'cc';
import { getLang } from './I18n';

// Back button and leaving the game, for both ways the game ships:
//  - native Android build: the Back key arrives as KeyCode.MOBILE_BACK; game.end() closes the app.
//  - web build (browser, or the Play Store app made with PWABuilder, which is a browser window): Back walks
//    the browser history. One extra history entry keeps Back inside the game; to leave, the player presses
//    Back twice (the second press finds no extra entry and the browser leaves the page / closes the app).
// Esc does the same as Back, for testing on a computer.

/** The game can close itself (native app). Otherwise use allowLeave(). */
export const canQuit = sys.isNative;

const STATE = { domdom: 1 };
let guarded = false;
let leaveUntil = 0;

function guard() {
    if (guarded) return;
    window.history.pushState(STATE, '');
    guarded = true;
}

/** Calls onBack every time the player presses Back (or Esc). */
export function listenBack(onBack: () => void) {
    input.on(Input.EventType.KEY_DOWN, (e: EventKeyboard) => {
        if (e.keyCode === KeyCode.MOBILE_BACK || e.keyCode === KeyCode.ESCAPE) onBack();
    });
    if (sys.isNative || typeof window === 'undefined' || !window.history || !window.history.pushState) return;
    guard();
    window.addEventListener('popstate', () => {
        guarded = false;
        onBack();
        if (Date.now() >= leaveUntil) guard();       // stay in the game
    });
}

/** Privacy policy page, shipped next to index.html (build-templates/web-mobile/privacy.html). */
export const PRIVACY_PAGE = 'privacy.html';

/** Opens the privacy policy in the browser, in the game's language (#vi / #en picks the page's language). */
export function openPrivacy() {
    const page = PRIVACY_PAGE + '#' + getLang();
    const url = typeof location !== 'undefined' ? new URL(page, location.href).href : page;
    sys.openURL(url);
}

/** Closes the native app. */
export function quit() { if (sys.isNative) game.end(); }

/** Web: the next Back press within `sec` seconds leaves the game. */
export function allowLeave(sec: number) {
    leaveUntil = Date.now() + sec * 1000;
    setTimeout(() => { if (Date.now() >= leaveUntil) guard(); }, sec * 1000 + 50);
}
