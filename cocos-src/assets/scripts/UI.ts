import { Node, UITransform, Graphics, Label, Color, Tween, UIOpacity } from 'cc';

// Small helpers: every visual in the game is drawn with Graphics + Label, no image assets needed.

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

export interface Button { node: Node; label: Label; }

/** Rounded 3D-ish button. Touch feedback: shrinks while pressed. */
export function mkButton(parent: Node, text: string, w: number, h: number, x: number, y: number,
                         bg: Color, fg: Color, onClick: () => void, fontSize = 28): Button {
    const n = mkNode('btn', parent, w, h, x, y);
    const g = n.addComponent(Graphics);
    const r = Math.min(18, h / 2);
    g.fillColor = new Color(Math.round(bg.r * 0.65), Math.round(bg.g * 0.65), Math.round(bg.b * 0.65), bg.a);
    g.roundRect(-w / 2, -h / 2 - 5, w, h, r);
    g.fill();
    g.fillColor = bg;
    g.roundRect(-w / 2, -h / 2, w, h, r);
    g.fill();
    const label = mkLabel(n, text, fontSize, fg);
    n.on(Node.EventType.TOUCH_START, () => n.setScale(0.94, 0.94, 1));
    n.on(Node.EventType.TOUCH_CANCEL, () => n.setScale(1, 1, 1));
    n.on(Node.EventType.TOUCH_END, () => { n.setScale(1, 1, 1); onClick(); });
    return { node: n, label };
}

export function drawStar(g: Graphics, cx: number, cy: number, r: number, color: Color) {
    g.fillColor = color;
    for (let i = 0; i < 10; i++) {
        const ang = Math.PI / 2 + i * Math.PI / 5;
        const rr = i % 2 === 0 ? r : r * 0.45;
        const x = cx + Math.cos(ang) * rr, y = cy + Math.sin(ang) * rr;
        if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
    }
    g.close();
    g.fill();
}

export function drawCoin(g: Graphics, cx: number, cy: number, r: number) {
    g.fillColor = hex('#c98d00'); g.circle(cx, cy - 2, r); g.fill();
    g.fillColor = hex('#ffcf3f'); g.circle(cx, cy, r); g.fill();
    g.fillColor = hex('#ffe58a'); g.circle(cx, cy, r * 0.62); g.fill();
}

/** A glass jar full of fireflies of one colour, with the firefly count on a badge. */
export function makeJar(parent: Node, color: string, s: number, count: number | null): { node: Node; label: Label | null } {
    const n = mkNode('jar', parent, s, s);
    const g = n.addComponent(Graphics);
    const bw = s * 0.6, bh = s * 0.58, bx = -bw / 2, by = -s * 0.38, rr = s * 0.12;

    g.fillColor = hex(color, 45); g.circle(0, by + bh * 0.45, s * 0.42); g.fill();           // glow
    g.fillColor = mixHex(color, '#0b1030', 0.55, 230); g.roundRect(bx, by, bw, bh, rr); g.fill(); // tinted glass
    g.fillColor = hex(color, 130); g.circle(0, by + bh * 0.42, s * 0.2); g.fill();            // inner light

    g.fillColor = mixHex(color, '#ffffff', 0.55);                                              // fireflies
    const dots = [[-0.11, 0.3], [0.1, 0.5], [-0.03, 0.72], [0.14, 0.2]];
    for (const [dx, dy] of dots) g.circle(dx * s, by + bh * dy, s * 0.045);
    g.fill();

    g.lineWidth = Math.max(2, s * 0.035);                                                      // glass edge + shine
    g.strokeColor = hex('#e8ecff', 170); g.roundRect(bx, by, bw, bh, rr); g.stroke();
    g.strokeColor = hex('#ffffff', 110);
    g.moveTo(bx + bw * 0.18, by + bh * 0.25); g.lineTo(bx + bw * 0.18, by + bh * 0.75); g.stroke();

    g.fillColor = hex('#cfd6ff', 90); g.rect(-bw * 0.36, by + bh, bw * 0.72, s * 0.05); g.fill(); // neck
    g.fillColor = hex('#b07a4f'); g.roundRect(-bw * 0.42, by + bh + s * 0.05, bw * 0.84, s * 0.12, s * 0.03); g.fill(); // lid
    g.fillColor = hex('#8a5a37'); g.rect(-bw * 0.42, by + bh + s * 0.05, bw * 0.84, s * 0.03); g.fill();

    let label: Label | null = null;
    if (count !== null) {
        const badge = mkNode('badge', n, s * 0.42, s * 0.26, s * 0.29, -s * 0.36);
        const bg = badge.addComponent(Graphics);
        bg.fillColor = hex('#ffffff', 235);
        bg.roundRect(-s * 0.21, -s * 0.13, s * 0.42, s * 0.26, s * 0.1);
        bg.fill();
        label = mkLabel(badge, String(count), Math.max(12, Math.round(s * 0.2)), hex('#1b2550'));
    }
    return { node: n, label };
}

/** A jar covered with a cloth: colour is revealed once the jar becomes reachable. */
export function makeHiddenJar(parent: Node, s: number): Node {
    const n = mkNode('hidden', parent, s, s);
    const g = n.addComponent(Graphics);
    const bw = s * 0.6, bh = s * 0.58, by = -s * 0.38;
    g.fillColor = hex('#3b4072'); g.roundRect(-bw / 2, by, bw, bh, s * 0.12); g.fill();
    g.fillColor = hex('#8a5a37'); g.roundRect(-bw * 0.42, by + bh + s * 0.05, bw * 0.84, s * 0.12, s * 0.03); g.fill();
    g.fillColor = hex('#6c5a9e');
    g.moveTo(-bw * 0.62, by + bh + s * 0.14); g.lineTo(bw * 0.62, by + bh + s * 0.14);
    g.lineTo(bw * 0.5, by - s * 0.02); g.lineTo(-bw * 0.5, by - s * 0.02);
    g.close(); g.fill();
    mkLabel(n, '?', Math.round(s * 0.36), hex('#e6ddff'), 0, s * 0.02);
    return n;
}

/** Vines wrapped around a jar; the number is how many more jars must be picked to free it. */
export function drawVines(parent: Node, s: number, count: number): Node {
    const n = mkNode('vines', parent, s, s);
    const g = n.addComponent(Graphics);
    g.lineWidth = Math.max(3, s * 0.06);
    g.strokeColor = hex('#3fae6a');
    g.moveTo(-s * 0.45, s * 0.3); g.bezierCurveTo(-s * 0.1, s * 0.5, s * 0.1, -s * 0.5, s * 0.45, -s * 0.3); g.stroke();
    g.moveTo(-s * 0.45, -s * 0.25); g.bezierCurveTo(-s * 0.1, -s * 0.5, s * 0.15, s * 0.45, s * 0.45, s * 0.3); g.stroke();
    g.fillColor = hex('#6fdc8c');
    g.ellipse(-s * 0.25, s * 0.32, s * 0.08, s * 0.045);
    g.ellipse(s * 0.22, -s * 0.28, s * 0.08, s * 0.045);
    g.ellipse(s * 0.25, s * 0.25, s * 0.08, s * 0.045);
    g.fill();
    g.fillColor = hex('#1d5b3a'); g.circle(0, 0, s * 0.18); g.fill();
    g.lineWidth = 2; g.strokeColor = hex('#6fdc8c'); g.circle(0, 0, s * 0.18); g.stroke();
    mkLabel(n, String(count), Math.max(14, Math.round(s * 0.22)), hex('#ffffff'));
    return n;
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
