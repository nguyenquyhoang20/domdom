// Đom Đóm – listening page for the "Tranh biết hát" tunes (Node 18+): node tools/nghe-giai-dieu.js
// Compiles the game's data code (tools/data-build.js), reads the 10 tunes of data/Melodies.ts and writes one
// self-contained page, downloads/nghe-giai-dieu.html, that plays them with the same synth voice as services/Sound.ts.
const fs = require('fs');
const path = require('path');
const { compile, load } = require('./data-build');

compile();
const { parseSong, songFor, BEAT } = load('core/Melody.js');
const { SONGS } = load('data/Melodies.js');
const songs = SONGS.map((s, i) => {
    const { notes, phrase } = parseSong(s.notes);
    const first = [];
    for (let l = 0; l < 100; l++) if (songFor(l) === i) first.push(l + 1);
    return { vi: s.vi, en: s.en, notes, phrase, levels: `Màn ${first[0]}–${first[first.length - 1]}` };
});

const html = `<!DOCTYPE html>
<html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Đom Đóm – nghe thử tranh biết hát</title>
<style>
 body{margin:0;font-family:system-ui,'Segoe UI',sans-serif;background:#0d1b2a;color:#f3ecd2}
 header{padding:22px 18px 6px;max-width:760px;margin:auto}
 h1{margin:0 0 6px;font-size:24px;color:#ffe27a}
 p{margin:4px 0;line-height:1.45;color:#cfd8e6}
 main{max-width:760px;margin:auto;padding:8px 12px 40px;display:grid;gap:12px}
 .song{background:#16283d;border-radius:16px;padding:14px 16px;box-shadow:0 3px 0 #0a1522}
 .song.playing{outline:3px solid #ffe27a}
 .top{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap}
 .num{font-weight:800;color:#ffe27a;font-size:20px}
 .name{font-size:20px;font-weight:700}
 .en{color:#9fb0c6}
 .lv{margin-left:auto;color:#9fb0c6;font-size:14px}
 .btns{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}
 button{font:inherit;font-size:16px;border:0;border-radius:12px;padding:10px 14px;cursor:pointer;background:#25476b;color:#f3ecd2;box-shadow:0 3px 0 #132a42}
 button:active{transform:translateY(2px);box-shadow:0 1px 0 #132a42}
 button.main{background:#f2b632;color:#3b2500;box-shadow:0 3px 0 #a87612}
 .stop{position:sticky;top:0;z-index:2;background:#0d1b2acc;backdrop-filter:blur(4px);padding:8px 12px;text-align:center}
</style></head><body>
<header>
 <h1>✨ Tranh biết hát – nghe thử</h1>
 <p>10 giai điệu vui tự sáng tác, mỗi bài cho 10 màn. Phát bằng đúng tiếng đàn của game.</p>
 <p><b>Câu đầu</b>: tiếng phát khi thắp xong tranh. <b>Như lúc thắp hàng</b>: mỗi hàng tranh sáng lên là một nốt.
 Bài nào chưa vui, bạn cứ nói số bài, tôi sửa.</p>
</header>
<div class="stop"><button onclick="stopAll()">■ Dừng</button></div>
<main id="list"></main>
<script>
const BEAT = ${BEAT};
const SONGS = ${JSON.stringify(songs)};
let ctx = null, bus = null, timers = [], playing = null;
function audio() {
  if (!ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)(); bus = ctx.createGain(); bus.gain.value = 0.9; bus.connect(ctx.destination); }
  if (ctx.state !== 'running') ctx.resume();
  return ctx;
}
// Same voice as services/Sound.ts tone(): oscillator, 5 ms attack, exponential fade.
function tone(f, dur, type, vol, delay) {
  const c = audio(), t = c.currentTime + 0.03 + (delay || 0), o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(bus); o.start(t); o.stop(t + dur + 0.05);
}
function mark(i) { document.querySelectorAll('.song').forEach((el, j) => el.classList.toggle('playing', j === i)); playing = i; }
function stopAll() {
  timers.forEach(clearTimeout); timers = [];
  if (bus) { bus.disconnect(); bus = ctx.createGain(); bus.gain.value = 0.9; bus.connect(ctx.destination); }
  mark(-1);
}
function play(i, whole) {
  stopAll(); mark(i);
  const s = SONGS[i], notes = whole ? s.notes : s.notes.slice(0, s.phrase);
  let at = 0;
  for (const n of notes) {
    const d = n.beats * BEAT;
    if (n.f) { tone(n.f, Math.max(0.14, d * 0.95), 'triangle', 0.12, at); tone(n.f * 2, Math.max(0.1, d * 0.6), 'sine', 0.04, at + 0.01); }
    at += d;
  }
  timers.push(setTimeout(() => mark(-1), at * 1000 + 300));
}
// One note per lit row, like the game: the next sounding note of the tune, with the small sparkle on top.
function rows(i) {
  stopAll(); mark(i);
  const s = SONGS[i].notes.filter(n => n.f), gaps = [0.55, 0.35, 0.8, 0.45, 0.3, 0.6];
  let at = 0;
  s.slice(0, 16).forEach((n, k) => {
    tone(n.f, 0.4, 'triangle', 0.08, at); tone(n.f * 2, 0.25, 'sine', 0.035, at + 0.04);
    at += gaps[k % gaps.length];
  });
  timers.push(setTimeout(() => mark(-1), at * 1000 + 300));
}
document.getElementById('list').innerHTML = SONGS.map((s, i) => \`
 <div class="song"><div class="top"><span class="num">\${i + 1}</span><span class="name">\${s.vi}</span><span class="en">\${s.en}</span><span class="lv">\${s.levels}</span></div>
 <div class="btns"><button class="main" onclick="play(\${i}, false)">▶ Câu đầu</button><button onclick="play(\${i}, true)">▶ Cả bài</button><button onclick="rows(\${i})">✦ Như lúc thắp hàng</button></div></div>\`).join('');
</script></body></html>
`;
const out = path.join(__dirname, '..', 'downloads', 'nghe-giai-dieu.html');
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, html);
console.log('Đã ghi ' + out);
