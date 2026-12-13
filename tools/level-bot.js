// Đom Đóm – level bots for the command line (Node 18+). They play the REAL game rules (core/GameModel.ts, compiled
// on the fly) thousands of times with simulated time and no graphics, to measure and tune win rates.
//
//   node tools/level-bot.js report    [from] [to] [games]   win % per level (Màn from..to) for 3 player types
//   node tools/level-bot.js calibrate [from] [to] [games]   finds [noise, pads, jarMul] for each level so the
//                                                           average player wins targetWinRate(level) % of the time
// calibrate prints rows to paste into the TUNED table in assets/scripts/data/Difficulty.ts.
// Levels are numbered from 1 here (Màn 1 = 1). Uses all CPU cores.

const { execSync } = require('child_process');
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');
const os = require('os');
const path = require('path');
const fs = require('fs');

const SRC = path.join(__dirname, '..', 'cocos', 'DomDom', 'assets', 'scripts');
const OUT = path.join(os.tmpdir(), 'domdom-level-bot');

// Player models. rand = share of careless taps; pairs = deliberately collects pairs for a King;
// wait = holds back when pads are nearly full; every = game ticks between taps (7 ticks ≈ 0.6 s).
const PROFILES = {
    caothu: { rand: 0, pairs: true, wait: true, every: 3 },      // expert
    thuong: { rand: 0.15, pairs: true, wait: false, every: 6 },  // average player (the tuning target)
    moi: { rand: 0.3, pairs: false, wait: false, every: 7 },     // new / casual player
};

function compile() {
    fs.mkdirSync(OUT, { recursive: true });
    const files = ['core/GameModel.ts'].map(f => path.join(SRC, f)).join(' ');
    execSync(`npx -y -p typescript@5.6 tsc --target ES2017 --module commonjs --strict --skipLibCheck --outDir "${OUT}" --rootDir "${SRC}" ${files}`, { stdio: 'inherit' });
}

function bot() {
    const { GameModel: Model } = require(path.join(OUT, 'core', 'GameModel.js'));
    const g = new Model();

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

    function difficulty(i, knobs) {
        const d = Model.difficulty(i);
        if (!knobs) return d;
        d.noise = knobs.noise;
        d.pads = knobs.pads;
        d.jars = Model.jarCount(i, Model.level(i).jars, knobs.jm);
        return d;
    }

    /** Share of R games won (%); times, when given, gets the simulated seconds of every won game. */
    function winRate(i, prof, R, knobs, times) {
        let w = 0;
        for (let r = 0; r < R; r++) {
            g.start(i, difficulty(i, knobs));
            let n = 0;
            while (g.state === 'play' && n++ < 6000) {
                const k = choose(prof);
                if (k >= 0) g.pick(k);
                for (let s = 0; s < prof.every; s++) g.step(Model.TICK);
            }
            if (g.state === 'done') { w++; if (times) times.push(n * prof.every * Model.TICK); }
        }
        return Math.round((w / R) * 100);
    }

    function calibrate(i, R) {
        const goal = Model.targetWinRate(i);
        if (goal >= 100) return { level: i + 1, target: goal, winRate: winRate(i, PROFILES.thuong, R, { noise: 2, pads: 7, jm: 1 }), row: [2, 7, 1] };
        const near = (a, b) => (!a || Math.abs(b.rate - goal) < Math.abs(a.rate - goal) ? b : a);
        const search = (rung) => {
            let lo = 2, hi = 30, best = null;
            for (let it = 0; it < 6; it++) {
                const mid = (lo + hi) / 2, rate = winRate(i, PROFILES.thuong, R, { noise: mid, ...rung });
                best = near(best, { noise: mid, ...rung, rate });
                if (rate > goal) lo = mid; else hi = mid;
            }
            return best;
        };
        // from easy to hard; the bigger-jar rungs (jm < 1) are only for pictures too hard even with the board in order
        const ladder = [{ pads: 7, jm: 1 }, { pads: 6, jm: 1 }, { pads: 5, jm: 1 }, { pads: 5, jm: 1.4 }, { pads: 4, jm: 1.4 }];
        let best = null;
        const easiest = winRate(i, PROFILES.thuong, R, { noise: 2, ...ladder[0] });
        if (easiest < goal) {
            best = { noise: 2, ...ladder[0], rate: easiest };
            for (const jm of [0.75, 0.6]) {
                best = near(best, search({ pads: 7, jm }));
                if (best.rate >= goal - 3) break;
            }
        } else {
            for (let k = 0; k < ladder.length; k++) {
                const top = winRate(i, PROFILES.thuong, R, { noise: 30, ...ladder[k] });
                best = near(best, { noise: 30, ...ladder[k], rate: top });
                if (top > goal + 3 && k < ladder.length - 1) continue;
                best = near(best, search(ladder[k]));
                break;
            }
        }
        return { level: i + 1, target: goal, winRate: best.rate, row: [Math.round(best.noise), best.pads, best.jm] };
    }

    function report(i, R) {
        const d = Model.difficulty(i), lv = Model.level(i);
        const out = { level: i + 1, name: lv.name, size: lv.art.length, colors: Object.keys(lv.pal).length, jars: d.jars, target: Model.targetWinRate(i) };
        const times = [];
        for (const name in PROFILES) out[name] = winRate(i, PROFILES[name], R, null, name === 'thuong' ? times : null);
        out.time = times.length ? Math.round(times.reduce((a, b) => a + b, 0) / times.length) : 0;   // average win, average player
        return out;
    }
    return { calibrate, report };
}

if (isMainThread) {
    const [cmd = 'report', a = '1', b = a, games] = process.argv.slice(2);
    const from = +a - 1, to = +b - 1, R = +(games || (cmd === 'calibrate' ? 40 : 100));
    compile();
    const queue = [];
    for (let i = from; i <= to; i++) queue.push(i);
    const results = [];
    const nWorkers = Math.max(1, Math.min(queue.length, os.cpus().length - 1));
    let running = nWorkers;
    const t0 = Date.now();
    for (let w = 0; w < nWorkers; w++) {
        const worker = new Worker(__filename, { workerData: { cmd, R } });
        const next = () => { if (queue.length) worker.postMessage(queue.shift()); else worker.postMessage(-1); };
        worker.on('message', m => {
            if (m) {
                results.push(m);
                if (cmd === 'calibrate') console.log(`Màn ${m.level}: muc tieu ${m.target}%, dat ${m.winRate}%, [${m.row.join(', ')}]`);
                else console.log(`Màn ${m.level} ${m.name} (${m.size}x${m.size}, ${m.colors} mau, ${m.jars} lo): cao thu ${m.caothu}% / thuong ${m.thuong}% (${m.time} s) / moi ${m.moi}%  (muc tieu ${m.target}%)`);
            }
            next();
        });
        worker.on('exit', () => {
            if (--running > 0) return;
            results.sort((x, y) => x.level - y.level);
            if (cmd !== 'calibrate' && results.length) console.log('Thoi gian thang trung binh (nguoi choi thuong): ' + Math.round(results.reduce((a, r) => a + r.time, 0) / results.length) + ' s');
            if (cmd === 'calibrate') {
                console.log('\n// TUNED rows for Màn ' + (from + 1) + '..' + (to + 1));
                for (let k = 0; k < results.length; k += 10) console.log('    ' + results.slice(k, k + 10).map(r => `[${r.row.join(', ')}]`).join(', ') + ',');
            }
            console.log(`(${((Date.now() - t0) / 1000).toFixed(0)} s)`);
        });
        next();
    }
} else {
    const b = bot();
    parentPort.on('message', i => {
        if (i < 0) { process.exit(0); return; }
        parentPort.postMessage(workerData.cmd === 'calibrate' ? b.calibrate(i, workerData.R) : b.report(i, workerData.R));
    });
}
