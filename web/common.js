// Shared meta-game for Góc Thư Giãn: coin wallet, stars per level, level map, daily reward.
// Everything is stored on the device (localStorage) – nothing is sent anywhere.
(function () {
  const KEY = 'gtg.v1';
  let S = null;
  try { S = JSON.parse(localStorage.getItem(KEY)); } catch { S = null; }
  if (!S || typeof S !== 'object') S = { coins: 100, games: {}, daily: { last: null, streak: 0 } };
  S.games = S.games || {}; S.daily = S.daily || { last: null, streak: 0 };
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
  save();

  const subs = new Set();
  const emit = () => subs.forEach(f => f(S.coins));
  const game = id => (S.games[id] = S.games[id] || { stars: {}, unlocked: 0 });

  const pad = n => String(n).padStart(2, '0');
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
  const dayDiff = (a, b) => Math.round((new Date(b + 'T00:00:00') - new Date(a + 'T00:00:00')) / 864e5);
  const DAILY = [20, 30, 40, 50, 60, 80, 150];
  const FONT = 'system-ui,-apple-system,"Segoe UI",Roboto,sans-serif';

  const style = document.createElement('style');
  style.textContent = `
  .gtg-ov{position:fixed;inset:0;z-index:200;background:rgba(40,25,10,.55);display:flex;align-items:center;justify-content:center;padding:16px;animation:gtgFade .2s}
  @keyframes gtgFade{from{opacity:0}}
  .gtg-card{background:#fffaf2;color:#5a3d24;border-radius:20px;padding:20px;width:min(100%,340px);text-align:center;box-shadow:0 12px 30px rgba(0,0,0,.3);animation:gtgPop .3s ease-out;font-family:${FONT}}
  @keyframes gtgPop{from{transform:scale(.8);opacity:0}}
  .gtg-card h2{margin:0 0 6px;font-size:22px}
  .gtg-card p{margin:0 0 12px;opacity:.8;font-size:14px}
  .gtg-row{display:flex;gap:8px;justify-content:center;flex-wrap:wrap}
  .gtg-btn{border:none;border-radius:12px;padding:9px 14px;font-weight:800;font-size:15px;background:#fff;color:#5a3d24;box-shadow:0 3px 0 rgba(0,0,0,.18);cursor:pointer;font-family:${FONT}}
  .gtg-btn:active{transform:translateY(2px);box-shadow:0 1px 0 rgba(0,0,0,.18)}
  .gtg-btn.primary{background:#ff8a3d;color:#fff}
  .gtg-stars{font-size:46px;letter-spacing:4px;margin:2px 0 4px;line-height:1.1}
  .gtg-stars span{color:#d8cbb5;display:inline-block}
  .gtg-stars span.on{color:#ffc21a;text-shadow:0 3px 0 #d68a00;animation:gtgStar .45s ease-out both}
  @keyframes gtgStar{from{transform:scale(0) rotate(-120deg)}70%{transform:scale(1.3)}}
  .gtg-earn{font-weight:900;font-size:20px;margin:0 0 6px}
  .gtg-toast{position:fixed;left:50%;top:16%;transform:translateX(-50%);background:rgba(60,40,20,.92);color:#fff;padding:9px 16px;border-radius:12px;font-weight:700;font-size:14px;z-index:300;pointer-events:none;transition:opacity .3s;font-family:${FONT};text-align:center;max-width:90vw}
  .gtg-flash{animation:gtgFlash .45s 2}
  @keyframes gtgFlash{50%{background:#ff6b6b;color:#fff}}
  .gtg-map{position:fixed;inset:0;z-index:150;display:flex;flex-direction:column;background:var(--gtg-bg,#fdf3e3);font-family:${FONT};color:#5a3d24;animation:gtgFade .2s}
  .gtg-map header{display:flex;align-items:center;justify-content:space-between;padding:10px 12px;gap:8px;background:rgba(255,255,255,.55);box-shadow:0 2px 6px rgba(0,0,0,.08)}
  .gtg-map h2{margin:0;font-size:18px;flex:1;text-align:center}
  .gtg-map .gtg-c{background:#fff;border-radius:999px;padding:6px 12px;font-weight:800;font-size:14px}
  .gtg-scroll{flex:1;overflow-y:auto;-webkit-overflow-scrolling:touch}
  .gtg-track{position:relative;max-width:420px;margin:0 auto}
  .gtg-track svg{position:absolute;left:0;top:0;pointer-events:none}
  .gtg-node{position:absolute;width:64px;height:64px;margin:-32px 0 0 -32px;border-radius:50%;border:4px solid #fff;font-weight:900;font-size:22px;color:#fff;cursor:pointer;background:var(--gtg-accent,#ff8a3d);box-shadow:0 5px 0 rgba(0,0,0,.2);font-family:${FONT};padding:0}
  .gtg-node.done{background:#6fbf5c}
  .gtg-node.locked{background:#cbbfae;cursor:default;font-size:20px}
  .gtg-node.cur{animation:gtgPulse .8s infinite alternate}
  @keyframes gtgPulse{to{transform:scale(1.1);box-shadow:0 5px 0 rgba(0,0,0,.2),0 0 0 9px rgba(255,138,61,.3)}}
  .gtg-node .s{position:absolute;left:50%;top:100%;transform:translateX(-50%);margin-top:7px;font-size:15px;white-space:nowrap;letter-spacing:1px;line-height:1}
  .gtg-node .s b{color:#ffc21a;text-shadow:0 1px 0 #b77700;font-weight:900}
  .gtg-node .s i{color:#cdbfa8;font-style:normal}
  .gtg-days{display:grid;grid-template-columns:repeat(7,1fr);gap:4px;margin:4px 0 14px}
  .gtg-day{border-radius:10px;padding:6px 0;background:#f2e6d3;font-size:11px;font-weight:700;line-height:1.3}
  .gtg-day b{display:block;font-size:13px}
  .gtg-day.got{background:#bfe3b0}
  .gtg-day.today{background:#ffd27a;box-shadow:0 0 0 2px #ff8a3d}
  `;
  document.head.appendChild(style);

  // ---------- coins ----------
  function onCoins(f) { subs.add(f); f(S.coins); return () => subs.delete(f); }
  function add(n) { S.coins += n; save(); emit(); }
  let coinEls = [];
  function spend(n) {
    if (S.coins < n) {
      toast(`Không đủ xu 💰 (cần ${n})<br>Thắng màn hoặc nhận quà mỗi ngày để có thêm`);
      coinEls.forEach(el => { el.classList.remove('gtg-flash'); void el.offsetWidth; el.classList.add('gtg-flash'); });
      return false;
    }
    S.coins -= n; save(); emit(); return true;
  }
  function bindCoins(el) { coinEls.push(el); onCoins(c => el.textContent = '💰 ' + c); }

  let toastEl, toastT;
  function toast(html, ms = 1800) {
    if (!toastEl) { toastEl = document.createElement('div'); toastEl.className = 'gtg-toast'; document.body.appendChild(toastEl); }
    toastEl.innerHTML = html; toastEl.style.opacity = 1;
    clearTimeout(toastT); toastT = setTimeout(() => toastEl.style.opacity = 0, ms);
  }

  // ---------- progress ----------
  function migrate(id, oldKey) {
    const g = game(id);
    if (g.migrated) return;
    try { const v = JSON.parse(localStorage.getItem(oldKey)); if (Number.isInteger(v) && v > g.unlocked) g.unlocked = v; } catch {}
    g.migrated = true; save();
  }
  function result(id, idx, stars) {
    const g = game(id), prev = g.stars[idx] || 0;
    let earned = prev === 0 ? 20 : 5;               // first clear bonus, small reward on replays
    if (stars > prev) { earned += (stars - prev) * 10; g.stars[idx] = stars; }
    g.unlocked = Math.max(g.unlocked, idx + 1);
    S.coins += earned; save(); emit();
    return { earned, best: Math.max(prev, stars) };
  }
  const totalStars = id => Object.values(game(id).stars).reduce((a, b) => a + b, 0);

  // ---------- modals ----------
  function modal({ title, html = '', buttons = [] }) {
    const ov = document.createElement('div'); ov.className = 'gtg-ov';
    const card = document.createElement('div'); card.className = 'gtg-card';
    card.innerHTML = `<h2></h2>${html}`; card.querySelector('h2').textContent = title;
    const row = document.createElement('div'); row.className = 'gtg-row';
    const close = () => ov.remove();
    buttons.forEach(b => {
      const el = document.createElement('button');
      el.className = 'gtg-btn' + (b.primary ? ' primary' : ''); el.textContent = b.label;
      el.onclick = () => { if (b.keepOpen) { b.onClick && b.onClick(close); return; } close(); b.onClick && b.onClick(); };
      row.appendChild(el);
    });
    card.appendChild(row); ov.appendChild(card); document.body.appendChild(ov);
    return close;
  }
  const starsHTML = n => `<div class="gtg-stars">${[0, 1, 2].map(i =>
    `<span class="${i < n ? 'on' : ''}" style="animation-delay:${.15 + i * .2}s">★</span>`).join('')}</div>`;

  function winModal({ title, stars, earned, tip, onNext, onMap, onReplay }) {
    const msg = ['', 'Tốt lắm!', 'Rất giỏi!', 'Hoàn hảo!'][stars];
    return modal({
      title,
      html: `${starsHTML(stars)}<p><b>${msg}</b>${tip && stars < 3 ? '<br>' + tip : ''}</p><div class="gtg-earn">+${earned} 💰</div>`,
      buttons: [
        { label: '🗺', onClick: onMap },
        { label: '↻', onClick: onReplay },
        { label: 'Màn tiếp ▶', primary: true, onClick: onNext },
      ],
    });
  }

  // ---------- level map ----------
  function map({ id, title, bg, accent, names, onPick, onClose }) {
    const g = game(id);
    const n = g.unlocked + 6;
    const wrap = document.createElement('div'); wrap.className = 'gtg-map';
    if (bg) wrap.style.setProperty('--gtg-bg', bg);
    if (accent) wrap.style.setProperty('--gtg-accent', accent);
    wrap.innerHTML = `<header><button class="gtg-btn" data-x aria-label="Đóng">✕</button><h2></h2><span class="gtg-c"></span></header>
      <div class="gtg-scroll"><div class="gtg-track"></div></div>`;
    wrap.querySelector('h2').textContent = `${title} · ⭐ ${totalStars(id)}`;
    const unsub = onCoins(c => wrap.querySelector('.gtg-c').textContent = '💰 ' + c);
    const close = () => { unsub(); wrap.remove(); };
    wrap.querySelector('[data-x]').onclick = () => { close(); onClose && onClose(); };
    document.body.appendChild(wrap);

    const track = wrap.querySelector('.gtg-track'), scroll = wrap.querySelector('.gtg-scroll');
    const STEP = 104, TOP = 64;
    const h = TOP * 2 + (n - 1) * STEP;
    track.style.height = h + 'px';
    const w = track.clientWidth;
    const pts = [];
    for (let i = 0; i < n; i++) pts.push([w / 2 + Math.sin(i * 1.15) * w * 0.27, TOP + i * STEP]);
    const done = g.unlocked;
    const path = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1]).join(' ');
    const donePath = pts.slice(0, done + 1).map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1]).join(' ');
    track.insertAdjacentHTML('beforeend',
      `<svg width="${w}" height="${h}"><path d="${path}" fill="none" stroke="rgba(120,90,60,.25)" stroke-width="12" stroke-linecap="round" stroke-dasharray="2 18"/>
       <path d="${donePath}" fill="none" stroke="rgba(255,255,255,.9)" stroke-width="12" stroke-linecap="round" stroke-dasharray="2 18"/></svg>`);
    pts.forEach(([x, y], i) => {
      const b = document.createElement('button');
      const locked = i > g.unlocked, st = g.stars[i] || 0;
      b.className = 'gtg-node' + (locked ? ' locked' : st ? ' done' : '') + (i === g.unlocked ? ' cur' : '');
      b.style.left = x + 'px'; b.style.top = y + 'px';
      b.innerHTML = (locked ? '🔒' : i + 1) +
        (!locked && st ? `<span class="s">${'<b>★</b>'.repeat(st)}${'<i>★</i>'.repeat(3 - st)}</span>` : '');
      if (names) b.title = names(i);
      b.onclick = () => { if (locked) { toast('Thắng màn trước để mở khoá'); return; } close(); onPick(i); };
      track.appendChild(b);
    });
    scroll.scrollTop = Math.max(0, pts[Math.min(g.unlocked, n - 1)][1] - scroll.clientHeight / 2);
    return close;
  }

  // ---------- daily reward ----------
  function dailyStatus() {
    const t = today(), d = S.daily;
    if (d.last === t) return { canClaim: false, day: ((d.streak - 1) % 7) + 1, streak: d.streak };
    const next = d.last && dayDiff(d.last, t) === 1 ? d.streak + 1 : 1;
    return { canClaim: true, day: ((next - 1) % 7) + 1, streak: next };
  }
  function claimDaily() {
    const s = dailyStatus(); if (!s.canClaim) return 0;
    const r = DAILY[s.day - 1];
    S.daily = { last: today(), streak: s.streak }; S.coins += r; save(); emit();
    return r;
  }
  function dailyModal(onDone) {
    const s = dailyStatus();
    const days = DAILY.map((r, i) => {
      const n = i + 1;
      const cls = n < s.day || (!s.canClaim && n === s.day) ? 'got' : n === s.day ? 'today' : '';
      return `<div class="gtg-day ${cls}">Ngày ${n}<b>${cls === 'got' ? '✔' : r}</b>💰</div>`;
    }).join('');
    const text = s.canClaim
      ? `Chuỗi ${s.streak} ngày liên tiếp. Bỏ lỡ 1 ngày sẽ tính lại từ đầu!`
      : `Bạn đã nhận quà hôm nay (chuỗi ${s.streak} ngày). Quay lại vào ngày mai nhé!`;
    return modal({
      title: '🎁 Quà mỗi ngày',
      html: `<p>${text}</p><div class="gtg-days">${days}</div>`,
      buttons: s.canClaim
        ? [{ label: `Nhận ${DAILY[s.day - 1]} 💰`, primary: true, onClick: () => { const r = claimDaily(); toast(`+${r} 💰`); onDone && onDone(); } }]
        : [{ label: 'OK', primary: true, onClick: onDone }],
    });
  }

  window.GTG = {
    coins: () => S.coins, add, spend, onCoins, bindCoins, toast,
    progress: game, migrate, result, totalStars,
    modal, winModal, map, dailyStatus, dailyModal,
  };
})();
