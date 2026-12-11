import {
    CAB_BOTTOM, CAB_SIDE, CAB_TOP, CELL_GAP, DESIGN_H, DESIGN_W, FRAME_BORDER, FRAME_MAX, FRAME_MIN, PAD_SIZE, PLANK,
} from '../config/GameConfig';

/**
 * Where everything goes on the play screen, in design pixels (origin at the screen centre, y up).
 * setScreen() places the header from the screen height; fit() fits picture, pads and cabinet to each level's
 * board: the jars get as much room as they can use, the picture takes what is left (400..500), and spare
 * height becomes spacing, mostly above the pads so the jars stay low, near the thumb.
 */
export class Layout {
    /** Visible screen height (720 wide; 1280 or taller). */
    screenH = DESIGN_H;
    headerY = 590;
    /** Picture frame size and centre, and the square its dots use. */
    frame = FRAME_MIN;
    picY = 340;
    picSize = FRAME_MIN - FRAME_BORDER;
    /** Centre line of the release pads. */
    padsY = 80;
    /** Top edge and height of the cabinet. */
    boardTop = 24;
    boardH = 650;
    /** Jar size in the cabinet. */
    cell = 70;

    /** Lowest point the cabinet may reach. */
    bottomY = -DESIGN_H / 2 + 12;

    /**
     * visibleH = visible screen height; insetTop / insetBottom = screen edges covered by a notch, rounded corners or
     * the gesture bar (design pixels). The header moves below the notch and the cabinet stays above the gesture
     * bar; the room comes from the spare height first, so the jars only shrink on short screens with a notch.
     */
    setScreen(visibleH: number, insetTop = 0, insetBottom = 0) {
        this.screenH = Math.max(DESIGN_H, Math.round(visibleH));
        this.headerY = this.screenH / 2 - 50 - insetTop;
        this.bottomY = -this.screenH / 2 + 12 + insetBottom;
    }

    /** Fits the level's board of rows x cols jars; returns the jar size. */
    fit(cols: number, rows: number): number {
        const bottom = this.bottomY, zoneTop = this.headerY - 36, zoneH = zoneTop - bottom;
        const SHELF = PAD_SIZE + 24, G1 = 8, G2 = 6;
        const cell = Math.floor(Math.min(
            (DESIGN_W - 4 - 2 * CAB_SIDE - (cols - 1) * CELL_GAP) / cols,
            (zoneH - FRAME_MIN - G1 - SHELF - G2 - CAB_TOP - CAB_BOTTOM) / rows - PLANK));
        const ch = rows * (cell + PLANK) + CAB_TOP + CAB_BOTTOM;
        this.frame = Math.max(FRAME_MIN, Math.min(FRAME_MAX, Math.floor(zoneH - G1 - SHELF - G2 - ch)));
        this.picSize = this.frame - FRAME_BORDER;
        const spare = Math.max(0, zoneH - (this.frame + G1 + SHELF + G2 + ch));
        this.picY = zoneTop - spare * 0.35 - this.frame / 2;
        this.padsY = this.picY - this.frame / 2 - G1 - spare * 0.3 - SHELF / 2;
        this.boardH = ch;
        this.boardTop = this.padsY - SHELF / 2 - G2 - spare * 0.1;
        this.cell = cell;
        return cell;
    }
}
