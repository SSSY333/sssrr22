/* 실시간 미리보기 — 요소를 누르면 해당 설정으로 이동 */
(function (G) {
  'use strict';
  const KTM = G.KTM = G.KTM || {};
  const S = KTM.spec, M = KTM.model;

  /* ---------- 미리보기용 이미지 캐시 ---------- */
  const cache = new Map(); // assetId → { sig, url, info }
  const srcSig = (s) => s ? s.length + ':' + s.slice(-40) : '';
  function sigFor(st, a) {
    const im = st.images[a.id] || {};
    const parts = [srcSig(im.src), im.fit, im.zoom, im.ox, im.oy, im.fill];
    if (a.fallback) { const f = st.images[a.fallback] || {}; parts.push(srcSig(f.src), f.fit, f.zoom, f.ox, f.oy, f.fill); }
    if (a.kind === 'bubble') parts.push(JSON.stringify(st.bubbles[a.bubble]), JSON.stringify(st.gen.bubble), st.gen.bubbleSel, st.gen.bubbleSelAmount, JSON.stringify(st.palette), srcSig((st.images['bubble_' + a.bubble] || {}).src));
    else parts.push(JSON.stringify(st.palette), JSON.stringify(st.colors), JSON.stringify(Object.assign({}, st.gen, { bubble: 0 })), st.meta.name,
      a.id === 'splash' || a.id === 'splash_land' ? srcSig((st.images.icon || {}).src) + srcSig((st.images.main_bg || {}).src) + JSON.stringify(st.images.icon) : '');
    return parts.join('|');
  }
  const PREVIEW_SCALE = { main_bg: 1 / 3, chat_bg: 1 / 3, pass_bg: 1 / 3, tabbar_bg: 1 / 3, splash: 0.5, splash_land: 0.5, icon: 0.5, profile: 0.5 };

  async function imageUrl(st, id) {
    const a = M.asset(id);
    const sig = sigFor(st, a);
    const c = cache.get(id);
    if (c && c.sig === sig) return c;
    const out = a.outs.find((o) => o.p === 'ios') || a.outs[0];
    const cv = await M.renderOut(st, a, out, PREVIEW_SCALE[id] || 1);
    const blob = await new Promise((r) => cv.toBlob(r, 'image/png'));
    const url = URL.createObjectURL(blob);
    if (c) setTimeout(() => URL.revokeObjectURL(c.url), 3000);
    const ent = { sig, url, w: cv.width, h: cv.height };
    if (a.kind === 'bubble' && !a.selectedOf) ent.info = await M.bubbleInfo(st, a.bubble);
    cache.set(id, ent);
    return ent;
  }

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  async function render(root, st, platform, screen) {
    const need = ['main_bg', 'chat_bg', 'pass_bg', 'tabbar_bg', 'profile', 'icon', 'splash', 'splash_land', 'keypad_pressed', 'addfriend',
      ...S.TABS.flatMap((t) => ['tab_' + t.k, 'tab_' + t.k + '_sel']), 'pass_1', 'pass_1_sel', 'pass_2', 'pass_2_sel', 'pass_3', 'pass_3_sel', 'pass_4', 'pass_4_sel',
      ...S.BUBBLES.flatMap((b) => ['bubble_' + b.k, 'bubble_' + b.k + '_sel'])];
    const U = {};
    for (const id of need) U[id] = await imageUrl(st, id);
    const and = platform === 'and';
    const col = (id) => M.cssColor(M.color(st, id));
    const hex = (id) => M.color(st, id).hex;
    const k = (key) => `data-k="${key}"`;
    const name = esc(st.meta.name || '테마');

    const statusBar = (color) => `<div class="pv-status" style="color:${color}"><span>${and ? '12:30' : '9:41'}</span><span class="pv-status-r">${and ? '▾ ◢ ▮' : '••• ◠ ▭'}</span></div>`;
    const tabbar = (selected) => {
      const tabs = ['friends', 'chats', 'now', 'shopping', 'more'];
      return `<div class="pv-tabbar" ${k('i:tabbar_bg')} style="background-color:${col('tabbar_bg')};background-image:url(${U.tabbar_bg.url})">
        ${tabs.map((t) => { const sel = t === selected; const id = 'tab_' + t + (sel ? '_sel' : ''); return `<img ${k('i:' + id)} src="${U[id].url}" alt="">`; }).join('')}
      </div>`;
    };
    const header = (title, extra) => `<div class="pv-header"><b ${k('c:header_text')} style="color:${col('header_text')}">${title}</b><span class="pv-hicons" ${k('c:header_text')} style="color:${col('header_text')}">${extra || ''}</span></div>`;
    const glyph = (n, c, s) => `<svg viewBox="0 0 24 24" width="${s || 22}" height="${s || 22}"><path d="${KTM.img.GLYPH[n]}" fill="none" stroke="${c}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    const search = (c) => `<svg viewBox="0 0 24 24" width="22" height="22"><circle cx="10.5" cy="10.5" r="6" fill="none" stroke="${c}" stroke-width="1.8"/><path d="M15 15l5 5" stroke="${c}" stroke-width="1.8" stroke-linecap="round"/></svg>`;
    const avatar = (i, size) => {
      const pal = ['#FFD3B6', '#B5EAD7', '#C7CEEA', '#FFDAC1'];
      if (i < 0) return `<img class="pv-av" ${k('i:profile')} src="${U.profile.url}" style="width:${size}px;height:${size}px" alt="">`;
      return `<span class="pv-av" style="width:${size}px;height:${size}px;background:${pal[i % 4]}"></span>`;
    };
    const cellBg = col('cell_bg'), cellSel = col(and ? 'cell_sel_and' : 'cell_sel');
    const row = (i, title, desc, right, pressed) => `<div class="pv-row" ${k(pressed ? 'c:' + (and ? 'cell_sel_and' : 'cell_sel') : 'c:cell_bg')} style="background:${pressed ? cellSel : cellBg}">
        ${avatar(i, 42)}<div class="pv-rt"><div ${k(pressed ? 'c:main_title_hl' : 'c:main_title')} style="color:${col(pressed ? 'main_title_hl' : 'main_title')}">${title}</div>
        ${desc ? `<div class="pv-desc" ${k('c:' + (right === 'chat' ? (pressed ? 'main_para_hl' : 'main_para') : (pressed ? 'main_desc_hl' : 'main_desc')))} style="color:${col(right === 'chat' ? (pressed ? 'main_para_hl' : 'main_para') : (pressed ? 'main_desc_hl' : 'main_desc'))}">${desc}</div>` : ''}</div>
        ${right === 'chat' ? `<div class="pv-rr"><span ${k('c:main_desc')} style="color:${col('main_desc')}">오후 3:2${i}</span>${i % 2 === 0 ? '<i class="pv-badge">2</i>' : ''}</div>` : ''}
      </div>`;
    const mainBg = `background-color:${and ? hex('main_bg') : col('main_bg')};background-image:url(${U.main_bg.url})`;

    let html = '';
    if (screen === 'friends') {
      html = `<div class="pv-screen" ${k('i:main_bg')} style="${mainBg}">
        ${statusBar(col('header_text'))}
        ${header('친구', search(col('header_text')) + (and ? `<img ${k('i:addfriend')} src="${U.addfriend.url}" style="height:24px" alt="">` : glyph('addfriend', col('header_text'))))}
        <div class="pv-list">
          <div class="pv-row pv-me" ${k('c:cell_bg')} style="background:${cellBg}">${avatar(-1, 56)}<div class="pv-rt"><div ${k('c:main_title')} style="color:${col('main_title')};font-weight:600;font-size:16px">나</div><div class="pv-desc" ${k('c:main_desc')} style="color:${col('main_desc')}">${name} 적용 중</div></div></div>
          <div class="pv-sec" ${k('c:section_line')} style="border-top-color:${col('section_line')}"><span ${k('c:section_title')} style="color:${col('section_title')}">생일인 친구</span></div>
          <div class="pv-row" ${k('c:feature')}><span class="pv-ficon" style="color:${col('feature')}">${glyph('now', col('feature'), 20)}</span><div class="pv-rt"><div ${k('c:feature')} style="color:${col('feature')}">친구의 생일을 확인해보세요!</div></div></div>
          <div class="pv-sec" ${k('c:section_line')} style="border-top-color:${col('section_line')}"><span ${k('c:section_title')} style="color:${col('section_title')}">친구 4</span></div>
          ${row(0, '김하늘', '오늘도 좋은 하루 ☀️')}${row(1, '이바다', '누르고 있는 칸', null, true)}${row(-1, '박구름', '프로필 사진이 없는 친구')}${row(3, '최별', '')}
        </div>
        ${tabbar('friends')}
      </div>`;
    } else if (screen === 'chats') {
      html = `<div class="pv-screen" ${k('i:main_bg')} style="${mainBg}">
        ${statusBar(col('header_text'))}
        ${header('채팅', search(col('header_text')) + glyph('chats', col('header_text')))}
        <div class="pv-chips"><span ${k('c:btn_sel')} style="background:${col('btn_sel')};color:${KTM.img.luminance(hex('btn_sel')) > 0.5 ? '#222' : '#fff'}">전체</span><span ${k('c:btn_bg')} style="background:${col('btn_bg')};color:${col('main_title')}">안 읽음</span><span ${k('c:btn_hl')} style="background:${col('btn_bg')};color:${col('main_title')}">즐겨찾기</span></div>
        <div class="pv-tabs-h"><span ${k('c:header_tab_hl')} style="color:${col('header_tab_hl')};border-bottom-color:${col('header_tab_hl')}">채팅</span><span ${k('c:header_tab')} style="color:${col('header_tab')}">오픈채팅</span></div>
        <div class="pv-list">
          ${row(0, '김하늘', '사진을 보냈습니다.', 'chat')}${row(1, '우리 가족 (4)', '저녁 뭐 먹을까?', 'chat', true)}${row(2, '이바다', '내일 봐요 👋', 'chat')}${row(-1, '박구름', '테마 너무 예쁘다!', 'chat')}${row(3, '스터디 모임', '자료 올렸어요', 'chat')}
        </div>
        ${tabbar('chats')}
      </div>`;
    } else if (screen === 'chat') {
      const bub = (kk, text) => {
        const e = U['bubble_' + kk], inf = e.info;
        const W = inf.W / 3, H = inf.H / 3, cx = Math.round(inf.capX), cy = Math.round(inf.capY), I = inf.insets;
        const sl = [cy * 3, inf.W - (cx * 3 + 3), inf.H - (cy * 3 + 3), cx * 3].map((v) => Math.max(0, v));
        const bw = [cy, W - cx - 1, H - cy - 1, cx].map((v) => Math.max(0, v));
        const side = kk.startsWith('send') ? 'me' : 'you';
        return `<div class="pv-bub" ${k('b:' + kk)} style="min-width:${W}px;min-height:${H}px;padding:${I.t}px ${I.r}px ${I.b}px ${I.l}px;color:${col(side === 'me' ? 'me_text' : 'you_text')}"><i style="border-width:${bw.join('px ')}px;border-image:url(${e.url}) ${sl.join(' ')} fill stretch"></i><span>${text}</span></div>`;
      };
      const meta = (unread, side) => `<span class="pv-meta">${unread ? `<b ${k('c:' + (side === 'me' ? 'me_unread' : (and ? 'me_unread' : 'you_unread')))} style="color:${col(side === 'me' ? 'me_unread' : (and ? 'me_unread' : 'you_unread'))}">1</b>` : ''}<span style="color:${KTM.img.luminance(hex('chat_bg')) > 0.4 ? 'rgba(0,0,0,.45)' : 'rgba(255,255,255,.7)'}">오후 3:25</span></span>`;
      html = `<div class="pv-screen" ${k('i:chat_bg')} style="background-color:${col('chat_bg')};background-image:url(${U.chat_bg.url})">
        ${statusBar(KTM.img.luminance(hex('chat_bg')) > 0.4 ? '#222' : '#fff')}
        <div class="pv-chathead" style="color:${KTM.img.luminance(hex('chat_bg')) > 0.4 ? '#222' : '#fff'}"><span>‹</span><b>김하늘</b><span>☰</span></div>
        <div class="pv-msgs">
          <div class="pv-date">2026년 11월 28일 토요일</div>
          <div class="pv-you">${avatar(0, 38)}<div><div class="pv-nm">김하늘</div>
            <div class="pv-line">${bub('recv01', '안녕! 새 테마 만들었어?')}${meta(false)}</div>
            <div class="pv-line">${bub('recv02', '보여줘 보여줘 👀')}${meta(true, 'you')}</div></div></div>
          <div class="pv-me-l"><div class="pv-line r">${meta(true, 'me')}${bub('send01', '응! 방금 완성했어 😆')}</div>
            <div class="pv-line r">${meta(false)}${bub('send02', '말풍선이랑 배경까지 전부 내가 골랐어. 길게 써도 예쁘게 늘어나는지 확인해 보는 중!')}</div>
            <div class="pv-line r">${meta(false)}${bub('send02', 'ㅋㅋ')}</div></div>
          <div class="pv-you">${avatar(0, 38)}<div><div class="pv-nm">김하늘</div><div class="pv-line">${bub('recv01', '대박 👍')}${meta(false)}</div></div></div>
        </div>
        <div class="pv-input" ${k('c:input_bg')} style="background:${col('input_bg')}">
          <span class="pv-plus" ${k('c:input_menu_bg')} style="background:${col('input_menu_bg')};color:${col('input_menu_fg')}">＋</span>
          <span class="pv-field" ${k('c:input_text')} style="color:${col('input_text')}">메시지 입력</span>
          <span class="pv-send" ${k('c:send_bg')} style="background:${col('send_bg')};color:${col('send_fg')}">↑</span>
        </div>
      </div>`;
    } else if (screen === 'passcode') {
      const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'];
      html = `<div class="pv-screen pv-pass" ${k('i:pass_bg')} style="background-color:${col('pass_bg')};background-image:url(${U.pass_bg.url})">
        ${statusBar(col('pass_title'))}
        <div class="pv-pass-top"><div ${k('c:pass_title')} style="color:${col('pass_title')}">암호를 입력해주세요</div>
          <div class="pv-bullets">${[1, 2, 3, 4].map((n) => { const id = 'pass_' + n + (n <= 2 ? '_sel' : ''); return `<img ${k('i:' + id)} src="${U[id].url}" alt="">`; }).join('')}</div></div>
        <div class="pv-keypad" ${k('c:keypad_bg')} style="background:${col('keypad_bg')}">
          ${keys.map((x, i) => {
            const pressed = x === '5';
            if (pressed && !and) return `<span class="pv-key" ${k('i:keypad_pressed')} style="color:${col('keypad_text')};background-image:url(${U.keypad_pressed.url})">${x}</span>`;
            if (pressed && and) return `<span class="pv-key" ${k('c:keypad_press_bg')} style="color:${col('keypad_text_hl')}"><em style="background:${col('keypad_press_bg')}"></em><b>${x}</b></span>`;
            return `<span class="pv-key" ${k('c:keypad_text')} style="color:${col('keypad_text')}">${x}</span>`;
          }).join('')}
        </div>
        <div class="pv-note">‘5’ 는 누르고 있는 모습</div>
      </div>`;
    } else if (screen === 'noti') {
      html = `<div class="pv-screen" style="${mainBg}">
        ${statusBar(col('header_text'))}
        <div class="pv-noti" ${k('c:noti_bg')} style="background:${col('noti_bg')}">${avatar(0, 36)}<div><b ${k('c:noti_name')} style="color:${col('noti_name')}">김하늘</b><div ${k(and ? 'c:noti_name' : 'c:noti_msg')} style="color:${col(and ? 'noti_name' : 'noti_msg')}">채팅방 밖에서 보이는 메시지 알림이에요</div></div></div>
        ${header('친구', '')}
        <div class="pv-list" style="opacity:.55">${row(0, '김하늘', '오늘도 좋은 하루')}${row(1, '이바다', '')}</div>
        <div class="pv-share" ${k('c:ds_bg')} style="background:${col('ds_bg')}">
          <div class="pv-share-t" ${k('c:ds_msg')} style="color:${col('ds_msg')}">바로 공유 — 최근 대화방</div>
          <div class="pv-share-row">${[0, 1, 2, 3].map((i) => `<div>${avatar(i, 40)}<span ${k('c:ds_name')} style="color:${col('ds_name')}">${['하늘', '가족', '바다', '모임'][i]}</span></div>`).join('')}</div>
          ${and ? `<div class="pv-share-btn" ${k('c:ds_btn')} style="color:${col('ds_btn')}">공유하기</div>` : ''}
        </div>
        ${tabbar('friends')}
      </div>`;
    } else if (screen === 'app') {
      const land = false;
      html = `<div class="pv-screen" ${k('i:' + (land ? 'splash_land' : 'splash'))} style="background:#fff url(${U.splash.url}) center/cover">
        <div class="pv-status" ${k('c:statusbar')} style="background:${col('statusbar')};color:${KTM.img.luminance(hex('statusbar')) > 0.5 ? '#222' : '#fff'}"><span>12:30</span><span>▾ ◢ ▮</span></div>
        <div class="pv-apply" ${k('c:action_border')} style="border-color:${col('action_border')}">테마 적용하기</div>
        <div class="pv-note" style="bottom:86px">안드로이드에서 테마 APK 를 열면 보이는 화면</div>
      </div>`;
    }
    root.innerHTML = `<div class="pv-phone ${and ? 'and' : 'ios'}">${html}</div>`;
  }

  KTM.preview = { render, imageUrl, clear: () => { for (const v of cache.values()) URL.revokeObjectURL(v.url); cache.clear(); } };
})(typeof window !== 'undefined' ? window : globalThis);
