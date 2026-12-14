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

test('nhân vật đứng trên đất, căn giữa', () => {
    const { buildSprite } = load('data/Sprite.js'), { Pix } = load('data/PixelArt.js'), { placeMain } = load('data/Scene.js');
    const p = new Pix(20, '.'), img = buildSprite([{ rows: ['xx', 'xx'] }]);   // 4x4 with its outline
    assert.deepStrictEqual(placeMain(p, img, 'grass', 17), { x: 8, y: 14, clipped: 0 });
});

test('nửa trái các hàng dài bằng nhau', () => { const { ART } = load('data/SubjectArt.js'); for (const key in ART) ART[key].sprite.forEach((l, li) => {
    if (l.half) l.half.forEach((r, y) => assert.strictEqual(r.length, l.half[0].length, `${key} lớp ${li} hàng ${y}: "${r}"`)); }); });

// ------------------------------------------------------------------ run
let failed = 0;
try { compile(); } catch (e) { console.error('Không dịch được code TypeScript.'); process.exit(1); }
for (const t of tests) {
    try { t.fn(); } catch (e) { failed++; console.error(`HỎNG: ${t.name}\n  ${String(e.message).split('\n').join('\n  ')}`); }
}
if (failed) { console.error(`${failed}/${tests.length} kiểm tra hỏng`); process.exit(1); }
console.log(`OK ${tests.length} kiểm tra`);
