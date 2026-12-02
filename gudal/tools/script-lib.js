// 대사집 도구 공용: node에서 게임 데이터(PX.GD)를 불러온다
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..');
const SM = require('../js/data/script_map.js');
function loadGD(withEdits) {
  const ctx = { PX: {}, console };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'js/data/gudal.js'), 'utf8'), ctx);
  const GD = JSON.parse(JSON.stringify(ctx.PX.GD, (k, v) => (typeof v === 'function' ? undefined : v)));
  if (withEdits) { vm.runInContext(fs.readFileSync(path.join(ROOT, 'js/data/script_edits.js'), 'utf8'), ctx); SM.apply(GD, ctx.PX.SCRIPT_EDITS); }
  return GD;
}
function loadEdits() { const ctx = { PX: {} }; vm.createContext(ctx); vm.runInContext(fs.readFileSync(path.join(ROOT, 'js/data/script_edits.js'), 'utf8'), ctx); return ctx.PX.SCRIPT_EDITS || {}; }
module.exports = { ROOT, SM, loadGD, loadEdits };
