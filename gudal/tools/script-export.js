// 대사집 만들기: node tools/script-export.js  →  docs/대사집.md
'use strict';
const fs = require('fs'), path = require('path');
const { ROOT, SM, loadGD } = require('./script-lib');
const GD = loadGD(true);
const out = [];
out.push('# 메이드 구달 대사집', '');
out.push('게임에 나오는 대사와 설정을 전부 모았어요. 고치고 싶은 곳을 그대로 고쳐서 Claude에게 주면 게임에 반영돼요.', '');
out.push('**쓰는 법**', '');
out.push('- 대사는 한 줄에 하나: `구달(시큰둥): 대사` · `나: 대사` · `지문: 설명` · `강아지: 왈!`');
out.push('- 구달 표정: 시큰둥 · 씩 · 화남 · 놀람 · 웃음 · 부끄 · 슬픔 (괄호를 안 쓰면 보통 표정)');
out.push(`- 여러 개 중 하나가 나오는 곳은 \`${SM.SEP}\` 줄로 나눠요. 이 줄과 대사를 더 쓰면 새 대사가 늘어나요.`);
out.push('- 바꿔 쓰는 글자: `{Y}` 내 이름 · `{D}` 강아지 이름 · `{호}` 구달이 부르는 호칭(아가씨 → ○○ 씨 → ○○아) · `{날씨}`');
out.push('- 제목 줄 끝의 `〔…〕` 표시는 게임 안 위치예요. 지우거나 바꾸지 말아 주세요. 제목 줄 자체는 고쳐도 반영되지 않아요.');
out.push('- 「— 메뉴 글」은 버튼에 보이는 글이에요.', '');
let sec = null, n = 0;
for (const it of SM.items(GD)) {
  if (it.sec !== sec) { sec = it.sec; out.push(`## ${++n}. ${sec}`, ''); }
  out.push(`### ${it.title} 〔${it.key}〕`);
  const body = SM.T[it.type].to(SM.get(GD, it.path));
  out.push(it.type === 'list' ? body : body.replace(/\n/g, '\n\n'), ''); // 대사는 한 줄씩 띄움 (문서 편집기에서 줄이 합쳐지지 않게)
}
const file = path.join(ROOT, 'docs/대사집.md');
fs.writeFileSync(file, out.join('\n'));
console.log('docs/대사집.md', SM.items(GD).length + '개 항목', (fs.statSync(file).size / 1024).toFixed(0) + ' KB');
