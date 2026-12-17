// Compiles the game's data code (data/*.ts, core/*.ts; no 'cc' imports there) with TypeScript into
// %TEMP%/domdom-picture-test, so Node tools can use the real level pictures. Used by picture-test.js and picture-sheet.js.
const { execSync } = require('child_process');
const os = require('os');
const path = require('path');
const fs = require('fs');

const SRC = path.join(__dirname, '..', 'cocos', 'DomDom', 'assets', 'scripts');
const OUT = path.join(os.tmpdir(), 'domdom-picture-test');
const ENTRIES = ['data/Sprite.ts', 'data/PixelArt.ts', 'data/Levels.ts', 'core/GameModel.ts', 'core/Display.ts', 'core/Gallery.ts', 'core/Haptics.ts', 'core/Melody.ts', 'data/Melodies.ts', 'core/Quests.ts', 'core/Forest.ts'];

function compile() {
    fs.rmSync(OUT, { recursive: true, force: true });
    fs.mkdirSync(OUT, { recursive: true });
    const files = ENTRIES.map(f => `"${path.join(SRC, f)}"`).join(' ');
    execSync(`npx -y -p typescript@5.6 tsc --target ES2015 --lib ES2015,DOM --module commonjs --strict --skipLibCheck --noEmitOnError --outDir "${OUT}" --rootDir "${SRC}" ${files}`, { stdio: 'inherit' });
}
const load = f => require(path.join(OUT, f));

module.exports = { compile, load };
