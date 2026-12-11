// Đom Đóm – balance bots.
// Bots play the REAL game rules (core/GameModel.ts) thousands of times, with no graphics and simulated time,
// to measure win rates. They use their own silent copy of the rules, so the game on screen is not touched.
//
// How to use:
//   1. Open the game in Chrome: Cocos Preview (http://localhost:7456) or the web build.
//   2. Wait for the level map to appear, press F12 → Console, paste this whole file, press Enter.
//   3. BALANCE.report([0,1,2,3,4], 30)   → win % per level for 3 player types (30 games each)
//      BALANCE.calibrate(12, 30)         → finds [noise, pads, jarMul] for Màn 13 that hits its target
//   4. Copy calibrate() results into the TUNED table in assets/scripts/data/Difficulty.ts.
// Each call should stay under ~30 s; split long level lists into several calls.

(function () {
    const game = cc.director.getScene().getChildByName('Canvas').getComponent('FireflyGame');
    const Model = game.model.constructor;
    const STEP = Model.TICK;
    const g = new Model();                                // silent: no listener, nothing is drawn

    // Player models. rand = share of careless taps; pairs = deliberately collects pairs for a King;
    // wait = holds back when pads are nearly full; every = game ticks between taps (7 ticks ≈ 0.6 s).
    const PROFILES = {
        caothu: { rand: 0, pairs: true, wait: true, every: 3 },      // expert
        thuong: { rand: 0.15, pairs: true, wait: false, every: 6 },  // average player (the tuning target)
        moi: { rand: 0.3, pairs: false, wait: false, every: 7 },     // new / casual player
    };

    // Target win rate of the average player for level i (0-based) – keep in sync with data/Difficulty.ts.
    function target(i) {
        if (i < 3) return 100;
        const t = Math.min(1, (i - 3) / 27);
        if (i % 5 === 4) return Math.round(80 - 15 * t);
        if (i % 5 === 0) return 96;
        return Math.round(97 - 12 * t);
    }

    function choose(prof) {
        const pick = [];
        g.board.forEach((t, k) => { if (t && g.pickable(k)) pick.push(k); });
        if (!pick.length) return -1;
        const free = g.pads.slice(0, g.padCount).filter(s => !s).length;
        const pairs = g.pairColors();
        const kingMoves = pick.filter(k => pairs.has(g.board[k].c));
        if (free === 0) return kingMoves.length ? kingMoves[0] : -1;
        if (Math.random() < prof.rand) return pick[Math.floor(Math.random() * pick.length)];
        if (kingMoves.length) return kingMoves[0];
        const need = new Set();
        for (const y of g.windowRows()) for (let x = 0; x < g.W; x++) { const p = g.px[y * g.W + x]; if (!p.f) need.add(p.c); }
        g.pads.forEach(s => { if (s) need.delete(s.c); });
        const nd = pick.filter(k => need.has(g.board[k].c));
        if (nd.length) return nd[0];
        if (prof.pairs) {
            const on = new Set(g.pads.filter(s => s).map(s => s.c));
            const pr = pick.filter(k => on.has(g.board[k].c));
            if (pr.length && free > 1) return pr[0];
        }
        if (prof.wait && free <= 2) return -1;
        return pick[Math.floor(Math.random() * pick.length)];
    }

    /** knobs = optional { noise, pads, jm } forced over the game's own difficulty. */
    function difficulty(i, knobs) {
        const d = Model.difficulty(i);
        if (!knobs) return d;
        d.noise = knobs.noise;
        d.pads = knobs.pads;
        d.jars = Math.min(56, Math.round(Math.round(Model.level(i).jars * (1 + Math.min(i, 30) * 0.01)) * knobs.jm));
        return d;
    }

    function winRate(i, prof, R, knobs) {
        let w = 0;
        for (let r = 0; r < R; r++) {
            g.start(i, difficulty(i, knobs));
            let n = 0;
            while (g.state === 'play' && n++ < 2500) {
                const k = choose(prof);
                if (k >= 0) g.pick(k);
                for (let s = 0; s < prof.every; s++) g.step(STEP);
            }
            if (g.state === 'done') w++;
        }
        return Math.round(w / R * 100);
    }

    window.BALANCE = {
        report(levels, R = 30) {
            const out = {};
            for (const name in PROFILES) {
                out[name] = levels.map(i => (i % 5 === 4 ? '[' : '') + winRate(i, PROFILES[name], R) + (i % 5 === 4 ? ']' : '')).join(' ');
            }
            out.target = levels.map(target).join(' ');
            return out;
        },

        calibrate(i, R = 30) {
            const goal = target(i), basePads = i % 5 === 4 ? 6 : 7;
            if (goal >= 100) return { level: i + 1, row: [2, basePads, 1] };
            // harder and harder settings; the last rung (one more pad less) is for small pictures such as "Đèn lồng"
            const ladder = [{ pads: basePads, jm: 1 }, { pads: basePads - 1, jm: 1 }, { pads: basePads - 1, jm: 1.4 },
                { pads: basePads - 2, jm: 1.4 }];
            let best = null;
            for (const L of ladder) {
                const top = winRate(i, PROFILES.thuong, R, { noise: 30, ...L });
                if (top > goal + 4 && L !== ladder[ladder.length - 1]) { best = { noise: 30, ...L, rate: top }; continue; }
                let lo = 2, hi = 30;
                for (let it = 0; it < 6; it++) {
                    const mid = (lo + hi) / 2;
                    const rate = winRate(i, PROFILES.thuong, R, { noise: mid, ...L });
                    if (!best || Math.abs(rate - goal) <= Math.abs(best.rate - goal)) best = { noise: mid, ...L, rate };
                    if (rate > goal) lo = mid; else hi = mid;
                }
                break;
            }
            return { level: i + 1, target: goal, winRate: best.rate, row: [Math.round(best.noise), best.pads, best.jm] };
        },
    };
    return 'BALANCE ready: BALANCE.report([0,1,2,3,4], 30) / BALANCE.calibrate(12, 30)';
})();
