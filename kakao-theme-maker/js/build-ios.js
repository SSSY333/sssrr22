/* 아이폰 테마(.ktheme) 조립: KakaoTalkTheme.css + Images/ */
(function (G) {
  'use strict';
  const KTM = G.KTM = G.KTM || {};

  const q = (s) => String(s == null ? '' : s).replace(/[\r\n]+/g, ' ').replace(/'/g, '’').replace(/\\/g, '');
  const hex = (h) => h.toUpperCase();
  const num = (a) => { const v = Math.round(a * 100) / 100; return Number.isInteger(v) ? v.toFixed(1) : String(v); };
  const px = (v) => Math.round(v) + 'px';

  /**
   * m: { meta:{name,version,url,author,id}, color(id)->{hex,alpha}, bubble(k)->{capX,capY,insets:{t,l,b,r}}, profileCount }
   */
  function buildCss(m) {
    const c = (id) => hex(m.color(id).hex);
    const a = (id) => num(m.color(id).alpha);
    const bub = (k, file) => {
      const b = m.bubble(k);
      return { img: `'${file}.png' ${px(b.capX)} ${px(b.capY)}`, sel: `'${file}Selected.png' ${px(b.capX)} ${px(b.capY)}`, ins: `${px(b.insets.t)} ${px(b.insets.l)} ${px(b.insets.b)} ${px(b.insets.r)}` };
    };
    const s1 = bub('send01', 'chatroomBubbleSend01'), s2 = bub('send02', 'chatroomBubbleSend02');
    const r1 = bub('recv01', 'chatroomBubbleReceive01'), r2 = bub('recv02', 'chatroomBubbleReceive02');
    const tabs = ['friends', 'chats', 'now', 'local', 'piccoma', 'shopping', 'more', 'call'];
    const cap = (s) => s[0].toUpperCase() + s.slice(1);
    const tabLines = tabs.map((t) => `    -ios-${t}-normal-icon-image: 'maintabIco${cap(t)}.png';\n    -ios-${t}-selected-icon-image: 'maintabIco${cap(t)}Selected.png';`).join('\n');
    return `/*
 Manifest
 */

ManifestStyle
{
    -kakaotalk-theme-name: '${q(m.meta.name)}';
    -kakaotalk-theme-version: '${q(m.meta.version)}';
    -kakaotalk-theme-url: '${q(m.meta.url)}';
    -kakaotalk-author-name: '${q(m.meta.author)}';
    -kakaotalk-theme-id: '${q(m.meta.id)}';
}

/*
 TabBar Style
 */

TabBarStyle-Main
{
    background-color: ${c('tabbar_bg')};
    -ios-background-image: 'maintabBgImage.png';
    -background-sidebar-color: ${c('tabbar_side')};
${tabLines}
    -ios-openchats-normal-icon-image: 'maintabIcoNow.png';
    -ios-openchats-selected-icon-image: 'maintabIcoNowSelected.png';
}

/*
 MainView / Feature / ChatRoom / Message / Passcode / Etc
 */

HeaderStyle-Main
{
    -ios-text-color: ${c('header_text')};
    -ios-tab-text-color: ${c('header_tab')};
    -ios-tab-highlighted-text-color: ${c('header_tab_hl')};
}

MainViewStyle-Primary
{
    background-color: ${c('main_bg')};
    -ios-background-image: 'mainBgImage.png';
    -ios-text-color: ${c('main_title')};
    -ios-highlighted-text-color: ${c('main_title_hl')};
    -ios-description-text-color: ${c('main_desc')};
    -ios-description-highlighted-text-color: ${c('main_desc_hl')};
    -ios-paragraph-text-color: ${c('main_para')};
    -ios-paragraph-highlighted-text-color: ${c('main_para_hl')};
    -ios-normal-background-color: ${c('cell_bg')};
    -ios-normal-background-alpha: ${a('cell_bg')};
    -ios-selected-background-color: ${c('cell_sel')};
    -ios-selected-background-alpha: ${a('cell_sel')};
}

MainViewStyle-Secondary
{
    background-color: ${c('main_bg2')};
}

SectionTitleStyle-Main
{
    border-color: ${c('section_line')};
    border-alpha: ${a('section_line')};
    -ios-text-color: ${c('section_title')};
    -ios-text-alpha: ${a('section_title')};
}

FeatureStyle-Primary
{
    -ios-text-color: ${c('feature')};
}

ButtonStyle-Main
{
    background-color: ${c('btn_bg')};
    -ios-highlighted-background-color: ${c('btn_hl')};
    -ios-selected-background-color: ${c('btn_sel')};
}

DefaultProfileStyle
{
    -ios-profile-images: 'profileImg01.png';
}

BackgroundStyle-ChatRoom
{
    background-color: ${c('chat_bg')};
    -ios-background-image: 'chatroomBgImage.png';
}

InputBarStyle-Chat
{
    background-color: ${c('input_bg')};
    -ios-send-normal-background-color: ${c('send_bg')};
    -ios-send-normal-foreground-color: ${c('send_fg')};
    -ios-send-highlighted-background-color: ${c('send_bg_hl')};
    -ios-send-highlighted-foreground-color: ${c('send_fg_hl')};
    -ios-button-normal-foreground-color: ${c('input_menu_fg')};
    -ios-button-highlighted-foreground-color: ${c('input_menu_fg_hl')};
    -ios-button-text-color: ${c('input_text')};
    -ios-button-normal-background-color: ${c('input_menu_bg')};
    -ios-button-normal-background-alpha: ${a('input_menu_bg')};
}

MessageCellStyle-Send
{
    -ios-background-image: ${s1.img};
    -ios-selected-background-image: ${s1.sel};
    -ios-group-background-image: ${s2.img};
    -ios-group-selected-background-image: ${s2.sel};
    -ios-title-edgeinsets: ${s1.ins};
    -ios-group-title-edgeinsets: ${s2.ins};
    -ios-text-color: ${c('me_text')};
    -ios-selected-text-color: ${c('me_text_sel')};
    -ios-unread-text-color: ${c('me_unread')};
}

MessageCellStyle-Receive
{
    -ios-background-image: ${r1.img};
    -ios-selected-background-image: ${r1.sel};
    -ios-group-background-image: ${r2.img};
    -ios-group-selected-background-image: ${r2.sel};
    -ios-title-edgeinsets: ${r1.ins};
    -ios-group-title-edgeinsets: ${r2.ins};
    -ios-text-color: ${c('you_text')};
    -ios-selected-text-color: ${c('you_text_sel')};
    -ios-unread-text-color: ${c('you_unread')};
}

BackgroundStyle-Passcode
{
    background-color: ${c('pass_bg')};
    -ios-background-image: 'passcodeBgImage.png';
}

LabelStyle-PasscodeTitle
{
    -ios-text-color: ${c('pass_title')};
}

BackgroundStyle-MessageNotificationBar
{
    background-color: ${c('noti_bg')};
}

LabelStyle-MessageNotificationBarName
{
    -ios-text-color: ${c('noti_name')};
}

LabelStyle-MessageNotificationBarMessage
{
    -ios-text-color: ${c('noti_msg')};
}

BottomBannerStyle
{
    background-color: ${c('badge')};
}

BottomBannerStyle-Light
{
    background-color: ${c('badge_light')};
}

PasscodeStyle
{
    -ios-bullet-first-image: 'passcodeImgCode01.png';
    -ios-bullet-second-image: 'passcodeImgCode02.png';
    -ios-bullet-third-image: 'passcodeImgCode03.png';
    -ios-bullet-fourth-image: 'passcodeImgCode04.png';
    -ios-bullet-selected-first-image: 'passcodeImgCode01Selected.png';
    -ios-bullet-selected-second-image: 'passcodeImgCode02Selected.png';
    -ios-bullet-selected-third-image: 'passcodeImgCode03Selected.png';
    -ios-bullet-selected-fourth-image: 'passcodeImgCode04Selected.png';
    -ios-keypad-background-color: ${c('keypad_bg')};
    -ios-keypad-text-normal-color: ${c('keypad_text')};
    -ios-keypad-number-highlighted-image : 'passcodeKeypadPressed.png';
}

BackgroundStyle-DirectShareBar
{
    background-color: ${c('ds_bg')};
}

LabelStyle-DirectShareBarName
{
    -ios-text-color: ${c('ds_name')};
}

LabelStyle-DirectShareBarMessage
{
    -ios-text-color: ${c('ds_msg')};
}
`;
  }

  /* files: Map('Images/xxx@3x.png' → bytes) */
  async function buildKtheme(css, files) {
    const need = KTM.spec.ASSETS.flatMap((a) => a.outs.filter((o) => o.p === 'ios').map((o) => o.path));
    const miss = need.filter((p) => !files.has(p));
    if (miss.length) throw new Error('iOS 이미지가 빠졌습니다: ' + miss.join(', '));
    // CSS 가 가리키는 모든 이미지가 들어 있는지 확인
    const refs = [...css.matchAll(/'([A-Za-z0-9]+)\.png'/g)].map((m) => m[1]);
    for (const r of refs) {
      const f = r === 'commonIcoTheme' ? 'Images/commonIcoTheme.png' : `Images/${r}@3x.png`;
      if (!files.has(f)) throw new Error('CSS 가 참조하는 이미지가 없습니다: ' + f);
    }
    const entries = [{ name: 'KakaoTalkTheme.css', data: KTM.bytes.utf8(css) }, { name: 'Images/', dir: true }];
    for (const p of need) { KTM.png9.size(files.get(p)); entries.push({ name: p, data: files.get(p) }); }
    const z = await KTM.zip.writeZip(entries, { date: new Date() });
    return z.bytes;
  }

  /* ---- 불러오기용: CSS 파서 ---- */
  function parseCss(text) {
    text = text.replace(/\/\*[\s\S]*?\*\//g, '');
    const out = {};
    const re = /([A-Za-z0-9_-]+)\s*\{([^}]*)\}/g; let m;
    while ((m = re.exec(text))) {
      const props = {};
      for (const line of m[2].split(';')) {
        const i = line.indexOf(':'); if (i < 0) continue;
        const k = line.slice(0, i).trim(); const v = line.slice(i + 1).trim();
        if (k) props[k] = v;
      }
      out[m[1]] = Object.assign(out[m[1]] || {}, props);
    }
    return out;
  }

  KTM.buildCss = buildCss;
  KTM.buildKtheme = buildKtheme;
  KTM.parseCss = parseCss;
})(typeof window !== 'undefined' ? window : globalThis);
