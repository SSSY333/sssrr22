/* 기존 테마 불러오기: .ktheme (iOS) / .apk (안드로이드) / 프로젝트 .json */
(function (G) {
  'use strict';
  const KTM = G.KTM = G.KTM || {};
  const S = KTM.spec, M = KTM.model;

  const dataUrl = (bytes, mime) => 'data:' + (mime || 'image/png') + ';base64,' + KTM.bytes.b64encode(bytes);
  function normHex(v) {
    if (!v) return null;
    const m = /#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})\b/.exec(v);
    if (!m) return null;
    let h = m[1]; if (h.length === 3) h = h.split('').map((c) => c + c).join('');
    return '#' + h.toUpperCase();
  }
  const unq = (v) => (v || '').trim().replace(/^['"]|['"]$/g, '');
  function imgRef(v) {
    if (!v) return null;
    const m = /'([^']+)'\s*(?:(-?[\d.]+)px)?\s*(?:(-?[\d.]+)px)?/.exec(v);
    return m ? { file: m[1], a: m[2] !== undefined ? +m[2] : null, b: m[3] !== undefined ? +m[3] : null } : null;
  }

  async function importKtheme(bytes) {
    const z = await KTM.zip.readZip(bytes);
    const cssName = z.names.find((n) => /(^|\/)KakaoTalkTheme\.css$/i.test(n));
    if (!cssName) throw new Error('KakaoTalkTheme.css 가 없는 파일입니다');
    const root = cssName.slice(0, cssName.length - 'KakaoTalkTheme.css'.length);
    const P = KTM.parseCss(KTM.bytes.utf8dec(await z.get(cssName)));
    const st = M.defaults();
    const man = P.ManifestStyle || {};
    if (man['-kakaotalk-theme-name']) st.meta.name = unq(man['-kakaotalk-theme-name']);
    if (man['-kakaotalk-theme-version']) st.meta.version = unq(man['-kakaotalk-theme-version']);
    if (man['-kakaotalk-theme-url']) st.meta.url = unq(man['-kakaotalk-theme-url']);
    if (man['-kakaotalk-author-name']) st.meta.author = unq(man['-kakaotalk-author-name']);
    if (man['-kakaotalk-theme-id']) {
      st.meta.iosId = unq(man['-kakaotalk-theme-id']).replace(/[^A-Za-z0-9._-]/g, '_');
      st.meta.pkg = 'com.kakao.talk.theme.' + st.meta.iosId.replace(/[^A-Za-z0-9_]/g, '_').replace(/^([^A-Za-z])/, 't$1');
    }
    let colorsSet = 0;
    for (const row of S.COLORS) {
      for (const [sel, prop, aprop] of row.ios) {
        const hex = normHex((P[sel] || {})[prop]);
        if (!hex) continue;
        const a = aprop && P[sel][aprop] !== undefined ? Math.max(0, Math.min(1, parseFloat(P[sel][aprop]))) : 1;
        st.colors[row.id] = { hex, alpha: isNaN(a) ? 1 : a }; colorsSet++;
        break;
      }
    }
    // 이미지 찾기
    const files = new Map(z.names.map((n) => [n.toLowerCase(), n]));
    async function find(file) {
      const base = file.replace(/\.png$/i, '');
      for (const [cand, scale] of [[`${root}Images/${base}@3x.png`, 3], [`${root}Images/${file}`, 3], [`${root}Images/${base}@2x.png`, 2], [`${root}${base}@3x.png`, 3], [`${root}${file}`, 3]]) {
        const real = files.get(cand.toLowerCase());
        if (real) return { bytes: await z.get(real), scale };
      }
      return null;
    }
    const tasks = [];
    const set = (id, v, fit) => tasks.push((async () => {
      const r = imgRef(v); if (!r) return;
      const f = await find(r.file); if (!f) return;
      st.images[id] = Object.assign(M.blankImage(), { src: dataUrl(f.bytes), fit: fit || 'stretch' });
      return { r, f };
    })());
    const T = P['TabBarStyle-Main'] || {};
    set('tabbar_bg', T['-ios-background-image']);
    for (const t of S.TABS) {
      set('tab_' + t.k, T[`-ios-${t.k}-normal-icon-image`]);
      set('tab_' + t.k + '_sel', T[`-ios-${t.k}-selected-icon-image`]);
    }
    set('main_bg', (P['MainViewStyle-Primary'] || {})['-ios-background-image'], 'cover');
    set('chat_bg', (P['BackgroundStyle-ChatRoom'] || {})['-ios-background-image'], 'cover');
    set('pass_bg', (P['BackgroundStyle-Passcode'] || {})['-ios-background-image'], 'cover');
    set('profile', (P.DefaultProfileStyle || {})['-ios-profile-images']);
    const PS = P.PasscodeStyle || {};
    ['first', 'second', 'third', 'fourth'].forEach((w, i) => {
      set('pass_' + (i + 1), PS[`-ios-bullet-${w}-image`]);
      set('pass_' + (i + 1) + '_sel', PS[`-ios-bullet-selected-${w}-image`]);
    });
    set('keypad_pressed', PS['-ios-keypad-number-highlighted-image']);
    set('icon', "'commonIcoTheme.png'");
    for (const [sel, pre] of [['MessageCellStyle-Send', 'send'], ['MessageCellStyle-Receive', 'recv']]) {
      const C = P[sel] || {};
      for (const [prop, k, ip] of [['-ios-background-image', pre + '01', '-ios-title-edgeinsets'], ['-ios-group-background-image', pre + '02', '-ios-group-title-edgeinsets']]) {
        tasks.push((async () => {
          const r = imgRef(C[prop]); if (!r) return;
          const f = await find(r.file); if (!f) return;
          st.images['bubble_' + k] = Object.assign(M.blankImage(), { src: dataUrl(f.bytes) });
          const ins = (C[ip] || '').match(/-?[\d.]+/g) || [];
          st.bubbles[k] = {
            manual: true, scale: f.scale === 2 ? 150 : 100,
            capX: r.a !== null ? Math.round(r.a) : 10, capY: r.b !== null ? Math.round(r.b) : 10,
            ins: { t: +(ins[0] || 9), l: +(ins[1] || 12), b: +(ins[2] || 9), r: +(ins[3] || 12) },
          };
          const selProp = k.endsWith('01') ? '-ios-selected-background-image' : '-ios-group-selected-background-image';
          const s2 = imgRef(C[selProp]);
          if (s2) { const sf = await find(s2.file); if (sf) st.images['bubble_' + k + '_sel'] = Object.assign(M.blankImage(), { src: dataUrl(sf.bytes) }); }
        })());
      }
    }
    await Promise.all(tasks);
    if (!colorsSet) throw new Error('색상 정보를 읽지 못했습니다. 카카오톡 테마 파일이 맞는지 확인하세요');
    return st;
  }

  const IOS_FROM_AND = {
    main_bg: 'theme_background_color', main_bg2: 'theme_background_color', cell_sel: 'theme_body_cell_pressed_color',
    me_text_sel: 'theme_chatroom_bubble_me_color', you_text_sel: 'theme_chatroom_bubble_you_color', you_unread: 'theme_chatroom_unread_count_color',
    send_bg_hl: 'theme_chatroom_input_bar_send_button_color', send_fg_hl: 'theme_chatroom_input_bar_send_icon_color',
    input_menu_fg_hl: 'theme_chatroom_input_bar_menu_icon_color', noti_msg: 'theme_notification_color', ds_msg: 'theme_direct_share_color',
    section_line: 'theme_section_title_color',
  };

  async function importApk(bytes) {
    const z = await KTM.zip.readZip(bytes);
    if (!z.has('resources.arsc')) throw new Error('resources.arsc 가 없는 APK 입니다');
    const t = KTM.arsc.parse(await z.get('resources.arsc'));
    const pkg = t.packages[0];
    const st = M.defaults();
    const vals = {}; const files = {};
    const dens = (cfg) => cfg.config[14] | (cfg.config[15] << 8);
    const smallest = (cfg) => cfg.config.length > 34 ? (cfg.config[32] | (cfg.config[33] << 8)) : 0;
    for (const ty of pkg.types) for (const cfg of ty.configs) for (const i in cfg.entries) {
      const e = cfg.entries[i];
      if (ty.name === 'color' && e.type !== 0x03 && e.type >= 0x1c && e.type <= 0x1f) {
        if (!cfg.config.slice(4).some((b) => b)) vals[e.key] = e.data >>> 0;
      } else if (ty.name === 'string' && e.type === 0x03) {
        const loc = cfg.config[8] ? String.fromCharCode(cfg.config[8], cfg.config[9]) : 'def';
        (vals['str:' + e.key] = vals['str:' + e.key] || {})[loc] = e.str;
      } else if ((ty.name === 'drawable' || ty.name === 'mipmap') && e.type === 0x03 && /\.png$/i.test(e.str)) {
        const land = cfg.config[12] === 2;
        const score = (land ? -100000 : 0) + (smallest(cfg) ? -1000 : 0) + dens(cfg);
        const key = ty.name + '/' + e.key;
        if (!files[key] || files[key].score < score) files[key] = { path: e.str, score };
      }
    }
    const toC = (v) => ({ hex: '#' + ((v & 0xffffff) | 0x1000000).toString(16).slice(1).toUpperCase(), alpha: Math.round(((v >>> 24) / 255) * 100) / 100 });
    let n = 0;
    for (const row of S.COLORS) {
      const src = row.and[0] || IOS_FROM_AND[row.id];
      if (src && vals[src] !== undefined) {
        const c = toC(vals[src]);
        if (!row.and.length) c.alpha = c.alpha < 0.05 ? 1 : c.alpha;
        st.colors[row.id] = c; n++;
      }
    }
    if (!n) throw new Error('카카오톡 테마 APK 가 아닌 것 같습니다 (테마 색상이 없습니다)');
    const s = (k) => vals['str:' + k];
    if (s('theme_title')) st.meta.name = s('theme_title').def || st.meta.name;
    if (s('app_name') && s('app_name').def !== st.meta.name) st.meta.appName = s('app_name').def;
    for (const x of S.STRINGS) if (s(x.k)) st.meta.strings[x.k] = Object.assign({}, st.meta.strings[x.k], s(x.k));
    if (z.has('AndroidManifest.xml')) {
      try {
        const ax = KTM.axml.parse(await z.get('AndroidManifest.xml'));
        const p = KTM.axml.readAttr(ax, 'manifest', 'package');
        const vc = KTM.axml.readAttr(ax, 'manifest', 'versionCode');
        const vn = KTM.axml.readAttr(ax, 'manifest', 'versionName');
        if (p) { st.meta.pkg = p; st.meta.pkgLinked = false; st.meta.iosId = p.replace(/^com\.kakao\.talk\.theme\./, '').replace(/^theme_/, 'theme-').replace(/[^A-Za-z0-9._-]/g, '') || st.meta.iosId; }
        if (vc) st.meta.versionCode = (vc >>> 0) + 1;
        if (vn) st.meta.versionName = vn;
      } catch (e) { /* 매니페스트를 못 읽어도 나머지는 계속 */ }
    }
    const resKey = (path) => path.replace(/^.*\//, '').replace(/(\.9)?\.png$/, '');
    for (const a of S.ASSETS) {
      const o = a.outs.find((x) => x.p === 'and');
      if (!o) continue;
      const key = (o.path.includes('/mipmap-') ? 'mipmap/' : 'drawable/') + (a.id === 'icon' ? 'ic_launcher' : resKey(o.path));
      const f = files[key] || (a.id === 'icon' ? files['drawable/ic_launcher'] : null);
      if (!f || !z.has(f.path)) continue;
      const b = await z.get(f.path);
      st.images[a.id] = Object.assign(M.blankImage(), { src: dataUrl(b), fit: a.kind === 'photo' ? 'cover' : 'stretch' });
      if (a.kind === 'bubble' && !a.selectedOf) {
        const np = KTM.png9.readNinePatch(b);
        if (np && np.xDivs.length >= 2 && np.yDivs.length >= 2) {
          st.bubbles[a.bubble] = { manual: true, scale: 100, capX: Math.round(np.xDivs[0] / 3), capY: Math.round(np.yDivs[0] / 3),
            ins: { t: Math.round(np.padding[2] / 3), l: Math.round(np.padding[0] / 3), b: Math.round(np.padding[3] / 3), r: Math.round(np.padding[1] / 3) } };
        }
      }
    }
    return st;
  }

  async function importFile(file) {
    const bytes = new Uint8Array(await file.arrayBuffer());
    const name = file.name.toLowerCase();
    if (name.endsWith('.json')) {
      const obj = JSON.parse(KTM.bytes.utf8dec(bytes));
      if (!obj || (obj.app !== 'kakao-theme-maker' && !obj.meta)) throw new Error('이 도구의 프로젝트 파일이 아닙니다');
      return M.normalize(obj.state || obj);
    }
    if (bytes[0] !== 0x50 || bytes[1] !== 0x4b) throw new Error('지원하지 않는 파일입니다 (.json / .ktheme / .apk)');
    const z = await KTM.zip.readZip(bytes);
    if (z.has('resources.arsc')) return importApk(bytes);
    return importKtheme(bytes);
  }

  KTM.importer = { importKtheme, importApk, importFile, dataUrl };
})(typeof window !== 'undefined' ? window : globalThis);
