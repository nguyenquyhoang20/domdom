import { Color, Graphics, Label, Node, UITransform, Vec3, tween } from 'cc';
import { COLOR, HUD, PRICE_KING, PRICE_PAD, PRICE_RETURN } from '../config/GameConfig';
import { isHard } from '../data/Difficulty';
import { LEVEL_COUNT } from '../data/Levels';
import { DAILY, getSave } from '../services/Save';
import { badgeNews, rewardsWaiting, takeNewBadges } from '../services/Progress';
import { haptic, vibrationAvailable } from '../services/Haptics';
import { sound } from '../services/Sound';
import { artHdBlocked, artIsHd, hasArt, spr } from './Art';
import { applyChoice, gfx } from './Gfx';
import { nextGfxChoice, sharpnessPending } from '../core/Display';
import { ModalButton, ModalLayer } from './ModalLayer';
import { Toaster } from './Toast';
import { alertDot, clearChildren, hex, makeKing, mkButton, mkLabel, mkNode, roundButton, setDim, shade, shadowed, shake } from './Widgets';
import { L, getLang } from '../services/I18n';

/** What the map needs from the game. */
export interface MapActions {
    pick(level: number): void;
    /** Today's gift was taken (from the map's gift button). */
    giftClaimed(): void;
    /** The map was closed with its button (not by picking a level). */
    closed(): void;
    /** Back button while the map is on top (the player wants to leave the game). */
    back(): void;
    /** "Bộ sưu tập" button: opens the collection over the map. */
    gallery(): void;
    /** "Nhiệm vụ" button: opens the daily quests and badges over the map. */
    quests(): void;
    /** The round "Trang chủ" button on the map's top-left corner: back to the title screen (and its forest). */
    home(): void;
    /** The gear button (top left). */
    settings(): void;
}

export type HelperId = 'hint' | 'pad' | 'reveal' | 'vines' | 'shuffle' | 'return' | 'king';

/** One line of the helper bag (Túi trợ giúp). */
export interface HelperItem {
    id: HelperId;
    name: string;
    /** What it does, one short line. */
    info: string;
    price: number;
    /** It can be used right now. */
    ok: boolean;
    /** Why it cannot (shown instead of info). */
    why: string;
}

/** Picture of each helper: its own drawing once the art has one, else a picture the game already has. */
const HELPER_ICON: { [id: string]: string } = {
    hint: 'bulb', pad: 'slot_buy', reveal: 'jar_hidden', vines: 'vines', shuffle: 'restart', return: 'slot', king: 'crown',
};

/** What the settings popup needs from the game. */
export interface SettingsActions {
    tutorial(): void;
    privacy(): void;
}

/**
 * The popups of the game: win, lose, level map, daily gift and the yes/no questions.
 * What their buttons do comes from FireflyGame. Back button: questions close; win/lose open the map;
 * the map asks whether to leave the game.
 */
export class Screens {
    private mapGiftDot: Node | null = null;
    private mapQuestDot: Node | null = null;

    constructor(private readonly modals: ModalLayer, private readonly toaster: Toaster) { }

    /** The red dot on the map's "Nhiệm vụ" (a quest, the day's chest or a badge tier waiting), if the map is open. */
    setQuestDot(on: boolean) { if (this.mapQuestDot && this.mapQuestDot.isValid) this.mapQuestDot.active = on; }

    /** Sparks flying out of a star that just landed on the win popup. */
    private starBurst(card: Node, at: Vec3, big: number) {
        for (let k = 0; k < 10; k++) {
            const a = (k / 10) * Math.PI * 2 + Math.random() * 0.4, r = (80 + Math.random() * 40) * big;
            const sp = spr(card, k % 2 ? 'spark' : 'star', 30 * big, 30 * big, at.x, at.y, hex(k % 3 ? '#ffe27a' : '#ffffff')).node;
            sp.angle = Math.random() * 90;
            tween(sp).to(0.5, { position: new Vec3(at.x + Math.cos(a) * r, at.y + Math.sin(a) * r, 0), scale: new Vec3(0.1, 0.1, 1), angle: sp.angle + 120 }, { easing: 'sineOut' })
                .call(() => { if (sp.isValid) sp.destroy(); }).start();
        }
    }

    /** After the last level: every picture is lit. */
    allClear(map: () => void) {
        this.modals.show(L('Tuyệt vời!', 'Amazing!'),
            L(`Bạn đã thắp sáng cả ${LEVEL_COUNT} bức tranh!\nChơi lại các màn để gom đủ 3 sao nhé.`, `You lit up all ${LEVEL_COUNT} pictures!\nReplay the levels to collect every star.`),
            [{ label: L('Bản đồ', 'Map'), primary: true, onClick: () => map() }], 420, undefined, { onBack: close => { close(); map(); } });
    }

    /** notes: gold lines under the coins (a new picture in the collection, quests done, new badges). */
    win(stars: number, earned: number, hard: boolean, on: { map(): void; replay(): void; next(): void }, notes: string[] = []) {
        const up = 23 * notes.length;              // the card grows 46 px a line; the content moves up half of that
        const msg = (hard ? L('Vượt qua màn khó! ', 'Hard level beaten! ') : '') + ['', L('Tốt lắm!', 'Well done!'), L('Rất giỏi!', 'Great!'), L('Hoàn hảo!', 'Perfect!')][stars];
        this.modals.show(L('Thắp sáng xong!', 'All lit up!'), '', [
            { label: L('Bản đồ', 'Map'), onClick: () => on.map() },
            { label: L('Chơi lại', 'Replay'), onClick: () => on.replay() },
            { label: L('Màn tiếp', 'Next'), primary: true, onClick: () => on.next() },
        ], 540 + 46 * notes.length, card => {
            notes.forEach((t, i) => shadowed(mkLabel(card, t, HUD.minFont, hex(COLOR.gold), 0, -150 - 46 * i + up, false, 540)));
            for (let i = 0; i < 3; i++) {
                const big = i === 1 ? 1.15 : 1;
                const s = mkNode('star', card, 110, 110, -125 + i * 125, 80 + (i === 1 ? 14 : 0) + up);
                if (i < stars) spr(s, 'glow', 190 * big, 190 * big, 0, 0, hex('#ffc21a', 120));
                spr(s, i < stars ? 'star' : 'star_off', 110 * big, 110 * big);
                s.setScale(0, 0, 1);
                tween(s).delay(0.15 + i * 0.2).to(0.35, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' })
                    .call(() => { if (i < stars) { this.starBurst(card, s.position, big); sound.star(i); } }).start();
            }
            shadowed(mkLabel(card, msg + (stars < 3 ? L('\nKhông dùng hỗ trợ để được 3 sao.', '\nWin without help to get 3 stars.') : ''), 24, hex(COLOR.textSoft), 0, -30 + up, true, 520));
            const e = mkNode('earn', card, 200, 50, 0, -102 + up);
            spr(e, 'coin', 46, 46, -46, 0);
            // the coins count up once the stars are in
            const coins = shadowed(mkLabel(e, '+0', 36, hex(COLOR.gold), 18, 0));
            const count = { v: 0 };
            tween(count).delay(0.75).to(0.6, { v: earned }, {
                easing: 'sineOut',
                onUpdate: () => { const v = Math.round(count.v); if (coins.isValid && coins.string !== '+' + v) { coins.string = '+' + v; sound.tick(); } },
            }).call(() => {
                if (!coins.isValid) return;
                coins.string = '+' + earned;
                e.setScale(1.3, 1.3, 1);
                tween(e).to(0.25, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' }).start();
            }).start();
        }, { onBack: close => { close(); on.map(); } });
    }

    /**
     * The level is lost. can = which rescues to offer (the extra pad is still closed, a jar can go back to the cabinet,
     * a full crown would summon the King now); each rescue returns true when it was bought and the level goes on.
     */
    lose(can: { pad: boolean; ret: boolean; king: boolean },
         on: { buyPad(): boolean; returnJar(): boolean; fillKing(): boolean; replay(): void; map(): void }) {
        const rescues: Array<{ label: string; buy(): boolean }> = [];
        if (can.pad) rescues.push({ label: L(`+1 bệ (${PRICE_PAD} xu)`, `+1 pad (${PRICE_PAD} coins)`), buy: () => on.buyPad() });
        if (can.ret) rescues.push({ label: L(`Trả lọ về tủ (${PRICE_RETURN} xu)`, `Return a jar (${PRICE_RETURN} coins)`), buy: () => on.returnJar() });
        if (can.king) rescues.push({ label: L(`Nạp vương miện (${PRICE_KING} xu)`, `Fill the crown (${PRICE_KING} coins)`), buy: () => on.fillKing() });
        const btns: ModalButton[] = [{ label: L('Chơi lại', 'Replay'), primary: !rescues.length, onClick: () => on.replay() }];
        const height = rescues.length ? 430 + (rescues.length - 1) * 84 : 380;
        let close = () => { /* set below */ };
        const build = (card: Node) => rescues.forEach((r, i) => {
            mkButton(card, r.label, 460, 68, 0, height / 2 - 250 - i * 84, hex(COLOR.accent), hex(COLOR.text), () => { if (r.buy()) close(); }, 26);
        });
        close = this.modals.show(L('Hết chỗ trên bệ!', 'Out of pads!'), L('Các lọ trên bệ không còn điểm nào để thắp\nở 3 hàng đang sáng, và chưa gọi được\nĐom Đóm Chúa để giải phóng bệ.', 'The jars on the pads have nothing left to light\nin the 3 glowing rows, and the Firefly King\nis not ready to free the pads.'), btns, height,
            build, { onBack: c => { c(); on.map(); } });
    }

    /**
     * Túi trợ giúp: every coin helper with its price. A helper that cannot be used now is dimmed with the reason; one the
     * player cannot pay for is dimmed too (tapping it still says how many coins are missing). use() returns true when
     * the helper was bought, which closes the bag.
     */
    helpers(items: HelperItem[], coins: number, use: (id: HelperId) => boolean) {
        const H = 900, rowH = 84, top = H / 2 - 185;
        let close = () => { /* set below */ };
        const build = (card: Node) => {
            const have = mkNode('have', card, 300, 40, 0, H / 2 - 118);
            spr(have, 'coin', 34, 34, -108, 0);
            shadowed(mkLabel(have, L(`Bạn có ${coins} xu`, `You have ${coins}`), 24, hex(COLOR.gold), 20, 0));
            items.forEach((it, i) => {
                const home = new Vec3(0, top - i * rowH, 0);
                const row = mkNode('helper', card, 560, 76, home.x, home.y);
                spr(row, 'panel', 560, 76);
                const icon = hasArt('boost_' + it.id) ? 'boost_' + it.id : HELPER_ICON[it.id];
                spr(row, icon, 54, 54, -240, 0);
                const name = leftLabel(row, it.name, 26, hex(COLOR.gold), -200, 14);
                name.isBold = true;
                leftLabel(row, it.ok ? it.info : it.why, 19, hex(it.ok ? COLOR.textSoft : COLOR.priceShort), -200, -17);
                const short = coins < it.price;
                mkButton(row, L(`${it.price} xu`, `${it.price}`), 118, 56, 212, 0, hex(it.ok && !short ? COLOR.accent : COLOR.button),
                    hex(short ? COLOR.priceShort : COLOR.text), () => {
                        if (!it.ok) { shake(row, home); return; }
                        if (use(it.id)) close();
                    }, 24);
                if (!it.ok || short) setDim(row, true);
            });
            shadowed(mkLabel(card, L('Dùng trợ giúp: tối đa 2 sao', 'Help used: 2 stars at most'), 21, hex(COLOR.textSoft), 0, -H / 2 + 140));
        };
        close = this.modals.show(L('Túi trợ giúp', 'Helpers'), '', [{ label: L('Đóng', 'Close') }], H, build);
    }

    /** "Chơi lại màn này?" before throwing away a level in progress. */
    confirmRestart(restart: () => void) {
        this.modals.show(L('Chơi lại màn này?', 'Restart this level?'), L('Các điểm đã thắp sẽ mất.', 'The dots you lit will be lost.'), [
            { label: L('Chơi lại', 'Restart'), onClick: () => restart() },
            { label: L('Tiếp tục', 'Keep playing'), primary: true },
        ], 330);
    }

    /**
     * Level map, 20 levels per page, opened on the page of the newest level.
     * The gift button (top right, red dot when today's gift is waiting) opens the daily gift over the map.
     */
    map(on: MapActions) {
        const save = getSave();
        const PER = 20;
        let page = Math.floor(save.d.unlocked / PER);
        let grid: Node;
        let pageLabel: Label;
        const draw = () => {
            clearChildren(grid);
            for (let j = 0; j < PER; j++) {
                const i = page * PER + j;
                const x = -210 + (j % 4) * 140, y = 300 - Math.floor(j / 4) * 135;
                this.levelButton(grid, i, x, y, () => on.pick(i));
            }
            pageLabel.string = L(`Trang ${page + 1}`, `Page ${page + 1}`);
        };
        this.modals.show(L(`Bản đồ  ·  ${save.totalStars()} sao`, `Map  ·  ${save.totalStars()} stars`), '', [
            { label: L('Bộ sưu tập', 'Collection'), keep: true, onClick: () => on.gallery() },
            {
                label: L('Nhiệm vụ', 'Quests'), keep: true, onClick: () => on.quests(),
                made: (btn, w, h) => { this.mapQuestDot = alertDot(btn, w / 2 - 8, h / 2 - 6); this.mapQuestDot.active = rewardsWaiting(); },
            },
            { label: L('Đóng', 'Close') },
        ], 1040, card => {
            grid = mkNode('grid', card, 560, 700, 0, 0);
            pageLabel = shadowed(mkLabel(card, '', HUD.minFont, hex(COLOR.textSoft), 0, -370));
            mkButton(card, '<', 88, 64, -180, -370, hex(COLOR.button), hex(COLOR.text), () => { if (page > 0) { page--; draw(); } });
            mkButton(card, '>', 88, 64, 180, -370, hex(COLOR.button), hex(COLOR.text), () => {
                if ((page + 1) * PER <= save.d.unlocked) { page++; draw(); } else this.toaster.show(L('Thắng thêm màn để mở tiếp', 'Win more levels to open the next page'));
            });
            // daily gift (moved here from the play screen)
            const gift = mkNode('gift', card, 96, 110, 236, 440);
            spr(gift, 'glow', 110, 110, 0, 10, hex(COLOR.accent, 90));
            spr(gift, 'gift', 64, 64, 0, 10);
            shadowed(mkLabel(gift, L('Quà', 'Gift'), HUD.minFont, hex(COLOR.textSoft), 0, -36));
            this.mapGiftDot = alertDot(gift, 26, 36);
            this.mapGiftDot.active = save.dailyStatus().canClaim;
            gift.on(Node.EventType.TOUCH_END, () => this.daily(() => on.giftClaimed()));
            // settings (sound, music, tutorial, privacy), mirroring the gift
            const gear = mkNode('settings', card, 96, 110, -236, 440);
            spr(gear, 'orb', 64, 64, 0, 10, hex(COLOR.button));
            spr(gear, 'orb_gloss', 64, 64, 0, 10);
            spr(gear, 'gear', 36, 36, 0, 11);
            shadowed(mkLabel(gear, L('Cài đặt', 'Settings'), HUD.minFont, hex(COLOR.textSoft), 0, -36));
            gear.on(Node.EventType.TOUCH_END, () => { sound.click(); on.settings(); });
            // home: a round button on the card's top-left corner (the gear and the gift already hold the header)
            roundButton(card, hasArt('home_btn') ? 'home_btn' : hasArt('decor_btn') ? 'decor_btn' : 'gift', 88, -290, 544, hex(COLOR.accent), () => on.home());
            draw();
        }, {
            onBack: () => on.back(),
            onClose: () => on.closed(),
        });
    }

    /** "Thoát game?" (Back on the map). */
    confirmExit(exit: () => void) {
        this.modals.show(L('Thoát game?', 'Quit the game?'), '', [
            { label: L('Thoát', 'Quit'), onClick: () => exit() },
            { label: L('Ở lại', 'Stay'), primary: true },
        ], 260);
    }

    /** Daily gift: a 7-day streak of growing rewards. onClaimed runs after today's gift is taken. */
    daily(onClaimed: () => void) {
        const save = getSave();
        const s = save.dailyStatus();
        const text = s.canClaim
            ? L(`Chuỗi ${s.streak} ngày liên tiếp.\nBỏ lỡ 1 ngày sẽ tính lại từ đầu!`, `${s.streak}-day streak.\nMiss a day and it starts over!`)
            : L(`Đã nhận quà hôm nay (chuỗi ${s.streak} ngày).\nQuay lại vào ngày mai nhé!`, `Today's gift is claimed (${s.streak}-day streak).\nCome back tomorrow!`);
        const buttons: ModalButton[] = s.canClaim
            ? [{ label: L(`Nhận ${DAILY[s.day - 1]} xu`, `Get ${DAILY[s.day - 1]} coins`), primary: true, onClick: () => {
                const r = save.claimDaily(), news = badgeNews(takeNewBadges());    // the streak counts for "Ngày nào cũng ghé"
                sound.coin();
                this.toaster.show(news ? `+${r} xu\n${news}` : `+${r} xu`, news ? 2.2 : 1.8);
                if (this.mapGiftDot && this.mapGiftDot.isValid) this.mapGiftDot.active = false;
                onClaimed();
            } }]
            : [{ label: 'OK', primary: true }];
        this.modals.show(L('Quà mỗi ngày', 'Daily gift'), text, buttons, 540, card => {
            spr(card, 'gift', 60, 60, -176, 540 / 2 - 60);                // beside the title, clear of the text under it
            for (let i = 0; i < 7; i++) {
                const d = i + 1;
                const got = d < s.day || (!s.canClaim && d === s.day);
                const today = s.canClaim && d === s.day;
                const n = mkNode('day', card, 72, 110, -234 + i * 78, -34);
                if (today) spr(n, 'glow', 140, 140, 0, 0, hex(COLOR.accent, 140));
                spr(n, 'btn', 72, 110, 0, 0, hex(got ? COLOR.success : today ? COLOR.accent : '#3a4590'));
                spr(n, 'btn_gloss', 72, 110);
                shadowed(mkLabel(n, L(`Ngày ${d}`, `Day ${d}`), 15, hex(COLOR.text), 0, 34));
                shadowed(mkLabel(n, got ? '✓' : String(DAILY[i]), 26, hex(COLOR.text), 0, 6));
                spr(n, 'coin', 26, 26, 0, -26);
            }
        });
    }

    /** End of the tutorial: the King says well done, and the button goes on to Màn 1. */
    tutorialDone(next: () => void) {
        this.modals.show(L('Bạn đã sẵn sàng!', 'You are ready!'), L('Bạn đã biết cách chơi Đom Đóm.\nCùng thắp sáng Màn 1 nhé!', 'Now you know how to play Đom Đóm.\nLet us light up Level 1!'), [
            { label: L('Vào Màn 1', 'Play Level 1'), primary: true, onClick: () => next() },
        ], 500, card => {
            const k = makeKing(card, COLOR.firefly, 130);
            k.setPosition(0, -30, 0);
            k.setScale(0, 0, 1);
            tween(k).delay(0.15).to(0.4, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' }).start();
        }, { onBack: close => { close(); next(); } });
    }

    /** Sound, music and vibration switches, the language, the graphics, the tutorial again, and the privacy policy. */
    settings(on: SettingsActions) {
        const save = getSave(), vib = vibrationAvailable();
        // rows 90 apart from the top; the "Rung" row (phones that can vibrate only) makes the card taller
        let y = vib ? 295 : 250;
        const next = () => { const v = y; y -= 90; return v; };
        const close = this.modals.show(L('Cài đặt', 'Settings'), '', [{ label: L('Đóng', 'Close'), primary: true }], vib ? 920 : 830, card => {
            this.toggleRow(card, next(), L('Âm thanh', 'Sound'), () => save.d.settings.sound, v => sound.setSound(v));
            this.toggleRow(card, next(), L('Nhạc nền', 'Music'), () => save.d.settings.music, v => sound.setMusic(v));
            if (vib) this.toggleRow(card, next(), L('Rung', 'Vibration'), () => save.d.settings.vibrate, v => {
                save.setSetting('vibrate', v);
                if (v) haptic('row');                                     // let the player feel it
            });
            // language: the button shows the current one; tapping switches and reopens the popup in the new language
            const row = mkNode('lang', card, 520, 80, 0, next());
            shadowed(mkLabel(row, L('Ngôn ngữ', 'Language'), 30, hex(COLOR.text), -130, 0));
            mkButton(row, getLang() === 'vi' ? 'Tiếng Việt' : 'English', 210, 68, 130, 0, hex(COLOR.button), hex(COLOR.gold), () => {
                save.chooseLang(getLang() === 'vi' ? 'en' : 'vi');
                close();
                this.settings(on);
            }, 26);
            // graphics: auto (the device's guess, shown in brackets) → high → low; the fireflies change at once,
            // the sharp pictures next time the game opens (a note says so while they differ)
            const gy = next(), g = mkNode('gfx', card, 520, 80, 0, gy);
            shadowed(mkLabel(g, L('Đồ hoạ', 'Graphics'), 30, hex(COLOR.text), -130, 0));
            const choice = save.d.settings.gfx, tierName = gfx.tier === 'high' ? L('Cao', 'High') : L('Thấp', 'Low');
            const text = choice === 'auto' ? `${L('Tự động', 'Auto')} (${tierName})` : tierName;
            mkButton(g, text, 230, 68, 120, 0, hex(COLOR.button), hex(COLOR.gold), () => {
                save.chooseGfx(nextGfxChoice(save.d.settings.gfx));
                applyChoice(save.d.settings.gfx);
                close();
                this.settings(on);
            }, 24);
            if (sharpnessPending(gfx.hd, artIsHd(), artHdBlocked())) {
                shadowed(mkLabel(card, L('Độ nét ảnh sẽ đổi khi mở lại game', 'Picture quality changes on next launch'),
                    HUD.minFont, hex(COLOR.textSoft), 0, gy - 54, false, 520));
            }
            mkButton(card, L('Xem lại hướng dẫn', 'Replay the tutorial'), 420, 76, 0, gy - 126, hex(COLOR.button), hex(COLOR.text), () => on.tutorial(), 26);
            const link = shadowed(mkLabel(card, L('Chính sách bảo mật', 'Privacy policy'), HUD.minFont, hex(COLOR.textSoft), 0, gy - 206, false));
            link.node.on(Node.EventType.TOUCH_END, () => on.privacy());
        });
    }

    /** "Name ........ [Bật]": the button switches the setting and redraws itself. */
    private toggleRow(card: Node, y: number, name: string, get: () => boolean, set: (on: boolean) => void) {
        const row = mkNode('toggle', card, 520, 80, 0, y);
        shadowed(mkLabel(row, name, 30, hex(COLOR.text), -130, 0));
        const draw = () => {
            row.children.filter(c => c.name === 'btn').forEach(c => c.destroy());
            const on = get();
            mkButton(row, on ? L('Bật', 'On') : L('Tắt', 'Off'), 170, 68, 150, 0, hex(on ? COLOR.success : '#5a6078'), hex(COLOR.text), () => {
                set(!get());
                draw();
            }, 28);
        };
        draw();
    }

    /** One level on the map: orb with its number and stars, red ring + "KHÓ" tag on hard levels, lock when closed. */
    private levelButton(parent: Node, i: number, x: number, y: number, onPick: () => void) {
        const save = getSave();
        const open = i <= save.d.unlocked, cur = i === save.d.unlocked, st = save.starsOf(i);
        const n = mkNode('lv', parent, 110, 125, x, y);
        const col = !open ? '#4a5078' : cur ? COLOR.accent : st ? COLOR.success : '#5b6bd6';
        if (cur) spr(n, 'glow', 170, 170, 0, 12, hex(COLOR.accent, 150));
        if (isHard(i)) {
            const g = n.addComponent(Graphics);
            g.lineWidth = 5; g.strokeColor = hex('#ff5a5f', open ? 255 : 150); g.circle(0, 12, 51); g.stroke();
        }
        spr(n, 'orb', 100, 100, 0, 12, hex(col));
        spr(n, 'orb_gloss', 100, 100, 0, 12);
        if (isHard(i)) {
            const tag = mkNode('hard', n, 54, 26, 32, 54);
            const tg = tag.addComponent(Graphics);
            tg.fillColor = hex('#7a1020', open ? 255 : 170); tg.roundRect(-27, -15, 54, 26, 13); tg.fill();
            tg.fillColor = hex('#e03e52', open ? 255 : 170); tg.roundRect(-27, -12, 54, 25, 12.5); tg.fill();
            mkLabel(tag, L('KHÓ', 'HARD'), 14, hex(COLOR.text), 0, 1);
        }
        if (open) {
            const l = mkLabel(n, String(i + 1), 36, hex(COLOR.text), 0, 13);
            l.enableOutline = true; l.outlineColor = shade(hex(col), 0.45); l.outlineWidth = 3;
            if (st || i < save.d.unlocked) for (let s = 0; s < 3; s++) spr(n, s < st ? 'star' : 'star_off', 30, 30, -28 + s * 28, -46 + (s === 1 ? -3 : 0));
            n.on(Node.EventType.TOUCH_END, onPick);
            if (cur) tween(n).repeat(40, tween<Node>().to(0.6, { scale: new Vec3(1.08, 1.08, 1) }).to(0.6, { scale: new Vec3(1, 1, 1) })).start();
        } else {
            spr(n, 'lock', 46, 46, 0, 12);
            n.on(Node.EventType.TOUCH_END, () => this.toaster.show(L('Thắng màn trước để mở khoá', 'Win the level before to unlock it')));
        }
    }
}

/** A label that starts at x (left-aligned) instead of being centred on it. */
function leftLabel(parent: Node, text: string, size: number, color: Color, x: number, y: number): Label {
    const l = shadowed(mkLabel(parent, text, size, color, x, y, false));
    l.horizontalAlign = Label.HorizontalAlign.LEFT;
    l.node.getComponent(UITransform)!.setAnchorPoint(0, 0.5);
    return l;
}
