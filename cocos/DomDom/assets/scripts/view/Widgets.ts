import { Node, UITransform, Label, Color, Graphics, Sprite, Tween, UIOpacity, Vec2, Vec3, tween } from 'cc';
import { HUD } from '../config/GameConfig';
import { sound } from '../services/Sound';
import { artAspect, hasArt, spr } from './Art';
import { digitLayout } from '../core/Display';

// Building blocks for the interface, made from code: colours, nodes, labels, buttons, jars, the King firefly.
// Pictures come from the sprite atlas (view/Art.ts, drawn by tools/art).

export function hex(h: string, a = 255): Color {
    const n = parseInt(h.replace('#', ''), 16);
    return new Color((n >> 16) & 255, (n >> 8) & 255, n & 255, a);
}

/** Blend colour a towards b by k (0..1). */
export function mixHex(a: string, b: string, k: number, alpha = 255): Color {
    const ca = hex(a), cb = hex(b);
    return new Color(
        Math.round(ca.r + (cb.r - ca.r) * k),
        Math.round(ca.g + (cb.g - ca.g) * k),
        Math.round(ca.b + (cb.b - ca.b) * k),
        alpha,
    );
}

/** Colour c darkened by k (1 = unchanged), with alpha a. */
export function shade(c: Color, k: number, a = c.a): Color {
    return new Color(Math.round(c.r * k), Math.round(c.g * k), Math.round(c.b * k), a);
}

export function mkNode(name: string, parent: Node, w: number, h: number, x = 0, y = 0): Node {
    const n = new Node(name);
    n.layer = parent.layer;
    parent.addChild(n);
    n.addComponent(UITransform).setContentSize(w, h);
    n.setPosition(x, y, 0);
    return n;
}

export function mkLabel(parent: Node, text: string, size: number, color: Color,
                        x = 0, y = 0, bold = true, wrapWidth = 0): Label {
    const n = new Node('label');
    n.layer = parent.layer;
    parent.addChild(n);
    const ui = n.addComponent(UITransform);
    const l = n.addComponent(Label);
    l.string = text;
    l.fontSize = size;
    l.lineHeight = Math.round(size * 1.3);
    l.color = color;
    l.isBold = bold;
    l.horizontalAlign = Label.HorizontalAlign.CENTER;
    l.verticalAlign = Label.VerticalAlign.CENTER;
    if (wrapWidth > 0) {
        l.enableWrapText = true;
        l.overflow = Label.Overflow.RESIZE_HEIGHT;
        ui.setContentSize(wrapWidth, size * 1.3);
    }
    n.setPosition(x, y, 0);
    return l;
}

/** Soft dark drop shadow under a label, so text reads on any background. */
export function shadowed(l: Label, a = 170): Label {
    l.enableShadow = true;
    l.shadowColor = new Color(0, 0, 0, a);
    l.shadowOffset = new Vec2(0, -2);
    l.shadowBlur = 2;
    return l;
}

export interface Button { node: Node; label: Label; }

export function pressable(n: Node, onClick: () => void) {
    n.on(Node.EventType.TOUCH_START, () => n.setScale(0.94, 0.94, 1));
    n.on(Node.EventType.TOUCH_CANCEL, () => n.setScale(1, 1, 1));
    n.on(Node.EventType.TOUCH_END, () => { n.setScale(1, 1, 1); sound.click(); onClick(); });
}

/** Glossy rounded button in colour bg. Touch feedback: shrinks while pressed. */
export function mkButton(parent: Node, text: string, w: number, h: number, x: number, y: number,
                         bg: Color, fg: Color, onClick: () => void, fontSize = 28): Button {
    const n = mkNode('btn', parent, w, h, x, y);
    spr(n, 'btn', w, h, 0, 0, bg);
    spr(n, 'btn_gloss', w, h);
    const label = shadowed(mkLabel(n, text, fontSize, fg, 0, 3));
    pressable(n, onClick);
    return { node: n, label };
}

/** Round glossy button with a picture on it. */
export function roundButton(parent: Node, icon: string, size: number, x: number, y: number, color: Color, onClick: () => void): Node {
    const n = mkNode('round', parent, size, size, x, y);
    spr(n, 'orb', size, size, 0, 0, color);
    spr(n, 'orb_gloss', size, size);
    spr(n, icon, size * 0.5, size * 0.5, 0, size * 0.02);
    pressable(n, onClick);
    return n;
}

/** A number that can change, e.g. the fireflies left in a jar. */
export interface Counter { node: Node; set(n: number): void; }

/** Height of a digit picture for a number that would have been written with a label of font size 1. */
const DIGIT_H = 0.9;

/**
 * A number written with the digit pictures (digit_0 … digit_9): they share the jars' sheet, so a whole cabinet of jars
 * and their counts is drawn in a few batches, and a new value costs no text rendering. Without those pictures (an
 * older atlas) it is a label as before. size = the font size the label would have; shadow = soft dark shadow below.
 */
export function mkCount(parent: Node, value: number, size: number, color: Color, x = 0, y = 0, shadow = false): Counter {
    if (!hasArt('digit_0')) {
        const l = mkLabel(parent, String(value), size, color, x, y);
        if (shadow) shadowed(l);
        let cur = value;
        return { node: l.node, set: v => { if (v === cur || !l.isValid) return; cur = v; l.string = String(v); } };
    }
    const n = mkNode('count', parent, size, size, x, y);
    const h = size * DIGIT_H, shade = new Color(0, 0, 0, 150);
    let cur = NaN;
    const draw = (v: number) => {
        cur = v;
        clearChildren(n);
        const row = digitLayout(String(v), h, d => artAspect('digit_' + d) || 0.6, h * 0.04);
        if (shadow) row.forEach(p => spr(n, 'digit_' + p.d, p.w, h, p.x, -h * 0.07, shade));
        row.forEach(p => spr(n, 'digit_' + p.d, p.w, h, p.x, 0, color));
    };
    draw(value);
    return { node: n, set: v => { if (v !== cur && n.isValid) draw(v); } };
}

/** The night blue the jars are dimmed towards. */
const NIGHT_INK = '#0b1030';

/**
 * A glass jar full of fireflies of one colour, standing on the bottom of an s x s cell, with the firefly count on a badge.
 * The fireflies are a pile of beads like the lit beads of the picture: bright, with a halo and a shine, when the jar
 * can be picked; dim = the jar is out of reach (in the shadow at the back of the cabinet). Night-sky colours get a thin
 * white ring round each bead so they stay visible.
 */
export function makeJar(parent: Node, color: string, s: number, count: number | null, dim = false): { node: Node; count: Counter | null } {
    const n = mkNode('jar', parent, s, s);
    const jw = s * 0.86, jh = jw * 1.2, cy = -s / 2 + jh / 2;          // the jar picture has its shadow below the base
    const col = hex(color), dark = col.r * 0.3 + col.g * 0.59 + col.b * 0.11 < 80;   // night-sky colours: ringed beads
    const two = count !== null && count % 2 ? '2' : '';                 // two ways of piling the beads
    if (!dim) spr(n, 'glow', s * 1.32, s * 1.32, 0, cy - jh * 0.08, hex(color, 140));
    spr(n, 'jar_fill', jw, jh, 0, cy, mixHex(color, NIGHT_INK, dim ? 0.6 : 0.18));
    spr(n, 'jar_beads' + two, jw, jh, 0, cy, dim ? mixHex(color, NIGHT_INK, 0.45) : col);
    if (!dim && !dark) spr(n, 'jar_shine' + two, jw, jh, 0, cy, new Color(255, 255, 255, 200));
    if (dark) spr(n, 'jar_rims' + two, jw, jh, 0, cy, new Color(255, 255, 255, dim ? 60 : 130));
    spr(n, 'jar_glass', jw, jh, 0, cy, dim ? new Color(128, 128, 128, 255) : undefined);
    let counter: Counter | null = null;
    if (count !== null) {
        const badge = mkNode('badge', n, s * 0.42, s * 0.3, s * 0.29, -s * 0.33);
        spr(badge, 'badge', s * 0.42, s * 0.3, 0, 0, dim ? new Color(150, 155, 175, 255) : undefined);
        counter = mkCount(badge, count, Math.max(13, Math.round(s * 0.2)), hex('#1b2550'), 0, s * 0.008);
    }
    return { node: n, count: counter };
}

/** A jar covered with a cloth: its colour is revealed once the jar can be reached. */
export function makeHiddenJar(parent: Node, s: number, dim = false): Node {
    const n = mkNode('hidden', parent, s, s);
    const jw = s * 0.86, jh = jw * 1.2;
    spr(n, 'jar_hidden', jw, jh, 0, -s / 2 + jh / 2, dim ? new Color(140, 140, 150, 255) : undefined);
    return n;
}

/** Vines wrapped round a jar; the number is how many more jars must be picked to free it. */
export function drawVines(parent: Node, s: number, count: number): Node {
    const n = mkNode('vines', parent, s, s);
    const jw = s * 0.92, jh = jw * 1.15;
    spr(n, 'vines', jw, jh, 0, -s / 2 + jh / 2);
    const t = s * 0.4;
    spr(n, 'tag', t, t, 0, -s * 0.04);
    mkCount(n, count, Math.max(15, Math.round(s * 0.24)), hex('#ffffff'), 0, -s * 0.03, true);
    return n;
}

/**
 * The King firefly (the mascot with a gold crown): its lantern belly glows in the colour of the jars it was made of.
 * Three pictures of one framing, about 1.4 s wide: wings, the belly (white, tinted here), everything else on top.
 */
export function makeKing(parent: Node, color: string, s: number): Node {
    const n = mkNode('king', parent, s, s);
    const col = hex(color), K = s * 1.4, belly = -K * 0.29;
    spr(n, 'glow', s * 1.9, s * 1.9, 0, belly * 0.7, new Color(col.r, col.g, col.b, 170));
    spr(n, 'king_wings', K, K);
    spr(n, 'king_abdomen', K, K, 0, 0, mixHex(color, '#ffffff', 0.15));
    spr(n, 'core', s * 0.36, s * 0.36, 0, belly, new Color(255, 255, 255, 170));
    spr(n, 'king_top', K, K);
    return n;
}

/** Pulsing crown in the top-left corner of a pad or cabinet cell of size s: tapping it summons a King. */
export function crownBadge(parent: Node, s: number): Node {
    const w = Math.max(24, s * 0.38);
    const n = mkNode('crown', parent, w, w, -s * 0.3, s * 0.34);
    spr(n, 'glow', w * 1.6, w * 1.6, 0, 0, hex('#ffd23f', 160));
    spr(n, 'crown', w, w * 0.8);
    tween(n).repeatForever(tween<Node>()
        .to(0.45, { scale: new Vec3(1.2, 1.2, 1) }, { easing: 'sineOut' })
        .to(0.45, { scale: new Vec3(1, 1, 1) }, { easing: 'sineIn' })).start();
    return n;
}

// ---------------------------------------------------------------- emphasis: dim, pulse

const baseColor = new WeakMap<Sprite, Color>();

/**
 * Dims (or restores) every picture of a node subtree: darker and less colourful, same size, still tappable.
 * Labels are left alone so text keeps its contrast. Remembers each sprite's own colour the first time.
 */
export function setDim(node: Node, dim: boolean) {
    node.getComponentsInChildren(Sprite).forEach(s => {
        let base = baseColor.get(s);
        if (!base) { base = s.color.clone(); baseColor.set(s, base); }
        if (!dim) { s.color = base; return; }
        const grey = base.r * 0.3 + base.g * 0.59 + base.b * 0.11, k = HUD.dimBrightness, sat = HUD.dimSaturation;
        const ch = (v: number) => Math.round((grey + (v - grey) * sat) * k);
        s.color = new Color(ch(base.r), ch(base.g), ch(base.b), base.a);
    });
}

const pulsing = new WeakSet<Node>();

/** Starts or stops a slow, gentle pulse (grow to `amp` and back every `period` seconds). Safe to call every frame. */
export function setPulse(node: Node, on: boolean, amp = 1.08, period = 1.2) {
    if (on === pulsing.has(node)) return;
    Tween.stopAllByTarget(node);
    node.setScale(1, 1, 1);
    if (!on) { pulsing.delete(node); return; }
    pulsing.add(node);
    tween(node).repeatForever(tween<Node>()
        .to(period / 2, { scale: new Vec3(amp, amp, 1) }, { easing: 'sineOut' })
        .to(period / 2, { scale: new Vec3(1, 1, 1) }, { easing: 'sineIn' })).start();
}

/** Short sideways shake around `home` (its resting position), e.g. "not enough coins". */
export function shake(node: Node, home: Vec3) {
    const p = home.clone();
    Tween.stopAllByTarget(node);
    node.setPosition(p);
    pulsing.delete(node);
    tween(node)
        .to(0.05, { position: new Vec3(p.x - 10, p.y, 0) }).to(0.05, { position: new Vec3(p.x + 10, p.y, 0) })
        .to(0.05, { position: new Vec3(p.x - 6, p.y, 0) }).to(0.05, { position: p })
        .start();
}

/** Small bounce, e.g. a number that just changed. */
export function bounce(node: Node, amp = 1.25) {
    Tween.stopAllByTarget(node);
    pulsing.delete(node);
    node.setScale(amp, amp, 1);
    tween(node).to(0.25, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' }).start();
}

/** Red notification dot (e.g. a gift is waiting). */
export function alertDot(parent: Node, x: number, y: number): Node {
    const n = mkNode('dot', parent, 22, 22, x, y);
    const g = n.addComponent(Graphics);
    g.fillColor = hex('#ff3b3b'); g.circle(0, 0, 10); g.fill();
    g.lineWidth = 2.5; g.strokeColor = hex('#ffffff'); g.circle(0, 0, 10); g.stroke();
    return n;
}

/** Makes a node easier to hit without changing how it looks (children keep their own sizes). */
export function growHitArea(node: Node, w: number, h: number) {
    const ui = node.getComponent(UITransform)!;
    ui.setContentSize(Math.max(w, ui.width), Math.max(h, ui.height));
}

/** Stop every tween running on a node subtree (nodes and their UIOpacity), then destroy it. */
export function destroyDeep(n: Node) {
    const stop = (x: Node) => {
        Tween.stopAllByTarget(x);
        const op = x.getComponent(UIOpacity);
        if (op) Tween.stopAllByTarget(op);
        x.children.forEach(stop);
    };
    if (!n.isValid) return;
    stop(n);
    n.destroy();
}

export function clearChildren(parent: Node) {
    parent.children.slice().forEach(destroyDeep);
}
