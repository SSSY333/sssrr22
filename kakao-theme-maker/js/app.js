/* 화면 · 이벤트 */
(function (G) {
  'use strict';
  const KTM = G.KTM;
  const S = KTM.spec, M = KTM.model;

  const App = { st: null, platform: 'ios', screen: 'friends', tab: 'info', key: null, saveTimer: 0, pvTimer: 0, pvBusy: false, pvAgain: false, colorFilter: 'all', colorSearch: '' };
  G.KTMApp = App;

  /* ---------- DOM 도우미 ---------- */
  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    if (attrs) for (const k in attrs) {
      const v = attrs[k];
      if (v === null || v === undefined || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else if (k === 'html') el.innerHTML = v;
      else if (v === true) el.setAttribute(k, '');
      else el.setAttribute(k, v);
    }
    for (const c of kids.flat(5)) if (c !== null && c !== undefined && c !== false) el.append(c instanceof Node ? c : document.createTextNode(String(c)));
    return el;
  }
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  function toast(msg, kind) {
    const t = h('div', { class: 'toast ' + (kind || '') }, msg);
    $('#toasts').append(t);
    setTimeout(() => t.classList.add('out'), kind === 'err' ? 6000 : 2600);
    setTimeout(() => t.remove(), kind === 'err' ? 6600 : 3200);
  }
  const fmtHex = (v) => { v = String(v || '').trim(); if (!v.startsWith('#')) v = '#' + v; return /^#[0-9a-fA-F]{6}$/.test(v) ? v.toUpperCase() : /^#[0-9a-fA-F]{3}$/.test(v) ? ('#' + v.slice(1).split('').map((c) => c + c).join('')).toUpperCase() : null; };

  /* ---------- 상태 갱신 ---------- */
  function update(fn, opt) {
    fn(App.st);
    opt = opt || {};
    scheduleSave();
    schedulePreview();
    if (opt.panel) renderPanel();
    if (opt.thumbs !== false) scheduleThumbs();
  }
  function scheduleSave() {
    clearTimeout(App.saveTimer);
    $('#saveState').textContent = '저장 중…';
    App.saveTimer = setTimeout(async () => {
      const ok = await KTM.store.set('project', App.st);
      $('#saveState').textContent = ok ? '자동 저장됨' : '이 브라우저에서는 자동 저장이 안 됩니다 — 프로젝트 저장을 눌러 주세요';
    }, 500);
  }
  function schedulePreview() {
    clearTimeout(App.pvTimer);
    App.pvTimer = setTimeout(runPreview, 90);
  }
  async function runPreview() {
    if (App.pvBusy) { App.pvAgain = true; return; }
    App.pvBusy = true;
    try {
      const root = $('#phone');
      const scroll = root.querySelector('.pv-list, .pv-msgs');
      const top = scroll ? scroll.scrollTop : 0;
      await KTM.preview.render(root, App.st, App.platform, App.screen);
      const s2 = root.querySelector('.pv-list, .pv-msgs'); if (s2) s2.scrollTop = top;
    } catch (e) { console.error(e); $('#phone').innerHTML = '<div class="pv-err">미리보기 오류: ' + e.message + '</div>'; }
    App.pvBusy = false;
    if (App.pvAgain) { App.pvAgain = false; schedulePreview(); }
  }
  let thumbTimer = 0;
  function scheduleThumbs() { clearTimeout(thumbTimer); thumbTimer = setTimeout(refreshThumbs, 250); }
  async function refreshThumbs() {
    for (const img of $$('img[data-thumb]')) {
      try { const e = await KTM.preview.imageUrl(App.st, img.dataset.thumb); if (img.src !== e.url) img.src = e.url; } catch (err) { console.warn(err); }
    }
    for (const el of $$('[data-bubble-editor]')) drawBubbleEditor(el);
    for (const el of $$('[data-swatch]')) { const c = M.color(App.st, el.dataset.swatch); el.style.setProperty('--c', M.cssColor(c)); }
  }

  /* ---------- 공용 입력 ---------- */
  function field(label, input, help) {
    return h('label', { class: 'field' }, h('span', { class: 'field-l' }, label), input, help ? h('small', { class: 'help' }, help) : null);
  }
  function text(val, on, attrs) {
    return h('input', Object.assign({ type: 'text', value: val == null ? '' : val, oninput: (e) => on(e.target.value) }, attrs || {}));
  }
  function num(val, on, attrs) {
    const el = h('input', Object.assign({ type: 'number', value: val, step: 1, oninput: (e) => { const v = parseFloat(e.target.value); if (!isNaN(v)) on(v); } }, attrs || {}));
    return el;
  }
  function range(val, min, max, step, on, fmt) {
    const out = h('output', null, fmt ? fmt(val) : val);
    const el = h('input', { type: 'range', min, max, step, value: val, oninput: (e) => { const v = parseFloat(e.target.value); out.textContent = fmt ? fmt(v) : v; on(v); } });
    return h('span', { class: 'range' }, el, out);
  }
  function check(val, label, on) {
    return h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: !!val, onchange: (e) => on(e.target.checked) }), label);
  }
  function colorPicker(hex, on) {
    const pick = h('input', { type: 'color', value: (hex || '#000000').toLowerCase() });
    const txt = h('input', { type: 'text', class: 'hex', value: hex || '', maxlength: 7, spellcheck: 'false' });
    pick.addEventListener('input', () => { txt.value = pick.value.toUpperCase(); on(pick.value.toUpperCase()); });
    txt.addEventListener('change', () => { const v = fmtHex(txt.value); if (v) { pick.value = v.toLowerCase(); txt.value = v; on(v); } else { txt.value = pick.value.toUpperCase(); toast('색상 코드는 #RRGGBB 형식으로 입력하세요', 'err'); } });
    return h('span', { class: 'cpick' }, pick, txt);
  }
  /* 팔레트 연결 / 직접 지정 색 (ref = {link|hex, alpha}) */
  function refEditor(ref, on, opts) {
    opts = opts || {};
    const wrap = h('span', { class: 'ref' });
    const draw = () => {
      wrap.innerHTML = '';
      const sel = h('select', { title: '팔레트에 연결하면 팔레트 색을 바꿀 때 함께 바뀝니다' },
        S.PALETTE.map((p) => h('option', { value: p.k, selected: ref.link === p.k }, '🔗 ' + p.label)),
        h('option', { value: '', selected: !ref.link }, '직접 지정'));
      sel.addEventListener('change', () => {
        if (sel.value) { ref.link = sel.value; delete ref.hex; } else { ref.hex = App.st.palette[ref.link] || '#000000'; delete ref.link; }
        on(ref); draw();
      });
      const cur = ref.link ? App.st.palette[ref.link] : ref.hex;
      const cp = colorPicker(cur, (v) => { ref.hex = v; delete ref.link; on(ref); sel.value = ''; });
      wrap.append(sel, cp);
      if (opts.alpha !== false) wrap.append(range(Math.round((ref.alpha === undefined ? 1 : ref.alpha) * 100), 0, 100, 1, (v) => { ref.alpha = v / 100; on(ref); }, (v) => v + '%'));
    };
    draw();
    return wrap;
  }

  /* ---------- 패널 ---------- */
  const TABS = [
    ['info', '기본 정보'], ['palette', '팔레트'], ['colors', '세부 색상'], ['images', '이미지'], ['face', '얼굴 아이콘'], ['bubbles', '말풍선'], ['export', '만들기'],
  ];
  function renderNav() {
    const nav = $('#nav'); nav.innerHTML = '';
    for (const [k, l] of TABS) nav.append(h('button', { class: 'nav-b' + (App.tab === k ? ' on' : ''), onclick: () => { App.tab = k; renderNav(); renderPanel(); $('#panel').scrollTop = 0; } }, l));
  }
  function renderPanel() {
    const p = $('#panel'); const top = p.scrollTop;
    p.innerHTML = '';
    widenForFace(App.tab === 'face');
    const f = { info: panelInfo, palette: panelPalette, colors: panelColors, images: panelImages, face: panelFace, bubbles: panelBubbles, export: panelExport }[App.tab];
    p.append(f());
    p.scrollTop = top;
    scheduleThumbs();
  }
  const card = (title, ...kids) => h('section', { class: 'card' }, title ? h('h3', null, title) : null, ...kids);

  /* 기본 정보 */
  function linkPkg(st) {
    if (!st.meta.pkgLinked) return;
    let s = st.meta.iosId.replace(/[^A-Za-z0-9_]/g, '_');
    if (!/^[A-Za-z]/.test(s)) s = 't' + s;
    st.meta.pkg = 'com.kakao.talk.theme.' + s;
  }
  function panelInfo() {
    const m = App.st.meta;
    const pkgInput = text(m.pkg, (v) => update((st) => { st.meta.pkg = v.trim(); }), { disabled: m.pkgLinked, spellcheck: 'false' });
    return h('div', null,
      card('테마 정보',
        field('테마 이름', text(m.name, (v) => update((st) => { st.meta.name = v; })), '테마 목록에 보이는 이름 (아이폰·갤럭시 공통)'),
        field('제작자', text(m.author, (v) => update((st) => { st.meta.author = v; })), '비워 두면 테마 이름이 들어갑니다'),
        h('div', { class: 'grid2' },
          field('테마 버전 (아이폰)', text(m.version, (v) => update((st) => { st.meta.version = v; }))),
          field('테마 주소 (아이폰)', text(m.url, (v) => update((st) => { st.meta.url = v; }), { spellcheck: 'false' }))),
      ),
      card('테마 ID',
        h('p', { class: 'desc' }, '같은 ID 로 다시 만들면 업데이트로 인식됩니다. 다른 테마와 겹치지 않게 정하세요.'),
        field('테마 ID (아이폰)', text(m.iosId, (v) => update((st) => { st.meta.iosId = v.trim(); linkPkg(st); pkgInput.value = st.meta.pkg; }), { spellcheck: 'false' }), '영문·숫자·. _ - 만 사용'),
        field('패키지 이름 (갤럭시)', pkgInput, 'com.kakao.talk.theme. 으로 시작'),
        check(m.pkgLinked, '아이폰 ID 에 맞춰 자동으로 정하기', (v) => update((st) => { st.meta.pkgLinked = v; linkPkg(st); pkgInput.disabled = v; pkgInput.value = st.meta.pkg; })),
      ),
      card('갤럭시 앱 정보',
        h('div', { class: 'grid2' },
          field('버전 코드', num(m.versionCode, (v) => update((st) => { st.meta.versionCode = Math.round(v); }), { min: 1 }), '업데이트할 때마다 1씩 올리세요'),
          field('버전 이름', text(m.versionName, (v) => update((st) => { st.meta.versionName = v; })))),
        field('앱 이름 (홈 화면 아이콘 아래)', text(m.appName, (v) => update((st) => { st.meta.appName = v; }), { placeholder: m.name }), '비워 두면 테마 이름'),
        ...S.STRINGS.map((s) => h('div', { class: 'strs' }, h('div', { class: 'field-l' }, s.label),
          h('div', { class: 'grid3' },
            ...[['def', '기본(영어)'], ['ko', '한국어'], ['ja', '일본어']].map(([loc, ll]) => field(ll, text((m.strings[s.k] || {})[loc], (v) => update((st) => { st.meta.strings[s.k][loc] = v; })))))))
      ),
    );
  }

  /* 팔레트 */
  const PRESETS = [
    ['딸기우유', { accent: '#FF8FA3', text: '#3A3A3A', subText: '#8A8A8A', bg: '#FFFFFF', chatBg: '#FFF3F5', bubbleText: '#2B2B2B', sendBubble: '#FFC9D3', recvBubble: '#FFFFFF', tabIcon: '#C4C4C4', tabIconSel: '#FF8FA3', button: '#F4F4F4', line: '#3A3A3A' }],
    ['민트', { accent: '#2EC4A6', text: '#27403B', subText: '#7F9893', bg: '#FFFFFF', chatBg: '#E9F8F4', bubbleText: '#1F2D2A', sendBubble: '#BFEFE3', recvBubble: '#FFFFFF', tabIcon: '#B9C9C5', tabIconSel: '#2EC4A6', button: '#EFF6F4', line: '#27403B' }],
    ['라벤더', { accent: '#8E7CF0', text: '#34304A', subText: '#8C88A3', bg: '#FFFFFF', chatBg: '#F1EEFF', bubbleText: '#2A2640', sendBubble: '#D9D1FF', recvBubble: '#FFFFFF', tabIcon: '#C5C1D8', tabIconSel: '#8E7CF0', button: '#F3F1FA', line: '#34304A' }],
    ['레몬', { accent: '#F2B705', text: '#3B3420', subText: '#948B6E', bg: '#FFFDF5', chatBg: '#FFF6D6', bubbleText: '#2F2A17', sendBubble: '#FFE27A', recvBubble: '#FFFFFF', tabIcon: '#CFC6A6', tabIconSel: '#E0A800', button: '#F7F2E1', line: '#3B3420' }],
    ['하늘', { accent: '#4A9FF5', text: '#24364A', subText: '#7F91A3', bg: '#FFFFFF', chatBg: '#EAF4FF', bubbleText: '#1C2B3B', sendBubble: '#BFDFFF', recvBubble: '#FFFFFF', tabIcon: '#B8C6D4', tabIconSel: '#4A9FF5', button: '#EEF3F8', line: '#24364A' }],
    ['다크', { accent: '#FFD84D', text: '#F2F2F2', subText: '#9A9A9A', bg: '#1E1E1E', chatBg: '#141414', bubbleText: '#F2F2F2', sendBubble: '#4A4A4A', recvBubble: '#2C2C2C', tabIcon: '#6E6E6E', tabIconSel: '#FFD84D', button: '#2C2C2C', line: '#FFFFFF' }],
  ];
  function panelPalette() {
    const st = App.st;
    return h('div', null,
      card('추천 팔레트', h('p', { class: 'desc' }, '누르면 팔레트 색이 한 번에 바뀝니다. 팔레트에 연결된 세부 색상·기본 그림도 함께 바뀝니다.'),
        h('div', { class: 'presets' }, PRESETS.map(([n, p]) => h('button', { class: 'preset', onclick: () => update((s) => { Object.assign(s.palette, p); s.gen.bubble.recv.borderColor = p.bg === '#1E1E1E' ? '#3A3A3A' : '#EDEDED'; }, { panel: true }) },
          h('span', { class: 'dots' }, ['accent', 'sendBubble', 'chatBg', 'text'].map((k) => h('i', { style: { background: p[k] } }))), n)))),
      card('팔레트', h('p', { class: 'desc' }, '세부 색상은 처음에 모두 이 팔레트에 연결되어 있습니다. 세부 색상 탭에서 하나씩 따로 바꿀 수도 있어요.'),
        h('div', { class: 'pal' }, S.PALETTE.map((p) => h('div', { class: 'pal-row' },
          colorPicker(st.palette[p.k], (v) => update((s) => { s.palette[p.k] = v; })),
          h('div', null, h('b', null, p.label), h('small', null, p.hint)))))),
      card('되돌리기', h('p', { class: 'desc' }, '세부 색상에서 직접 바꾼 값을 모두 처음(팔레트 연결) 상태로 돌립니다.'),
        h('button', { class: 'btn', onclick: async () => { if (await askConfirm('세부 색상을 모두 기본값으로 되돌릴까요?', '초기화')) update((s) => { for (const c of S.COLORS) s.colors[c.id] = Object.assign({}, c.def); }, { panel: true }); } }, '세부 색상 모두 초기화')),
    );
  }

  /* 세부 색상 */
  const badge = (row) => {
    const i = row.ios.length > 0, a = row.and.length > 0;
    return h('span', { class: 'badges' }, i ? h('em', { class: 'b-ios' }, 'iPhone') : null, a ? h('em', { class: 'b-and' }, 'Galaxy') : null);
  };
  function colorRow(row) {
    const st = App.st; const v = st.colors[row.id];
    const sw = h('i', { class: 'swatch', 'data-swatch': row.id });
    const tech = [...row.ios.map((x) => x[0] + ' › ' + x[1] + (x[2] ? ' / ' + x[2] : '')), ...row.and.map((x) => 'R.color.' + x)].join('\n');
    const el = h('div', { class: 'crow', id: 'c-' + row.id, 'data-sec': row.sec },
      h('div', { class: 'crow-l' }, sw, h('div', null, h('b', null, row.label), badge(row), row.note ? h('small', null, row.note) : null,
        h('details', { class: 'tech' }, h('summary', null, '파일 속 이름'), h('pre', null, tech)))),
      h('div', { class: 'crow-r' },
        refEditor(v, (ref) => update((s) => { s.colors[row.id] = Object.assign({}, ref); }), { alpha: row.alpha }),
        h('button', { class: 'icon-btn', title: '기본값으로', onclick: () => update((s) => { s.colors[row.id] = Object.assign({}, row.def); }, { panel: true }) }, '↺')),
    );
    if (row.alpha && row.ios.length && !row.ios.some((x) => x[2]) && row.and.length) el.querySelector('.crow-l small') || el.querySelector('.crow-l > div').append(h('small', null, '투명도는 갤럭시에만 적용됩니다'));
    return el;
  }
  function panelColors() {
    const wrap = h('div');
    const filt = h('div', { class: 'filters' },
      ...[['all', '전체'], ['both', '공통'], ['ios', 'iPhone 전용'], ['and', 'Galaxy 전용']].map(([k, l]) => h('button', { class: 'chip' + (App.colorFilter === k ? ' on' : ''), onclick: () => { App.colorFilter = k; renderPanel(); } }, l)),
      h('input', { type: 'search', placeholder: '이름으로 찾기', value: App.colorSearch, oninput: (e) => { App.colorSearch = e.target.value; applySearch(); } }));
    wrap.append(card(null, h('p', { class: 'desc' }, '오른쪽 미리보기에서 바꾸고 싶은 곳을 누르면 해당 항목으로 바로 이동합니다. 🔗 는 팔레트 연결, "직접 지정"은 이 항목만 따로 정한 색입니다.'), filt));
    for (const sec in S.SECTIONS) {
      const rows = S.COLORS.filter((c) => c.sec === sec).filter((c) => {
        const i = c.ios.length > 0, a = c.and.length > 0;
        return App.colorFilter === 'all' || (App.colorFilter === 'both' && i && a) || (App.colorFilter === 'ios' && i && !a) || (App.colorFilter === 'and' && a && !i);
      });
      if (!rows.length) continue;
      wrap.append(card(S.SECTIONS[sec], ...rows.map(colorRow)));
    }
    const applySearch = () => {
      const q = App.colorSearch.trim().toLowerCase();
      for (const r of $$('.crow', wrap)) r.style.display = !q || r.textContent.toLowerCase().includes(q) ? '' : 'none';
    };
    setTimeout(applySearch);
    return wrap;
  }

  /* 이미지 */
  /* 사진 읽기: 형식이 비어 있거나 낯선 파일도 일단 열어 보고, 안 되면 이유를 알려 줌 */
  async function readFileAsDataUrl(file, maxSide) {
    const im = await KTM.faceIcon.decodeFile(file, maxSide);
    const w = im.naturalWidth, hh = im.naturalHeight;
    if (!w || !hh) throw new Error('이미지 크기를 읽을 수 없습니다');
    let src = im.src;
    if (!/^data:/.test(src)) { const c = KTM.img.canvas(w, hh); c.getContext('2d').drawImage(im, 0, 0); src = c.toDataURL('image/png'); }
    return { src, w, h: hh, scaled: false };
  }
  /* 파일 고르기: 화면에 '있는'(보이지만 아주 작은) 입력 칸을 눌러 열어야 일부 휴대폰에서도 열림 */
  function pickFile(accept, cb) {
    const inp = h('input', { type: 'file', accept, style: { position: 'fixed', left: '0', top: '0', width: '1px', height: '1px', opacity: '0.01' } });
    inp.addEventListener('change', () => { const f = inp.files && inp.files[0]; if (f) cb(f); else toast('선택된 파일이 없어요'); inp.remove(); });
    document.body.append(inp);
    inp.click();
    setTimeout(() => { if (document.body.contains(inp) && !inp.files.length) inp.remove(); }, 120000);
  }
  function assetCard(a) {
    const st = App.st; const im = st.images[a.id];
    const outs = a.outs.map((o) => h('span', { class: 'out ' + o.p }, (o.p === 'ios' ? 'iPhone ' : 'Galaxy ') + (o.native ? '원본 크기' : o.w + '×' + o.h)));
    const uniq = []; const seen = new Set();
    for (const o of outs) if (!seen.has(o.textContent)) { seen.add(o.textContent); uniq.push(o); }
    const body = h('div', { class: 'acard-b' });
    const fb = a.fallback && !im.src && st.images[a.fallback].src;
    body.append(h('div', { class: 'acard-t' }, h('b', null, a.label), h('small', null, a.hint || ''), h('div', { class: 'outs' }, uniq),
      h('small', { class: 'state' }, im.src ? '내 이미지 사용 중' : fb ? '"' + M.asset(a.fallback).label + '" 이미지를 같이 씀' : '기본 그림 (자동 생성)')));
    const btns = h('div', { class: 'acard-btns' },
      h('button', { class: 'btn sm', onclick: () => pickFile('image/*', async (file) => {
        try {
          const r = await readFileAsDataUrl(file, a.kind === 'photo' ? 4096 : 2048);
          update((s) => { s.images[a.id] = Object.assign(M.blankImage(), { src: r.src, fit: a.kind === 'photo' ? 'cover' : 'contain' }); }, { panel: true });
          const big = a.outs.reduce((m, o) => Math.max(m, o.w, o.h), 0);
          if (Math.max(r.w, r.h) < big * 0.5) toast('이미지가 작아서 흐리게 보일 수 있어요 (권장 ' + big + 'px 이상)');
          if (r.scaled) toast('큰 이미지는 4096px 로 줄여 저장했어요');
        } catch (e) { toast(e.message, 'err'); }
      }) }, im.src ? '이미지 바꾸기' : '이미지 올리기'),
      a.kind !== 'bubble' && uploadedLibrary(a.id).length ? h('button', { class: 'btn sm ghost', onclick: () => pickFromLibrary(a) }, '올린 이미지에서 고르기') : null,
      im.src ? h('button', { class: 'btn sm ghost', onclick: () => useAsIcon(im.src) }, '아이콘으로도 쓰기') : null,
      im.src ? h('button', { class: 'btn sm ghost', onclick: () => update((s) => { s.images[a.id] = M.blankImage(); }, { panel: true }) }, '기본 그림으로') : null);
    body.append(btns);
    if (im.src) {
      const set = (k) => (v) => update((s) => { s.images[a.id][k] = v; });
      body.append(h('div', { class: 'fitbox' },
        field('맞추기', h('select', { onchange: (e) => update((s) => { s.images[a.id].fit = e.target.value; }) },
          [['cover', '꽉 채우기 (잘림)'], ['contain', '전체 보이기 (여백)'], ['stretch', '늘려서 채우기']].map(([v, l]) => h('option', { value: v, selected: im.fit === v }, l)))),
        field('확대', range(im.zoom, 20, 400, 1, set('zoom'), (v) => v + '%')),
        field('가로 위치', range(im.ox, -100, 100, 1, set('ox'))),
        field('세로 위치', range(im.oy, -100, 100, 1, set('oy'))),
        field('여백 색', h('span', { class: 'row' }, check(!!im.fill, '채우기', (v) => update((s) => { s.images[a.id].fill = v ? (s.images[a.id].fill || '#FFFFFF') : ''; }, { panel: true })),
          im.fill ? colorPicker(im.fill, set('fill')) : null)),
      ));
    }
    return h('div', { class: 'acard', id: 'i-' + a.id },
      h('div', { class: 'thumb ' + a.kind }, h('img', { 'data-thumb': a.id, alt: '' })), body);
  }
  /* ---------- 올린 이미지 재사용 (아이콘으로 쓰기) ---------- */
  /* 프로젝트에 올린 이미지 목록 (같은 이미지는 한 번만) */
  function uploadedLibrary(exceptId) {
    const seen = new Map();
    for (const a of S.ASSETS) {
      const im = App.st.images[a.id];
      if (!im || !im.src) continue;
      if (!seen.has(im.src)) seen.set(im.src, { src: im.src, used: [] });
      seen.get(im.src).used.push(a.label);
    }
    let list = [...seen.values()];
    if (exceptId) { const own = App.st.images[exceptId] && App.st.images[exceptId].src; list = list.filter((x) => x.src !== own); }
    return list;
  }
  /* 아이콘으로 쓸 수 있는 칸 묶음 */
  function iconTargets() {
    const g = [];
    g.push({ title: '테마', items: [['icon', '테마 아이콘 (테마 목록·앱 아이콘)'], ['profile', '기본 프로필 이미지']] });
    g.push({ title: '탭 아이콘', all: true, items: S.TABS.flatMap((t) => [['tab_' + t.k, t.label + ' 탭'], ['tab_' + t.k + '_sel', t.label + ' 탭 (선택)']]) });
    g.push({ title: '잠금화면', items: [1, 2, 3, 4].flatMap((n) => [['pass_' + n, n + '번째 칸 (빈 칸)'], ['pass_' + n + '_sel', n + '번째 칸 (입력됨)']]).concat([['keypad_pressed', '키패드 누름 이미지 (iOS)']]) });
    g.push({ title: '기타', items: [['addfriend', '친구 추가 버튼 (갤럭시)'], ['addfriend_sel', '친구 추가 버튼 - 누를 때 (갤럭시)']] });
    return g;
  }
  function sheet(title, body, actions) {
    const wrap = h('div', { class: 'modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': title });
    const close = () => wrap.remove();
    wrap.append(h('div', { class: 'modal-box wide' }, h('h3', null, title), h('div', { class: 'sheet-body' }, body),
      h('div', { class: 'modal-btns' }, h('button', { class: 'btn', onclick: close }, '닫기'), ...(actions ? actions(close) : []))));
    wrap.addEventListener('click', (e) => { if (e.target === wrap) close(); });
    wrap.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
    document.body.append(wrap);
    const f = wrap.querySelector('button, input'); if (f) f.focus();
    return close;
  }
  const iconFit = (src) => Object.assign(M.blankImage(), { src, fit: 'cover' });
  function useAsIcon(src) {
    const picked = new Set();
    const boxes = [];
    const body = h('div', null,
      h('div', { class: 'sheet-prev' }, h('img', { src, alt: '' }), h('p', { class: 'desc' }, '이 이미지를 넣을 칸을 고르세요. 정사각형으로 꽉 채워 넣고, 넣은 뒤 이미지 탭에서 확대·위치를 조절할 수 있어요.')),
      ...iconTargets().map((grp) => {
        const list = grp.items.map(([id, label]) => {
          const cb = h('input', { type: 'checkbox', onchange: (e) => { if (e.target.checked) picked.add(id); else picked.delete(id); } });
          boxes.push([id, cb]);
          const cur = App.st.images[id] && App.st.images[id].src;
          return h('label', { class: 'check' }, cb, label, cur ? h('small', { class: 'help' }, ' · 지금 내 이미지 사용 중') : null);
        });
        const all = grp.all ? h('div', { class: 'acard-btns' },
          h('button', { class: 'btn sm ghost', onclick: () => { for (const [id, cb] of boxes) if (/^tab_[a-z]+$/.test(id)) { cb.checked = true; picked.add(id); } } }, '일반 탭 모두'),
          h('button', { class: 'btn sm ghost', onclick: () => { for (const [id, cb] of boxes) if (/^tab_[a-z]+_sel$/.test(id)) { cb.checked = true; picked.add(id); } } }, '선택 탭 모두')) : null;
        return h('fieldset', { class: 'tgroup' }, h('legend', null, grp.title), all, h('div', { class: 'tgrid' }, list));
      }));
    sheet('아이콘으로 쓰기', body, (close) => [h('button', { class: 'btn primary', onclick: () => {
      if (!picked.size) { toast('넣을 칸을 하나 이상 고르세요', 'err'); return; }
      const n = picked.size;
      update((s) => { for (const id of picked) s.images[id] = iconFit(src); }, { panel: true });
      close(); toast(n + '개 칸에 넣었어요');
    } }, '넣기')]);
  }
  function pickFromLibrary(a) {
    const lib = uploadedLibrary(a.id);
    const body = h('div', { class: 'libgrid' }, lib.map((it) => h('button', { class: 'libitem', title: it.used.join(', '), onclick: () => {
      update((s) => { s.images[a.id] = a.kind === 'photo' ? Object.assign(M.blankImage(), { src: it.src, fit: 'cover' }) : iconFit(it.src); }, { panel: true });
      closeFn(); toast('"' + a.label + '" 에 넣었어요');
    } }, h('img', { src: it.src, alt: '' }), h('small', null, it.used[0] + (it.used.length > 1 ? ' 외 ' + (it.used.length - 1) : '')))));
    const closeFn = sheet('"' + a.label + '" 에 넣을 이미지', body);
  }

  function panelFace() {
    const wrap = h('div');
    wrap.append(card(null, h('p', { class: 'desc' }, '사진에서 얼굴을 하트·동그라미·고양이 같은 모양으로 오려 아이콘을 만들어요. "테마에 넣기"를 누르면 탭 아이콘·테마 아이콘·프로필 등 넣을 칸을 골라 바로 들어갑니다. 모양 바깥은 투명해요.')));
    const box = h('div');
    wrap.append(box);
    KTM.faceIcon.mount(box, {
      toast: (m) => toast(m),
      save: (bytes, name) => download(bytes, name, name.endsWith('.zip') ? 'application/zip' : 'image/png'),
      useAsIcon: (src) => useAsIcon(src),
    });
    return wrap;
  }

  function panelImages() {
    const g = App.st.gen;
    const wrap = h('div');
    wrap.append(card(null, h('p', { class: 'desc' }, '이미지를 올리지 않은 칸은 팔레트 색으로 기본 그림을 자동으로 만들어 넣습니다. 한 장만 올리면 아이폰·갤럭시에 필요한 크기로 모두 자동 변환됩니다.'),
      h('div', { class: 'acard-btns' }, h('button', { class: 'btn sm primary', onclick: () => { App.tab = 'face'; renderNav(); renderPanel(); $('#panel').scrollTop = 0; } }, '얼굴 아이콘 만들기'), h('button', { class: 'btn sm', onclick: () => pickFile('image/*', async (file) => {
        try { const r = await readFileAsDataUrl(file, 2048); useAsIcon(r.src); } catch (e) { toast(e.message, 'err'); }
      }) }, '이미지 하나로 아이콘 여러 칸 채우기'))));
    for (const sec in S.ASSET_SECTIONS) {
      if (sec === 'bubble') continue;
      const list = S.ASSETS.filter((a) => a.sec === sec);
      const extra = [];
      if (sec === 'basic') extra.push(h('div', { class: 'genbox' }, h('b', null, '아이콘·첫 화면 기본 설정'),
        field('갤럭시 적응형 아이콘 크기', range(g.adaptiveScale, 50, 130, 1, (v) => update((s) => { s.gen.adaptiveScale = v; }), (v) => v + '%'), '갤럭시는 아이콘 가장자리를 동그랗게/둥근 사각형으로 잘라냅니다. 중요한 그림이 잘리면 줄이세요'),
        field('아이콘 여백 색', colorPicker(g.adaptiveFill, (v) => update((s) => { s.gen.adaptiveFill = v; }))),
        check(g.splashIcon, '첫 화면에 아이콘 넣기 (기본 그림일 때)', (v) => update((s) => { s.gen.splashIcon = v; })),
        check(g.splashText, '첫 화면에 테마 이름 넣기 (기본 그림일 때)', (v) => update((s) => { s.gen.splashText = v; }))));
      if (sec === 'tab') extra.push(h('div', { class: 'genbox' }, h('b', null, '기본 탭 아이콘 설정'),
        field('아이콘 크기', range(g.iconSize, 30, 90, 1, (v) => update((s) => { s.gen.iconSize = v; }), (v) => v + '%')),
        field('선 굵기', range(g.iconStroke, 0.8, 3, 0.1, (v) => update((s) => { s.gen.iconStroke = v; }))),
        check(g.iconFill, '선택된 아이콘은 속을 채우기', (v) => update((s) => { s.gen.iconFill = v; })),
        field('탭바 위쪽 선 진하기', range(Math.round(g.tabbarLine * 100), 0, 60, 1, (v) => update((s) => { s.gen.tabbarLine = v / 100; }), (v) => v + '%'), '탭바 배경 이미지가 없을 때'),
        h('small', { class: 'help' }, '색은 팔레트의 "탭 아이콘", "선택된 탭 아이콘"을 씁니다.')));
      if (sec === 'passcode') extra.push(h('div', { class: 'genbox' }, h('b', null, '기본 비밀번호 칸 설정'),
        field('동그라미 크기', range(g.bulletSize, 6, 40, 1, (v) => update((s) => { s.gen.bulletSize = v; }), (v) => v + 'pt')),
        field('빈 칸 테두리 굵기', range(g.bulletRing, 0.5, 6, 0.1, (v) => update((s) => { s.gen.bulletRing = v; }), (v) => v + 'pt')),
        field('빈 칸 색', refEditor(g.bulletEmpty, (r) => update((s) => { s.gen.bulletEmpty = Object.assign({}, r); }))),
        field('입력된 칸 색', refEditor(g.bulletFill, (r) => update((s) => { s.gen.bulletFill = Object.assign({}, r); }))),
        field('키패드 누름 이미지 색 (iOS)', refEditor(g.keypadPressed, (r) => update((s) => { s.gen.keypadPressed = Object.assign({}, r); })))));
      wrap.append(card(S.ASSET_SECTIONS[sec], ...extra, ...list.map(assetCard)));
    }
    return wrap;
  }

  /* 말풍선 */
  function bubbleSample(k) {
    const box = h('div', { class: 'bsample', 'data-bsample': k });
    return box;
  }
  async function drawBubbleEditor(el) {
    const k = el.dataset.bubbleEditor;
    let info;
    try { info = await M.bubbleInfo(App.st, k); } catch (e) { el.innerHTML = '<p class="err">' + e.message + '</p>'; return; }
    const cv = el.querySelector('canvas');
    const scale = Math.min(2, 240 / Math.max(info.W, info.H));
    cv.width = Math.round(info.W * scale); cv.height = Math.round(info.H * scale);
    const ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, cv.width, cv.height);
    // 체크무늬
    const cs = 8;
    for (let y = 0; y < cv.height; y += cs) for (let x = 0; x < cv.width; x += cs) { ctx.fillStyle = ((x + y) / cs) % 2 ? '#e9e9ee' : '#f7f7fa'; ctx.fillRect(x, y, cs, cs); }
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(info.canvas, 0, 0, cv.width, cv.height);
    const p = (v) => v * 3 * scale;
    const I = info.insets;
    ctx.fillStyle = 'rgba(255,45,120,.35)';
    ctx.fillRect(p(info.capX), 0, Math.max(2, 3 * scale), cv.height);
    ctx.fillRect(0, p(info.capY), cv.width, Math.max(2, 3 * scale));
    ctx.setLineDash([4, 3]); ctx.strokeStyle = '#2563eb'; ctx.lineWidth = 1.5;
    ctx.strokeRect(p(I.l) + 0.5, p(I.t) + 0.5, cv.width - p(I.l) - p(I.r) - 1, cv.height - p(I.t) - p(I.b) - 1);
    ctx.setLineDash([]);
    el.querySelector('.binfo').textContent = `${info.W}×${info.H}px (${(info.W / 3).toFixed(1)}×${(info.H / 3).toFixed(1)}pt) · 늘어나는 점 ${info.capX}, ${info.capY}pt · 글자 여백 위${I.t} 왼${I.l} 아래${I.b} 오른${I.r}pt`;
    cv.dataset.scale = scale;
    const cardEl = el.closest('.bcard');
    if (cardEl && !App.st.bubbles[k].manual && !App.st.images['bubble_' + k].src) {
      const vals = { capX: info.capX, capY: info.capY, t: I.t, l: I.l, b: I.b, r: I.r };
      for (const inp of cardEl.querySelectorAll('input[data-bv]')) inp.value = vals[inp.dataset.bv];
    }
    // 샘플
    const sample = el.closest('.bcard') && el.closest('.bcard').querySelector('[data-bsample]');
    if (sample) {
      const e = await KTM.preview.imageUrl(App.st, 'bubble_' + k);
      const W = info.W / 3, H = info.H / 3, cx = Math.round(info.capX), cy = Math.round(info.capY);
      const sl = [cy * 3, info.W - (cx * 3 + 3), info.H - (cy * 3 + 3), cx * 3].map((v) => Math.max(0, v));
      const bw = [cy, W - cx - 1, H - cy - 1, cx].map((v) => Math.max(0, v));
      const side = k.startsWith('send') ? 'me_text' : 'you_text';
      const one = (t) => `<div class="pv-bub" style="min-width:${W}px;min-height:${H}px;padding:${I.t}px ${I.r}px ${I.b}px ${I.l}px;color:${M.cssColor(M.color(App.st, side))}"><i style="border-width:${bw.join('px ')}px;border-image:url(${e.url}) ${sl.join(' ')} fill stretch"></i><span>${t}</span></div>`;
      sample.innerHTML = `<div class="bs-bg ${k.startsWith('send') ? 'r' : ''}" style="background:${M.cssColor(M.color(App.st, 'chat_bg'))}">${one('ㅇㅋ')}${one('안녕하세요!')}${one('말풍선이 글자 길이에 맞게 늘어나는지 여기서 확인하세요. 두 줄 이상이 되어도 모양이 자연스러워야 해요.')}</div>`;
    }
  }
  function bubbleCard(b) {
    const st = App.st; const bs = st.bubbles[b.k]; const im = st.images['bubble_' + b.k];
    const selIm = st.images['bubble_' + b.k + '_sel'];
    const ed = h('div', { class: 'bedit', 'data-bubble-editor': b.k }, h('canvas', { title: '누르면 그 위치가 늘어나는 점이 됩니다' }), h('small', { class: 'binfo' }));
    ed.querySelector('canvas').addEventListener('click', async (ev) => {
      const cv = ev.currentTarget; const sc = parseFloat(cv.dataset.scale || 1);
      const r = cv.getBoundingClientRect();
      const x = Math.floor(((ev.clientX - r.left) * (cv.width / r.width)) / sc / 3), y = Math.floor(((ev.clientY - r.top) * (cv.height / r.height)) / sc / 3);
      const info = await M.bubbleInfo(App.st, b.k);
      update((s) => {
        const t = s.bubbles[b.k];
        if (!t.manual) { t.manual = true; t.ins = Object.assign({}, info.insets); }
        t.capX = Math.max(1, Math.min(Math.floor((info.W - 4) / 3), x)); t.capY = Math.max(1, Math.min(Math.floor((info.H - 4) / 3), y));
      }, { panel: true });
    });
    const manual = bs.manual || !!im.src;
    const inputs = h('div', { class: 'bins' + (manual ? '' : ' dim') },
      h('div', { class: 'grid2' },
        field('늘어나는 점 가로 (pt)', num(bs.capX, (v) => update((s) => { s.bubbles[b.k].capX = Math.round(v); s.bubbles[b.k].manual = true; }), { min: 1, disabled: !manual, 'data-bv': 'capX' })),
        field('늘어나는 점 세로 (pt)', num(bs.capY, (v) => update((s) => { s.bubbles[b.k].capY = Math.round(v); s.bubbles[b.k].manual = true; }), { min: 1, disabled: !manual, 'data-bv': 'capY' }))),
      h('div', { class: 'grid4' }, ...[['t', '글자 여백 위'], ['l', '왼쪽'], ['b', '아래'], ['r', '오른쪽']].map(([kk, l]) =>
        field(l, num(bs.ins[kk], (v) => update((s) => { s.bubbles[b.k].ins[kk] = Math.max(0, Math.round(v)); s.bubbles[b.k].manual = true; }), { min: 0, disabled: !manual, 'data-bv': kk })))));
    const head = h('div', { class: 'bhead' },
      h('b', null, b.label),
      h('div', { class: 'acard-btns' },
        h('button', { class: 'btn sm', onclick: () => pickFile('image/png,image/webp', async (file) => {
          try {
            const r = await readFileAsDataUrl(file, 1500);
            update((s) => {
              s.images['bubble_' + b.k] = Object.assign(M.blankImage(), { src: r.src });
              const wpt = r.w / 3, hpt = r.h / 3;
              s.bubbles[b.k] = { manual: true, scale: 100, capX: Math.max(1, Math.floor(wpt / 2)), capY: Math.max(1, Math.floor(hpt / 2)),
                ins: { t: Math.round(hpt * 0.25), l: Math.round(wpt * 0.25), b: Math.round(hpt * 0.25), r: Math.round(wpt * 0.25) } };
            }, { panel: true });
            toast('이미지를 넣었어요. 늘어나는 점(분홍 선)과 글자 여백(파란 점선)을 맞춰 주세요');
          } catch (e) { toast(e.message, 'err'); }
        }) }, im.src ? '이미지 바꾸기' : '내 이미지 올리기'),
        im.src ? h('button', { class: 'btn sm ghost', onclick: () => update((s) => { s.images['bubble_' + b.k] = M.blankImage(); s.bubbles[b.k].manual = false; }, { panel: true }) }, '기본 그림으로') : null));
    const opts = h('div', { class: 'bopts' },
      im.src ? field('이미지 크기', range(bs.scale || 100, 25, 300, 1, (v) => update((s) => { s.bubbles[b.k].scale = v; }), (v) => v + '%'), '말풍선 그림은 @3x(갤럭시 xxhdpi) 기준입니다. 너무 크게 보이면 줄이세요') : null,
      !im.src ? check(bs.manual, '늘어나는 점·글자 여백 직접 정하기 (끄면 기본 그림에 맞춰 자동)', async (v) => {
        const info = await M.bubbleInfo(App.st, b.k);
        update((s) => {
          const t = s.bubbles[b.k]; t.manual = v;
          if (v) { t.capX = info.capX; t.capY = info.capY; t.ins = Object.assign({}, info.insets); }
        }, { panel: true });
      }) : null,
      inputs,
      h('div', { class: 'selrow' }, h('span', null, '길게 눌렀을 때 그림 (iOS): '),
        selIm.src ? h('span', null, '내 이미지 ', h('button', { class: 'btn sm ghost', onclick: () => update((s) => { s.images['bubble_' + b.k + '_sel'] = M.blankImage(); }, { panel: true }) }, '지우기'))
          : h('button', { class: 'btn sm ghost', onclick: () => pickFile('image/png,image/webp', async (file) => {
            try { const r = await readFileAsDataUrl(file, 1500); update((s) => { s.images['bubble_' + b.k + '_sel'] = Object.assign(M.blankImage(), { src: r.src }); }, { panel: true }); toast('일반 말풍선과 같은 크기로 맞춰 넣습니다'); } catch (e) { toast(e.message, 'err'); }
          }) }, '따로 올리기')),
    );
    return h('div', { class: 'bcard', id: 'b-' + b.k }, head, h('div', { class: 'bbody' }, ed, opts), bubbleSample(b.k));
  }
  function bubbleGenBox(side) {
    const g = App.st.gen.bubble[side];
    const set = (k) => (v) => update((s) => { s.gen.bubble[side][k] = v; });
    return h('div', { class: 'genbox' }, h('b', null, (side === 'send' ? '보낸' : '받은') + ' 말풍선 기본 그림'),
      field('말풍선 색', refEditor(g.fill, (r) => update((s) => { s.gen.bubble[side].fill = Object.assign({}, r); }))),
      h('div', { class: 'grid3' },
        field('기본 너비', num(g.w, set('w'), { min: 12, max: 200 })), field('기본 높이', num(g.h, set('h'), { min: 12, max: 200 })), field('모서리 둥글기', num(g.r, set('r'), { min: 0, max: 100 }))),
      h('div', { class: 'grid3' },
        field('꼬리 크기', num(g.tail, set('tail'), { min: 0, max: 30 })), field('꼬리 높이 위치', num(g.tailY, set('tailY'), { min: 2, max: 100 })), field('테두리 굵기', num(g.border, set('border'), { min: 0, max: 6, step: 0.5 }))),
      field('테두리 색', colorPicker(g.borderColor, set('borderColor'))),
      h('div', { class: 'grid4' }, ...[['pt', '글자 여백 위'], ['pl', '왼쪽'], ['pb', '아래'], ['pr', '오른쪽']].map(([kk, l]) => field(l, num(g[kk], set(kk), { min: 0, max: 80 })))),
      h('small', { class: 'help' }, '단위는 pt (아이폰 기준 1pt = 이미지 3px). 꼬리 쪽 여백은 꼬리 크기만큼 자동으로 더해집니다.'));
  }
  function panelBubbles() {
    const g = App.st.gen;
    return h('div', null,
      card(null, h('p', { class: 'desc' }, '말풍선은 분홍 선(늘어나는 점)을 기준으로 글자 길이에 맞게 늘어나고, 파란 점선(글자 여백) 안에 글자가 들어갑니다. 그림을 누르면 그 위치가 늘어나는 점이 됩니다. 같은 값이 아이폰 CSS 와 갤럭시 9-patch 에 똑같이 들어갑니다.'),
        field('길게 눌렀을 때 (iOS, 따로 올리지 않은 경우)', h('select', { onchange: (e) => update((s) => { s.gen.bubbleSel = e.target.value; }) },
          h('option', { value: 'darken', selected: g.bubbleSel === 'darken' }, '조금 어둡게'), h('option', { value: 'same', selected: g.bubbleSel === 'same' }, '일반과 같게'))),
        g.bubbleSel === 'darken' ? field('어둡게 정도', range(Math.round(g.bubbleSelAmount * 100), 2, 40, 1, (v) => update((s) => { s.gen.bubbleSelAmount = v / 100; }), (v) => v + '%')) : null),
      card('보낸 말풍선', bubbleGenBox('send'), ...S.BUBBLES.filter((b) => b.side === 'send').map(bubbleCard)),
      card('받은 말풍선', bubbleGenBox('recv'), ...S.BUBBLES.filter((b) => b.side === 'recv').map(bubbleCard)),
    );
  }

  /* 만들기 */
  async function keyFingerprint(k) {
    const d = await KTM.bytes.sha256(k.cert);
    return [...d.slice(0, 8)].map((b) => b.toString(16).padStart(2, '0')).join(':').toUpperCase();
  }
  async function loadKey() {
    const k = await KTM.store.get('signkey');
    if (k && k.pkcs8 && k.cert) App.key = { pkcs8: new Uint8Array(k.pkcs8), cert: new Uint8Array(k.cert), created: k.created };
    return App.key;
  }
  async function saveKey(k) {
    App.key = k;
    await KTM.store.set('signkey', { pkcs8: Array.from(k.pkcs8), cert: Array.from(k.cert), created: k.created || Date.now() });
  }
  /* claude.ai 아티팩트 안에서는 일반 다운로드가 막혀 있어 downloads 기능을 씀 */
  const IN_ARTIFACT = !!(window.claude && typeof window.claude.use === 'function');
  let dlApi;
  function downloadsApi() {
    if (!IN_ARTIFACT) return Promise.resolve(null);
    if (!dlApi) dlApi = window.claude.use('downloads').catch(() => null);
    return dlApi;
  }
  async function download(bytes, name, mime) {
    const api = await downloadsApi();
    if (api) {
      try { await api.save({ filename: name, data: new Blob([bytes]) }); toast('"' + name + '" 저장했어요'); return true; }
      catch (e) {
        if (e && e.code === 'declined') { toast('저장을 취소했어요'); return false; }
        if (e && e.code === 'rate_limited') { toast('저장 창이 이미 열려 있어요. 잠시 후 다시 눌러 주세요', 'err'); return false; }
        toast('이 화면에서는 저장할 수 없어요 (' + ((e && e.code) || '오류') + ')', 'err'); return false;
      }
    }
    if (IN_ARTIFACT) { toast('이 화면에서는 파일 저장을 쓸 수 없어요', 'err'); return false; }
    const url = URL.createObjectURL(new Blob([bytes], { type: mime || 'application/octet-stream' }));
    const a = h('a', { href: url, download: name }); document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    return true;
  }
  /* 화면 안 확인 창 (confirm() 대신) */
  function askConfirm(msg, okLabel) {
    return new Promise((res) => {
      const close = (v) => { wrap.remove(); res(v); };
      const wrap = h('div', { class: 'modal', role: 'dialog', 'aria-modal': 'true' },
        h('div', { class: 'modal-box' }, h('p', null, msg),
          h('div', { class: 'modal-btns' },
            h('button', { class: 'btn', onclick: () => close(false) }, '취소'),
            h('button', { class: 'btn primary', onclick: () => close(true) }, okLabel || '확인'))));
      wrap.addEventListener('click', (e) => { if (e.target === wrap) close(false); });
      wrap.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(false); });
      document.body.append(wrap);
      wrap.querySelector('.primary').focus();
    });
  }
  App.askConfirm = askConfirm;
  /* 한글 파일 이름은 일부 브라우저에서 'download' 로 바뀌므로 영문 ID 를 씀 */
  const safeName = (s) => String(s || '').replace(/[^A-Za-z0-9._-]+/g, '_').replace(/^[_.]+|_+$/g, '').slice(0, 60) || 'theme';

  function panelExport() {
    const st = App.st;
    const checks = h('div', { class: 'checks' }, h('p', { class: 'desc' }, '검사 중…'));
    M.validate(st).then((r) => {
      checks.innerHTML = '';
      if (!r.errs.length && !r.warns.length) checks.append(h('p', { class: 'ok' }, '✓ 문제 없음 — 바로 만들 수 있어요'));
      for (const e of r.errs) checks.append(h('p', { class: 'err' }, '✕ ' + e));
      for (const w of r.warns) checks.append(h('p', { class: 'warn' }, '! ' + w));
    });
    const keyBox = h('div', { class: 'keybox' });
    const drawKey = async () => {
      keyBox.innerHTML = '';
      const k = App.key || await loadKey();
      keyBox.append(h('p', null, k ? h('span', null, '서명 키: ', h('code', null, await keyFingerprint(k)), ' (이 브라우저에 저장됨)') : '서명 키가 아직 없습니다. 처음 APK 를 만들 때 자동으로 만들어집니다.'),
        h('div', { class: 'acard-btns' },
          k ? h('button', { class: 'btn sm', onclick: () => download(KTM.bytes.utf8(JSON.stringify({ app: 'kakao-theme-maker-key', pkcs8: KTM.bytes.b64encode(k.pkcs8), cert: KTM.bytes.b64encode(k.cert) })), 'theme-signing-key.json', 'application/json') }, '키 백업 (내보내기)') : null,
          h('button', { class: 'btn sm ghost', onclick: () => pickFile('.json,.pem,.txt,.key,.crt', async (f) => {
            try {
              const t = await f.text(); let nk;
              if (t.includes('-----BEGIN')) {
                let pk = KTM.sign.pemDecode(t, 'PRIVATE KEY'); const pk1 = KTM.sign.pemDecode(t, 'RSA PRIVATE KEY');
                if (!pk && pk1) pk = KTM.sign.pkcs1to8(pk1);
                const cert = KTM.sign.pemDecode(t, 'CERTIFICATE');
                if (!pk || !cert) throw new Error('PEM 파일 하나에 개인키(PRIVATE KEY)와 인증서(CERTIFICATE)가 모두 있어야 합니다');
                nk = { pkcs8: pk, cert };
              } else {
                const j = JSON.parse(t); nk = { pkcs8: KTM.bytes.b64decode(j.pkcs8), cert: KTM.bytes.b64decode(j.cert) };
              }
              await KTM.sign.checkPair(nk); nk.created = Date.now();
              await saveKey(nk); toast('서명 키를 가져왔어요'); drawKey();
            } catch (e) { toast('키를 가져오지 못했습니다: ' + e.message, 'err'); }
          }) }, '키 가져오기'),
          h('button', { class: 'btn sm ghost', onclick: async () => {
            if (k && !(await askConfirm('새 키를 만들면 이전 키로 만든 테마를 휴대폰에서 업데이트할 수 없습니다 (지우고 새로 설치해야 함). 계속할까요?', '새 키 만들기'))) return;
            const nk = await KTM.sign.generateKeyPair(st.meta.author || st.meta.name, null); nk.created = Date.now();
            await saveKey(nk); toast('새 서명 키를 만들었어요. 꼭 백업해 두세요'); drawKey();
          } }, '새 키 만들기')));
    };
    drawKey(); App.redrawKey = drawKey;
    const log = h('div', { class: 'log' });
    const results = h('div', { class: 'results' });
    const go = (platforms) => build(platforms, log, results);
    return h('div', null,
      card('검사', checks),
      card('테마 파일 만들기',
        h('div', { class: 'buildbtns' },
          h('button', { class: 'btn primary big', onclick: () => go({ ios: true, and: true }) }, '아이폰 + 갤럭시 한 번에 만들기'),
          h('button', { class: 'btn', onclick: () => go({ ios: true }) }, '아이폰 .ktheme 만 만들기'),
          h('button', { class: 'btn', onclick: () => go({ and: true }) }, '갤럭시 .apk 만 만들기')),
        log, results),
      card('갤럭시 서명 키', h('p', { class: 'desc' }, '안드로이드 APK 는 서명이 있어야 설치됩니다. 같은 테마를 업데이트하려면 같은 키로 서명해야 하니, 키를 백업해 두세요.'), keyBox),
      card('설치 방법', h('ul', { class: 'guide' },
        h('li', null, h('b', null, '아이폰: '), '.ktheme 파일을 아이폰으로 보낸 뒤 파일을 눌러 카카오톡으로 열면 테마가 설치됩니다.'),
        h('li', null, h('b', null, '갤럭시: '), '.apk 파일을 휴대폰에서 열어 설치 (출처를 알 수 없는 앱 허용 필요) → 설치된 테마 앱을 열고 "테마 적용하기". 또는 카카오톡 › 설정 › 화면 › 테마에서 선택.'),
        h('li', null, h('b', null, '업데이트: '), '같은 테마 ID · 같은 서명 키로 만들고, 갤럭시는 버전 코드를 1 올려 주세요.'))),
    );
  }

  /* 만든 파일 내려받기: 아티팩트 안에서는 .apk/.ktheme 을 바로 저장할 수 없어 zip 하나로 묶음 */
  async function offerOutputs(outputs, base, results, say) {
    const api = await downloadsApi();
    const items = [];
    if (api || IN_ARTIFACT) {
      const z = await KTM.zip.writeZip(outputs.map((o) => ({ name: o.name, data: o.data })), { date: new Date() });
      items.push({ name: base + '.zip', data: z.bytes, icon: '🗜️', note: '압축을 풀면 ' + outputs.map((o) => o.name).join(', ') });
      say('이 화면에서는 .apk/.ktheme 을 바로 저장할 수 없어 zip 하나로 묶었어요. 내려받은 뒤 압축을 풀어 쓰세요.', 'ok');
    } else items.push(...outputs);
    for (const it of items) {
      results.append(h('button', { class: 'dl', onclick: () => download(it.data, it.name, it.mime) },
        h('span', null, it.icon + ' ' + it.name, it.note ? h('small', { class: 'dl-note' }, it.note) : null),
        h('small', null, (it.data.length / 1024 / 1024).toFixed(2) + 'MB · 저장')));
    }
    if (!IN_ARTIFACT) for (const it of items) await download(it.data, it.name, it.mime);
    else say('아래 버튼을 눌러 저장하세요.', 'ok');
  }

  let building = false;
  async function build(platforms, log, results) {
    if (building) return;
    building = true;
    log.innerHTML = ''; results.innerHTML = '';
    const say = (m, cls) => { log.append(h('p', { class: cls || '' }, m)); log.scrollTop = log.scrollHeight; };
    const st = JSON.parse(JSON.stringify(App.st));
    const t0 = performance.now();
    try {
      say('검사하는 중…');
      const v = await M.validate(st);
      if (v.errs.length) { for (const e of v.errs) say('✕ ' + e, 'err'); throw new Error('고칠 항목이 있어 만들지 못했습니다'); }
      say('이미지 만드는 중…');
      const files = await M.exportFiles(st, platforms, (m) => { log.lastChild.textContent = m; });
      const base = safeName(st.meta.iosId);
      const outputs = [];
      if (platforms.ios) {
        say('아이폰 테마 묶는 중…');
        const css = KTM.buildCss(M.cssModel(st, files.bubbles));
        const kt = await KTM.buildKtheme(css, files.ios);
        // 만든 파일을 다시 읽어 검사
        const z = await KTM.zip.readZip(kt);
        if (!z.has('KakaoTalkTheme.css') || z.names.length !== files.ios.size + 1) throw new Error('아이폰 테마 검사 실패');
        outputs.push({ name: base + '.ktheme', data: kt, icon: '📱' });
        say('✓ 아이폰 테마 완성', 'ok');
      }
      if (platforms.and) {
        let key = App.key || await loadKey();
        if (!key) { say('서명 키 만드는 중… (처음 한 번)'); key = await KTM.sign.generateKeyPair(st.meta.author || st.meta.name, null); key.created = Date.now(); await saveKey(key); toast('서명 키를 새로 만들었어요. 아래에서 꼭 백업해 두세요'); if (App.redrawKey) App.redrawKey(); }
        const apk = await KTM.buildApk({
          packageName: st.meta.pkg, versionCode: st.meta.versionCode, versionName: st.meta.versionName,
          strings: M.androidStrings(st), colors: M.androidColors(st), pngs: files.and, key,
        }, (m) => say(m + '…'));
        // 만든 APK 를 다시 읽어 검사
        const z = await KTM.zip.readZip(apk);
        const t = KTM.arsc.parse(await z.get('resources.arsc'));
        if (t.packages[0].name !== st.meta.pkg) throw new Error('APK 검사 실패 (패키지 이름)');
        for (const p of KTM.TEMPLATE.pngs) if (!z.has(p)) throw new Error('APK 검사 실패: ' + p);
        const ax = KTM.axml.parse(await z.get('AndroidManifest.xml'));
        if (KTM.axml.readAttr(ax, 'manifest', 'package') !== st.meta.pkg) throw new Error('APK 검사 실패 (매니페스트)');
        outputs.push({ name: base + '.apk', data: apk, icon: '🤖', mime: 'application/vnd.android.package-archive' });
        say('✓ 갤럭시 테마 완성 (서명 완료)', 'ok');
      }
      say('완료 · ' + ((performance.now() - t0) / 1000).toFixed(1) + '초', 'ok');
      await offerOutputs(outputs, base, results, say);
    } catch (e) {
      console.error(e);
      say('✕ ' + e.message, 'err');
      toast(e.message, 'err');
    }
    building = false;
  }

  /* ---------- 미리보기 → 설정으로 이동 ---------- */
  function focusKey(key) {
    const [t, id] = key.split(':');
    let tab, sel;
    if (t === 'c') { tab = 'colors'; sel = '#c-' + id; if (App.colorFilter !== 'all') App.colorFilter = 'all'; App.colorSearch = ''; }
    else if (t === 'b') { tab = 'bubbles'; sel = '#b-' + id; }
    else if (t === 'i') {
      const a = M.asset(id);
      if (a && a.kind === 'bubble') { tab = 'bubbles'; sel = '#b-' + a.bubble; } else { tab = 'images'; sel = '#i-' + id; }
    }
    if (!tab) return;
    if (App.tab !== tab) { App.tab = tab; renderNav(); renderPanel(); }
    const el = $(sel);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash');
    }
  }

  /* ---------- 시작 ---------- */
  async function init() {
    if (!KTM.TEMPLATE) { document.body.innerHTML = '<p style="padding:24px">template-data.js 를 불러오지 못했습니다. 폴더 구조를 확인하세요.</p>'; return; }
    const saved = await KTM.store.get('project');
    App.st = saved ? M.normalize(saved) : M.defaults();
    renderNav(); renderPanel(); schedulePreview();
    $('#saveState').textContent = saved ? '이전 작업을 불러왔어요' : '새 프로젝트';

    $('#plat').addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      App.platform = b.dataset.p; $$('#plat button').forEach((x) => x.classList.toggle('on', x === b));
      $('#scr-app').style.display = App.platform === 'and' ? '' : 'none';
      if (App.platform === 'ios' && App.screen === 'app') { App.screen = 'friends'; $$('#screens button').forEach((x) => x.classList.toggle('on', x.dataset.s === 'friends')); }
      schedulePreview();
    });
    $('#screens').addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      App.screen = b.dataset.s; $$('#screens button').forEach((x) => x.classList.toggle('on', x === b)); schedulePreview();
    });
    $('#phone').addEventListener('click', (e) => {
      const t = e.target.closest('[data-k]'); if (!t) return;
      e.preventDefault(); focusKey(t.dataset.k);
    });
    $('#phone').addEventListener('mouseover', (e) => {
      const t = e.target.closest('[data-k]');
      $$('.pv-hover').forEach((x) => x.classList.remove('pv-hover'));
      if (t) { t.classList.add('pv-hover'); $('#hoverTip').textContent = describeKey(t.dataset.k); } else $('#hoverTip').textContent = '바꾸고 싶은 곳을 눌러 보세요';
    });
    $('#btnNew').addEventListener('click', async () => { if (await askConfirm('지금 작업을 지우고 새로 시작할까요? (먼저 "프로젝트 저장"으로 백업할 수 있어요)', '새로 시작')) { App.st = M.defaults(); KTM.preview.clear(); renderPanel(); schedulePreview(); scheduleSave(); toast('새 프로젝트를 시작했어요'); } });
    $('#btnOpen').addEventListener('click', () => pickFile('.json,.ktheme,.apk,application/json', async (f) => {
      try {
        toast('불러오는 중…');
        const st = await KTM.importer.importFile(f);
        App.st = M.normalize(st); KTM.preview.clear(); renderPanel(); schedulePreview(); scheduleSave();
        toast('"' + f.name + '" 을(를) 불러왔어요');
      } catch (e) { console.error(e); toast('불러오지 못했습니다: ' + e.message, 'err'); }
    }));
    $('#btnSave').addEventListener('click', async () => {
      await download(KTM.bytes.utf8(JSON.stringify({ app: 'kakao-theme-maker', version: 1, saved: new Date().toISOString(), state: App.st })), safeName(App.st.meta.iosId) + '.ktmproj.json', 'application/json');
    });
    $('#btnBuild').addEventListener('click', () => { App.tab = 'export'; renderNav(); renderPanel(); setTimeout(() => { const b = $('.buildbtns .primary'); if (b) b.click(); }, 50); });
    const fit = () => {
      const st = $('.stage'); const w = $('#phone');
      if (!st || !w) return;
      if (window.innerWidth <= 980) { w.style.zoom = ''; return; }
      const avail = st.clientHeight - 110, availW = st.clientWidth - 32;
      const z = Math.max(0.55, Math.min(1, avail / 804, availW / 375));
      w.style.zoom = z;
    };
    window.addEventListener('resize', fit); fit();
    App.fit = fit;
    setupSplit();
    window.addEventListener('beforeunload', () => { KTM.store.set('project', App.st); });
  }
  /* ---------- 작업 칸 너비 ---------- */
  const DEFAULT_W = 560, MIN_W = 360;
  const lsGet = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* 저장 못 해도 괜찮음 */ } };
  function maxW() { return Math.max(MIN_W, window.innerWidth - 400); }
  function setSideW(w, save) {
    w = Math.round(Math.max(MIN_W, Math.min(maxW(), w)));
    App.sideW = w;
    $('.layout').style.setProperty('--side-w', w + 'px');
    $('#split').setAttribute('aria-valuenow', w);
    if (save) lsSet('ktm-side-w', String(w));
    if (App.fit) App.fit();
  }
  function setPreview(show) {
    $('.layout').classList.toggle('nopv', !show);
    $('#btnPvShow').hidden = show;
    lsSet('ktm-pv', show ? '1' : '0');
    if (show && App.fit) setTimeout(App.fit, 0);
  }
  function setupSplit() {
    const sp = $('#split');
    setSideW(parseInt(lsGet('ktm-side-w'), 10) || DEFAULT_W, false);
    if (lsGet('ktm-pv') === '0') setPreview(false);
    let startX = 0, startW = 0;
    sp.addEventListener('pointerdown', (e) => {
      startX = e.clientX; startW = App.sideW; sp.setPointerCapture(e.pointerId);
      sp.classList.add('drag'); document.body.classList.add('resizing'); App.userSized = true;
    });
    sp.addEventListener('pointermove', (e) => { if (sp.classList.contains('drag')) setSideW(startW + (e.clientX - startX), false); });
    const end = () => { if (!sp.classList.contains('drag')) return; sp.classList.remove('drag'); document.body.classList.remove('resizing'); lsSet('ktm-side-w', String(App.sideW)); };
    sp.addEventListener('pointerup', end); sp.addEventListener('pointercancel', end);
    sp.addEventListener('dblclick', () => { App.userSized = true; setSideW(DEFAULT_W, true); });
    sp.addEventListener('keydown', (e) => {
      const d = e.key === 'ArrowLeft' ? -40 : e.key === 'ArrowRight' ? 40 : 0;
      if (d) { e.preventDefault(); App.userSized = true; setSideW(App.sideW + d, true); }
    });
    $('#btnPvHide').addEventListener('click', () => setPreview(false));
    $('#btnPvShow').addEventListener('click', () => setPreview(true));
    window.addEventListener('resize', () => setSideW(App.sideW, false));
  }
  /* 얼굴 아이콘 탭에서는 아이콘과 설정을 나란히 볼 수 있게 잠시 넓힘 (떠나면 원래대로) */
  function widenForFace(on) {
    if (window.innerWidth <= 980 || !App.sideW) return;
    if (on) {
      const want = Math.min(maxW(), 800);
      if (App.sideW < want) { App.faceRestore = App.sideW; App.userSized = false; setSideW(want, false); }
    } else if (App.faceRestore) {
      if (!App.userSized) setSideW(App.faceRestore, false);
      App.faceRestore = 0;
    }
  }

  function describeKey(key) {
    const [t, id] = key.split(':');
    if (t === 'c') { const r = S.COLORS.find((c) => c.id === id); return r ? '색상 · ' + r.label : ''; }
    if (t === 'b') { const b = S.BUBBLES.find((x) => x.k === id); return b ? '말풍선 · ' + b.label : ''; }
    const a = M.asset(id); return a ? '이미지 · ' + a.label : '';
  }

  App.init = init; App.focusKey = focusKey; App.update = update;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})(window);
