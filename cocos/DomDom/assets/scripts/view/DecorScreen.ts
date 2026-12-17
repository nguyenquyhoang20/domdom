import { Node } from 'cc';
import { COLOR, HUD } from '../config/GameConfig';
import { DECORS } from '../core/Forest';
import { L } from '../services/I18n';
import { getSave } from '../services/Save';
import { sound } from '../services/Sound';
import { hasArt, spr } from './Art';
import { ModalLayer } from './ModalLayer';
import { Toaster } from './Toast';
import { hex, mkButton, mkLabel, mkNode, shadowed } from './Widgets';

/** "Trang trí rừng": the 8 decorations of the title screen's forest, bought once with coins, each in its own place. */
export class DecorScreen {
    constructor(private readonly modals: ModalLayer, private readonly toaster: Toaster) { }

    /** onBought runs after the shop has closed, so the new decoration can pop up in the forest. */
    open(onBought: (id: string) => void) {
        const save = getSave(), owned = save.d.forest.owned;
        let close = () => { /* set below */ };
        close = this.modals.show(L('Trang trí rừng', 'Decorate the forest'), '', [{ label: L('Đóng', 'Close'), primary: true }], 1040, card => {
            const have = mkNode('have', card, 300, 40, 0, 408);
            spr(have, 'coin', 34, 34, -100, 0);
            shadowed(mkLabel(have, L(`Bạn có ${save.coins} xu`, `You have ${save.coins}`), HUD.minFont, hex(COLOR.gold), 20, 0));
            DECORS.forEach((d, i) => {
                const x = i % 2 ? 140 : -140, y = 290 - Math.floor(i / 2) * 190, mine = owned.indexOf(d.id) >= 0;
                const cell = mkNode('item', card, 270, 180, x, y);
                spr(cell, 'panel', 270, 180);
                const pic = mkNode('pic', cell, 120, 90, 0, 38);
                const fit = Math.min(110 / d.w, 84 / d.h);
                if (hasArt('decor_' + d.id)) spr(pic, 'decor_' + d.id, d.w * fit, d.h * fit);
                else spr(pic, 'glow', 100, 90, 0, 0, hex(COLOR.firefly, 160));
                shadowed(mkLabel(cell, L(d.vi, d.en), HUD.minFont, hex(COLOR.text), 0, -22, true, 256));
                mkButton(cell, mine ? L('Đã có', 'Owned') : L(`Mua · ${d.price} xu`, `Buy · ${d.price}`), 230, 60, 0, -64,
                    hex(mine ? COLOR.button : COLOR.accent), hex(COLOR.text), () => {
                        if (owned.indexOf(d.id) >= 0) return;
                        if (!save.trySpend(d.price)) {
                            this.toaster.show(L(`Chưa đủ xu: cần ${d.price - save.coins} xu nữa`, `Not enough coins: ${d.price - save.coins} more`), 1.8, 'now');
                            return;
                        }
                        owned.push(d.id);
                        save.persist();
                        sound.coin();
                        close();
                        onBought(d.id);
                    }, 24);
            });
        });
    }
}
