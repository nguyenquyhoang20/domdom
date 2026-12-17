import { isHard } from '../data/Difficulty';
import {
    BADGES, BadgeId, GameEvent, QUESTS, QuestId, QuestState, applyEvent, badgeTier, badgeValue, claimBadgeTier, claimChest,
    claimQuest, countEvent, ensureDay, rewardsWaiting as waiting,
} from '../core/Quests';
import { L } from './I18n';
import { getSave, today } from './Save';

// Daily quests and badges kept in the save (core/Quests.ts has the rules). Coins are paid through Save.add.

const target = (id: QuestId) => QUESTS.find(q => q.id === id)!.target;

export function questText(id: QuestId): string {
    const n = target(id);
    switch (id) {
        case 'win': return L(`Thắng ${n} màn`, `Win ${n} levels`);
        case 'rows': return L(`Thắp ${n} hàng tranh`, `Light ${n} picture rows`);
        case 'dots': return L(`Thắp ${n} đốm sáng`, `Light ${n} dots`);
        case 'king': return L(`Gọi Đom Đóm Chúa ${n} lần`, `Call the Firefly King ${n} times`);
        case 'clean': return L('Thắng 1 màn không dùng trợ giúp', 'Win a level without help');
        case 'combo': return L('Được khen "Xuất sắc!"', 'Get an "Excellent!"');
        case 'replay': return L('Thắng lại 1 màn đã thắng', 'Win a level you won before');
        case 'hard': return L('Thắng 1 màn khó', 'Win a hard level');
    }
}

export function badgeName(id: BadgeId): string {
    switch (id) {
        case 'wins': return L('Thắp sáng tranh', 'Picture Lighter');
        case 'stars': return L('Nhà sưu tầm sao', 'Star Collector');
        case 'clean': return L('Tự lực', 'Self-Reliant');
        case 'hard': return L('Vượt màn khó', 'Hard Beater');
        case 'king': return L('Bạn của Chúa', "King's Friend");
        case 'rows': return L('Người thắp đèn', 'Lamplighter');
        case 'quests': return L('Chăm chỉ', 'Hard Worker');
        case 'streak': return L('Ngày nào cũng ghé', 'Daily Visitor');
    }
}

const value = (id: BadgeId) => { const d = getSave().d; return badgeValue(id, d.stars, d.progress.counters, isHard); };

/** Badge tiers reached when last looked at, so a new tier is announced once (not again for old saves at launch). */
let reached: { [id: string]: number } | null = null;
function reachedNow(): { [id: string]: number } {
    const r: { [id: string]: number } = {};
    for (const b of BADGES) r[b.id] = badgeTier(b.id, value(b.id));
    return r;
}

/** Today's quests (a new list after midnight). */
export function questState(): QuestState {
    const s = getSave(), p = s.d.progress;
    const q = ensureDay(p.quests, today(), { wonAny: s.totalStars() > 0, reachedHard: s.d.unlocked >= 4 });
    if (q !== p.quests) { p.quests = q; s.persist(); }
    return q;
}

/**
 * A game event of a real level: adds quest progress and badge counts. Returns the quests it finished and the badges that
 * reached a new tier since the last report (a win's stars are saved by Save.result just before its report).
 */
export function report(e: GameEvent): { quests: QuestId[]; badges: BadgeId[] } {
    const s = getSave();
    if (!reached) reached = reachedNow();
    const quests = applyEvent(questState(), e);
    countEvent(s.d.progress.counters, e);
    const badges = takeNewBadges();
    if (e.kind !== 'dots' || quests.length) s.persist();                // dots come in small batches: saved with the next event
    return { quests, badges };
}

/**
 * The badges that reached a new tier since the last look (a level's events, the daily gift's streak, the day's chest),
 * each announced once.
 */
export function takeNewBadges(): BadgeId[] {
    if (!reached) { reached = reachedNow(); return []; }
    const now = reachedNow(), ids = BADGES.map(b => b.id).filter(id => now[id] > reached![id]);
    reached = now;
    return ids;
}

/** "Huy hiệu mới: …" for badges just reached ('' for none). */
export function badgeNews(ids: BadgeId[]): string {
    if (ids.length === 1) return L(`Huy hiệu mới: ${badgeName(ids[0])}`, `New badge: ${badgeName(ids[0])}`);
    return ids.length > 1 ? L(`${ids.length} huy hiệu mới`, `${ids.length} new badges`) : '';
}

/** Coins of quest i if finished (paid now), else 0. */
export function claimQuestAt(i: number): number {
    const n = claimQuest(questState(), i);
    if (n) getSave().add(n);
    return n;
}

export function claimChestNow(): number {
    const n = claimChest(questState(), getSave().d.progress.counters);
    if (n) getSave().add(n);
    return n;
}

export function badgeRows(): Array<{ id: BadgeId; value: number; tier: number; claimed: number }> {
    const p = getSave().d.progress;
    return BADGES.map(b => { const v = value(b.id); return { id: b.id, value: v, tier: badgeTier(b.id, v), claimed: p.badges[b.id] || 0 }; });
}

/** Claims the next reached tier of a badge (paid now), else 0. */
export function claimBadge(id: BadgeId): number {
    const n = claimBadgeTier(getSave().d.progress, id, value(id));
    if (n) getSave().add(n);
    return n;
}

/** A quest, the day's chest or a badge tier is waiting to be claimed (the red dot). */
export function rewardsWaiting(): boolean {
    if (!reached) reached = reachedNow();          // called at launch: badges already reached then are not news
    questState();
    return waiting(getSave().d.progress, today(), value);
}
