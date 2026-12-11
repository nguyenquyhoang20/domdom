import { Graphics, Label, Node, Vec3, tween } from 'cc';
import { COLOR, HUD, PRICE_PAD } from '../config/GameConfig';
import { isHard } from '../data/Difficulty';
import { DAILY, getSave } from '../services/Save';
import { sound } from '../services/Sound';
import { spr } from './Art';
import { ModalButton, ModalLayer } from './ModalLayer';
import { Toaster } from './Toast';
import { alertDot, clearChildren, hex, makeKing, mkButton, mkLabel, mkNode, shade, shadowed } from './Widgets';

/** What the map needs from the game. */
export interface MapActions {
    pick(level: number): void;
    /** Today's gift was taken (from the map's gift button). */
    giftClaimed(): void;
    /** The map was closed with its button (not by picking a level). */
    closed(): void;
    /** Back button while the map is on top (the player wants to leave the game). */
    back(): void;
    /** The gear button (top left). */
    settings(): void;
}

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

    constructor(private readonly modals: ModalLayer, private readonly toaster: Toaster) { }

    win(stars: number, earned: number, hard: boolean, on: { map(): void; replay(): void; next(): void }) {
        const msg = (hard ? 'Vượt qua màn khó! ' : '') + ['', 'Tốt lắm!', 'Rất giỏi!', 'Hoàn hảo!'][stars];
        this.modals.show('Thắp sáng xong!', '', [
            { label: 'Bản đồ', onClick: () => on.map() },
            { label: 'Chơi lại', onClick: () => on.replay() },
            { label: 'Màn tiếp', primary: true, onClick: () => on.next() },
        ], 540, card => {
            for (let i = 0; i < 3; i++) {
                const big = i === 1 ? 1.15 : 1;
                const s = mkNode('star', card, 110, 110, -125 + i * 125, 80 + (i === 1 ? 14 : 0));
                if (i < stars) spr(s, 'glow', 190 * big, 190 * big, 0, 0, hex('#ffc21a', 120));
                spr(s, i < stars ? 'star' : 'star_off', 110 * big, 110 * big);
                s.setScale(0, 0, 1);
                tween(s).delay(0.15 + i * 0.2).to(0.35, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' }).start();
            }
            shadowed(mkLabel(card, msg + (stars < 3 ? '\nKhông dùng hỗ trợ để được 3 sao.' : ''), 24, hex(COLOR.textSoft), 0, -30, true, 520));
            const e = mkNode('earn', card, 200, 50, 0, -102);
            spr(e, 'coin', 46, 46, -46, 0);
            shadowed(mkLabel(e, `+${earned}`, 36, hex(COLOR.gold), 18, 0));
        }, { onBack: close => { close(); on.map(); } });
    }

    /** canBuy = the extra pad is still closed; buyPad() returns true when it was bought. */
    lose(canBuy: boolean, on: { buyPad(): boolean; replay(): void; map(): void }) {
        const btns: ModalButton[] = [];
        if (canBuy) {
            btns.push({ label: `+1 bệ (${PRICE_PAD} xu)`, primary: true, keep: true, onClick: close => { if (on.buyPad()) close(); } });
        }
        btns.push({ label: 'Chơi lại', primary: !canBuy, onClick: () => on.replay() });
        this.modals.show('Hết chỗ trên bệ!', 'Các lọ trên bệ không còn điểm nào để thắp\nở 2 hàng đang sáng, và chưa gọi được\nĐom Đóm Chúa để giải phóng bệ.', btns, 450,
            undefined, { onBack: close => { close(); on.map(); } });
    }

    /** "Chơi lại màn này?" before throwing away a level in progress. */
    confirmRestart(restart: () => void) {
        this.modals.show('Chơi lại màn này?', 'Các điểm đã thắp sẽ mất.', [
            { label: 'Chơi lại', onClick: () => restart() },
            { label: 'Tiếp tục', primary: true },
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
            pageLabel.string = `Trang ${page + 1}`;
        };
        this.modals.show(`Bản đồ  ·  ${save.totalStars()} sao`, '', [{ label: 'Đóng' }], 1040, card => {
            grid = mkNode('grid', card, 560, 700, 0, 0);
            pageLabel = shadowed(mkLabel(card, '', HUD.minFont, hex(COLOR.textSoft), 0, -370));
            mkButton(card, '<', 88, 64, -180, -370, hex(COLOR.button), hex(COLOR.text), () => { if (page > 0) { page--; draw(); } });
            mkButton(card, '>', 88, 64, 180, -370, hex(COLOR.button), hex(COLOR.text), () => {
                if ((page + 1) * PER <= save.d.unlocked) { page++; draw(); } else this.toaster.show('Thắng thêm màn để mở tiếp');
            });
            // daily gift (moved here from the play screen)
            const gift = mkNode('gift', card, 96, 110, 236, 440);
            spr(gift, 'glow', 110, 110, 0, 10, hex(COLOR.accent, 90));
            spr(gift, 'gift', 64, 64, 0, 10);
            shadowed(mkLabel(gift, 'Quà', HUD.minFont, hex(COLOR.textSoft), 0, -36));
            this.mapGiftDot = alertDot(gift, 26, 36);
            this.mapGiftDot.active = save.dailyStatus().canClaim;
            gift.on(Node.EventType.TOUCH_END, () => this.daily(() => on.giftClaimed()));
            // settings (sound, music, tutorial, privacy), mirroring the gift
            const gear = mkNode('settings', card, 96, 110, -236, 440);
            spr(gear, 'orb', 64, 64, 0, 10, hex(COLOR.button));
            spr(gear, 'orb_gloss', 64, 64, 0, 10);
            spr(gear, 'gear', 36, 36, 0, 11);
            shadowed(mkLabel(gear, 'Cài đặt', HUD.minFont, hex(COLOR.textSoft), 0, -36));
            gear.on(Node.EventType.TOUCH_END, () => { sound.click(); on.settings(); });
            draw();
        }, {
            onBack: () => on.back(),
            onClose: () => on.closed(),
        });
    }

    /** "Thoát game?" (Back on the map). */
    confirmExit(exit: () => void) {
        this.modals.show('Thoát game?', '', [
            { label: 'Thoát', onClick: () => exit() },
            { label: 'Ở lại', primary: true },
        ], 260);
    }

    /** Daily gift: a 7-day streak of growing rewards. onClaimed runs after today's gift is taken. */
    daily(onClaimed: () => void) {
        const save = getSave();
        const s = save.dailyStatus();
        const text = s.canClaim
            ? `Chuỗi ${s.streak} ngày liên tiếp.\nBỏ lỡ 1 ngày sẽ tính lại từ đầu!`
            : `Đã nhận quà hôm nay (chuỗi ${s.streak} ngày).\nQuay lại vào ngày mai nhé!`;
        const buttons: ModalButton[] = s.canClaim
            ? [{ label: `Nhận ${DAILY[s.day - 1]} xu`, primary: true, onClick: () => {
                const r = save.claimDaily();
                sound.coin();
                this.toaster.show(`+${r} xu`);
                if (this.mapGiftDot && this.mapGiftDot.isValid) this.mapGiftDot.active = false;
                onClaimed();
            } }]
            : [{ label: 'OK', primary: true }];
        this.modals.show('Quà mỗi ngày', text, buttons, 540, card => {
            spr(card, 'gift', 60, 60, -176, 540 / 2 - 60);                // beside the title, clear of the text under it
            for (let i = 0; i < 7; i++) {
                const d = i + 1;
                const got = d < s.day || (!s.canClaim && d === s.day);
                const today = s.canClaim && d === s.day;
                const n = mkNode('day', card, 72, 110, -234 + i * 78, -34);
                if (today) spr(n, 'glow', 140, 140, 0, 0, hex(COLOR.accent, 140));
                spr(n, 'btn', 72, 110, 0, 0, hex(got ? COLOR.success : today ? COLOR.accent : '#3a4590'));
                spr(n, 'btn_gloss', 72, 110);
                shadowed(mkLabel(n, `Ngày ${d}`, 15, hex(COLOR.text), 0, 34));
                shadowed(mkLabel(n, got ? '✓' : String(DAILY[i]), 26, hex(COLOR.text), 0, 6));
                spr(n, 'coin', 26, 26, 0, -26);
            }
        });
    }

    /** End of the tutorial: the King says well done, and the button goes on to Màn 1. */
    tutorialDone(next: () => void) {
        this.modals.show('Bạn đã sẵn sàng!', 'Bạn đã biết cách chơi Đom Đóm.\nCùng thắp sáng Màn 1 nhé!', [
            { label: 'Vào Màn 1', primary: true, onClick: () => next() },
        ], 500, card => {
            const k = makeKing(card, COLOR.firefly, 130);
            k.setPosition(0, -30, 0);
            k.setScale(0, 0, 1);
            tween(k).delay(0.15).to(0.4, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' }).start();
        }, { onBack: close => { close(); next(); } });
    }

    /** Sound and music switches, the tutorial again, and the privacy policy. */
    settings(on: SettingsActions) {
        const save = getSave();
        this.modals.show('Cài đặt', '', [{ label: 'Đóng', primary: true }], 620, card => {
            this.toggleRow(card, 150, 'Âm thanh', () => save.d.settings.sound, v => sound.setSound(v));
            this.toggleRow(card, 56, 'Nhạc nền', () => save.d.settings.music, v => sound.setMusic(v));
            mkButton(card, 'Xem lại hướng dẫn', 420, 76, 0, -52, hex(COLOR.button), hex(COLOR.text), () => on.tutorial(), 26);
            const link = shadowed(mkLabel(card, 'Chính sách bảo mật', HUD.minFont, hex(COLOR.textSoft), 0, -138, false));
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
            mkButton(row, on ? 'Bật' : 'Tắt', 170, 68, 150, 0, hex(on ? COLOR.success : '#5a6078'), hex(COLOR.text), () => {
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
            mkLabel(tag, 'KHÓ', 14, hex(COLOR.text), 0, 1);
        }
        if (open) {
            const l = mkLabel(n, String(i + 1), 36, hex(COLOR.text), 0, 13);
            l.enableOutline = true; l.outlineColor = shade(hex(col), 0.45); l.outlineWidth = 3;
            if (st || i < save.d.unlocked) for (let s = 0; s < 3; s++) spr(n, s < st ? 'star' : 'star_off', 30, 30, -28 + s * 28, -46 + (s === 1 ? -3 : 0));
            n.on(Node.EventType.TOUCH_END, onPick);
            if (cur) tween(n).repeat(40, tween<Node>().to(0.6, { scale: new Vec3(1.08, 1.08, 1) }).to(0.6, { scale: new Vec3(1, 1, 1) })).start();
        } else {
            spr(n, 'lock', 46, 46, 0, 12);
            n.on(Node.EventType.TOUCH_END, () => this.toaster.show('Thắng màn trước để mở khoá'));
        }
    }
}
