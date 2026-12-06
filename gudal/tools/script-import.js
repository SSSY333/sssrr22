// 고친 대사집 반영: node tools/script-import.js <고친 대사집.md>  →  js/data/script_edits.js
'use strict';
const fs = require('fs'), path = require('path');
const { ROOT, SM, loadGD } = require('./script-lib');
const src = process.argv[2];
if (!src) { console.error('사용법: node tools/script-import.js <대사집.md>'); process.exit(1); }
const ORIG = loadGD(false), items = SM.items(ORIG), byKey = Object.fromEntries(items.map(i => [i.key, i]));
// 문서 내보내기 흔적 정리: HTML 숫자 엔티티(&#32; 등), 마크다운 이스케이프(\_ \* \[ …)
const decode = t => t.replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n)).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCharCode(parseInt(n, 16)))
  .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
  .replace(/\\([\\`*_{}\[\]()#+\-.!~|>])/g, '$1');
const lines = fs.readFileSync(src, 'utf8').replace(/\r/g, '').split('\n').map(l => decode(l).replace(/\s+$/, ''));
const blocks = {}; let cur = null;
for (const l of lines) {
  const m = /^#{1,6}\s.*〔([^〕]+)〕\s*$/.exec(l);
  if (m && byKey[m[1].trim()]) { cur = m[1].trim(); blocks[cur] = []; continue; }
  if (/^#{1,6}\s/.test(l)) { cur = null; continue; }
  if (cur) blocks[cur].push(l.replace(/^`|`$/g, ''));
}
const edits = {}, missing = [];
for (const it of items) {
  if (!(it.key in blocks)) { missing.push(it.key); continue; }
  const v = SM.T[it.type].from(blocks[it.key]);
  if ((Array.isArray(v) && !v.length) || v === '') continue;
  if (JSON.stringify(v) !== JSON.stringify(SM.get(ORIG, it.path))) edits[it.key] = v;
}
const body = "// 대사집에서 고친 내용 (tools/script-import.js 가 자동으로 만든다 — 직접 고치지 않아도 됨)\n'use strict';\nPX.SCRIPT_EDITS = " + JSON.stringify(edits, null, 1) + ';\n';
fs.writeFileSync(path.join(ROOT, 'js/data/script_edits.js'), body);
console.log(`바뀐 항목 ${Object.keys(edits).length}개 반영` + (missing.length ? ` · 대사집에 없던 항목 ${missing.length}개는 그대로 둠` : ''));
for (const k of Object.keys(edits)) console.log('  ·', byKey[k].sec, '/', byKey[k].title);
