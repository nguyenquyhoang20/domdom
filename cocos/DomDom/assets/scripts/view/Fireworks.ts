import { Color, Node, Sprite } from 'cc';
import { DESIGN_H, DESIGN_W } from '../config/GameConfig';
import { sound } from '../services/Sound';
import { spr } from './Art';
import { Layout } from './Layout';
import { hex, mkNode } from './Widgets';

// Fireworks when a level is won. Rockets climb from the bottom of the screen with a glowing trail and burst over the
// finished picture; a few more burst above the win popup (more stars, more bursts; 3 stars end with a big golden
// shower). Some bursts turn into a swarm of fireflies that hover and blink before they fade.
// Sparks are pooled sprites moved by update() (no tweens), so a couple of hundred stay cheap on a phone, and they
// all use the game atlas, so they draw in one batch. With the system's "reduce motion" setting on there are no
// rockets: three slow firefly swarms only.

type Kind = 'peony' | 'ring' | 'swarm' | 'willow';

/** What the win was worth. colors = the picture's colours (any brightness; they are lightened for the night sky). */
export interface FireworksShow { colors: string[]; stars: number; hard: boolean; }

const GOLD = '#ffd23f';
const MAX_SPARKS = 260;            // beyond this, new sparks are skipped
const POPUP_AT = 1.2;              // seconds after the win when FireflyGame opens the win popup
const SIZE: { [frame: string]: number } = { glow: 128, spark: 64 };

interface Spark {
    node: Node; sprite: Sprite; frame: string;
    x: number; y: number; vx: number; vy: number;
    age: number; life: number; size: number;
    drag: number;                  // share of the speed kept after one second
    grav: number;                  // px/s², negative = floats up
    r: number; g: number; b: number;
    blink: number;                 // 0 steady, 1 crackle (random flicker late in life), 2 firefly (soft pulse)
    wander: number;                // sideways drift (fireflies)
    phase: number;
    streak: boolean;               // stretched along its motion
    grow: number;                  // > 0: a flash that grows to this scale while it fades
}

interface Opts {
    life: number; size: number; col: string;
    drag?: number; grav?: number; blink?: number; wander?: number; streak?: boolean; grow?: number; frame?: string;
}

interface Rocket { head: Spark; x0: number; y0: number; x1: number; y1: number; t: number; dur: number; trail: number; launch: Launch; }
interface Launch { at: number; x: number; y: number; kind: Kind; cols: string[]; big: boolean; rocket: boolean; }

const rnd = (a: number, b: number) => a + Math.random() * (b - a);

/** Colours bright enough to glow on the night sky. */
function lighten(cols: string[]): string[] {
    const out: string[] = [];
    for (const c of cols) {
        const v = hex(c), lum = 0.3 * v.r + 0.59 * v.g + 0.11 * v.b, k = lum < 90 ? 0.55 : 0.3;
        const ch = (x: number) => ('0' + Math.round(x + (255 - x) * k).toString(16)).slice(-2);
        const s = `#${ch(v.r)}${ch(v.g)}${ch(v.b)}`;
        if (out.indexOf(s) < 0) out.push(s);
    }
    return out.length ? out : [GOLD, '#ff9f43', '#9fd4ff'];
}

function reducedMotion(): boolean {
    try {
        return typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch (e) {
        return false;
    }
}

export class Fireworks {
    private readonly root: Node;
    private readonly free: { [frame: string]: Spark[] } = {};
    private sparks: Spark[] = [];
    private rockets: Rocket[] = [];
    private queue: Launch[] = [];
    private clock = 0;
    private made = 0;
    private readonly tint = new Color();

    constructor(parent: Node, private readonly layout: Layout) {
        this.root = mkNode('fireworks', parent, DESIGN_W, DESIGN_H);
    }

    /** Stops the show at once (a new level starts). */
    clear() {
        for (const s of this.sparks) this.release(s);
        for (const r of this.rockets) this.release(r.head);
        this.sparks = [];
        this.rockets = [];
        this.queue = [];
    }

    /** Starts the show for a won level. */
    play(show: FireworksShow) {
        this.clear();
        this.clock = 0;
        const L = this.layout, top = L.screenH / 2;
        const cols = lighten(show.colors);
        const pick = () => cols[Math.floor(Math.random() * cols.length)];
        const pair = () => [pick(), Math.random() < 0.5 ? pick() : GOLD];
        const q = this.queue;

        if (reducedMotion()) {
            [0, 0.5, 1].forEach((at, i) => q.push({ at, x: (i - 1) * 190, y: L.picY + rnd(-50, 50), kind: 'swarm', cols: pair(), big: false, rocket: false }));
            return;
        }
        // over the finished picture, before the popup opens
        const xs = [-0.28, 0, 0.28].sort(() => Math.random() - 0.5);
        xs.forEach((fx, i) => q.push({
            at: i * 0.18, x: fx * L.frame + rnd(-30, 30), y: L.picY + rnd(-0.12, 0.28) * L.frame,
            kind: i === 1 ? 'ring' : 'peony', cols: pair(), big: false, rocket: true,
        }));
        // above the popup: 2 per star (+2 on a hard level); 3 stars end with a big golden shower
        const more = Math.min(8, show.stars * 2 + (show.hard ? 2 : 0));
        const lo = Math.min(330, top - 200), hi = Math.max(lo + 60, top - 120);
        const kinds: Kind[] = ['peony', 'swarm', 'ring', 'peony'];
        for (let i = 0; i < more; i++) {
            const finale = i === more - 1 && show.stars >= 3;
            q.push({
                at: POPUP_AT - 0.3 + i * 0.3,
                x: finale ? 0 : (i % 2 ? 1 : -1) * rnd(120, 250),
                y: finale ? hi - 30 : rnd(lo, hi),
                kind: finale ? 'willow' : kinds[i % kinds.length],
                cols: finale ? [GOLD, '#fff1c2'] : pair(), big: finale, rocket: true,
            });
        }
    }

    /** Call every frame (also while a popup is open). */
    update(dt: number) {
        if (!this.sparks.length && !this.rockets.length && !this.queue.length) return;
        dt = Math.min(dt, 0.05);
        this.clock += dt;
        const parent = this.root.parent;                         // stay above popups opened after the show began
        if (parent && this.root.getSiblingIndex() !== parent.children.length - 1) this.root.setSiblingIndex(parent.children.length - 1);

        while (this.queue.length && this.queue[0].at <= this.clock) this.launch(this.queue.shift()!);

        for (let i = this.rockets.length - 1; i >= 0; i--) {
            const r = this.rockets[i], h = r.head;
            r.t += dt;
            const u = Math.min(1, r.t / r.dur), e = 1 - (1 - u) * (1 - u);
            const x = r.x0 + (r.x1 - r.x0) * e + Math.sin(u * Math.PI * 2) * 6, y = r.y0 + (r.y1 - r.y0) * e;
            h.vx = (x - h.x) / dt; h.vy = (y - h.y) / dt; h.x = x; h.y = y;
            for (r.trail -= dt; r.trail <= 0; r.trail += 0.02) {
                this.spawn(x + rnd(-3, 3), y - 8, rnd(-25, 25), rnd(-70, -20),
                    { life: rnd(0.35, 0.55), size: rnd(26, 36), col: '#ffcf7a', drag: 0.4, grav: 80, blink: 1 });
            }
            this.draw(h);
            if (u >= 1) {
                this.release(h);
                this.rockets.splice(i, 1);
                this.burst(r.launch);
            }
        }

        let n = 0;
        for (const s of this.sparks) {
            if (this.step(s, dt)) { this.draw(s); this.sparks[n++] = s; }
            else this.release(s);
        }
        this.sparks.length = n;
    }

    // ---------------------------------------------------------------- internals
    private launch(l: Launch) {
        if (!l.rocket) { this.burst(l); return; }
        const head = this.take('glow');
        if (!head) return;
        const y0 = -this.layout.screenH / 2 - 20;
        this.reset(head, l.x * 0.6 + rnd(-40, 40), y0, 0, 0, { life: 1e9, size: 46, col: '#fff3c9', streak: true });
        this.rockets.push({ head, x0: head.x, y0, x1: l.x, y1: l.y, t: 0, dur: rnd(0.55, 0.7), trail: 0, launch: l });
        sound.fireworkLaunch();
    }

    /** One firework bursting at (l.x, l.y). */
    private burst(l: Launch) {
        const { x, y, cols } = l, big = l.big ? 1.35 : 1;
        const col = (i: number) => cols[i % cols.length];
        this.spawn(x, y, 0, 0, { life: 0.3, size: 280 * big, col: '#fff6dc', grow: 1.5, drag: 1, grav: 0 });  // the flash
        sound.fireworkPop(l.big);

        switch (l.kind) {
            case 'peony': {
                const count = 28;
                for (let i = 0; i < count; i++) {
                    const a = (i / count) * Math.PI * 2 + rnd(-0.08, 0.08), v = rnd(290, 370) * big;
                    this.spawn(x, y, Math.cos(a) * v, Math.sin(a) * v,
                        { life: rnd(1.1, 1.45), size: rnd(52, 66), col: col(i), drag: 0.22, grav: 170, streak: true, blink: i % 3 ? 0 : 1 });
                }
                break;
            }
            case 'ring': {
                for (let i = 0; i < 24; i++) {                                       // a crisp outer ring
                    const a = (i / 24) * Math.PI * 2, v = 340 * big;
                    this.spawn(x, y, Math.cos(a) * v, Math.sin(a) * v,
                        { life: 1.2, size: 56, col: col(0), drag: 0.2, grav: 140, streak: true });
                }
                for (let i = 0; i < 10; i++) {                                       // and a small inner one
                    const a = (i / 10) * Math.PI * 2 + 0.3, v = 160 * big;
                    this.spawn(x, y, Math.cos(a) * v, Math.sin(a) * v,
                        { life: 1.0, size: 48, col: col(1), drag: 0.2, grav: 140, blink: 1 });
                }
                break;
            }
            case 'swarm': {                                                          // it bursts into fireflies
                for (let i = 0; i < 22; i++) {
                    const a = Math.random() * Math.PI * 2, v = rnd(110, 260) * big;
                    this.spawn(x, y, Math.cos(a) * v, Math.sin(a) * v,
                        { life: rnd(1.7, 2.3), size: rnd(46, 60), col: i % 2 ? GOLD : col(i), drag: 0.08, grav: -18, blink: 2, wander: 70 });
                }
                break;
            }
            case 'willow': {                                                         // a big golden shower
                for (let i = 0; i < 40; i++) {
                    const a = (i / 40) * Math.PI * 2 + rnd(-0.05, 0.05), v = rnd(220, 290) * big;
                    this.spawn(x, y, Math.cos(a) * v, Math.sin(a) * v,
                        { life: rnd(2.0, 2.5), size: rnd(52, 62), col: col(i), drag: 0.3, grav: 95, streak: true, blink: 1 });
                }
                for (let i = 0; i < 10; i++) {                                       // twinkling stars inside
                    const a = Math.random() * Math.PI * 2, v = rnd(60, 160);
                    this.spawn(x, y, Math.cos(a) * v, Math.sin(a) * v,
                        { life: rnd(1.3, 1.9), size: rnd(40, 54), col: '#fff1c2', drag: 0.2, grav: 40, blink: 2, frame: 'spark' });
                }
                break;
            }
        }
    }

    private spawn(x: number, y: number, vx: number, vy: number, o: Opts) {
        const s = this.take(o.frame || 'glow');
        if (!s) return;
        this.reset(s, x, y, vx, vy, o);
        this.sparks.push(s);
    }

    /** A pooled sprite of that frame, or null when the limit is reached. */
    private take(frame: string): Spark | null {
        const pool = this.free[frame] || (this.free[frame] = []);
        const s = pool.pop();
        if (s) { s.node.active = true; return s; }
        if (this.made >= MAX_SPARKS) return null;
        this.made++;
        const sprite = spr(this.root, frame, SIZE[frame], SIZE[frame]);
        return {
            node: sprite.node, sprite, frame, x: 0, y: 0, vx: 0, vy: 0, age: 0, life: 1, size: 1, drag: 1, grav: 0,
            r: 255, g: 255, b: 255, blink: 0, wander: 0, phase: 0, streak: false, grow: 0,
        };
    }

    private reset(s: Spark, x: number, y: number, vx: number, vy: number, o: Opts) {
        const c = hex(o.col);
        s.x = x; s.y = y; s.vx = vx; s.vy = vy;
        s.age = 0; s.life = o.life; s.size = o.size;
        s.drag = o.drag ?? 0.3; s.grav = o.grav ?? 120;
        s.r = c.r; s.g = c.g; s.b = c.b;
        s.blink = o.blink || 0; s.wander = o.wander || 0; s.phase = Math.random() * 6.28;
        s.streak = !!o.streak; s.grow = o.grow || 0;
        s.node.angle = 0;
        this.draw(s);
    }

    private release(s: Spark) {
        if (!s.node.isValid) return;
        s.node.active = false;
        this.free[s.frame].push(s);
    }

    /** Moves a spark; false when its life is over. */
    private step(s: Spark, dt: number): boolean {
        s.age += dt;
        if (s.age >= s.life) return false;
        const keep = Math.pow(s.drag, dt);
        s.vx *= keep;
        s.vy = s.vy * keep - s.grav * dt;
        if (s.wander) s.vx += Math.sin(s.age * 5 + s.phase) * s.wander * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        return true;
    }

    private draw(s: Spark) {
        const k = Math.min(1, s.age / s.life);
        let a = s.grow ? (1 - k) * (1 - k) : k < 0.45 ? 1 : Math.pow((1 - k) / 0.55, 1.3);
        if (s.blink === 1 && k > 0.45 && Math.random() < 0.35) a *= 0.2;
        else if (s.blink === 2) a *= 0.55 + 0.45 * Math.sin(s.age * 10 + s.phase);
        let sx = (s.size / SIZE[s.frame]) * (s.grow ? 0.6 + (s.grow - 0.6) * k : 1 - 0.35 * k);
        const sy = sx;
        if (s.streak) {
            const v = Math.sqrt(s.vx * s.vx + s.vy * s.vy);
            sx *= 1 + Math.min(v / 180, 1.8);
            s.node.angle = Math.atan2(s.vy, s.vx) * 180 / Math.PI;
        }
        s.node.setPosition(s.x, s.y, 0);
        s.node.setScale(sx, sy, 1);
        this.tint.set(s.r, s.g, s.b, Math.round(Math.max(0, Math.min(1, a)) * 255));
        s.sprite.color = this.tint;
    }
}
