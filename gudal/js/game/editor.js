// 대사 · 설정 편집기 — 게임 안에서 고친 내용은 이 브라우저에 저장되고, 내보내기/가져오기로 옮길 수 있다
'use strict';
PX.Editor = (() => {
  const GD = PX.GD, KEY = 'gudal.edits.v1';
  const FACE_KO = { normal: '', bored: '시큰둥', smirk: '씩', angry: '화남', surprise: '놀람', smile: '웃음', blush: '부끄', sad: '슬픔' };
  const FACE_EN = Object.fromEntries(Object.entries(FACE_KO).filter(([, v]) => v).map(([k, v]) => [v, k]));
  const WHO_KO = { G: '구달', Y: '나', N: '지문', D: '강아지' }, WHO_EN = { 구달: 'G', 나: 'Y', 지문: 'N', 강아지: 'D' };

  // ---------- 형식 변환 ----------
  function lineToText(l) {
    const i1 = l.indexOf(':'), i2 = l.indexOf(':', i1 + 1);
    const who = l.slice(0, i1), face = l.slice(i1 + 1, i2), t = l.slice(i2 + 1);
    const f = FACE_KO[face] || (face && face !== 'normal' ? face : '');
    return `${WHO_KO[who] || who}${f ? `(${f})` : ''}: ${t}`;
  }
  function textToLine(s) {
    const m = /^\s*(구달|나|지문|강아지)\s*(?:\(([^)]*)\))?\s*[:：]\s*(.*)$/.exec(s);
    if (!m) return 'N::' + s.trim();
    const who = WHO_EN[m[1]], f = (m[2] || '').trim();
    return `${who}:${who === 'G' ? (FACE_EN[f] || (FACE_KO[f] !== undefined ? f : 'normal')) : (FACE_EN[f] || '')}:${m[3].trim()}`;
  }
  const T = {
    text: { to: v => String(v || ''), from: s => s.trim() },
    list: { to: v => (v || []).join('\n'), from: s => s.split('\n').map(x => x.trim()).filter(Boolean) },
    dlg: { to: v => (v || []).map(lineToText).join('\n'), from: s => s.split('\n').filter(x => x.trim()).map(textToLine) },
    pool: { to: v => (v || []).map(b => b.map(lineToText).join('\n')).join('\n\n'), from: s => s.split(/\n\s*\n/).map(b => b.split('\n').filter(x => x.trim()).map(textToLine)).filter(b => b.length) },
    dlglist: { to: v => (v || []).map(lineToText).join('\n'), from: s => s.split('\n').filter(x => x.trim()).map(textToLine) },
  };

  // ---------- 고칠 수 있는 항목 ----------
  const items = [];
  const add = (group, title, path, type) => items.push({ group, title, path, type, key: path.join('/') });
  const get = path => path.reduce((o, k) => (o == null ? o : o[k]), GD);
  const set = (path, v) => { const o = get(path.slice(0, -1)); if (o) o[path[path.length - 1]] = v; };
  (function register() {
    const P = GD.PROFILE;
    add('구달 설정', '한 줄 소개', ['PROFILE', 'summary'], 'text'); add('구달 설정', '외모', ['PROFILE', 'looks'], 'list');
    add('구달 설정', '성격', ['PROFILE', 'personality'], 'list'); add('구달 설정', '스트레스 원인', ['PROFILE', 'stress'], 'list'); add('구달 설정', '버티는 이유', ['PROFILE', 'why'], 'text');
    for (const k in GD.FACTS) add('구달 설정', '알아낸 것 · ' + k, ['FACTS', k], 'text');
    GD.STAGES.forEach((s, i) => { add('구달 설정', `관계 ${i + 1} 이름`, ['STAGES', i, 'name'], 'text'); add('구달 설정', `관계 ${i + 1} 설명`, ['STAGES', i, 'desc'], 'text'); add('구달 설정', `관계 ${i + 1} 호칭`, ['STAGES', i, 'ho'], 'text'); });
    void P;
    for (const k of ['looks', 'personality', 'life', 'taste']) add('내 설정', { looks: '외모', personality: '성격', life: '생활', taste: '취향' }[k], ['ME', k], 'list');
    add('내 설정', '반려견 한 줄', ['ME', 'pet'], 'text');
    for (const k in GD.MUTTER) add('혼잣말', k, ['MUTTER', k], 'list');
    for (const k in GD.TALK) add('말 걸기', k === 'idle' ? '평소' : k === 'cook' ? '요리 중' : k === 'clean' ? '1층 청소 중' : k === 'smoke' ? '마당 담배 중' : k, ['TALK', k], 'pool');
    GD.TALK_STAGE.forEach((p, i) => add('말 걸기', `관계 단계 「${GD.STAGES[i].name}」`, ['TALK_STAGE', i], 'pool'));
    GD.ERRANDS.forEach((e, i) => { add('심부름', e.label + ' · 메뉴 글', ['ERRANDS', i, 'label'], 'text'); add('심부름', e.label + ' · 시킬 때', ['ERRANDS', i, 'pre'], 'dlg'); add('심부름', e.label + ' · 끝났을 때', ['ERRANDS', i, 'post'], 'dlg'); });
    GD.CARE.forEach((c, i) => { add('챙겨 주기', c.label + ' · 메뉴 글', ['CARE', i, 'label'], 'text'); if (c.lines) add('챙겨 주기', c.label + ' · 대사', ['CARE', i, 'lines'], 'dlg'); });
    GD.TEASE.forEach((c, i) => { add('놀리기', c.label + ' · 메뉴 글', ['TEASE', i, 'label'], 'text'); add('놀리기', c.label + ' · 대사', ['TEASE', i, 'lines'], 'dlg'); });
    GD.FLIRT.forEach((c, i) => { add('플러팅', c.label + ' · 메뉴 글', ['FLIRT', i, 'label'], 'text'); add('플러팅', c.label + ' · 호감 낮을 때', ['FLIRT', i, 'lo'], 'dlg'); add('플러팅', c.label + ' · 호감 중간', ['FLIRT', i, 'mid'], 'dlg'); add('플러팅', c.label + ' · 호감 높을 때', ['FLIRT', i, 'hi'], 'dlg'); });
    GD.EPISODES.forEach((e, i) => {
      add('에피소드', e.title + ' · 제목', ['EPISODES', i, 'title'], 'text'); add('에피소드', e.title + ' · 본문', ['EPISODES', i, 'lines'], 'dlg');
      if (e.choice) { add('에피소드', e.title + ' · 선택 질문', ['EPISODES', i, 'choice', 'q'], 'text'); e.choice.opts.forEach((o, j) => { add('에피소드', `${e.title} · 선택 ${j + 1} 글`, ['EPISODES', i, 'choice', 'opts', j, 'label'], 'text'); add('에피소드', `${e.title} · 선택 ${j + 1} 결과`, ['EPISODES', i, 'choice', 'opts', j, 'lines'], 'dlg'); }); }
    });
    GD.GD_OUTFITS.forEach((o, i) => add('옷', `구달 · ${o.name} 반응`, ['GD_OUTFITS', i, 'lines'], 'dlg'));
    GD.MY_OUTFITS.forEach((o, i) => { if (o.gd) add('옷', `내 옷 · ${o.name} 에 대한 구달 반응`, ['MY_OUTFITS', i, 'gd'], 'text'); });
    add('기타', '아침 인사', ['MORNING'], 'pool'); add('기타', '너무 자주 부를 때', ['SPAM'], 'pool'); add('기타', '파업할 때', ['STRIKE'], 'pool');
    add('기타', '강아지 쓰다듬기', ['DOG', 'pet'], 'dlglist'); add('기타', '강아지 간식', ['DOG', 'snack'], 'dlglist'); add('기타', '강아지 이름 부르기', ['DOG', 'call'], 'dlglist');
    add('기타', '강아지 짖는 소리', ['DOG', 'bark'], 'list'); add('기타', '구달이 강아지한테 하는 말', ['DOG', 'gdMutter'], 'list');
  })();
  const ORIG = {};
  for (const it of items) ORIG[it.key] = JSON.parse(JSON.stringify(get(it.path) === undefined ? null : get(it.path)));

  // ---------- 저장 · 적용 ----------
  let edits = {};
  try { edits = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { edits = {}; }
  const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(edits)); } catch (e) { /* 저장 불가 */ } };
  function applyAll() { for (const it of items) if (it.key in edits) set(it.path, JSON.parse(JSON.stringify(edits[it.key]))); }
  applyAll();

  // ---------- 화면 ----------
  const GROUPS = [...new Set(items.map(i => i.group))];
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  let host = null, onClose = null, group = GROUPS[0];
  const HELP = `<details class="ehelp"><summary>쓰는 법</summary>
    <p>대사는 한 줄에 하나씩: <code>구달(시큰둥): 대사</code> · <code>나: 대사</code> · <code>지문: 설명</code> · <code>강아지: 왈!</code></p>
    <p>구달 표정: 시큰둥 · 씩 · 화남 · 놀람 · 웃음 · 부끄 · 슬픔 (안 쓰면 보통)</p>
    <p>말 걸기·아침 인사처럼 여러 개 중 하나가 나오는 곳은 <b>빈 줄</b>로 묶음을 나눠요. 묶음을 더 쓰면 새 대사가 늘어나요.</p>
    <p>바꿔 쓰는 글자: <code>{Y}</code> 내 이름 · <code>{D}</code> 강아지 이름 · <code>{호}</code> 구달이 부르는 호칭 · <code>{날씨}</code></p></details>`;
  function open(el, close) { host = el; onClose = close; showGroup(group); }
  function showGroup(g) {
    group = g;
    const list = items.filter(i => i.group === g);
    host.innerHTML = `<div class="sbody ed"><div class="ehead"><b>✏️ 대사 · 설정 편집</b><button class="ghost sm" id="edClose">닫기</button></div>
      <select id="edGroup">${GROUPS.map(x => `<option${x === g ? ' selected' : ''}>${x}</option>`).join('')}</select>${HELP}
      <ul class="elist">${list.map((it, i) => `<li><button data-i="${items.indexOf(it)}">${esc(it.title.replace(/\{D\}/g, '강아지'))}${it.key in edits ? ' <i>고침</i>' : ''}</button></li>`).join('')}</ul>
      <div class="erow"><button class="ghost" id="edExport">📤 내보내기</button><button class="ghost" id="edImport">📥 가져오기</button></div>
      <p class="enote">고친 내용 ${Object.keys(edits).length}개 · 이 브라우저에 저장돼요. 다른 기기나 코드에 반영하려면 내보내기한 글을 복사해서 전달하세요.</p></div>`;
    host.querySelector('#edGroup').onchange = e => showGroup(e.target.value);
    host.querySelectorAll('.elist button').forEach(b => { b.onclick = () => showItem(items[+b.dataset.i]); });
    host.querySelector('#edClose').onclick = () => onClose && onClose();
    host.querySelector('#edExport').onclick = showExport;
    host.querySelector('#edImport').onclick = showImport;
  }
  function showItem(it) {
    const cur = T[it.type].to(get(it.path));
    host.innerHTML = `<div class="sbody ed"><div class="ehead"><button class="ghost sm" id="edBack">← 목록</button><b>${esc(it.group)}</b><span></span></div>
      <h3>${esc(it.title)}</h3>${HELP}
      <textarea id="edText" rows="14" spellcheck="false">${esc(cur)}</textarea>
      <div class="erow"><button class="big" id="edSave">저장</button><button class="ghost" id="edReset">원래대로</button></div>
      <p class="enote" id="edMsg">${it.key in edits ? '고친 내용이 적용돼 있어요.' : '아직 원래 내용이에요.'}</p></div>`;
    const ta = host.querySelector('#edText');
    host.querySelector('#edBack').onclick = () => showGroup(it.group);
    host.querySelector('#edSave').onclick = () => {
      const v = T[it.type].from(ta.value);
      if ((Array.isArray(v) && !v.length) || v === '') { host.querySelector('#edMsg').textContent = '비어 있으면 저장할 수 없어요. 원래대로 돌리려면 「원래대로」를 누르세요.'; return; }
      edits[it.key] = v; set(it.path, JSON.parse(JSON.stringify(v))); persist();
      host.querySelector('#edMsg').textContent = '저장했어요. 바로 게임에 적용돼요.';
    };
    host.querySelector('#edReset').onclick = () => {
      delete edits[it.key]; set(it.path, JSON.parse(JSON.stringify(ORIG[it.key]))); persist();
      ta.value = T[it.type].to(get(it.path)); host.querySelector('#edMsg').textContent = '원래 내용으로 돌렸어요.';
    };
  }
  function showExport() {
    const txt = JSON.stringify(edits, null, 1);
    host.innerHTML = `<div class="sbody ed"><div class="ehead"><button class="ghost sm" id="edBack">← 목록</button><b>📤 내보내기</b><span></span></div>
      <p class="enote">아래 글을 통째로 복사해서 다른 기기의 「가져오기」에 붙이거나, Claude에게 주면 게임 코드에 그대로 반영할 수 있어요.</p>
      <textarea id="edText" rows="14" readonly>${esc(txt)}</textarea><div class="erow"><button class="big" id="edCopy">복사하기</button></div><p class="enote" id="edMsg"></p></div>`;
    host.querySelector('#edBack').onclick = () => showGroup(group);
    host.querySelector('#edCopy').onclick = async () => {
      const ta = host.querySelector('#edText');
      try { await navigator.clipboard.writeText(ta.value); host.querySelector('#edMsg').textContent = '복사했어요.'; }
      catch (e) { ta.focus(); ta.select(); host.querySelector('#edMsg').textContent = '자동 복사가 막혀 있어요. 글이 선택됐으니 직접 복사해 주세요.'; }
    };
  }
  function showImport() {
    host.innerHTML = `<div class="sbody ed"><div class="ehead"><button class="ghost sm" id="edBack">← 목록</button><b>📥 가져오기</b><span></span></div>
      <p class="enote">내보내기한 글을 붙여 넣으세요. 같은 항목은 덮어써요.</p>
      <textarea id="edText" rows="14" spellcheck="false"></textarea><div class="erow"><button class="big" id="edApply">적용</button></div><p class="enote" id="edMsg"></p></div>`;
    host.querySelector('#edBack').onclick = () => showGroup(group);
    host.querySelector('#edApply').onclick = () => {
      let obj; try { obj = JSON.parse(host.querySelector('#edText').value); } catch (e) { host.querySelector('#edMsg').textContent = '형식이 맞지 않아요. 내보내기한 글을 그대로 붙여 넣어 주세요.'; return; }
      let n = 0; for (const it of items) if (it.key in obj) { edits[it.key] = obj[it.key]; n++; }
      applyAll(); persist(); host.querySelector('#edMsg').textContent = `${n}개 항목을 적용했어요.`;
    };
  }
  return { open, count: () => Object.keys(edits).length };
})();
