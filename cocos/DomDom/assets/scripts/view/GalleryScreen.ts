import { Label, Node, Sprite, SpriteFrame, UITransform } from 'cc';
import { COLOR, FRAME_BORDER, FRAME_MAX, HUD } from '../config/GameConfig';
import { collectedCount, galleryPageCount, galleryPageLevels, galleryStartPage } from '../core/Gallery';
import { LEVEL_COUNT, LEVELS } from '../data/Levels';
import { getSave } from '../services/Save';
import { L } from '../services/I18n';
import { sound } from '../services/Sound';
import { spr } from './Art';
import { PictureSheet, pictureSheet } from './GalleryArt';
import { ModalLayer } from './ModalLayer';
import { Toaster } from './Toast';
import { clearChildren, hex, mkButton, mkLabel, mkNode, pressable, shadowed } from './Widgets';

export interface GalleryActions {
    /** Play a won level again (from the big view of its picture). */
    play(level: number): void;
}

const COLS = 3;
const TILE_PX = 256;                                   // canvas pixels of one small picture (shown at PIC design px)
const PIC = 124;
const FRAME = Math.round(PIC * FRAME_MAX / (FRAME_MAX - FRAME_BORDER));   // the wooden frame, as on the play screen
const COL_X = [-186, 0, 186];
const ROW_Y = [324, 140, -44, -228];
const BIG_PX = 512, BIG = 440;

/** A sprite showing one frame of a picture sheet. */
function sheetSprite(parent: Node, sf: SpriteFrame, size: number, x: number, y: number): Sprite {
    const s = mkNode('pic', parent, size, size, x, y).addComponent(Sprite);
    s.sizeMode = Sprite.SizeMode.CUSTOM;
    s.spriteFrame = sf;
    s.node.getComponent(UITransform)!.setContentSize(size, size);
    return s;
}

/** Frees the sheet's texture when the node showing it goes away (closed, next page, or every popup cleared at once). */
function ownSheet(n: Node, sheet: PictureSheet) {
    n.on(Node.EventType.NODE_DESTROYED, () => sheet.destroy());
}

/**
 * "Bộ sưu tập": the finished pictures of the levels won, 12 to a page, with their stars. Pictures not won
 * yet stay hidden behind a "?". Tapping a picture shows it big, with its name and a button to play that level again.
 */
export class GalleryScreen {
    constructor(private readonly modals: ModalLayer, private readonly toaster: Toaster) { }

    open(on: GalleryActions) {
        const save = getSave(), total = LEVEL_COUNT, pages = galleryPageCount(total);
        let page = galleryStartPage(save.d.stars, total);
        let grid: Node;
        let pageLabel: Label;
        const draw = () => {
            clearChildren(grid);
            const levels = galleryPageLevels(page, total), won = levels.map(i => save.starsOf(i) > 0);
            const sheet = pictureSheet(levels.map((i, j) => won[j] ? i : -1), TILE_PX, COLS);
            // one layer per kind of picture, so the whole page draws in a few batches
            const frames = mkNode('frames', grid, 0, 0), pics = mkNode('pics', grid, 0, 0);
            const stars = mkNode('stars', grid, 0, 0), texts = mkNode('texts', grid, 0, 0);
            ownSheet(pics, sheet);
            levels.forEach((i, j) => {
                const x = COL_X[j % COLS], y = ROW_Y[Math.floor(j / COLS)];
                const cell = mkNode('cell', grid, 180, 184, x, y);
                if (won[j]) {
                    spr(frames, 'frame', FRAME, FRAME, x, y + 18);
                    sheetSprite(pics, sheet.frames[j], PIC, x, y + 18);
                    const st = save.starsOf(i);
                    for (let s = 0; s < 3; s++) spr(stars, s < st ? 'star' : 'star_off', 30, 30, x - 32 + s * 32, y - 62);
                    // the name shows in the big view: names are long and words on screen stay 24 px or more
                    cell.on(Node.EventType.TOUCH_END, () => this.picture(i, on));
                } else {
                    sheetSprite(pics, sheet.frames[j], PIC, x, y + 18);
                    shadowed(mkLabel(texts, L(`Màn ${i + 1}`, `Level ${i + 1}`), HUD.minFont, hex(COLOR.textSoft), x, y - 68, false));
                    cell.on(Node.EventType.TOUCH_END, () => this.toaster.show(L(`Thắng Màn ${i + 1} để thấy tranh này`, `Win level ${i + 1} to see this picture`)));
                }
            });
            pageLabel.string = L(`Trang ${page + 1}/${pages}`, `Page ${page + 1}/${pages}`);
        };
        const count = collectedCount(save.d.stars, total);
        this.modals.show(L(`Bộ sưu tập  ·  ${count}/${total}`, `Collection  ·  ${count}/${total}`), '', [{ label: L('Đóng', 'Close'), primary: true }], 1040, card => {
            grid = mkNode('grid', card, 560, 740, 0, 0);
            pageLabel = shadowed(mkLabel(card, '', HUD.minFont, hex(COLOR.textSoft), 0, -370));
            mkButton(card, '<', 88, 64, -180, -370, hex(COLOR.button), hex(COLOR.text), () => { if (page > 0) { page--; draw(); } });
            mkButton(card, '>', 88, 64, 180, -370, hex(COLOR.button), hex(COLOR.text), () => { if (page < pages - 1) { page++; draw(); } });
            draw();
        });
    }

    /** One picture big, with its name and stars; "♪" sings its tune, "Chơi lại" plays that level again. */
    private picture(level: number, on: GalleryActions) {
        const save = getSave(), lv = LEVELS[level];
        this.modals.show(L(lv.name, lv.en), '', [
            { label: L('Chơi lại', 'Replay'), onClick: () => on.play(level) },
            { label: L('Đóng', 'Close'), primary: true },
        ], 860, card => {
            const sheet = pictureSheet([level], BIG_PX, 1);
            spr(card, 'frame', BIG * FRAME / PIC, BIG * FRAME / PIC, 0, 50);
            const pic = sheetSprite(card, sheet.frames[0], BIG, 0, 50);
            ownSheet(pic.node, sheet);
            const st = save.starsOf(level);
            for (let s = 0; s < 3; s++) spr(card, s < st ? 'star' : 'star_off', 46, 46, -52 + s * 52, -246 + (s === 1 ? 6 : 0));
            shadowed(mkLabel(card, L(`Màn ${level + 1}`, `Level ${level + 1}`), HUD.minFont, hex(COLOR.textSoft), 0, -292, false));
            // Tranh biết hát: the first phrase of the picture's tune (silent with the Sound setting off: say so)
            const note = mkNode('song', card, 88, 88, 214, -262);
            spr(note, 'orb', 88, 88, 0, 0, hex(COLOR.accent));
            spr(note, 'orb_gloss', 88, 88);
            shadowed(mkLabel(note, '♪', 50, hex(COLOR.text), 0, 2, false));
            pressable(note, () => {
                if (!sound.soundOn) this.toaster.show(L('Bật Âm thanh trong Cài đặt để nghe', 'Turn Sound on in Settings to listen'), 2, 'now');
                else sound.song(level);
            });
        }, { onClose: () => sound.stopSong() });
    }
}
