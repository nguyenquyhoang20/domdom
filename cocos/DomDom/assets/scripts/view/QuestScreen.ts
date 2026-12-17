import { Color, Graphics, Label, Node, UITransform } from 'cc';
import { COLOR, HUD } from '../config/GameConfig';
import { BADGES, BADGE_COINS, BadgeId, QUESTS, QUEST_BONUS, QuestId, chestReady } from '../core/Quests';
import { L } from '../services/I18n';
import { badgeName, badgeNews, badgeRows, claimBadge, claimChestNow, claimQuestAt, questState, questText, takeNewBadges } from '../services/Progress';
import { sound } from '../services/Sound';
import { hasArt, spr } from './Art';
import { ModalLayer } from './ModalLayer';
import { Toaster } from './Toast';
import { clearChildren, hex, mkButton, mkLabel, mkNode, shadowed } from './Widgets';

const QUEST_ICON: { [id in QuestId]: string } = {
    win: 'star', rows: 'frame', dots: 'bulb', king: 'crown', clean: 'boost_bag', combo: 'spark', replay: 'restart', hard: 'badge',
};
/** Medal tints: no tier yet, bronze, silver, gold. */
const MEDAL = ['#5d6582', '#c98a4b', '#cfd8e6', '#ffd23f'];
const TIER_NAME = () => [L('Đồng', 'Bronze'), L('Bạc', 'Silver'), L('Vàng', 'Gold')];

function unit(id: BadgeId): string {
    switch (id) {
        case 'wins': return L('Màn đã thắng', 'Levels won');
        case 'stars': return L('Sao', 'Stars');
        case 'clean': return L('Màn 3 sao', '3-star levels');
        case 'hard': return L('Màn khó đã thắng', 'Hard levels won');
        case 'king': return L('Lần gọi Chúa', 'King calls');
        case 'rows': return L('Hàng đã thắp', 'Rows lit');
        case 'quests': return L('Ngày nhận rương', 'Chest days');
        case 'streak': return L('Chuỗi ngày ghé', 'Day streak');
    }
}

function leftLabel(parent: Node, text: string, size: number, color: Color, x: number, y: number, bold = false): Label {
    const l = shadowed(mkLabel(parent, text, size, color, x, y, bold));
    l.horizontalAlign = Label.HorizontalAlign.LEFT;
    l.node.getComponent(UITransform)!.setAnchorPoint(0, 0.5);
    return l;
}

/** A progress bar from x (left) w wide, with "n/target" written on it. */
function bar(parent: Node, x: number, y: number, w: number, n: number, target: number) {
    const b = mkNode('bar', parent, w, 32, x + w / 2, y);
    const g = b.addComponent(Graphics);
    g.fillColor = hex('#1b2350', 230);
    g.roundRect(-w / 2, -14, w, 28, 14);
    g.fill();
    const f = Math.max(0, Math.min(1, n / target));
    if (f > 0) {
        g.fillColor = hex(f >= 1 ? '#7be07b' : COLOR.firefly);
        g.roundRect(-w / 2 + 3, -11, Math.max(22, (w - 6) * f), 22, 11);
        g.fill();
    }
    shadowed(mkLabel(b, `${Math.min(n, target)}/${target}`, HUD.minFont, hex(COLOR.text), 0, 0));
}

/** The coins a line pays: a coin and "+n". */
function reward(parent: Node, x: number, y: number, n: number) {
    spr(parent, 'coin', 40, 40, x - 34, y);
    shadowed(mkLabel(parent, `+${n}`, 28, hex(COLOR.gold), x + 18, y));
}

/**
 * "Nhiệm vụ": two tabs. Hôm nay = today's 3 quests, the day's chest and when new quests come; Huy hiệu = 8 badges of
 * 3 tiers. Coins are paid when "Nhận" is tapped; onChange then lets the game update its red dots.
 */
export class QuestScreen {
    constructor(private readonly modals: ModalLayer, private readonly toaster: Toaster) { }

    open(onChange: () => void) {
        const s = questState(), rows = badgeRows();
        const todayWaiting = chestReady(s) || s.list.some(q => !q.claimed && q.n >= QUESTS.find(x => x.id === q.id)!.target);
        let tab: 'today' | 'badges' = !todayWaiting && rows.some(r => r.tier > r.claimed) ? 'badges' : 'today';
        let tabs: Node, body: Node;
        const paid = (n: number) => { if (n) sound.coin(); draw(); onChange(); };
        const draw = () => {
            clearChildren(tabs);
            clearChildren(body);
            ([['today', L('Hôm nay', 'Today')], ['badges', L('Huy hiệu', 'Badges')]] as Array<['today' | 'badges', string]>).forEach(([t, label], i) => {
                mkButton(tabs, label, 260, 64, -136 + i * 272, 0, hex(t === tab ? COLOR.accent : COLOR.button), hex(COLOR.text),
                    () => { if (tab !== t) { tab = t; draw(); } }, 26);
            });
            if (tab === 'today') this.today(body, paid);
            else this.badges(body, paid);
        };
        this.modals.show(L('Nhiệm vụ', 'Quests'), '', [{ label: L('Đóng', 'Close'), primary: true }], 1040, card => {
            tabs = mkNode('tabs', card, 560, 64, 0, 388);
            body = mkNode('body', card, 560, 700, 0, 0);
            draw();
        });
    }

    private today(body: Node, paid: (n: number) => void) {
        const s = questState();
        s.list.forEach((q, i) => {
            const target = QUESTS.find(x => x.id === q.id)!.target, coins = QUESTS.find(x => x.id === q.id)!.coins;
            const row = mkNode('quest', body, 560, 140, 0, 270 - i * 150);
            spr(row, 'panel', 560, 140);
            spr(row, QUEST_ICON[q.id], 64, 64, -236, 0);
            leftLabel(row, questText(q.id), 26, hex(COLOR.gold), -190, 36, true);
            bar(row, -190, -26, 270, q.n, target);
            if (q.claimed) shadowed(mkLabel(row, '✓', 48, hex('#7be07b'), 200, -24));
            else if (q.n >= target) mkButton(row, L(`Nhận +${coins}`, `Claim +${coins}`), 160, 76, 196, -24, hex(COLOR.accent), hex(COLOR.text), () => paid(claimQuestAt(i)), 26);
            else reward(row, 200, -26, coins);
        });
        const got = s.list.filter(q => q.claimed).length;
        const chest = mkNode('chest', body, 560, 140, 0, -180);
        spr(chest, 'panel', 560, 140);
        spr(chest, 'glow', 100, 100, -236, 0, hex(COLOR.accent, s.chest ? 40 : 110));
        spr(chest, 'gift', 64, 64, -236, 0);
        leftLabel(chest, L('Rương ngày: nhận đủ 3 nhiệm vụ', "Day's chest: claim all 3"), 26, hex(COLOR.gold), -190, 36, true);
        bar(chest, -190, -26, 270, got, s.list.length);
        if (s.chest) shadowed(mkLabel(chest, '✓', 48, hex('#7be07b'), 200, -24));
        else if (chestReady(s)) mkButton(chest, L(`Nhận +${QUEST_BONUS}`, `Claim +${QUEST_BONUS}`), 160, 76, 196, -24, hex(COLOR.accent), hex(COLOR.text), () => {
            const n = claimChestNow(), news = badgeNews(takeNewBadges());           // the chest counts for "Chăm chỉ"
            paid(n);
            if (news) this.toaster.show(news, 2.2, 'now');
        }, 26);
        else reward(chest, 200, -26, QUEST_BONUS);
        shadowed(mkLabel(body, L('Nhiệm vụ mới lúc nửa đêm', 'New quests at midnight'), HUD.minFont, hex(COLOR.textSoft), 0, -296));
    }

    private badges(body: Node, paid: (n: number) => void) {
        const tiers = TIER_NAME();
        badgeRows().forEach((r, i) => {
            const b = BADGES.find(x => x.id === r.id)!;
            const row = mkNode('badge', body, 560, 80, 0, 300 - i * 88);
            spr(row, 'panel', 560, 80);
            spr(row, hasArt('medal') ? 'medal' : 'star', 60, 60, -240, 0, hex(MEDAL[r.claimed]));
            leftLabel(row, badgeName(r.id) + (r.claimed ? '  ·  ' + tiers[r.claimed - 1] : ''), 24, hex(COLOR.gold), -198, 16, true);
            leftLabel(row, r.claimed >= 3 ? L('Đã đủ 3 bậc', 'All 3 tiers done') : `${unit(r.id)}: ${Math.min(r.value, b.tiers[r.claimed])}/${b.tiers[r.claimed]}`,
                HUD.minFont, hex(COLOR.textSoft), -198, -18);
            if (r.claimed >= 3) return;
            const coins = BADGE_COINS[r.claimed];
            if (r.tier > r.claimed) mkButton(row, L(`Nhận +${coins}`, `Claim +${coins}`), 160, 70, 196, 0, hex(COLOR.accent), hex(COLOR.text), () => paid(claimBadge(r.id)), 26);
            else reward(row, 200, 0, coins);
        });
    }
}
