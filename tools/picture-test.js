// Đom Đóm – picture checks (Node 18+): node tools/picture-test.js
// Compiles the game's data code (no 'cc' imports there) with TypeScript into %TEMP%/domdom-picture-test, then checks
// the sprite engine and every level picture. Prints "OK <n> kiểm tra", or every failed check and exits with code 1.
const { execSync } = require('child_process');
const assert = require('node:assert');
const os = require('os');
const path = require('path');
const fs = require('fs');

const SRC = path.join(__dirname, '..', 'cocos', 'DomDom', 'assets', 'scripts');
const OUT = path.join(os.tmpdir(), 'domdom-picture-test');
const ENTRIES = ['data/Sprite.ts', 'data/PixelArt.ts'];

function compile() {
    fs.rmSync(OUT, { recursive: true, force: true });
    fs.mkdirSync(OUT, { recursive: true });
    const files = ENTRIES.map(f => `"${path.join(SRC, f)}"`).join(' ');
    execSync(`npx -y -p typescript@5.6 tsc --target ES2015 --lib ES2015,DOM --module commonjs --strict --skipLibCheck --noEmitOnError --outDir "${OUT}" --rootDir "${SRC}" ${files}`, { stdio: 'inherit' });
}
const load = f => require(path.join(OUT, f));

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
test('stamp đếm ô bị cắt', () => {
    const { buildSprite } = load('data/Sprite.js'), { Pix } = load('data/PixelArt.js');
    const p = new Pix(4, '.');
    assert.strictEqual(p.stamp(buildSprite([{ half: ['ab'] }]), 0, 0), 4);   // columns 4–5 fall outside: 1 + 2 + 1 cells
});

// ------------------------------------------------------------------ run
let failed = 0;
try { compile(); } catch (e) { console.error('Không dịch được code TypeScript.'); process.exit(1); }
for (const t of tests) {
    try { t.fn(); } catch (e) { failed++; console.error(`HỎNG: ${t.name}\n  ${String(e.message).split('\n').join('\n  ')}`); }
}
if (failed) { console.error(`${failed}/${tests.length} kiểm tra hỏng`); process.exit(1); }
console.log(`OK ${tests.length} kiểm tra`);
