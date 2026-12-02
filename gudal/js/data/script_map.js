// 대사집 ↔ 게임 데이터 연결표
//  - 브라우저: script_edits.js(대사집에서 고친 내용)를 게임 데이터(PX.GD)에 덮어씀
//  - node: tools/script-export.js · tools/script-import.js 가 같은 표를 씀
'use strict';
(function (root) {
  const FACE_KO = { normal: '', bored: '시큰둥', smirk: '씩', angry: '화남', surprise: '놀람', smile: '웃음', blush: '부끄', sad: '슬픔' };
  const FACE_EN = {}; for (const k in FACE_KO) if (FACE_KO[k]) FACE_EN[FACE_KO[k]] = k;
  const WHO_KO = { G: '구달', Y: '나', N: '지문', D: '강아지' }, WHO_EN = { 구달: 'G', 나: 'Y', 지문: 'N', 강아지: 'D' };
  function lineToText(l) {
    const i1 = l.indexOf(':'), i2 = l.indexOf(':', i1 + 1);
    const who = l.slice(0, i1), face = l.slice(i1 + 1, i2), t = l.slice(i2 + 1);
    const f = FACE_KO[face] !== undefined ? FACE_KO[face] : face;
    return `${WHO_KO[who] || who}${f ? `(${f})` : ''}: ${t}`;
  }
  function textToLine(s) {
    s = s.replace(/^\s*[-•*]\s+/, '');
    const m = /^\s*(구달|나|지문|강아지)\s*(?:[(（]([^)）]*)[)）])?\s*[:：]\s*(.*)$/.exec(s);
    if (!m) return 'N::' + s.trim();
    const who = WHO_EN[m[1]], f = (m[2] || '').trim();
    const face = FACE_EN[f] || (FACE_KO[f] !== undefined ? f : (f ? 'normal' : (who === 'G' ? 'normal' : '')));
    return `${who}:${face}:${m[3].trim()}`;
  }
  const SEP = '〔다른 대사〕';
  const T = {
    text: { to: v => String(v == null ? '' : v), from: ls => ls.map(x => x.trim()).filter(Boolean).join(' ') },
    list: { to: v => (v || []).map(x => '- ' + x).join('\n'), from: ls => ls.map(x => x.replace(/^\s*[-•*]\s+/, '').trim()).filter(Boolean) },
    dlg: { to: v => (v || []).map(lineToText).join('\n'), from: ls => ls.filter(x => x.trim()).map(textToLine) },
    pool: { to: v => (v || []).map(b => b.map(lineToText).join('\n')).join(`\n${SEP}\n`),
      from: ls => { const out = [[]]; for (const x of ls) { if (!x.trim()) continue; if (/^\s*[〔\[]\s*다른 대사\s*[〕\]]\s*$/.test(x) || /^\s*(---+|\*\s*\*\s*\*)\s*$/.test(x)) { out.push([]); continue; } out[out.length - 1].push(textToLine(x)); } return out.filter(b => b.length); } },
  };
  T.dlglist = T.dlg;
  T.line = { to: v => (v ? lineToText(v) : ''), from: ls => { const x = ls.find(l => l.trim()); return x ? textToLine(x) : ''; } };

  // 대사집 항목 목록 (장 · 제목 · 경로 · 형식)
  function items(GD) {
    const out = [], add = (sec, title, path, type) => out.push({ sec, title, path, type, key: path.join('/') });
    add('구달 설정', '한 줄 소개', ['PROFILE', 'summary'], 'text'); add('구달 설정', '외모', ['PROFILE', 'looks'], 'list');
    add('구달 설정', '성격', ['PROFILE', 'personality'], 'list'); add('구달 설정', '스트레스 원인', ['PROFILE', 'stress'], 'list'); add('구달 설정', '버티는 이유', ['PROFILE', 'why'], 'text');
    for (const k in GD.FACTS) add('구달 설정', '대화로 알아내는 사실 · ' + k, ['FACTS', k], 'text');
    GD.STAGES.forEach((s, i) => { add('관계 단계', `${i + 1}단계 이름 (호감 ${s.min} 이상)`, ['STAGES', i, 'name'], 'text'); add('관계 단계', `${i + 1}단계 설명`, ['STAGES', i, 'desc'], 'text'); add('관계 단계', `${i + 1}단계 호칭`, ['STAGES', i, 'ho'], 'text'); });
    for (const k of ['looks', 'personality', 'life', 'taste']) add('내 설정', { looks: '외모', personality: '성격', life: '생활', taste: '취향' }[k], ['ME', k], 'list');
    add('내 설정', '반려견 한 줄', ['ME', 'pet'], 'text');
    const TK = { idle: '평소', cook: '요리 중', clean: '1층 청소 중', smoke: '마당 담배 중' };
    for (const k in GD.TALK) add('말 걸기 (하는 일별)', TK[k] || k, ['TALK', k], 'pool');
    GD.TALK_STAGE.forEach((p, i) => add('말 걸기 (관계 단계별)', GD.STAGES[i].name, ['TALK_STAGE', i], 'pool'));
    for (const k in GD.MUTTER) add('혼잣말 (말풍선, 한 줄에 하나)', k, ['MUTTER', k], 'list');
    GD.ERRANDS.forEach((e, i) => { add('심부름', `${e.label} — 메뉴 글`, ['ERRANDS', i, 'label'], 'text'); add('심부름', `${e.label} — 시킬 때`, ['ERRANDS', i, 'pre'], 'dlg'); add('심부름', `${e.label} — 끝났을 때`, ['ERRANDS', i, 'post'], 'dlg'); if (e.gain) add('심부름', `${e.label} — 받았을 때 알림`, ['ERRANDS', i, 'gain'], 'text'); });
    GD.CARE.forEach((c, i) => { add('챙겨 주기', `${c.label} — 메뉴 글`, ['CARE', i, 'label'], 'text'); if (c.lines) add('챙겨 주기', `${c.label} — 대사`, ['CARE', i, 'lines'], 'dlg'); });
    GD.TEASE.forEach((c, i) => { add('놀리기', `${c.label} — 메뉴 글`, ['TEASE', i, 'label'], 'text'); add('놀리기', `${c.label} — 대사`, ['TEASE', i, 'lines'], 'dlg'); });
    GD.FLIRT.forEach((c, i) => { add('플러팅', `${c.label} — 메뉴 글`, ['FLIRT', i, 'label'], 'text'); add('플러팅', `${c.label} — 호감 40 미만`, ['FLIRT', i, 'lo'], 'dlg'); add('플러팅', `${c.label} — 호감 40~69`, ['FLIRT', i, 'mid'], 'dlg'); add('플러팅', `${c.label} — 호감 70 이상`, ['FLIRT', i, 'hi'], 'dlg'); });
    GD.EPISODES.forEach((e, i) => {
      add('에피소드', `${e.title} — 제목`, ['EPISODES', i, 'title'], 'text'); add('에피소드', `${e.title} — 본문`, ['EPISODES', i, 'lines'], 'dlg');
      if (e.choice) { add('에피소드', `${e.title} — 선택지 질문`, ['EPISODES', i, 'choice', 'q'], 'text'); e.choice.opts.forEach((o, j) => { add('에피소드', `${e.title} — 선택 ${j + 1} 글`, ['EPISODES', i, 'choice', 'opts', j, 'label'], 'text'); add('에피소드', `${e.title} — 선택 ${j + 1} 결과`, ['EPISODES', i, 'choice', 'opts', j, 'lines'], 'dlg'); }); }
    });
    GD.GD_OUTFITS.forEach((o, i) => add('옷', `구달에게 「${o.name}」 입힐 때`, ['GD_OUTFITS', i, 'lines'], 'dlg'));
    GD.MY_OUTFITS.forEach((o, i) => { if (o.gd) add('옷', `내가 「${o.name}」 입었을 때 구달 반응`, ['MY_OUTFITS', i, 'gd'], 'line'); if (o.after) add('옷', `내가 「${o.name}」 입었을 때 구달 반응 2`, ['MY_OUTFITS', i, 'after'], 'line'); });
    add('강아지', '안아 올릴 때', ['DOG', 'hug'], 'dlglist'); add('강아지', '쓰다듬을 때', ['DOG', 'pet'], 'dlglist'); add('강아지', '간식 줄 때', ['DOG', 'snack'], 'dlglist'); add('강아지', '이름 부를 때', ['DOG', 'call'], 'dlglist');
    add('강아지', '구달에게 안고 있으라고 할 때', ['DOG', 'gdHug'], 'pool'); add('강아지', '구달에게 내려놓으라고 할 때', ['DOG', 'gdPutDown'], 'pool');
    add('강아지', '구달이 안고 있을 때 혼잣말', ['DOG', 'gdHolding'], 'list'); add('강아지', '구달이 강아지한테 하는 말', ['DOG', 'gdMutter'], 'list'); add('강아지', '짖는 소리', ['DOG', 'bark'], 'list');
    add('기타', '아침 인사', ['MORNING'], 'pool'); add('기타', '너무 자주 부를 때', ['SPAM'], 'pool'); add('기타', '파업할 때', ['STRIKE'], 'pool');
    return out;
  }
  const get = (GD, path) => path.reduce((o, k) => (o == null ? o : o[k]), GD);
  const set = (GD, path, v) => { const o = get(GD, path.slice(0, -1)); if (o) o[path[path.length - 1]] = v; };
  function apply(GD, edits) { if (!edits) return 0; let n = 0; for (const it of items(GD)) if (it.key in edits) { set(GD, it.path, JSON.parse(JSON.stringify(edits[it.key]))); n++; } return n; }

  const API = { items, get, set, apply, T, SEP, lineToText, textToLine };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  if (root.PX) { root.PX.ScriptMap = API; if (root.PX.GD) apply(root.PX.GD, root.PX.SCRIPT_EDITS); }
})(typeof window !== 'undefined' ? window : globalThis);
