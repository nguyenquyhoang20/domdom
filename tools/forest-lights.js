// Writes downloads/forest-lights.json: the 100 light spots and the 8 decorations of core/Forest.ts, which the 3D lab's
// forest() preview (tools/art3d/lab.js) reads.   node tools/forest-lights.js
const fs = require('fs');
const path = require('path');
const { compile, load } = require('./data-build');

compile();
const { FOREST_LIGHTS, DECORS } = load('core/Forest.js');
const out = path.join(__dirname, '..', 'downloads', 'forest-lights.json');
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, JSON.stringify({ lights: FOREST_LIGHTS, decors: DECORS }));
console.log(`Đã ghi ${out} (${FOREST_LIGHTS.length} đốm, ${DECORS.length} món)`);
