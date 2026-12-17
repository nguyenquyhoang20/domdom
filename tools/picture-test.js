// Đom Đóm – picture checks (Node 18+): node tools/picture-test.js
// Compiles the game's data code (tools/data-build.js), then checks the sprite engine and every level picture.
// Prints "OK <n> kiểm tra", or every failed check and exits with code 1.
const assert = require('node:assert');
const { compile, load } = require('./data-build');

const tests = [];
const test = (name, fn) => tests.push({ name, fn });

// ------------------------------------------------------------------ sprite engine
test('lật gương nửa trái và thêm viền 4 hướng', () => {
    const { buildSprite } = load('data/Sprite.js');
    assert.deepStrictEqual(buildSprite([{ half: ['ab'] }]).cells, [' kkkk ', 'kabbak', ' kkkk ']);
});
test('viền lớp trước cắt vào lớp sau', () => {
    const { buildSprite } = load('data/Sprite.js');
    assert.deepStrictEqual(buildSprite([{ rows: ['xxx'] }, { rows: ['y'], at: [1, 0] }]).cells, [' kkk ', 'kkykk', ' kkk ']);
});
test('edits áp dụng sau khi lật gương', () => {
    const { buildSprite } = load('data/Sprite.js');
    assert.deepStrictEqual(buildSprite([{ half: ['ab'], edits: [[3, 0, 'z']] }]).cells[1], 'kabbzk');
});
test('lớp bare không có viền và không cắt lớp trước', () => {
    const { buildSprite } = load('data/Sprite.js');
    assert.deepStrictEqual(buildSprite([{ rows: ['x '] }, { rows: [' y'], bare: true }]).cells, [' k  ', 'kxy ', ' k  ']);
});
test('stamp đếm ô bị cắt', () => {
    const { buildSprite } = load('data/Sprite.js'), { Pix } = load('data/PixelArt.js');
    const p = new Pix(4, '.');
    assert.strictEqual(p.stamp(buildSprite([{ half: ['ab'] }]), 0, 0), 4);   // columns 4–5 fall outside: 1 + 2 + 1 cells
});

// ------------------------------------------------------------------ colour distance
/** CIE76 colour difference of two '#rrggbb' colours (sRGB -> Lab, D65 white). */
function deltaE(a, b) {
    const lab = h => {
        const [r, g, bl] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v > 0.04045 ? Math.pow((v + 0.055) / 1.055, 2.4) : v / 12.92);
        const x = (r * 0.4124 + g * 0.3576 + bl * 0.1805) / 0.95047, y = r * 0.2126 + g * 0.7152 + bl * 0.0722, z = (r * 0.0193 + g * 0.1192 + bl * 0.9505) / 1.08883;
        const f = t => t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
        return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))];
    };
    const p = lab(a), q = lab(b);
    return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
}

// ------------------------------------------------------------------ level pictures
const lv = () => load('data/Levels.js');
test('màn 5–100 có lưới N×N đúng chặng', () => { const { LEVELS, TIER_SIZE } = lv(); for (let i = 4; i < 100; i++) { const a = LEVELS[i].art, N = TIER_SIZE[Math.floor(i / 10)]; assert.strictEqual(a.length, N, `Màn ${i + 1}`); a.forEach(r => assert.strictEqual(r.length, N, `Màn ${i + 1}`)); } });
test('mọi ký tự đều có màu', () => { lv().LEVELS.forEach((l, i) => { for (const r of l.art) for (const ch of r) { assert.ok(l.pal[ch], `Màn ${i + 1} thiếu màu '${ch}'`); assert.notStrictEqual(l.pal[ch], '#ff00ff', `Màn ${i + 1}`); } }); });
test('tối đa 16 màu', () => { lv().LEVELS.forEach((l, i) => assert.ok(Object.keys(l.pal).length <= 16, `Màn ${i + 1}`)); });
test('deltaE đo đúng', () => { assert.ok(Math.abs(deltaE('#000000', '#ffffff') - 100) < 0.01); assert.strictEqual(deltaE('#4cb060', '#4cb060'), 0); });
test('màu trong một tranh khác xa nhau', () => { const { LEVELS, buildLevel } = lv(); for (let i = 0; i < 100; i++) { if (i >= 4 && !buildLevel(i).stats.hand) continue; const p = LEVELS[i].pal, ks = Object.keys(p);
    for (let a = 0; a < ks.length; a++) for (let b = a + 1; b < ks.length; b++) assert.ok(deltaE(p[ks[a]], p[ks[b]]) >= 20, `Màn ${i + 1}: '${ks[a]}' và '${ks[b]}' quá giống (${deltaE(p[ks[a]], p[ks[b]]).toFixed(1)})`); } });
test('cả 48 chủ đề đều vẽ tay', () => { const { buildLevel } = lv(); for (let i = 4; i < 100; i++) assert.ok(buildLevel(i).stats.hand, `Màn ${i + 1}`); });
test('tranh giống hệt mỗi lần dựng', () => { const { buildLevel } = lv(); for (let i = 4; i < 100; i++) assert.deepStrictEqual(buildLevel(i).def.art, buildLevel(i).def.art); });
test('đủ tên hai thứ tiếng', () => { lv().LEVELS.forEach((l, i) => { assert.ok(l.name.trim(), `Màn ${i + 1}`); assert.ok(l.en.trim(), `Màn ${i + 1}`); }); });
test('không sprite nào bị cắt', () => { const { buildLevel } = lv(); for (let i = 4; i < 100; i++) { const s = buildLevel(i).stats; if (s.hand) assert.strictEqual(s.clipped, 0, `Màn ${i + 1}`); } });
test('nhân vật đủ to', () => { const { buildLevel, TIER_SIZE } = lv(); for (let i = 4; i < 100; i++) { const { stats: s } = buildLevel(i), N = TIER_SIZE[Math.floor(i / 10)]; if (!s.hand) continue;
    if (s.scene) assert.ok(s.mainSize >= 0.5 * N, `Màn ${i + 1}: ${s.mainSize}/${N}`); else assert.ok(s.mainSize >= Math.ceil(0.7 * N) && s.mainSize <= N - 2, `Màn ${i + 1}: ${s.mainSize}/${N}`); } });
test('trăng không bị che', () => { const ok = '@.,;*'; lv().LEVELS.forEach((l, i) => l.art.forEach((r, y) => { for (let x = 0; x < r.length; x++) { if (r[x] !== '@') continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = (l.art[y + dy] || '')[x + dx]; assert.ok(n === undefined || ok.indexOf(n) >= 0, `Màn ${i + 1} trăng bị che ở ${x},${y}`); } } })); });
test('tủ lọ không tràn', () => { const { GameModel } = load('core/GameModel.js'); const g = new GameModel(); for (let i = 0; i < 100; i++) { g.start(i); const n = g.board.filter(Boolean).length; assert.ok(n <= 64, `Màn ${i + 1}: ${n} lọ`); } });
// a made-up level, for testing how the model cuts jars
function withLevel(art, fn) {
    const { GameModel } = load('core/GameModel.js'), old = GameModel.level;
    GameModel.level = () => ({ name: 'thử', en: 'test', jars: 1, pal: { a: '#ff0000', b: '#00ff00', x: '#0000ff', y: '#ffff00' }, art });
    try { const g = new GameModel(); g.start(0, { jars: 1, noise: 0, pads: 7, hidden: 0, vines: 0, kingCharge: 999, kingStart: 0, hard: false }); fn(g); } finally { GameModel.level = old; }
}
test('bình không vắt qua hàng không có màu của nó', () => withLevel(['aaaa', 'bbbb', 'aaaa'], g => {
    assert.deepStrictEqual(g.board.filter(t => t && t.c === 'a').map(t => t.n), [4, 4]); }));
test('cắt bình theo đoạn vẫn không quá 60 bình', () => withLevel(Array.from({ length: 130 }, (_, y) => y % 2 ? 'y' : 'x'), g => {
    const jars = g.board.filter(Boolean); assert.strictEqual(jars.length, 60); assert.strictEqual(jars.reduce((n, t) => n + t.n, 0), 130); }));
// the tutorial's script (view/Tutorial.ts): yellow jar, blue jar, King meter filled, then 3 jars of one colour call the King
test('hướng dẫn tới được bài học Vua', () => { const { GameModel } = load('core/GameModel.js'), { TUTORIAL_LEVEL } = load('data/Levels.js'), g = new GameModel();
    const jarOf = c => g.board.findIndex((b, k) => !!b && b.c === c && g.pickable(k)), wait = s => { for (let t = 0; t < s; t += 0.05) g.step(0.05); };
    g.start(TUTORIAL_LEVEL); g.pick(jarOf('y')); wait(2); g.pick(jarOf('.')); wait(1.3); g.charge = g.chargeNeed;
    const c = g.kingLessonColor(); assert.strictEqual(c, 'w');
    const got = []; for (let n = 0; n < 3; n++) { got.push(g.pick(jarOf(c))); wait(0.35); } assert.deepStrictEqual(got, ['pad', 'pad', 'king']); });
test('thắp 3 hàng một lúc', () => { const { GameModel } = load('core/GameModel.js'); const g = new GameModel(); g.start(4); assert.deepStrictEqual(g.windowRows(), [g.H - 1, g.H - 2, g.H - 3]); });

// ------------------------------------------------------------------ coin helpers
const conserved = g => assert.strictEqual(g.board.reduce((a, b) => a + (b ? b.n : 0), 0) + g.pads.reduce((a, s) => a + (s ? s.n : 0), 0) + g.filled, g.total, 'đom đóm không khớp');
function helperGame(extra) { const { GameModel } = load('core/GameModel.js'), g = new GameModel(); g.start(20, Object.assign({}, GameModel.difficulty(20), extra || {})); g.charge = 0; return g; }
const firstPick = g => g.board.findIndex((b, k) => !!b && g.pickable(k));
const needs = g => { const s = new Set(); for (const y of g.windowRows()) for (let x = 0; x < g.W; x++) { const p = g.px[y * g.W + x]; if (!p.f) s.add(p.c); } return s; };
test('soi lọ lật hết lọ úp', () => { const g = helperGame({ hidden: 1 }), n = g.hiddenCount(); assert.ok(n > 0);
    assert.strictEqual(g.revealAll(), n); assert.strictEqual(g.hiddenCount(), 0); assert.strictEqual(g.usedBoost, 1);
    assert.strictEqual(g.revealAll(), 0); assert.strictEqual(g.usedBoost, 1); });
test('soi lọ không tính lọ úp đã với tới (đã lộ màu)', () => { const g = helperGame({ hidden: 0 }); g.board[0].hidden = true;
    assert.ok(g.isReach(0)); assert.strictEqual(g.hiddenCount(), 0); assert.strictEqual(g.revealAll(), 0); assert.strictEqual(g.usedBoost, 0); });
test('gỡ dây leo', () => { const g = helperGame({ vines: 4 }); assert.strictEqual(g.lockedCount(), 4);
    assert.strictEqual(g.cutVines(), 4); assert.ok(g.board.every(b => !b || b.lock === 0)); assert.strictEqual(g.usedBoost, 1); });
test('xáo tủ giữ nguyên lọ, đưa màu cần ra trước', () => { const g = helperGame({ vines: 4, hidden: 0.3 }), key = b => b.c + ':' + b.n + ':' + b.lock + ':' + b.hidden;
    const before = g.board.filter(Boolean).map(key).sort(); let r = 0.37; const rand = () => (r = (r * 9301 + 49297) % 233280 / 233280);
    assert.ok(g.canShuffle()); assert.ok(g.shuffle(rand)); assert.deepStrictEqual(g.board.filter(Boolean).map(key).sort(), before); assert.strictEqual(g.usedBoost, 1);
    const need = needs(g); assert.ok(g.board.some((b, k) => !!b && g.pickable(k) && need.has(b.c)), 'không lọ màu cần nào ở phía trước');
    const reach = g.board.map((b, k) => !!b && g.isReach(k));
    const lockedFront = g.board.some((b, k) => !!b && b.lock > 0 && reach[k]), freeBack = g.board.some((b, k) => !!b && b.lock === 0 && !reach[k]);
    assert.ok(!(lockedFront && freeBack), 'lọ bị khoá chắn trước lọ tự do'); conserved(g); });
test('trả lọ về tủ giải phóng bệ', () => { const g = helperGame(); assert.strictEqual(g.returnJar(), -1);
    g.pick(firstPick(g)); g.pick(firstPick(g)); const t = g.returnTarget(); assert.ok(t >= 0); const jar = g.pads[t], empty = g.board.map(b => !b);
    assert.strictEqual(g.returnJar(), t); assert.strictEqual(g.pads[t], null); assert.strictEqual(g.usedBoost, 1);
    const back = g.board.map((b, k) => empty[k] && !!b ? k : -1).filter(k => k >= 0); assert.strictEqual(back.length, 1);
    const b = g.board[back[0]]; assert.strictEqual(b.c, jar.c); assert.strictEqual(b.n, jar.n); assert.ok(g.pickable(back[0])); conserved(g); });
test('trả lọ vào ô sâu khi không còn ô trống nào khác', () => { const g = helperGame();
    g.board.forEach((b, k) => { if (!b) g.board[k] = { c: g.board[0].c, n: 0, hidden: false, lock: 0 }; });
    const k0 = 2 * g.cols + 2; g.pads[0] = { c: g.board[k0].c, n: g.board[k0].n }; g.board[k0] = null;
    assert.strictEqual(g.returnJar(), 0); assert.ok(!!g.board[k0]); conserved(g); });
test('trả lọ không chắn lọ đang với tới', () => { const g = helperGame(), C = g.cols, c0 = g.board.find(Boolean).c;
    g.board.forEach((b, k) => { if (!b) g.board[k] = { c: c0, n: 1, hidden: false, lock: 0 }; });
    g.pads[0] = { c: g.board[0].c, n: g.board[0].n }; [0, 3, 4, C + 3, C + 4].forEach(k => g.board[k] = null);
    const reach = g.board.map((b, k) => !!b && g.isReach(k)); assert.ok(reach[C]);
    assert.strictEqual(g.returnJar(), 0); reach.forEach((r, k) => { if (r) assert.ok(g.isReach(k), 'lọ ' + k + ' mất lối'); }); });
test('trả lọ không để kẹt sau dây leo', () => { const g = helperGame(), C = g.cols, c0 = g.board.find(Boolean).c;
    g.board.forEach((b, k) => { if (!b) g.board[k] = { c: c0, n: 1, hidden: false, lock: 0 }; });
    const k0 = 2 * C + 2; g.pads[0] = { c: g.board[k0].c, n: g.board[k0].n }; g.board[k0] = null; g.board.forEach(b => { if (b) b.lock = 3; });
    assert.strictEqual(g.returnJar(), 0); assert.ok(g.board.some((_, k) => g.pickable(k)), 'không còn lọ nào chạm được'); });
test('xáo tủ không úp lại lọ đã thấy màu', () => { const g = helperGame({ hidden: 1, vines: 0 });
    for (let i = 0; i < 3; i++) g.pick(firstPick(g)); let r = 0.61; const rand = () => (r = (r * 9301 + 49297) % 233280 / 233280);
    const seen = g.board.filter((b, k) => !!b && (!b.hidden || g.isReach(k))); assert.ok(seen.some(b => b.hidden));
    g.shuffle(rand); seen.forEach(b => { const k = g.board.indexOf(b); assert.ok(!b.hidden || g.isReach(k), 'lọ đã thấy bị úp lại'); }); });
test('trả lọ cứu ván thua', () => { const g = helperGame();
    for (let i = 0; i < 40 && g.pads.slice(0, g.padCount).some(s => !s); i++) g.pick(firstPick(g));
    g.state = 'lose'; assert.ok(g.returnJar() >= 0); assert.strictEqual(g.state, 'play'); conserved(g); });
test('nạp vương miện gọi Chúa khi đủ lọ', () => { const g = helperGame(), cnt = {};
    g.board.forEach(b => { if (b) cnt[b.c] = (cnt[b.c] || 0) + 1; }); const c = Object.keys(cnt).find(x => cnt[x] >= 3); let i = 0;
    g.board.forEach((b, k) => { if (b && b.c === c && i < 3) { g.pads[i++] = { c, n: b.n }; g.board[k] = null; } });
    assert.ok(g.kingHelps()); assert.ok(g.fillKing()); assert.ok(g.pads.slice(0, 3).every(s => !s)); assert.strictEqual(g.charge, 0); assert.strictEqual(g.usedBoost, 1); conserved(g);
    const h = helperGame(); assert.ok(!h.kingHelps()); assert.ok(h.canFillKing()); assert.ok(h.fillKing()); assert.ok(h.kingReady()); assert.ok(!h.canFillKing()); });
test('không trợ giúp khi màn đã xong', () => { const g = helperGame({ hidden: 1, vines: 2 }); g.pick(firstPick(g)); g.state = 'done';
    assert.strictEqual(g.revealAll(), 0); assert.strictEqual(g.cutVines(), 0); assert.strictEqual(g.canShuffle(), false); assert.strictEqual(g.shuffle(), false);
    assert.strictEqual(g.returnJar(), -1); assert.strictEqual(g.fillKing(), false); assert.strictEqual(g.usedBoost, 0); });

test('nhân vật đứng trên đất, căn giữa', () => {
    const { buildSprite } = load('data/Sprite.js'), { Pix } = load('data/PixelArt.js'), { placeMain } = load('data/Scene.js');
    const p = new Pix(20, '.'), img = buildSprite([{ rows: ['xx', 'xx'] }]);   // 4x4 with its outline
    assert.deepStrictEqual(placeMain(p, img, 'grass', 17), { x: 8, y: 14, clipped: 0 });
});

test('nửa trái các hàng dài bằng nhau', () => { const { ART } = load('data/SubjectArt.js'); for (const key in ART) ART[key].sprite.forEach((l, li) => {
    if (l.half) l.half.forEach((r, y) => assert.strictEqual(r.length, l.half[0].length, `${key} lớp ${li} hàng ${y}: "${r}"`)); }); });

// ------------------------------------------------------------------ graphics setting, counts drawn with digit pictures
const disp = () => load('core/Display.js');
test('đọc lựa chọn đồ hoạ đã lưu, sai thì là tự động', () => {
    const { parseGfxChoice } = disp();
    assert.strictEqual(parseGfxChoice('high'), 'high');
    assert.strictEqual(parseGfxChoice('low'), 'low');
    assert.strictEqual(parseGfxChoice('auto'), 'auto');
    for (const v of ['xyz', undefined, null, 3, {}]) assert.strictEqual(parseGfxChoice(v), 'auto', String(v));
});
test('bấm nút đồ hoạ đổi vòng tự động, cao, thấp', () => {
    const { nextGfxChoice } = disp();
    assert.strictEqual(nextGfxChoice('auto'), 'high');
    assert.strictEqual(nextGfxChoice('high'), 'low');
    assert.strictEqual(nextGfxChoice('low'), 'auto');
});
test('mức tự động theo máy, mức chọn tay giữ nguyên', () => {
    const { resolveTier } = disp();
    assert.strictEqual(resolveTier('auto', 'low'), 'low');
    assert.strictEqual(resolveTier('auto', 'high'), 'high');
    assert.strictEqual(resolveTier('high', 'low'), 'high');
    assert.strictEqual(resolveTier('low', 'high'), 'low');
});
test('một chữ số nằm giữa', () => {
    const { digitLayout } = disp();
    assert.deepStrictEqual(digitLayout('7', 10, () => 0.6), [{ d: '7', x: 0, w: 6 }]);
});
test('nhiều chữ số xếp theo bề rộng từng chữ, cả hàng canh giữa', () => {
    const { digitLayout } = disp();
    const asp = d => (d === '1' ? 0.5 : 0.7);
    assert.deepStrictEqual(digitLayout('12', 10, asp, 1), [{ d: '1', x: -4, w: 5 }, { d: '2', x: 3, w: 7 }]);
    const row = digitLayout('100', 20, asp, 2);
    const left = row[0].x - row[0].w / 2, right = row[2].x + row[2].w / 2;
    assert.ok(Math.abs(left + right) < 1e-9, `lệch: ${left} .. ${right}`);
    assert.deepStrictEqual(row.map(r => r.d), ['1', '0', '0']);
});
test('báo độ nét đổi khi mở lại chỉ khi lần sau thật sự đổi', () => {
    const { sharpnessPending } = disp();
    assert.strictEqual(sharpnessPending(true, true, false), false, 'muốn nét cao, đang nét cao');
    assert.strictEqual(sharpnessPending(false, true, false), true, 'chọn thấp khi đang nét cao');
    assert.strictEqual(sharpnessPending(true, false, false), true, 'chọn cao khi đang ảnh thường');
    assert.strictEqual(sharpnessPending(true, false, true), false, 'máy không chứa nổi ảnh nét cao: không hứa');
    assert.strictEqual(sharpnessPending(false, false, true), false, 'chọn thấp trên máy đó');
});

// ------------------------------------------------------------------ picture collection, vibration
const gal = () => load('core/Gallery.js');
test('bộ sưu tập: 100 tranh chia 9 trang 12 tranh, trang cuối 4 tranh', () => {
    const { galleryPageCount, galleryPageLevels } = gal();
    assert.strictEqual(galleryPageCount(100), 9);
    assert.deepStrictEqual(galleryPageLevels(0, 100), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
    assert.deepStrictEqual(galleryPageLevels(8, 100), [96, 97, 98, 99]);
    assert.deepStrictEqual(galleryPageLevels(9, 100), [], 'trang ngoài danh sách');
});
test('đếm tranh đã thắng, bỏ qua 0 sao và màn ngoài danh sách', () => {
    const { collectedCount } = gal();
    assert.strictEqual(collectedCount({ 0: 3, 5: 1, 7: 0, 120: 2, '-1': 3 }, 100), 2);
    assert.strictEqual(collectedCount({}, 100), 0);
});
test('mở bộ sưu tập ở trang có tranh thắng gần nhất', () => {
    const { galleryStartPage } = gal();
    assert.strictEqual(galleryStartPage({ 0: 3, 30: 2 }, 100), 2);
    assert.strictEqual(galleryStartPage({ 99: 1 }, 100), 8);
    assert.strictEqual(galleryStartPage({}, 100), 0, 'chưa có tranh nào');
    assert.strictEqual(galleryStartPage({ 150: 3 }, 100), 0, 'màn ngoài danh sách');
});
test('chấm tranh: hàng ngắn lặp ký tự cuối như trong game', () => {
    const { pictureColours } = gal();
    const pal = { a: '#111111', b: '#222222', c: '#333333' };
    assert.deepStrictEqual(pictureColours(['ab', 'c'], pal), { w: 2, h: 2, colours: ['#111111', '#222222', '#333333', '#333333'] });
});
test('màu trời đêm (tối) không có quầng sáng', () => {
    const { isNightColour } = gal();
    assert.strictEqual(isNightColour('#0b1030'), true);
    assert.strictEqual(isNightColour('#ffd23a'), false);
    assert.strictEqual(isNightColour('#3a8f3a'), false);
});
test('rung nhẹ: chạm lọ ngắn nhất, thắng là chuỗi nhịp ngắn', () => {
    const { HAPTIC } = load('core/Haptics.js');
    const total = p => (Array.isArray(p) ? p : [p]).reduce((a, b) => a + b, 0);
    for (const k of ['pick', 'row', 'king', 'win', 'lose']) assert.ok(total(HAPTIC[k]) > 0, k);
    assert.ok(HAPTIC.pick <= 20, 'chạm lọ phải rất ngắn');
    assert.ok(HAPTIC.pick >= 15, 'nhưng đủ dài để mô tơ rung của máy rẻ kịp quay (dưới ~15 ms thường không cảm thấy)');
    for (const k of ['row', 'king', 'lose']) assert.ok(total(HAPTIC[k]) > HAPTIC.pick, k);
    assert.ok(Array.isArray(HAPTIC.win) && HAPTIC.win.length % 2 === 1, 'thắng: rung-nghỉ-rung, kết thúc bằng rung');
    assert.ok(total(HAPTIC.win) <= 400, 'thắng không rung quá lâu');
});
test('chỉ hiện dòng Rung trên điện thoại rung được', () => {
    const { canVibrate } = load('core/Haptics.js');
    assert.strictEqual(canVibrate(true, { vibrate() { return true; } }), true);
    assert.strictEqual(canVibrate(false, { vibrate() { return true; } }), false, 'máy tính có hàm rung nhưng không có máy rung');
    assert.strictEqual(canVibrate(true, {}), false, 'iPhone không có hàm rung');
    assert.strictEqual(canVibrate(true, undefined), false);
});

// ------------------------------------------------------------------ tranh biết hát (giai điệu tự sáng tác)
test('đọc nốt: tên nốt, quãng tám, phách, nghỉ, dấu hết câu đầu', () => {
    const { parseSong } = load('core/Melody.js');
    const r = parseSong('A4/1 C5/0.5 -/1 | E5/2');
    assert.strictEqual(r.phrase, 3);
    assert.strictEqual(r.notes.length, 4);
    assert.deepStrictEqual(r.notes.map(n => n.beats), [1, 0.5, 1, 2]);
    assert.strictEqual(r.notes[0].f, 440);
    assert.ok(Math.abs(r.notes[1].f - 523.25) < 0.01);
    assert.strictEqual(r.notes[2].f, 0, 'nghỉ');
    assert.ok(Math.abs(r.notes[3].f - 659.26) < 0.01);
    assert.ok(Math.abs(parseSong('F#4/1').notes[0].f - 369.99) < 0.01, 'dấu thăng');
});
test('mỗi nhóm 10 màn một bài, màn hướng dẫn dùng bài đầu', () => {
    const { songFor } = load('core/Melody.js');
    assert.deepStrictEqual([-1, 0, 9, 10, 55, 99].map(songFor), [0, 0, 0, 1, 5, 9]);
});
test('10 bài đọc được, đủ dài, trong tầm C4–C6, câu đầu 4–7 giây', () => {
    const { parseSong, BEAT } = load('core/Melody.js'), { SONGS } = load('data/Melodies.js');
    assert.strictEqual(SONGS.length, 10);
    for (const song of SONGS) {
        assert.ok(song.vi && song.en, 'thiếu tên bài');
        const { notes, phrase } = parseSong(song.notes);
        const sounding = notes.filter(n => n.f > 0);
        assert.ok(sounding.length >= 12, song.vi + ': ít nốt quá');
        for (const n of sounding) assert.ok(n.f >= 261.6 && n.f <= 1046.6, song.vi + ': nốt ngoài C4–C6 ' + n.f);
        assert.ok(phrase > 0 && phrase < notes.length, song.vi + ': thiếu dấu | sau câu đầu');
        const secs = notes.slice(0, phrase).reduce((a, n) => a + n.beats, 0) * BEAT;
        assert.ok(secs >= 4 && secs <= 7, song.vi + ': câu đầu dài ' + secs.toFixed(1) + ' giây');
    }
});

test('mỗi hàng sáng phát nốt kế tiếp của bài (bỏ qua chỗ nghỉ), hết bài quay lại đầu', () => {
    const { rowNote } = load('core/Melody.js'), { tuneFor } = load('data/Melodies.js');
    const t = tuneFor(0);                                       // Đom đóm nhảy: C5 E5 G5 - E5 G5 C6 …
    const near = (a, b) => Math.abs(a - b) < 0.01;
    assert.ok(near(rowNote(t, 0), 523.25) && near(rowNote(t, 1), 659.26) && near(rowNote(t, 2), 783.99));
    assert.ok(near(rowNote(t, 3), 659.26), 'chỗ nghỉ không thành một hàng im lặng');
    const n = t.notes.filter(x => x.f > 0).length;
    assert.strictEqual(rowNote(t, n), rowNote(t, 0), 'hết bài quay lại đầu');
    assert.strictEqual(rowNote(t, n + 5), rowNote(t, 5));
    assert.ok(near(rowNote(tuneFor(10), 0), 392), 'màn 11 sang bài 2 (Đèn lồng nhỏ bắt đầu bằng G4)');
    assert.strictEqual(tuneFor(-1), tuneFor(0), 'màn hướng dẫn hát bài 1');
});
test('thắp xong tranh: câu đầu thành lịch nốt theo nhịp, chỗ nghỉ để trống', () => {
    const { phraseNotes, BEAT } = load('core/Melody.js'), { tuneFor, SONGS } = load('data/Melodies.js');
    for (let k = 0; k < SONGS.length; k++) {
        const t = tuneFor(k * 10), p = phraseNotes(t);
        const beats = t.notes.slice(0, t.phrase).reduce((a, x) => a + x.beats, 0);
        assert.strictEqual(p.length, t.notes.slice(0, t.phrase).filter(x => x.f > 0).length, 'chỉ nốt có tiếng');
        assert.strictEqual(p[0].at, 0, 'nốt đầu phát ngay');
        p.forEach((x, i) => { assert.ok(x.f > 0 && x.dur > 0); if (i) assert.ok(x.at > p[i - 1].at, 'nốt sau phát sau'); });
        const last = p[p.length - 1];
        assert.ok(last.at + last.dur <= beats * BEAT + 1e-9, 'không quá câu đầu');
    }
    const p = phraseNotes(tuneFor(0));                           // bar 1: C5 E5 G5 (rest) E5 …: E5 after the rest at beat 4
    assert.ok(Math.abs(p[3].at - 4 * BEAT) < 1e-9, 'chỗ nghỉ giữ đúng nhịp');
    assert.ok(Math.abs(p[p.length - 1].at + p[p.length - 1].dur - 6.4) < 1e-9, 'Đom đóm nhảy: câu đầu 6,4 giây');
});

// ------------------------------------------------------------------ nhiệm vụ ngày và huy hiệu
const ALL_EL = { wonAny: true, reachedHard: true };
test('nhiệm vụ ngày: trong một năm mỗi loại ra đều (25–50% số ngày)', () => {
    const { dailyQuests, QUESTS } = load('core/Quests.js');
    const count = {}, d0 = Date.UTC(2027, 0, 1);
    for (let k = 0; k < 365; k++) {
        const day = new Date(d0 + k * 86400000).toISOString().slice(0, 10);
        for (const id of dailyQuests(day, ALL_EL)) count[id] = (count[id] || 0) + 1;
    }
    for (const q of QUESTS) {
        const pct = (count[q.id] || 0) / 365;
        assert.ok(pct >= 0.25 && pct <= 0.5, q.id + ' ra ' + Math.round(pct * 100) + '% số ngày');
    }
});
test('nhiệm vụ ngày: người mới nhận đúng bộ của mọi người, chỉ thay những nhiệm vụ chưa làm được', () => {
    const { dailyQuests } = load('core/Quests.js');
    for (let d = 1; d <= 60; d++) {
        const day = '2027-' + (d <= 31 ? '01-' + String(d).padStart(2, '0') : '02-' + String(d - 31).padStart(2, '0'));
        const all = dailyQuests(day, ALL_EL), fresh = dailyQuests(day, { wonAny: false, reachedHard: false });
        for (const id of all) if (id !== 'replay' && id !== 'hard') assert.ok(fresh.includes(id), day + ': người mới thiếu ' + id);
        assert.strictEqual(fresh.length, 3);
    }
});
test('nhiệm vụ ngày: cùng ngày cùng 3 nhiệm vụ khác nhau', () => {
    const { dailyQuests } = load('core/Quests.js');
    const a = dailyQuests('2026-12-17', ALL_EL), b = dailyQuests('2026-12-17', ALL_EL);
    assert.deepStrictEqual(a, b);
    assert.strictEqual(a.length, 3);
    assert.strictEqual(new Set(a).size, 3);
});
test('nhiệm vụ ngày: 30 ngày liền có ít nhất 5 bộ khác nhau', () => {
    const { dailyQuests } = load('core/Quests.js');
    const sets = new Set();
    for (let d = 1; d <= 30; d++) sets.add(dailyQuests('2026-11-' + String(d).padStart(2, '0'), ALL_EL).slice().sort().join());
    assert.ok(sets.size >= 5, 'chỉ có ' + sets.size + ' bộ');
});
test('nhiệm vụ ngày: chưa thắng màn nào thì không có "thắng lại", chưa tới màn khó thì không có "màn khó"', () => {
    const { dailyQuests } = load('core/Quests.js');
    for (let d = 1; d <= 60; d++) {
        const day = '2027-01-' + String(d).padStart(2, '0');
        assert.ok(!dailyQuests(day, { wonAny: false, reachedHard: true }).includes('replay'), day);
        assert.ok(!dailyQuests(day, { wonAny: true, reachedHard: false }).includes('hard'), day);
    }
});
test('nhiệm vụ ngày: cùng ngày giữ tiến độ, qua nửa đêm làm mới', () => {
    const { ensureDay } = load('core/Quests.js');
    const s = ensureDay(null, '2026-12-17', ALL_EL);
    s.list[0].n = 1; s.list[0].claimed = true;
    assert.strictEqual(ensureDay(s, '2026-12-17', ALL_EL), s);
    assert.strictEqual(s.list[0].n, 1);
    const t = ensureDay(s, '2026-12-18', ALL_EL);
    assert.strictEqual(t.day, '2026-12-18');
    assert.ok(t.list.every(q => q.n === 0 && !q.claimed));
    assert.strictEqual(t.chest, false);
});
const stateOf = (...ids) => ({ day: 'd', list: ids.map(id => ({ id, n: 0, claimed: false })), chest: false });
test('nhiệm vụ: thắng tính "thắng 2 màn", 3 sao tính "không trợ giúp", màn đã thắng tính "thắng lại", màn khó tính "màn khó"', () => {
    const { applyEvent } = load('core/Quests.js');
    const s = stateOf('win', 'clean', 'replay', 'hard');
    assert.deepStrictEqual(applyEvent(s, { kind: 'win', stars: 2, prevStars: 0, hard: false }), []);
    assert.deepStrictEqual(s.list.map(q => q.n), [1, 0, 0, 0]);
    assert.deepStrictEqual(applyEvent(s, { kind: 'win', stars: 3, prevStars: 1, hard: true }).sort(), ['clean', 'hard', 'replay', 'win']);
    assert.deepStrictEqual(s.list.map(q => q.n), [2, 1, 1, 1]);
});
test('nhiệm vụ: hàng, đốm sáng, gọi Chúa, lời khen "Xuất sắc!"', () => {
    const { applyEvent } = load('core/Quests.js');
    const s = stateOf('rows', 'dots', 'king', 'combo');
    applyEvent(s, { kind: 'row' });
    applyEvent(s, { kind: 'dots', n: 25 });
    applyEvent(s, { kind: 'king' });
    assert.deepStrictEqual(applyEvent(s, { kind: 'praise', level: 1 }), [], '"Tuyệt vời!" chưa đủ');
    assert.deepStrictEqual(s.list.map(q => q.n), [1, 25, 1, 0]);
    assert.deepStrictEqual(applyEvent(s, { kind: 'praise', level: 2 }), ['combo']);
});
test('nhiệm vụ: dừng ở đích và chỉ báo xong một lần', () => {
    const { applyEvent } = load('core/Quests.js');
    const s = stateOf('dots');
    assert.deepStrictEqual(applyEvent(s, { kind: 'dots', n: 299 }), []);
    assert.deepStrictEqual(applyEvent(s, { kind: 'dots', n: 40 }), ['dots']);
    assert.strictEqual(s.list[0].n, 300);
    assert.deepStrictEqual(applyEvent(s, { kind: 'dots', n: 40 }), []);
});
test('nhận thưởng nhiệm vụ: chưa xong 0 xu, xong đúng số xu, bấm lần hai 0 xu', () => {
    const { claimQuest, QUESTS } = load('core/Quests.js');
    const s = stateOf('king');
    assert.strictEqual(claimQuest(s, 0), 0);
    s.list[0].n = 2;
    assert.strictEqual(claimQuest(s, 0), QUESTS.find(q => q.id === 'king').coins);
    assert.strictEqual(claimQuest(s, 0), 0);
    assert.strictEqual(claimQuest(s, 7), 0, 'ô không có');
});
test('rương ngày: chỉ mở khi đã nhận đủ 3, thêm 50 xu một lần, đếm ngày chăm chỉ', () => {
    const { claimChest, chestReady, QUEST_BONUS } = load('core/Quests.js');
    const s = stateOf('win', 'rows', 'king'), c = { king: 0, rows: 0, quests: 0, streak: 0 };
    s.list[0].claimed = s.list[1].claimed = true;
    assert.strictEqual(chestReady(s), false);
    assert.strictEqual(claimChest(s, c), 0);
    s.list[2].claimed = true;
    assert.strictEqual(chestReady(s), true);
    assert.strictEqual(QUEST_BONUS, 50);
    assert.strictEqual(claimChest(s, c), 50);
    assert.strictEqual(claimChest(s, c), 0);
    assert.strictEqual(c.quests, 1);
    assert.strictEqual(chestReady(s), false);
});
test('bộ đếm huy hiệu: gọi Chúa và hàng đã thắp', () => {
    const { countEvent } = load('core/Quests.js');
    const c = { king: 0, rows: 0, quests: 0, streak: 0 };
    countEvent(c, { kind: 'king' }); countEvent(c, { kind: 'row' }); countEvent(c, { kind: 'row' }); countEvent(c, { kind: 'dots', n: 9 });
    assert.deepStrictEqual(c, { king: 1, rows: 2, quests: 0, streak: 0 });
});
test('huy hiệu từ sao đã lưu: số màn thắng, tổng sao, màn 3 sao, màn khó', () => {
    const { badgeValue } = load('core/Quests.js');
    const stars = { 0: 3, 1: 2, 4: 1 }, c = { king: 7, rows: 120, quests: 2, streak: 5 }, hard = i => i % 5 === 4;
    assert.deepStrictEqual(['wins', 'stars', 'clean', 'hard', 'king', 'rows', 'quests', 'streak'].map(id => badgeValue(id, stars, c, hard)), [3, 6, 1, 1, 7, 120, 2, 5]);
});
test('bậc huy hiệu và nhận thưởng từng bậc 30 rồi 80, không vượt bậc chưa tới', () => {
    const { badgeTier, claimBadgeTier, BADGES, BADGE_COINS } = load('core/Quests.js');
    assert.deepStrictEqual(BADGE_COINS, [30, 80, 200]);
    assert.deepStrictEqual(BADGES.find(b => b.id === 'rows').tiers, [100, 1000, 5000]);
    assert.strictEqual(badgeTier('wins', 9), 0);
    assert.strictEqual(badgeTier('wins', 49), 1);
    assert.strictEqual(badgeTier('wins', 100), 3);
    const p = { quests: null, counters: { king: 0, rows: 0, quests: 0, streak: 0 }, badges: {} };
    assert.strictEqual(claimBadgeTier(p, 'wins', 60), 30);
    assert.strictEqual(claimBadgeTier(p, 'wins', 60), 80);
    assert.strictEqual(claimBadgeTier(p, 'wins', 60), 0, 'bậc vàng chưa tới');
    assert.strictEqual(p.badges.wins, 2);
});
test('save cũ: tiến độ mặc định, chuỗi dài nhất lấy chuỗi quà hiện tại', () => {
    const { normalizeProgress } = load('core/Quests.js');
    assert.deepStrictEqual(normalizeProgress(undefined, 4), { quests: null, counters: { king: 0, rows: 0, quests: 0, streak: 4 }, badges: {} });
    const kept = normalizeProgress({ counters: { king: 3, rows: 9, quests: 1, streak: 2 }, badges: { wins: 1 } }, 5);
    assert.deepStrictEqual(kept.counters, { king: 3, rows: 9, quests: 1, streak: 5 }, 'chuỗi dài nhất không nhỏ hơn chuỗi hiện tại');
    assert.deepStrictEqual(kept.badges, { wins: 1 });
    assert.strictEqual(normalizeProgress({ counters: { king: 'x' } }, 0).counters.king, 0, 'giá trị hỏng về 0');
});
test('dấu đỏ: có thưởng nhiệm vụ, rương hoặc bậc huy hiệu đang chờ', () => {
    const { normalizeProgress, rewardsWaiting, ensureDay } = load('core/Quests.js');
    const p = normalizeProgress(undefined, 0), none = () => 0;
    assert.strictEqual(rewardsWaiting(p, '2026-12-17', none), false);
    assert.strictEqual(rewardsWaiting(p, '2026-12-17', id => (id === 'stars' ? 30 : 0)), true, 'huy hiệu đồng chờ nhận');
    p.quests = ensureDay(null, '2026-12-17', ALL_EL);
    p.quests.list[0].n = 999;
    assert.strictEqual(rewardsWaiting(p, '2026-12-17', none), true, 'nhiệm vụ xong chờ nhận');
    assert.strictEqual(rewardsWaiting(p, '2026-12-18', none), false, 'nhiệm vụ của hôm qua không còn');
});

// ------------------------------------------------------------------ khu rừng sáng dần
const HEIGHTS = [1280, 1320, 1360, 1400, 1440, 1480, 1520, 1560, 1600];   // 16:9 … 20:9 phones (design width 720)
const touches = (a, b) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
const onScreen = (r, H) => r.x0 >= -360 && r.x1 <= 360 && r.y0 >= -H / 2 && r.y1 <= H / 2;
test('ảnh nền: hàng ảnh ra toạ độ màn hình như Background.ts', () => {
    const { bgToScreenY, bgToScreenX } = load('core/Forest.js');
    assert.strictEqual(bgToScreenY(0, 1280), 682);
    assert.strictEqual(bgToScreenY(682, 1280), 0);
    assert.strictEqual(bgToScreenY(738, 1440), 0);
    assert.ok(Math.abs(bgToScreenY(780, 1600)) < 1e-9, 'máy rất dài: ảnh phóng to, tâm ảnh ở giữa');
    assert.strictEqual(bgToScreenX(360, 1280), 0);
    assert.ok(Math.abs(bgToScreenX(0, 1600) + 360 * 1600 / 1560) < 1e-9);
});
test('khu rừng: 100 chỗ đốm sáng cố định, cách nhau ít nhất 24 px, tránh mặt trăng', () => {
    const { FOREST_LIGHTS } = load('core/Forest.js');
    assert.strictEqual(FOREST_LIGHTS.length, 100);
    const again = require('child_process').execFileSync(process.execPath, ['-e', 'console.log(JSON.stringify(require(process.argv[1]).FOREST_LIGHTS))', require('path').join(require('os').tmpdir(), 'domdom-picture-test', 'core', 'Forest.js')]).toString().trim();
    assert.strictEqual(again, JSON.stringify(FOREST_LIGHTS), 'mỗi lần chạy phải ra cùng chỗ');
    FOREST_LIGHTS.forEach((a, i) => {
        assert.ok(a.y >= 150 && a.y <= 860, 'ngoài vùng trời/cây: ' + a.y);
        assert.ok(Math.hypot(a.x - 560, a.y - 180) >= 110, 'đè mặt trăng');
        for (let j = 0; j < i; j++) assert.ok(Math.hypot(a.x - FOREST_LIGHTS[j].x, a.y - FOREST_LIGHTS[j].y) >= 24, 'hai đốm sát nhau');
    });
    const { CANOPY_LIGHTS } = load('core/Forest.js');
    assert.strictEqual(CANOPY_LIGHTS, 40);
    assert.ok(FOREST_LIGHTS.slice(0, CANOPY_LIGHTS).every(p => p.y >= 450), '40 màn đầu sáng trong tán cây trước, rồi mới lên trời');
});
test('khu rừng: đốm sáng không đè mascot, logo, nút, chân trang, nút Trang trí, đồ trang trí, trên mọi chiều cao', () => {
    const { FOREST_LIGHTS, uiZones, lightRect, decorRect, DECORS } = load('core/Forest.js');
    for (const H of HEIGHTS) {
        const zones = uiZones(H).concat(DECORS.map(d => decorRect(d, H)));
        FOREST_LIGHTS.forEach((p, i) => {
            const r = lightRect(p, H);
            assert.ok(onScreen(r, H), 'đốm ' + i + ' ra ngoài màn hình H=' + H);
            assert.ok(!zones.some(z => touches(r, z)), 'đốm ' + i + ' đè chữ/nút H=' + H);
        });
    }
});
test('đồ trang trí: 8 món, giá 100–600, tổng 2500, không đè nhau, không đè chữ/nút, luôn trong màn hình', () => {
    const { DECORS, uiZones, decorRect } = load('core/Forest.js');
    assert.deepStrictEqual(DECORS.map(d => d.price), [100, 150, 200, 250, 300, 400, 500, 600]);
    assert.strictEqual(DECORS.reduce((a, d) => a + d.price, 0), 2500);
    assert.strictEqual(new Set(DECORS.map(d => d.id)).size, 8);
    assert.deepStrictEqual(DECORS.map(d => d.id), ['lanterns', 'mushrooms', 'lamp', 'swing', 'bridge', 'pond', 'house', 'peach']);
    for (const H of HEIGHTS) {
        const rs = DECORS.map(d => decorRect(d, H));
        rs.forEach((r, i) => {
            assert.ok(onScreen(r, H), DECORS[i].id + ' ra ngoài màn hình H=' + H);
            assert.ok(!uiZones(H).some(z => touches(r, z)), DECORS[i].id + ' đè chữ/nút H=' + H);
            for (let j = 0; j < i; j++) assert.ok(!touches(r, rs[j]), DECORS[i].id + ' đè ' + DECORS[j].id);
        });
    }
});

// ------------------------------------------------------------------ run
let failed = 0;
try { compile(); } catch (e) { console.error('Không dịch được code TypeScript.'); process.exit(1); }
for (const t of tests) {
    try { t.fn(); } catch (e) { failed++; console.error(`HỎNG: ${t.name}\n  ${String(e.message).split('\n').join('\n  ')}`); }
}
if (failed) { console.error(`${failed}/${tests.length} kiểm tra hỏng`); process.exit(1); }
console.log(`OK ${tests.length} kiểm tra`);
