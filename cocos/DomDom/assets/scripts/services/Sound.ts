import { Game, game } from 'cc';
import { phraseNotes, rowNote } from '../core/Melody';
import { tuneFor } from '../data/Melodies';
import { getSave } from './Save';

// Sound effects and a quiet night-time music loop, made on the fly with the Web Audio API: no sound files to
// download. Browsers only allow sound after the player touches the page, so the audio starts on the first touch.
// Where there is no Web Audio (a native build without it), every call does nothing.

const BAR = 4;                                   // seconds per chord of the music
// A minor, F, C, G: calm and a little wistful. Frequencies of each chord's notes, and its bass note.
const CHORDS: Array<{ notes: number[]; bass: number }> = [
    { notes: [220.0, 261.6, 329.6], bass: 110.0 },
    { notes: [174.6, 220.0, 261.6], bass: 87.3 },
    { notes: [196.0, 261.6, 329.6], bass: 130.8 },
    { notes: [196.0, 246.9, 293.7], bass: 98.0 },
];
const BELLS = [440, 523.3, 587.3, 659.3, 784, 880];              // A minor pentatonic, for the music's chimes
const SPARKS = [1046.5, 1174.7, 1318.5, 1568, 1760, 2093];     // C major pentatonic, high: a firefly lands

interface ToneOpts { type?: OscillatorType; vol?: number; attack?: number; slideTo?: number; delay?: number; music?: boolean; bus?: GainNode; }

class SoundSystem {
    private ctx: AudioContext | null = null;
    private sfxBus: GainNode | null = null;
    private musicBus: GainNode | null = null;
    private musicTimer: ReturnType<typeof setInterval> | null = null;
    private nextBar = 0;
    private bar = 0;
    private lastSpark = 0;
    private lastLaunch = 0;
    private nextRowAt = 0;
    private songBus: GainNode | null = null;          // the phrase playing (its own volume, to stop it)
    private songTimer: ReturnType<typeof setTimeout> | null = null;
    private lastTick = 0;
    private lastPop = 0;
    private noiseBuf: AudioBuffer | null = null;
    private started = false;

    /** Call once at launch: hooks the first touch (to start the audio) and pauses the sound while the game is hidden. */
    init() {
        if (this.started || typeof window === 'undefined') return;
        const AC = (window as any).AudioContext || (window as any).webkitAudioContext;
        if (!AC) return;
        this.started = true;
        const unlock = () => {
            if (!this.ctx) this.create(AC);
            if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
        };
        for (const ev of ['pointerdown', 'touchend', 'keydown']) window.addEventListener(ev, unlock, { capture: true, passive: true });
        game.on(Game.EVENT_HIDE, () => { if (this.ctx) this.ctx.suspend(); });
        game.on(Game.EVENT_SHOW, () => { if (this.ctx) this.ctx.resume(); });
    }

    get soundOn(): boolean { return getSave().d.settings.sound; }
    get musicOn(): boolean { return getSave().d.settings.music; }

    setSound(on: boolean) { getSave().setSetting('sound', on); if (on) this.click(); else this.stopSong(); }

    setMusic(on: boolean) {
        getSave().setSetting('music', on);
        if (on) this.startMusic(); else this.stopMusic();
    }

    // ---------------------------------------------------------------- effects
    /** A button. */
    click() { this.tone(1150, 0.06, { type: 'triangle', vol: 0.1, slideTo: 850 }); }

    /** A jar goes onto a pad: a little glass clink. */
    pick() {
        this.tone(1568, 0.2, { vol: 0.16 });
        this.tone(2349, 0.14, { vol: 0.07, delay: 0.012 });
    }

    /** A firefly lands on its dot: a soft random high note (at most ~14 a second). */
    light() {
        const c = this.ctx;
        if (!c || c.currentTime - this.lastSpark < 0.07) return;
        this.lastSpark = c.currentTime;
        this.tone(SPARKS[Math.floor(Math.random() * SPARKS.length)], 0.3, { vol: 0.045 });
    }

    /** The pads are full: a short low "no". */
    full() {
        this.tone(196, 0.13, { type: 'triangle', vol: 0.2, slideTo: 165 });
        this.tone(165, 0.16, { type: 'triangle', vol: 0.18, slideTo: 139, delay: 0.11 });
    }

    /** The King firefly: a rising, shining arpeggio. */
    king() {
        [523.3, 659.3, 784, 1046.5, 1318.5, 1568].forEach((f, i) => this.tone(f, 0.5, { type: 'triangle', vol: 0.13, delay: i * 0.06 }));
        for (let i = 0; i < 6; i++) this.tone(2093 + Math.random() * 1500, 0.25, { vol: 0.035, delay: 0.3 + i * 0.05 });
    }

    /**
     * Tranh biết hát – a picture is finished: the first phrase of its tune (4–7 s), the music turned down to 30%
     * meanwhile. Same voice as the listening page the tunes were approved on (tools/nghe-giai-dieu.js).
     */
    song(level: number) {
        const c = this.ctx;
        this.stopSong();
        if (!c || c.state !== 'running' || !this.soundOn) return;
        const bus = c.createGain();
        bus.connect(this.sfxBus!);
        this.songBus = bus;
        let end = 0;
        for (const n of phraseNotes(tuneFor(level))) {
            const at = 0.05 + n.at;
            this.tone(n.f, Math.max(0.14, n.dur * 0.95), { type: 'triangle', vol: 0.12, delay: at, bus });
            this.tone(n.f * 2, Math.max(0.1, n.dur * 0.6), { vol: 0.04, delay: at + 0.01, bus });
            end = Math.max(end, at + n.dur);
        }
        this.duck(true);
        this.songTimer = setTimeout(() => { this.songTimer = null; this.songBus = null; this.duck(false); }, (end + 0.3) * 1000);
    }

    /** Stops the phrase playing (a quick fade) and gives the music its volume back. */
    stopSong() {
        const c = this.ctx, bus = this.songBus;
        if (this.songTimer !== null) clearTimeout(this.songTimer);
        this.songTimer = null;
        this.songBus = null;
        if (!c || !bus) return;
        bus.gain.cancelScheduledValues(c.currentTime);
        bus.gain.setValueAtTime(bus.gain.value, c.currentTime);
        bus.gain.linearRampToValueAtTime(0, c.currentTime + 0.12);
        setTimeout(() => bus.disconnect(), 300);
        this.duck(false);
    }

    /** Level lost. */
    lose() {
        [392, 329.6, 261.6].forEach((f, i) => this.tone(f, 0.32, { type: 'triangle', vol: 0.15, delay: i * 0.2 }));
    }

    /** A firework rocket goes up: a soft rising whistle (at most one every 0.1 s). */
    fireworkLaunch() {
        const c = this.ctx;
        if (!c || c.currentTime - this.lastLaunch < 0.1) return;
        this.lastLaunch = c.currentTime;
        this.tone(700 + Math.random() * 200, 0.55, { vol: 0.022, slideTo: 1700, attack: 0.08 });
        this.noise(0.5, { vol: 0.03, freq: 3000, q: 0.8 });
    }

    /** A firework bursts: a soft boom, then a crackle of sparks (big = the finale). */
    fireworkPop(big = false) {
        const c = this.ctx;
        if (!c || c.currentTime - this.lastPop < 0.07) return;
        this.lastPop = c.currentTime;
        this.noise(big ? 0.6 : 0.4, { vol: big ? 0.28 : 0.2, freq: 500, q: 0.7, type: 'lowpass' });
        this.tone(120, 0.35, { type: 'triangle', vol: 0.12, slideTo: 45 });
        const n = big ? 12 : 6;
        for (let i = 0; i < n; i++) {
            this.noise(0.035, { vol: 0.04, freq: 3500 + Math.random() * 3500, q: 3, delay: 0.15 + Math.random() * (big ? 0.9 : 0.5) });
        }
    }

    /**
     * A picture row is fully lit: the next note of the picture's tune (i = rows lit so far in this level), with a soft
     * octave above. Rows that complete together play one after another, 0.11 s apart.
     */
    songNote(level: number, i: number) {
        const c = this.ctx;
        if (!c) return;
        const at = Math.max(c.currentTime, this.nextRowAt);
        if (at - c.currentTime > 0.6) return;                  // a long burst of rows (the King): don't lag behind
        this.nextRowAt = at + 0.11;
        const f = rowNote(tuneFor(level), i), d = at - c.currentTime;
        this.tone(f, 0.4, { type: 'triangle', vol: 0.08, delay: d });
        this.tone(f * 2, 0.25, { vol: 0.035, delay: d + 0.04 });
    }

    /** A praise word for a combo (level 0..4): a quick bright run, longer for higher levels. */
    praise(level: number) {
        const notes = [784, 987.8, 1174.7, 1568, 1975.5, 2349.3].slice(0, 3 + Math.min(level, 3));
        notes.forEach((f, i) => this.tone(f, 0.3, { type: 'triangle', vol: 0.09, delay: i * 0.05 }));
        this.tone(notes[notes.length - 1] * 1.5, 0.6, { vol: 0.04, delay: notes.length * 0.05, attack: 0.02 });
    }

    /** The King's swarm bursts: a deep whoosh. */
    whoosh() {
        this.noise(0.5, { vol: 0.16, freq: 700, q: 0.6, type: 'lowpass' });
        this.tone(110, 0.4, { type: 'triangle', vol: 0.12, slideTo: 40 });
    }

    /** A star of the win popup lands (i = 0, 1, 2). */
    star(i: number) {
        const f = [1046.5, 1318.5, 1568][Math.min(i, 2)];
        this.tone(f, 0.45, { type: 'triangle', vol: 0.12 });
        this.tone(f * 2, 0.3, { vol: 0.04, delay: 0.05 });
    }

    /** The coin counter of the win popup ticks up (at most one tick every 0.05 s). */
    tick() {
        const c = this.ctx;
        if (!c || c.currentTime - this.lastTick < 0.05) return;
        this.lastTick = c.currentTime;
        this.tone(2200, 0.04, { type: 'square', vol: 0.02 });
    }

    /** Coins received. */
    coin() {
        this.tone(1318.5, 0.08, { type: 'square', vol: 0.05 });
        this.tone(1975.5, 0.3, { type: 'square', vol: 0.05, delay: 0.08 });
    }

    // ---------------------------------------------------------------- music
    /** The music down to 30% while a phrase plays, or back up (only while the music is on). */
    private duck(down: boolean) {
        const c = this.ctx, b = this.musicBus;
        if (!c || !b || this.musicTimer === null) return;
        b.gain.cancelScheduledValues(c.currentTime);
        b.gain.setValueAtTime(b.gain.value, c.currentTime);
        b.gain.linearRampToValueAtTime(down ? 0.3 : 1, c.currentTime + (down ? 0.3 : 1.2));
    }

    private startMusic() {
        const c = this.ctx;
        if (!c || !this.musicOn || this.musicTimer !== null) return;
        this.musicBus!.gain.cancelScheduledValues(c.currentTime);
        this.musicBus!.gain.setValueAtTime(0.0001, c.currentTime);
        this.musicBus!.gain.exponentialRampToValueAtTime(1, c.currentTime + 2);
        this.nextBar = c.currentTime + 0.1;
        this.musicTimer = setInterval(() => this.scheduleMusic(), 400);
        this.scheduleMusic();
    }

    private stopMusic() {
        const c = this.ctx;
        if (this.musicTimer !== null) clearInterval(this.musicTimer);
        this.musicTimer = null;
        if (c && this.musicBus) {
            this.musicBus.gain.cancelScheduledValues(c.currentTime);
            this.musicBus.gain.setValueAtTime(this.musicBus.gain.value, c.currentTime);
            this.musicBus.gain.linearRampToValueAtTime(0, c.currentTime + 0.4);
        }
    }

    /** Plans the bars that start within the next second (a timer calls this a few times a second). */
    private scheduleMusic() {
        const c = this.ctx;
        if (!c || c.state !== 'running') return;
        if (this.nextBar < c.currentTime) this.nextBar = c.currentTime + 0.05;     // the timer was held back: skip ahead
        while (this.nextBar < c.currentTime + 1) {
            this.playBar(this.nextBar, CHORDS[this.bar % CHORDS.length]);
            this.nextBar += BAR;
            this.bar++;
        }
    }

    /** One chord: a soft pad (two slightly detuned voices per note), a bass note and a few chimes. */
    private playBar(t: number, chord: { notes: number[]; bass: number }) {
        const c = this.ctx!, out = this.musicBus!;
        const filter = c.createBiquadFilter();
        filter.type = 'lowpass'; filter.frequency.value = 900;
        const env = c.createGain();
        env.gain.setValueAtTime(0.0001, t);
        env.gain.linearRampToValueAtTime(0.05, t + 1.4);
        env.gain.setValueAtTime(0.05, t + BAR - 0.4);
        env.gain.linearRampToValueAtTime(0.0001, t + BAR + 1.2);
        filter.connect(env).connect(out);
        for (const f of chord.notes) {
            for (const detune of [-5, 5]) {
                const o = c.createOscillator();
                o.type = 'triangle'; o.frequency.value = f; o.detune.value = detune;
                o.connect(filter); o.start(t); o.stop(t + BAR + 1.3);
            }
        }
        this.tone(chord.bass, BAR, { vol: 0.07, attack: 0.6, delay: t - c.currentTime, music: true });
        const chimes = 1 + Math.floor(Math.random() * 3);
        for (let i = 0; i < chimes; i++) {
            const f = BELLS[Math.floor(Math.random() * BELLS.length)] * (Math.random() < 0.3 ? 2 : 1);
            this.tone(f, 1.8, { vol: 0.03, attack: 0.01, delay: t - c.currentTime + 0.3 + Math.random() * (BAR - 0.8), music: true });
        }
    }

    // ---------------------------------------------------------------- internals
    private create(AC: any) {
        try {
            const c: AudioContext = new AC();
            this.ctx = c;
            const comp = c.createDynamicsCompressor();       // many fireflies at once never clip
            comp.connect(c.destination);
            this.sfxBus = c.createGain(); this.sfxBus.gain.value = 0.9; this.sfxBus.connect(comp);
            this.musicBus = c.createGain(); this.musicBus.gain.value = 0; this.musicBus.connect(comp);
            this.startMusic();
        } catch (e) {
            this.ctx = null;
        }
    }

    /** One note with a quick attack and an exponential fade. */
    private tone(freq: number, dur: number, o: ToneOpts = {}) {
        const c = this.ctx;
        if (!c || c.state !== 'running' || (!o.music && !this.soundOn)) return;
        const t = c.currentTime + Math.max(0, o.delay || 0), vol = o.vol ?? 0.2, attack = o.attack ?? 0.005;
        const osc = c.createOscillator(), g = c.createGain();
        osc.type = o.type || 'sine';
        osc.frequency.setValueAtTime(freq, t);
        if (o.slideTo) osc.frequency.exponentialRampToValueAtTime(o.slideTo, t + dur);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(vol, t + attack);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        osc.connect(g).connect(o.bus || (o.music ? this.musicBus! : this.sfxBus!));
        osc.start(t);
        osc.stop(t + dur + 0.05);
    }

    /** A burst of filtered white noise (booms, whooshes and crackles), same fade as tone(). */
    private noise(dur: number, o: { vol?: number; freq?: number; q?: number; delay?: number; type?: BiquadFilterType } = {}) {
        const c = this.ctx;
        if (!c || c.state !== 'running' || !this.soundOn) return;
        if (!this.noiseBuf) {
            const len = Math.floor(c.sampleRate * 0.6), buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
            for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
            this.noiseBuf = buf;
        }
        const t = c.currentTime + Math.max(0, o.delay || 0);
        const src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
        src.buffer = this.noiseBuf;
        src.loop = true;
        f.type = o.type || 'bandpass'; f.frequency.value = o.freq ?? 1000; f.Q.value = o.q ?? 1;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(o.vol ?? 0.1, t + 0.004);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        src.connect(f).connect(g).connect(this.sfxBus!);
        src.start(t, Math.random() * 0.5);
        src.stop(t + dur + 0.05);
    }
}

/** The game's sound (one for the whole game). */
export const sound = new SoundSystem();
