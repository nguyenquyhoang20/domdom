import { sys } from 'cc';
import { LEVEL_COUNT } from '../data/Levels';
import { Lang, deviceLang, setLang } from './I18n';
import { GfxChoice, parseGfxChoice } from '../core/Display';
import { Progress, normalizeProgress } from '../core/Quests';

// Coins, stars, unlocked level, the daily-reward streak and the player's settings, stored on the device.

export const DAILY = [20, 30, 40, 50, 60, 80, 150];
const KEY = 'domdom.save.v1';

export interface Settings {
    sound: boolean;
    music: boolean;
    vibrate: boolean;                           // Cài đặt → Rung (only shown on phones that can)
    lang: Lang;
    gfx: GfxChoice;                             // Cài đặt → Đồ hoạ: 'auto' follows the device
}

export interface SaveData {
    coins: number;
    stars: { [level: string]: number };
    unlocked: number;
    daily: { last: string | null; streak: number };
    seen: { [tip: string]: boolean };          // one-off tips already shown, and 'tutorial' once it was finished or skipped
    settings: Settings;
    progress: Progress;                        // daily quests, badge counters and badge tiers claimed (services/Progress.ts)
    forest: { owned: string[]; seen: number[] };   // title-screen forest: decorations bought, level lights already shown
}

export interface DailyStatus { canClaim: boolean; day: number; streak: number; }

const pad = (n: number) => (n < 10 ? '0' : '') + n;
/** The device's date, e.g. '2026-12-17': the daily gift and the daily quests change at local midnight. */
export function today(): string {
    const d = new Date();
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
function dayDiff(a: string, b: string): number {
    const ta = new Date(a + 'T00:00:00').getTime();
    const tb = new Date(b + 'T00:00:00').getTime();
    return Math.round((tb - ta) / 864e5);
}

export class Save {
    d: SaveData;
    private subs: Array<(coins: number) => void> = [];

    constructor() {
        let loaded: Partial<SaveData> | null = null;
        try {
            const raw = sys.localStorage.getItem(KEY);
            if (raw) loaded = JSON.parse(raw);
        } catch (e) { loaded = null; }
        this.d = {
            coins: 100, stars: {}, unlocked: 0, daily: { last: null, streak: 0 }, seen: {},
            ...(loaded || {}),
        } as SaveData;
        if (!this.d.seen) this.d.seen = {};
        const set: Partial<Settings> = this.d.settings || {};
        this.d.settings = {
            sound: set.sound !== false, music: set.music !== false, vibrate: set.vibrate !== false,
            // players from before the language setting keep Vietnamese; new players get the device's language
            lang: set.lang === 'vi' || set.lang === 'en' ? set.lang : loaded ? 'vi' : deviceLang(),
            gfx: parseGfxChoice(set.gfx),
        };
        setLang(this.d.settings.lang);
        this.d.progress = normalizeProgress(this.d.progress, this.d.daily && this.d.daily.streak);
        const fo: any = this.d.forest || {};
        this.d.forest = {
            owned: Array.isArray(fo.owned) ? fo.owned.filter((x: unknown) => typeof x === 'string') : [],
            seen: Array.isArray(fo.seen) ? fo.seen.filter((x: unknown) => typeof x === 'number') : [],
        };
        this.d.unlocked = Math.min(this.d.unlocked, LEVEL_COUNT - 1);
        // players from before the tutorial existed have already learnt the game
        if (loaded && (this.d.unlocked > 0 || this.totalStars() > 0)) this.d.seen.tutorial = true;
        this.persist();
    }

    hasSeen(tip: string): boolean { return !!this.d.seen[tip]; }

    setSetting(key: 'sound' | 'music' | 'vibrate', on: boolean) { this.d.settings[key] = on; this.persist(); }

    /** Switches the game's language and remembers it. */
    chooseLang(l: Lang) { this.d.settings.lang = l; this.persist(); setLang(l); }

    /** Remembers the graphics choice (view/Gfx.ts applyChoice draws with it). */
    chooseGfx(c: GfxChoice) { this.d.settings.gfx = c; this.persist(); }

    /** True only the first time it is called for this tip. */
    firstTime(tip: string): boolean {
        if (this.d.seen[tip]) return false;
        this.d.seen[tip] = true;
        this.persist();
        return true;
    }

    persist() {
        try { sys.localStorage.setItem(KEY, JSON.stringify(this.d)); } catch (e) { /* storage full / unavailable */ }
    }

    get coins() { return this.d.coins; }

    onCoins(f: (coins: number) => void): () => void {
        this.subs.push(f); f(this.d.coins);
        return () => { this.subs = this.subs.filter(s => s !== f); };
    }
    private emit() { this.subs.forEach(f => f(this.d.coins)); }

    add(n: number) { this.d.coins += n; this.persist(); this.emit(); }

    trySpend(n: number): boolean {
        if (this.d.coins < n) return false;
        this.d.coins -= n; this.persist(); this.emit();
        return true;
    }

    starsOf(level: number): number { return this.d.stars[level] || 0; }
    totalStars(): number {
        let t = 0;
        for (const k in this.d.stars) t += this.d.stars[k];
        return t;
    }

    /** Record a win. First clear gives a bonus (plus `firstBonus`, e.g. for hard levels); replays only pay for newly earned stars. */
    result(level: number, stars: number, firstBonus = 0): { earned: number } {
        const prev = this.starsOf(level);
        let earned = prev === 0 ? 20 + firstBonus : 5;
        if (stars > prev) { earned += (stars - prev) * 10; this.d.stars[level] = stars; }
        this.d.unlocked = Math.min(LEVEL_COUNT - 1, Math.max(this.d.unlocked, level + 1));
        this.d.coins += earned;
        this.persist(); this.emit();
        return { earned };
    }

    dailyStatus(): DailyStatus {
        const t = today(), d = this.d.daily;
        if (d.last === t) return { canClaim: false, day: ((d.streak - 1) % 7) + 1, streak: d.streak };
        const next = d.last && dayDiff(d.last, t) === 1 ? d.streak + 1 : 1;
        return { canClaim: true, day: ((next - 1) % 7) + 1, streak: next };
    }

    claimDaily(): number {
        const s = this.dailyStatus();
        if (!s.canClaim) return 0;
        const reward = DAILY[s.day - 1];
        this.d.daily = { last: today(), streak: s.streak };
        this.d.progress.counters.streak = Math.max(this.d.progress.counters.streak, s.streak);
        this.d.coins += reward;
        this.persist(); this.emit();
        return reward;
    }
}

let instance: Save | null = null;
export function getSave(): Save {
    if (!instance) instance = new Save();
    return instance;
}
