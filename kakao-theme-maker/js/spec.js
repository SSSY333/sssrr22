/* 테마 항목 정의: 색상 / 이미지 / 문자열 — iOS CSS 속성과 안드로이드 리소스 이름의 대응표 */
(function (G) {
  'use strict';
  const KTM = G.KTM = G.KTM || {};

  /* 기본 팔레트 — 세부 색상은 기본적으로 여기에 연결됨 */
  const PALETTE = [
    { k: 'accent', label: '포인트 색', hint: '보내기 버튼, 안 읽음 숫자, 잠금 키패드 글자 등', def: '#FF8FA3' },
    { k: 'text', label: '주요 글자', hint: '이름, 제목, 헤더 글자', def: '#3A3A3A' },
    { k: 'subText', label: '보조 글자', hint: '상태 메시지, 마지막 메시지, 시간', def: '#8A8A8A' },
    { k: 'bg', label: '배경', hint: '목록 배경, 탭바, 입력창 배경', def: '#FFFFFF' },
    { k: 'chatBg', label: '채팅방 배경', hint: '채팅방 바탕색', def: '#FFF3F5' },
    { k: 'bubbleText', label: '말풍선 글자', hint: '보낸/받은 말풍선 안의 글자', def: '#2B2B2B' },
    { k: 'sendBubble', label: '보낸 말풍선', hint: '기본 말풍선 그림을 쓸 때의 색', def: '#FFC9D3' },
    { k: 'recvBubble', label: '받은 말풍선', hint: '기본 말풍선 그림을 쓸 때의 색', def: '#FFFFFF' },
    { k: 'tabIcon', label: '탭 아이콘', hint: '선택되지 않은 탭 아이콘 (기본 아이콘)', def: '#C4C4C4' },
    { k: 'tabIconSel', label: '선택된 탭 아이콘', hint: '선택된 탭 아이콘 (기본 아이콘)', def: '#FF8FA3' },
    { k: 'button', label: '버튼 배경', hint: '일반 버튼 바탕', def: '#F4F4F4' },
    { k: 'line', label: '구분선', hint: '섹션 구분선', def: '#3A3A3A' },
  ];

  const L = (k, a) => ({ link: k, alpha: a === undefined ? 1 : a });
  const H = (hex, a) => ({ hex, alpha: a === undefined ? 1 : a });

  /*
   * 색상 행: ios = [[선택자, 속성, (알파 속성)]], and = [안드로이드 color 리소스 이름]
   * alpha: 투명도 조절 가능 여부. ios 알파 속성이 없으면 iOS 에는 투명도가 반영되지 않음.
   */
  const COLORS = [
    // 탭바
    { id: 'tabbar_bg', sec: 'tabbar', label: '탭바 배경색', ios: [['TabBarStyle-Main', 'background-color']], and: ['theme_navigationbar_background_color'], def: L('bg'), alpha: true },
    { id: 'tabbar_side', sec: 'tabbar', label: '사이드바 배경색 (태블릿·가로)', ios: [['TabBarStyle-Main', '-background-sidebar-color']], and: ['theme_navigationrail_background_color'], def: L('bg'), alpha: true },
    { id: 'maintab_cell', sec: 'tabbar', label: '탭 칸 배경색', ios: [], and: ['theme_maintab_cell_color'], def: H('#FFFFFF', 0), alpha: true },
    { id: 'badge', sec: 'tabbar', label: '탭 배너 배지 배경', ios: [['BottomBannerStyle', 'background-color']], and: ['theme_tab_bannerbadge_background_color'], def: L('text'), alpha: true },
    { id: 'badge_light', sec: 'tabbar', label: '탭 배너 배지 배경 (밝은)', ios: [['BottomBannerStyle-Light', 'background-color']], and: ['theme_tab_lightbannerbadge_background_color'], def: L('text'), alpha: true },
    // 헤더
    { id: 'header_text', sec: 'header', label: '헤더 제목 글자', ios: [['HeaderStyle-Main', '-ios-text-color']], and: ['theme_header_color'], def: L('text'), alpha: true },
    { id: 'header_tab', sec: 'header', label: '헤더 탭 글자', ios: [['HeaderStyle-Main', '-ios-tab-text-color']], and: ['theme_feature_browse_tab_color'], def: L('text'), alpha: true },
    { id: 'header_tab_hl', sec: 'header', label: '헤더 탭 글자 (선택)', ios: [['HeaderStyle-Main', '-ios-tab-highlighted-text-color']], and: ['theme_feature_browse_tab_focused_color'], def: L('text'), alpha: true },
    { id: 'header_cell', sec: 'header', label: '헤더 배경색', ios: [], and: ['theme_header_cell_color'], def: H('#FFFFFF', 0), alpha: true },
    // 메인 목록
    { id: 'main_bg', sec: 'main', label: '메인 배경색', ios: [['MainViewStyle-Primary', 'background-color']], and: [], def: L('bg'), alpha: false },
    { id: 'main_bg_and', sec: 'main', label: '메인 배경색', ios: [], and: ['theme_background_color'], def: L('bg', 0.8), alpha: true, note: '안드로이드는 배경 이미지 위에 이 색이 덮일 수 있어 보통 약간 투명하게 둡니다' },
    { id: 'main_title', sec: 'main', label: '이름·제목 글자', ios: [['MainViewStyle-Primary', '-ios-text-color'], ['FeatureStyle-Primary', '-ios-text-color', null, 'skip']], and: ['theme_title_color'], def: L('text'), alpha: true },
    { id: 'main_title_hl', sec: 'main', label: '이름·제목 글자 (누를 때)', ios: [['MainViewStyle-Primary', '-ios-highlighted-text-color']], and: ['theme_title_pressed_color'], def: L('text'), alpha: true },
    { id: 'main_desc', sec: 'main', label: '설명 글자 (상태메시지·시간)', ios: [['MainViewStyle-Primary', '-ios-description-text-color']], and: ['theme_description_color'], def: L('subText'), alpha: true },
    { id: 'main_desc_hl', sec: 'main', label: '설명 글자 (누를 때)', ios: [['MainViewStyle-Primary', '-ios-description-highlighted-text-color']], and: ['theme_description_pressed_color'], def: L('subText'), alpha: true },
    { id: 'main_para', sec: 'main', label: '본문 글자 (마지막 메시지)', ios: [['MainViewStyle-Primary', '-ios-paragraph-text-color']], and: ['theme_paragraph_color'], def: L('subText'), alpha: true },
    { id: 'main_para_hl', sec: 'main', label: '본문 글자 (누를 때)', ios: [['MainViewStyle-Primary', '-ios-paragraph-highlighted-text-color']], and: ['theme_paragraph_pressed_color'], def: L('subText'), alpha: true },
    { id: 'cell_bg', sec: 'main', label: '목록 칸 배경', ios: [['MainViewStyle-Primary', '-ios-normal-background-color', '-ios-normal-background-alpha']], and: ['theme_body_cell_color'], def: H('#FFFFFF', 0), alpha: true },
    { id: 'cell_sel', sec: 'main', label: '목록 칸 배경 (누를 때)', ios: [['MainViewStyle-Primary', '-ios-selected-background-color', '-ios-selected-background-alpha']], and: [], def: L('accent', 0.08), alpha: true },
    { id: 'cell_sel_and', sec: 'main', label: '목록 칸 배경 (누를 때)', ios: [], and: ['theme_body_cell_pressed_color'], def: L('accent', 0.08), alpha: true },
    { id: 'cell_border', sec: 'main', label: '목록 칸 테두리', ios: [], and: ['theme_body_cell_border_color'], def: H('#FFFFFF', 0), alpha: true },
    { id: 'main_bg2', sec: 'main', label: '보조 화면 배경색', ios: [['MainViewStyle-Secondary', 'background-color']], and: [], def: L('bg'), alpha: false },
    { id: 'main_bg2_and', sec: 'main', label: '보조 칸 배경색', ios: [], and: ['theme_body_secondary_cell_color'], def: H('#FFFFFF', 0), alpha: true },
    { id: 'section_title', sec: 'main', label: '섹션 제목 글자 (예: 친구 12)', ios: [['SectionTitleStyle-Main', '-ios-text-color', '-ios-text-alpha']], and: ['theme_section_title_color'], def: L('subText'), alpha: true },
    { id: 'section_line', sec: 'main', label: '섹션 구분선', ios: [['SectionTitleStyle-Main', 'border-color', 'border-alpha']], and: [], def: L('line', 0.09), alpha: true },
    { id: 'feature', sec: 'main', label: '기능 글자·아이콘 (선물·음악 등)', ios: [['FeatureStyle-Primary', '-ios-text-color']], and: ['theme_feature_primary_color'], def: L('text'), alpha: true },
    { id: 'feature_hl', sec: 'main', label: '기능 글자 (누를 때)', ios: [], and: ['theme_feature_primary_pressed_color'], def: L('text'), alpha: true },
    // 버튼
    { id: 'btn_bg', sec: 'button', label: '버튼 배경', ios: [['ButtonStyle-Main', 'background-color']], and: ['theme_button_background_color'], def: L('button'), alpha: true },
    { id: 'btn_hl', sec: 'button', label: '버튼 배경 (누를 때)', ios: [['ButtonStyle-Main', '-ios-highlighted-background-color']], and: ['theme_button_pressed_background_color'], def: L('text'), alpha: true },
    { id: 'btn_sel', sec: 'button', label: '버튼 배경 (선택됨)', ios: [['ButtonStyle-Main', '-ios-selected-background-color']], and: ['theme_button_selected_background_color'], def: L('text'), alpha: true },
    // 채팅방
    { id: 'chat_bg', sec: 'chat', label: '채팅방 배경색', ios: [['BackgroundStyle-ChatRoom', 'background-color']], and: ['theme_chatroom_background_color'], def: L('chatBg'), alpha: true },
    { id: 'input_bg', sec: 'chat', label: '입력창 배경', ios: [['InputBarStyle-Chat', 'background-color']], and: ['theme_chatroom_input_bar_background_color'], def: L('bg'), alpha: true },
    { id: 'input_text', sec: 'chat', label: '입력창 글자', ios: [['InputBarStyle-Chat', '-ios-button-text-color']], and: ['theme_chatroom_input_bar_color'], def: L('text'), alpha: true },
    { id: 'input_menu_bg', sec: 'chat', label: '입력창 메뉴(+) 버튼 배경', ios: [['InputBarStyle-Chat', '-ios-button-normal-background-color', '-ios-button-normal-background-alpha']], and: ['theme_chatroom_input_bar_menu_button_color'], def: L('accent', 0.08), alpha: true },
    { id: 'input_menu_fg', sec: 'chat', label: '입력창 메뉴(+) 아이콘', ios: [['InputBarStyle-Chat', '-ios-button-normal-foreground-color']], and: ['theme_chatroom_input_bar_menu_icon_color'], def: L('accent'), alpha: true },
    { id: 'input_menu_fg_hl', sec: 'chat', label: '입력창 메뉴 아이콘 (누를 때)', ios: [['InputBarStyle-Chat', '-ios-button-highlighted-foreground-color']], and: [], def: L('accent'), alpha: false },
    { id: 'send_bg', sec: 'chat', label: '전송 버튼 배경', ios: [['InputBarStyle-Chat', '-ios-send-normal-background-color']], and: ['theme_chatroom_input_bar_send_button_color'], def: L('accent'), alpha: true },
    { id: 'send_fg', sec: 'chat', label: '전송 버튼 아이콘', ios: [['InputBarStyle-Chat', '-ios-send-normal-foreground-color']], and: ['theme_chatroom_input_bar_send_icon_color'], def: H('#FFFFFF'), alpha: true },
    { id: 'send_bg_hl', sec: 'chat', label: '전송 버튼 배경 (누를 때)', ios: [['InputBarStyle-Chat', '-ios-send-highlighted-background-color']], and: [], def: L('accent'), alpha: false },
    { id: 'send_fg_hl', sec: 'chat', label: '전송 버튼 아이콘 (누를 때)', ios: [['InputBarStyle-Chat', '-ios-send-highlighted-foreground-color']], and: [], def: H('#FFFFFF'), alpha: false },
    { id: 'me_text', sec: 'bubble', label: '보낸 말풍선 글자', ios: [['MessageCellStyle-Send', '-ios-text-color']], and: ['theme_chatroom_bubble_me_color'], def: L('bubbleText'), alpha: true },
    { id: 'me_text_sel', sec: 'bubble', label: '보낸 말풍선 글자 (선택)', ios: [['MessageCellStyle-Send', '-ios-selected-text-color']], and: [], def: L('bubbleText'), alpha: false },
    { id: 'me_unread', sec: 'bubble', label: '안 읽음 숫자 (보낸)', ios: [['MessageCellStyle-Send', '-ios-unread-text-color']], and: ['theme_chatroom_unread_count_color'], def: L('accent'), alpha: true, note: '안드로이드는 보낸/받은 구분 없이 이 색 하나를 씁니다' },
    { id: 'you_text', sec: 'bubble', label: '받은 말풍선 글자', ios: [['MessageCellStyle-Receive', '-ios-text-color']], and: ['theme_chatroom_bubble_you_color'], def: L('bubbleText'), alpha: true },
    { id: 'you_text_sel', sec: 'bubble', label: '받은 말풍선 글자 (선택)', ios: [['MessageCellStyle-Receive', '-ios-selected-text-color']], and: [], def: L('bubbleText'), alpha: false },
    { id: 'you_unread', sec: 'bubble', label: '안 읽음 숫자 (받은)', ios: [['MessageCellStyle-Receive', '-ios-unread-text-color']], and: [], def: L('accent'), alpha: false },
    // 잠금화면
    { id: 'pass_bg', sec: 'passcode', label: '잠금화면 배경색', ios: [['BackgroundStyle-Passcode', 'background-color']], and: ['theme_passcode_background_color'], def: L('bg'), alpha: true },
    { id: 'pass_title', sec: 'passcode', label: '잠금화면 안내 글자', ios: [['LabelStyle-PasscodeTitle', '-ios-text-color']], and: ['theme_passcode_color'], def: L('text'), alpha: true },
    { id: 'keypad_bg', sec: 'passcode', label: '키패드 배경', ios: [['PasscodeStyle', '-ios-keypad-background-color']], and: ['theme_passcode_keypad_background_color'], def: L('bg'), alpha: true },
    { id: 'keypad_text', sec: 'passcode', label: '키패드 숫자', ios: [['PasscodeStyle', '-ios-keypad-text-normal-color']], and: ['theme_passcode_keypad_color'], def: L('accent'), alpha: true },
    { id: 'keypad_text_hl', sec: 'passcode', label: '키패드 숫자 (누를 때)', ios: [], and: ['theme_passcode_keypad_pressed_color'], def: H('#FFFFFF'), alpha: true },
    { id: 'keypad_press_bg', sec: 'passcode', label: '키패드 누름 효과 색', ios: [], and: ['theme_passcode_keypad_pressed_background_color'], def: L('accent', 0.6), alpha: true, note: 'iOS 는 "키패드 누름 이미지"를 씁니다' },
    { id: 'pattern_line', sec: 'passcode', label: '패턴 잠금 선', ios: [], and: ['theme_passcode_pattern_line_color'], def: L('text', 0.6), alpha: true },
    // 알림 / 공유
    { id: 'noti_bg', sec: 'noti', label: '메시지 알림 배경', ios: [['BackgroundStyle-MessageNotificationBar', 'background-color']], and: ['theme_notification_background_color'], def: L('bg'), alpha: true },
    { id: 'noti_bg_hl', sec: 'noti', label: '메시지 알림 배경 (누를 때)', ios: [], and: ['theme_notification_background_pressed_color'], def: L('bg'), alpha: true },
    { id: 'noti_name', sec: 'noti', label: '메시지 알림 이름', ios: [['LabelStyle-MessageNotificationBarName', '-ios-text-color']], and: ['theme_notification_color'], def: L('text'), alpha: true },
    { id: 'noti_msg', sec: 'noti', label: '메시지 알림 내용', ios: [['LabelStyle-MessageNotificationBarMessage', '-ios-text-color']], and: [], def: L('subText'), alpha: false },
    { id: 'ds_bg', sec: 'noti', label: '바로 공유 바 배경', ios: [['BackgroundStyle-DirectShareBar', 'background-color']], and: ['theme_direct_share_background_color'], def: L('bg'), alpha: true },
    { id: 'ds_name', sec: 'noti', label: '바로 공유 바 이름', ios: [['LabelStyle-DirectShareBarName', '-ios-text-color']], and: ['theme_direct_share_color'], def: L('text'), alpha: true },
    { id: 'ds_msg', sec: 'noti', label: '바로 공유 바 내용', ios: [['LabelStyle-DirectShareBarMessage', '-ios-text-color']], and: [], def: L('subText'), alpha: false },
    { id: 'ds_btn', sec: 'noti', label: '바로 공유 바 버튼', ios: [], and: ['theme_direct_share_button_color'], def: L('text'), alpha: true },
    // 테마 앱(안드로이드) 자체 화면
    { id: 'statusbar', sec: 'app', label: '테마 앱 상태바 색', ios: [], and: ['statusBarColor'], def: L('bg'), alpha: true },
    { id: 'action_border', sec: 'app', label: '"테마 적용하기" 버튼 테두리', ios: [], and: ['actionButtonBorderColor'], def: H('#000000', 0.14), alpha: true },
    { id: 'action_pressed', sec: 'app', label: '"테마 적용하기" 버튼 누를 때', ios: [], and: ['actionButtonPressedColor'], def: H('#F6F6F6'), alpha: true },
  ];
  // FeatureStyle 는 별도 행(feature)이 담당 — main_title 의 skip 표기는 제거
  COLORS.forEach((c) => { c.ios = c.ios.filter((x) => x[3] !== 'skip'); });

  const SECTIONS = {
    tabbar: '탭바', header: '헤더', main: '목록 화면', button: '버튼', chat: '채팅방 · 입력창', bubble: '말풍선 글자',
    passcode: '잠금화면', noti: '알림 · 바로 공유', app: '테마 앱 화면 (안드로이드)',
  };

  /* ---------- 이미지 ---------- */
  const TABS = [
    { k: 'friends', label: '친구', ios: 'Friends', and: 'friends' },
    { k: 'chats', label: '채팅', ios: 'Chats', and: 'chats' },
    { k: 'now', label: '오픈채팅 / 지금', ios: 'Now', and: 'now' },
    { k: 'shopping', label: '쇼핑', ios: 'Shopping', and: 'shopping' },
    { k: 'more', label: '더보기', ios: 'More', and: 'more' },
    { k: 'call', label: '통화', ios: 'Call', and: 'call' },
    { k: 'local', label: '지역 (일부 국가)', ios: 'Local', and: 'local' },
    { k: 'piccoma', label: '픽코마 (일본)', ios: 'Piccoma', and: 'piccoma' },
  ];

  const I = (platform, path, w, h, extra) => Object.assign({ p: platform, path, w, h }, extra || {});
  const ASSETS = [];
  const add = (a) => { ASSETS.push(a); return a; };

  add({ id: 'icon', sec: 'basic', label: '테마 아이콘', kind: 'icon', hint: '테마 목록·앱 아이콘 (정사각형 권장 432×432 이상)', gen: 'themeIcon', outs: [
    I('ios', 'Images/commonIcoTheme.png', 432, 432),
    ...[['mdpi', 48, 108], ['hdpi', 72, 162], ['xhdpi', 96, 216], ['xxhdpi', 144, 324], ['xxxhdpi', 192, 432]].flatMap(([d, s, b]) => [
      I('and', `res/mipmap-${d}/ic_launcher.png`, s, s, { opaque: true }),
      I('and', `res/mipmap-${d}/ic_launcher_round.png`, s, s, { opaque: true, round: true }),
      I('and', `res/mipmap-${d}/ic_launcher_background.png`, b, b, { adaptive: 'bg' }),
      I('and', `res/mipmap-${d}/ic_launcher_foreground.png`, b, b, { adaptive: 'fg' }),
    ]),
    I('and', 'res/drawable-xxhdpi/ic_launcher.png', 192, 192, { opaque: true }),
    I('and', 'res/drawable-xxhdpi/ic_launcher_round.png', 192, 192, { opaque: true, round: true }),
    I('and', 'res/drawable-xxhdpi/ic_launcher_background.png', 432, 432, { adaptive: 'bg' }),
    I('and', 'res/drawable-xxhdpi/ic_launcher_foreground.png', 432, 432, { adaptive: 'fg' }),
  ] });

  add({ id: 'splash', sec: 'basic', label: '테마 앱 첫 화면 (안드로이드)', kind: 'photo', hint: '테마 APK 를 열면 보이는 화면. 세로 이미지 권장 (1440×2560)', gen: 'splash', outs: [
    I('and', 'res/drawable-xhdpi/theme_splash_image.png', 720, 1280),
    I('and', 'res/drawable-xxhdpi/theme_splash_image.png', 1440, 2560),
    I('and', 'res/drawable-sw600dp-xxhdpi/theme_splash_image.png', 1440, 2560),
  ] });
  add({ id: 'splash_land', sec: 'basic', label: '테마 앱 첫 화면 - 가로 (안드로이드)', kind: 'photo', hint: '비워 두면 세로 이미지를 가로로 잘라 씁니다', gen: 'splashLand', fallback: 'splash', outs: [
    I('and', 'res/drawable-land-xhdpi/theme_splash_image.png', 1280, 720),
    I('and', 'res/drawable-land-xxhdpi/theme_splash_image.png', 2560, 1440),
    I('and', 'res/drawable-sw600dp-land-xxhdpi/theme_splash_image.png', 2560, 1440),
  ] });

  add({ id: 'main_bg', sec: 'bg', label: '메인 배경 (친구·채팅 목록)', kind: 'photo', hint: '세로 1:2 비율 권장 (1125×2250)', gen: 'solid:main_bg', outs: [
    I('ios', 'Images/mainBgImage@3x.png', 1125, 2250),
    I('and', 'res/drawable-xxhdpi/theme_background_image.png', 1440, 2880),
    I('and', 'res/drawable-sw600dp-xxhdpi/theme_background_image.png', 1440, 2880),
  ] });
  add({ id: 'chat_bg', sec: 'bg', label: '채팅방 배경', kind: 'photo', hint: '세로 1:2 비율 권장 (1125×2250)', gen: 'solid:chat_bg', outs: [
    I('ios', 'Images/chatroomBgImage@3x.png', 1125, 2250),
    I('and', 'res/drawable-xxhdpi/theme_chatroom_background_image.png', 1440, 2880),
    I('and', 'res/drawable-sw600dp-xxhdpi/theme_chatroom_background_image.png', 1440, 2880),
  ] });
  add({ id: 'pass_bg', sec: 'bg', label: '잠금화면 배경', kind: 'photo', hint: '정사각형 권장 (1440×1440)', gen: 'solid:pass_bg', outs: [
    I('ios', 'Images/passcodeBgImage@3x.png', 1200, 1200),
    I('and', 'res/drawable-xxhdpi/theme_passcode_background_image.png', 1440, 1440),
    I('and', 'res/drawable-sw600dp-xxhdpi/theme_passcode_background_image.png', 1440, 1440),
  ] });
  add({ id: 'tabbar_bg', sec: 'tab', label: '탭바 배경', kind: 'photo', hint: '가로로 긴 이미지 (1440×212 권장). 비워 두면 탭바 배경색으로 채웁니다', gen: 'tabbarBg', outs: [
    I('ios', 'Images/maintabBgImage@3x.png', 1410, 147),
    I('and', 'res/drawable-xxhdpi/theme_maintab_cell_image.9.png', 1440, 212, { nine: 'tabbar' }),
    I('and', 'res/drawable-sw600dp-xxhdpi/theme_maintab_cell_image.9.png', 1440, 212, { nine: 'tabbar' }),
  ] });

  for (const t of TABS) {
    for (const sel of [false, true]) {
      add({
        id: `tab_${t.k}${sel ? '_sel' : ''}`, sec: 'tab', tab: t.k, selected: sel,
        label: `${t.label} 탭 아이콘${sel ? ' (선택)' : ''}`, kind: 'icon', hint: '정사각형 114×114 이상, 투명 배경 PNG 권장',
        gen: `tabIcon:${t.k}:${sel ? 1 : 0}`, fallback: sel ? null : null,
        outs: [
          I('ios', `Images/maintabIco${t.ios}${sel ? 'Selected' : ''}@3x.png`, 114, 114),
          I('and', `res/drawable-xxhdpi/theme_maintab_ico_${t.and}${sel ? '_focused' : ''}_image.png`, 114, 114),
          I('and', `res/drawable-sw600dp-xxxhdpi/theme_maintab_ico_${t.and}${sel ? '_focused' : ''}_image.png`, 152, 152),
        ],
      });
    }
  }

  /* 말풍선: 이미지 원본 크기 그대로 @3x / xxhdpi 로 사용 */
  const BUBBLES = [
    { k: 'send01', label: '보낸 말풍선 (첫 메시지)', side: 'send', tail: true, ios: 'chatroomBubbleSend01', and: 'theme_chatroom_bubble_me_01_image' },
    { k: 'send02', label: '보낸 말풍선 (이어지는 메시지)', side: 'send', tail: false, ios: 'chatroomBubbleSend02', and: 'theme_chatroom_bubble_me_02_image' },
    { k: 'recv01', label: '받은 말풍선 (첫 메시지)', side: 'recv', tail: true, ios: 'chatroomBubbleReceive01', and: 'theme_chatroom_bubble_you_01_image' },
    { k: 'recv02', label: '받은 말풍선 (이어지는 메시지)', side: 'recv', tail: false, ios: 'chatroomBubbleReceive02', and: 'theme_chatroom_bubble_you_02_image' },
  ];
  for (const b of BUBBLES) {
    add({ id: 'bubble_' + b.k, sec: 'bubble', bubble: b.k, label: b.label, kind: 'bubble', gen: 'bubble:' + b.k, outs: [
      I('ios', `Images/${b.ios}@3x.png`, 0, 0, { native: true }),
      I('and', `res/drawable-xxhdpi/${b.and}.9.png`, 0, 0, { native: true, nine: 'bubble' }),
    ] });
    add({ id: 'bubble_' + b.k + '_sel', sec: 'bubble', bubble: b.k, selectedOf: 'bubble_' + b.k, label: b.label + ' - 길게 눌렀을 때 (iOS)', kind: 'bubble', gen: 'bubbleSel:' + b.k, outs: [
      I('ios', `Images/${b.ios}Selected@3x.png`, 0, 0, { native: true, sameSizeAs: 'bubble_' + b.k }),
    ] });
  }

  for (let n = 1; n <= 4; n++) {
    for (const sel of [false, true]) {
      add({
        id: `pass_${n}${sel ? '_sel' : ''}`, sec: 'passcode', label: `비밀번호 ${n}번째 칸${sel ? ' (입력됨)' : ' (빈 칸)'}`, kind: 'icon',
        hint: '132×132 권장', gen: `bullet:${n}:${sel ? 1 : 0}`, fallback: n > 1 ? `pass_1${sel ? '_sel' : ''}` : null,
        outs: [
          I('ios', `Images/passcodeImgCode0${n}${sel ? 'Selected' : ''}@3x.png`, 132, 132),
          I('and', `res/drawable-xxhdpi/theme_passcode_0${n}${sel ? '_checked' : ''}_image.png`, 132, 132),
        ],
      });
    }
  }
  add({ id: 'keypad_pressed', sec: 'passcode', label: '키패드 누름 이미지 (iOS)', kind: 'icon', hint: '180×180 권장', gen: 'keypadPressed', outs: [
    I('ios', 'Images/passcodeKeypadPressed@3x.png', 180, 180),
  ] });
  add({ id: 'profile', sec: 'etc', label: '기본 프로필 이미지', kind: 'icon', hint: '프로필 사진이 없는 친구에게 보이는 이미지 (정사각형)', gen: 'profile', outs: [
    I('ios', 'Images/profileImg01@3x.png', 360, 360),
    I('and', 'res/drawable-xxhdpi/theme_profile_01_image.png', 240, 240),
  ] });
  add({ id: 'addfriend', sec: 'etc', label: '친구 추가 버튼 (안드로이드)', kind: 'icon', hint: '126×102', gen: 'addFriend:0', outs: [
    I('and', 'res/drawable-xxhdpi/theme_find_add_friend_button_image.png', 126, 102),
  ] });
  add({ id: 'addfriend_sel', sec: 'etc', label: '친구 추가 버튼 - 누를 때 (안드로이드)', kind: 'icon', hint: '126×102', gen: 'addFriend:1', outs: [
    I('and', 'res/drawable-xxhdpi/theme_find_add_friend_button_pressed_image.png', 126, 102),
  ] });

  const ASSET_SECTIONS = { basic: '기본', bg: '배경 이미지', tab: '탭바 · 탭 아이콘', bubble: '말풍선', passcode: '잠금화면', etc: '기타' };

  /* 안드로이드 테마 앱 문자열 (언어별) */
  const STRINGS = [
    { k: 'apply', label: '"테마 적용" 버튼 글자', def: { def: 'Apply Now', ko: '테마 적용하기', ja: 'テーマを設定' } },
    { k: 'install_kakaotalk', label: '"카카오톡 설치" 버튼 글자', def: { def: 'Install KakaoTalk', ko: '카카오톡 설치', ja: 'カカオトークインストール' } },
  ];

  KTM.spec = { PALETTE, COLORS, SECTIONS, ASSETS, ASSET_SECTIONS, TABS, BUBBLES, STRINGS };
})(typeof window !== 'undefined' ? window : globalThis);
