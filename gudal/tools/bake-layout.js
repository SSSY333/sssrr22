// 저장된 배치를 기본 맵으로 굳히기: node tools/bake-layout.js <layouts.json>
//  layouts.json = { "<맵id>": { objs: [...], tiles: {...} }, ... }  (아티팩트 DB layouts/<맵id> 의 json 값을 모은 것)
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), file = path.join(ROOT, 'js/data/layout_base.js');
const add = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const cur = (() => { const t = fs.readFileSync(file, 'utf8'); const m = /PX\.LAYOUT_BASE = ([\s\S]*);\s*$/.exec(t); return m ? JSON.parse(m[1]) : {}; })();
for (const id in add) { const L = add[id]; cur[id] = { objs: L.objs, tiles: L.tiles || {} }; }
fs.writeFileSync(file, "// 기본 맵 배치 (게임 안 맵 편집으로 저장한 배치를 Claude가 여기에 굳힌다 — tools/bake-layout.js)\n'use strict';\nPX.LAYOUT_BASE = " + JSON.stringify(cur) + ';\n');
console.log('기본 배치로 굳힌 맵:', Object.keys(add).join(', '));
