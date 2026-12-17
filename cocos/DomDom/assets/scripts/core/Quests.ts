// Nhiệm vụ ngày và huy hiệu: pure rules (no 'cc'), checked by tools/picture-test.js. services/Progress.ts keeps the
// state in the save and pays the coins; the view only shows it.

export type QuestId = 'win' | 'rows' | 'dots' | 'king' | 'clean' | 'combo' | 'replay' | 'hard';
export type BadgeId = 'wins' | 'stars' | 'clean' | 'hard' | 'king' | 'rows' | 'quests' | 'streak';

/** The quest pool: 3 of these each day. "replay" needs a level already won, "hard" needs Level 5 unlocked. */
export const QUESTS: Array<{ id: QuestId; target: number; coins: number }> = [
    { id: 'win', target: 2, coins: 20 },
    { id: 'rows', target: 40, coins: 15 },
    { id: 'dots', target: 300, coins: 15 },
    { id: 'king', target: 2, coins: 20 },
    { id: 'clean', target: 1, coins: 25 },
    { id: 'combo', target: 1, coins: 20 },
    { id: 'replay', target: 1, coins: 15 },
    { id: 'hard', target: 1, coins: 30 },
];
/** The day's chest, opened once all 3 quests are claimed. */
export const QUEST_BONUS = 50;

/** 3 tiers each: bronze, silver, gold. */
export const BADGES: Array<{ id: BadgeId; tiers: [number, number, number] }> = [
    { id: 'wins', tiers: [10, 50, 100] },
    { id: 'stars', tiers: [30, 150, 300] },
    { id: 'clean', tiers: [10, 40, 100] },
    { id: 'hard', tiers: [3, 10, 20] },
    { id: 'king', tiers: [10, 50, 200] },
    { id: 'rows', tiers: [100, 1000, 5000] },
    { id: 'quests', tiers: [3, 15, 50] },
    { id: 'streak', tiers: [3, 7, 30] },
];
export const BADGE_COINS = [30, 80, 200];

export interface QuestSlot { id: QuestId; n: number; claimed: boolean; }
export interface QuestState { day: string; list: QuestSlot[]; chest: boolean; }
/** Badge counters that the saved stars cannot give: King calls, rows lit, days the chest was claimed, best streak. */
export interface Counters { king: number; rows: number; quests: number; streak: number; }
/** Saved under SaveData.progress. badges: tiers already claimed (0–3) per badge id. */
export interface Progress { quests: QuestState | null; counters: Counters; badges: { [id: string]: number }; }
export interface Eligibility { wonAny: boolean; reachedHard: boolean; }

export type GameEvent =
    | { kind: 'win'; stars: number; prevStars: number; hard: boolean }
    | { kind: 'row' }
    | { kind: 'dots'; n: number }
    | { kind: 'king' }
    | { kind: 'praise'; level: number };       // level: index in Juice's praise words; 2 = "Xuất sắc!"

const quest = (id: QuestId) => QUESTS.find(q => q.id === id)!;
const badge = (id: BadgeId) => BADGES.find(b => b.id === id)!;

/**
 * The day's 3 quests: all 8 shuffled by the day's date alone (the same order for everyone), then the first 3 the
 * player can do (a new player gets the same set, with the quests they can't do yet replaced by the next ones).
 */
export function dailyQuests(day: string, el: Eligibility): QuestId[] {
    const order = QUESTS.map(q => q.id);
    let h = 2166136261;                                     // FNV-1a of the date, then a small LCG to shuffle
    for (let i = 0; i < day.length; i++) h = Math.imul(h ^ day.charCodeAt(i), 16777619) >>> 0;
    for (let i = order.length - 1; i > 0; i--) {
        h = (Math.imul(h, 1664525) + 1013904223) >>> 0;
        const j = Math.floor(h / 4294967296 * (i + 1));    // the high bits: the LCG's low bits repeat too soon
        [order[i], order[j]] = [order[j], order[i]];
    }
    return order.filter(id => (id !== 'replay' || el.wonAny) && (id !== 'hard' || el.reachedHard)).slice(0, 3);
}

/** Today's quests: the same state while it is the same day; a fresh list after midnight (yesterday's unclaimed are lost). */
export function ensureDay(s: QuestState | null, day: string, el: Eligibility): QuestState {
    if (s && s.day === day) return s;
    return { day, list: dailyQuests(day, el).map(id => ({ id, n: 0, claimed: false })), chest: false };
}

/** Adds an event's progress (stopping at each target); returns the quests it just finished. */
export function applyEvent(s: QuestState, e: GameEvent): QuestId[] {
    const done: QuestId[] = [];
    const bump = (id: QuestId, by: number) => {
        const slot = s.list.find(q => q.id === id);
        if (!slot || by <= 0) return;
        const target = quest(id).target;
        if (slot.n >= target) return;
        slot.n = Math.min(target, slot.n + by);
        if (slot.n >= target) done.push(id);
    };
    switch (e.kind) {
        case 'win':
            bump('win', 1);
            if (e.stars === 3) bump('clean', 1);
            if (e.prevStars > 0) bump('replay', 1);
            if (e.hard) bump('hard', 1);
            break;
        case 'row': bump('rows', 1); break;
        case 'dots': bump('dots', e.n); break;
        case 'king': bump('king', 1); break;
        case 'praise': if (e.level >= 2) bump('combo', 1); break;
    }
    return done;
}

export function countEvent(c: Counters, e: GameEvent) {
    if (e.kind === 'king') c.king++;
    else if (e.kind === 'row') c.rows++;
}

/** Coins for quest i if it is finished and not yet claimed (then marks it claimed), else 0. */
export function claimQuest(s: QuestState, i: number): number {
    const slot = s.list[i];
    if (!slot || slot.claimed) return 0;
    const q = quest(slot.id);
    if (slot.n < q.target) return 0;
    slot.claimed = true;
    return q.coins;
}

export function chestReady(s: QuestState): boolean {
    return !s.chest && s.list.length > 0 && s.list.every(q => q.claimed);
}

export function claimChest(s: QuestState, c: Counters): number {
    if (!chestReady(s)) return 0;
    s.chest = true;
    c.quests++;
    return QUEST_BONUS;
}

/** A badge's current count. The first four come from the saved stars, so old saves count at once. */
export function badgeValue(id: BadgeId, stars: { [lv: string]: number }, c: Counters, isHard: (i: number) => boolean): number {
    const won = Object.keys(stars).filter(k => stars[k] > 0);
    switch (id) {
        case 'wins': return won.length;
        case 'stars': return won.reduce((a, k) => a + stars[k], 0);
        case 'clean': return won.filter(k => stars[k] >= 3).length;
        case 'hard': return won.filter(k => isHard(Number(k))).length;
        case 'king': return c.king;
        case 'rows': return c.rows;
        case 'quests': return c.quests;
        case 'streak': return c.streak;
    }
}

/** Tiers reached (0–3) at this count. */
export function badgeTier(id: BadgeId, value: number): number {
    return badge(id).tiers.filter(t => value >= t).length;
}

/** Claims the next tier if reached: returns its coins, else 0. */
export function claimBadgeTier(p: Progress, id: BadgeId, value: number): number {
    const have = p.badges[id] || 0;
    if (have >= 3 || badgeTier(id, value) <= have) return 0;
    p.badges[id] = have + 1;
    return BADGE_COINS[have];
}

const count = (v: unknown) => (typeof v === 'number' && isFinite(v) && v > 0 ? Math.floor(v) : 0);

/** Progress from the save, with defaults for old saves; the best streak is never below the current daily-gift streak. */
export function normalizeProgress(raw: Partial<Progress> | undefined, dailyStreak: number): Progress {
    const r: any = raw && typeof raw === 'object' ? raw : {};
    const c: any = r.counters && typeof r.counters === 'object' ? r.counters : {};
    const counters: Counters = { king: count(c.king), rows: count(c.rows), quests: count(c.quests), streak: Math.max(count(c.streak), count(dailyStreak)) };
    const badges: { [id: string]: number } = {};
    if (r.badges && typeof r.badges === 'object') {
        for (const b of BADGES) { const n = Math.min(3, count(r.badges[b.id])); if (n) badges[b.id] = n; }
    }
    const q: any = r.quests;
    const quests: QuestState | null = q && typeof q.day === 'string' && Array.isArray(q.list)
        && q.list.every((s: any) => s && QUESTS.some(x => x.id === s.id))
        ? { day: q.day, chest: !!q.chest, list: q.list.map((s: any) => ({ id: s.id, n: count(s.n), claimed: !!s.claimed })) }
        : null;
    return { quests, counters, badges };
}

/** Is any reward waiting: a finished quest of today, today's chest, or a badge tier reached but not claimed? */
export function rewardsWaiting(p: Progress, day: string, values: (id: BadgeId) => number): boolean {
    const s = p.quests;
    if (s && s.day === day && (chestReady(s) || s.list.some(q => !q.claimed && q.n >= quest(q.id).target))) return true;
    return BADGES.some(b => badgeTier(b.id, values(b.id)) > (p.badges[b.id] || 0));
}
