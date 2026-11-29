/* 도트 동물 그림: 고양이 몸(걷기·앉기), 고양이·강아지·다른 동물 얼굴, 기본 도트 아이콘
 * 모든 그림은 작은 캔버스에 한 칸=한 점으로 그리고, 둘레 외곽선은 자동으로 칠함 */
(function (G) {
  'use strict';
  const KTM = G.KTM = G.KTM || {};

  const EYE = '#2a2130', PINK = '#f4a3a3', NOSE = '#f08a96', MOUTH = '#6b3f3f', OUTLINE = '#3a2a26';
  const DOG_NOSE = '#2a2024', TONGUE = '#ff8fa3', WHITE = '#ffffff';

  /* 그림 그리기: 사방 PAD 칸 여유를 두고 그린 뒤 외곽선을 칠하고, 그림이 있는 부분만 남기고 자름.
   * 그래서 귀·털이 캔버스 가장자리에 닿아도 외곽선이 잘리지 않음 */
  const PAD = 6;
  function make(w, h, paint, outline) {
    const W = w + PAD * 2, H = h + PAD * 2;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d');
    const P = (col, x, y, ww = 1, hh = 1) => { g.fillStyle = col; g.fillRect(x + PAD, y + PAD, ww, hh); };
    const has = (x, y) => g.getImageData(x + PAD, y + PAD, 1, 1).data[3] > 0;
    paint(P, has);
    const d = g.getImageData(0, 0, W, H), a = d.data, src = new Uint8Array(W * H);
    for (let i = 0; i < src.length; i++) src[i] = a[i * 4 + 3] > 0 ? 1 : 0;
    const n = parseInt((outline || OUTLINE).slice(1), 16), rgb = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    let x0 = W, y0 = H, x1 = -1, y1 = -1;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (outline !== 'none' && !src[i] && ((x > 0 && src[i - 1]) || (x < W - 1 && src[i + 1]) || (y > 0 && src[i - W]) || (y < H - 1 && src[i + W]))) {
        a[i * 4] = rgb[0]; a[i * 4 + 1] = rgb[1]; a[i * 4 + 2] = rgb[2]; a[i * 4 + 3] = 255;
      }
      if (a[i * 4 + 3] > 0) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    }
    g.putImageData(d, 0, 0);
    if (x1 < 0) return c;
    const out = document.createElement('canvas'); out.width = x1 - x0 + 1; out.height = y1 - y0 + 1;
    out.getContext('2d').drawImage(c, -x0, -y0);
    return out;
  }

  /* ---------- 고양이 몸 (보내 주신 해월도 고양이 도트, 22×18, 오른쪽을 봄) ---------- */
  const CAT_COLORS = {
    cheese: { label: '노랑이', body: '#f2b84b', dark: '#d9952e', light: '#fbe0a0', belly: '#fff3dc' },
    mackerel: { label: '고등어', body: '#8f99a6', dark: '#5f6875', light: '#b8c0ca', belly: '#f4f4f4', stripes: true },
    calico: { label: '삼색이', body: '#fbf6ee', dark: '#d9792e', light: '#ffffff', belly: '#ffffff', patches: '#3a3030' },
    p_cheese: { label: '치즈', body: '#f4a640', dark: '#d07f22', light: '#ffd28a', belly: '#fff6e4', stripes: true },
    p_tuxedo: { label: '턱시도', body: '#2f2c33', dark: '#18161b', light: '#55505c', belly: '#ffffff' },
    p_gray: { label: '회색', body: '#a9b0bb', dark: '#7d8590', light: '#cfd4db', belly: '#eef0f3' },
  };
  function catBody(al, frame, sit) {
    return make(22, 18, (P) => {
      const lg = frame % 2;
      P(al.body, 3, 4, 2, 6); P(al.body, 2, 2, 2, 3); if (al.stripes) P(al.dark, 3, 6, 2, 1);
      if (sit) { P(al.body, 5, 8, 9, 7); P(al.belly, 9, 10, 4, 5); }
      else {
        P(al.body, 4, 8, 11, 5); P(al.belly, 6, 11, 7, 2);
        P(al.dark, 5, 13, 2, 2 - lg); P(al.dark, 12, 13, 2, 1 + lg); P(al.body, 7, 13, 2, 1 + lg); P(al.body, 10, 13, 2, 2 - lg);
      }
      if (al.stripes) { P(al.dark, 7, 8, 1, 3); P(al.dark, 10, 8, 1, 3); }
      if (al.patches) { P(al.patches, 6, 8, 3, 2); P(al.dark, 11, 9, 3, 2); }
      const hx = 12, hy = 4;
      P(al.body, hx, hy, 8, 7); P(al.light, hx + 1, hy + 1, 3, 1);
      P(al.body, hx, hy - 2, 2, 2); P(al.body, hx + 6, hy - 2, 2, 2);
      P(PINK, hx + 1, hy - 1); P(PINK, hx + 6, hy - 1);
      P(al.belly, hx + 3, hy + 4, 4, 2); P(NOSE, hx + 4, hy + 4);
      if (al.patches) { P(al.patches, hx, hy, 3, 2); P(al.dark, hx + 5, hy, 3, 2); }
      P(EYE, hx + 2, hy + 3, 1, 2); P(EYE, hx + 5, hy + 3, 1, 2);
      P(PINK, hx + 1, hy + 5); P(PINK, hx + 6, hy + 5);
    });
  }

  /* ---------- 고양이 얼굴 (20×18, 정면) ---------- */
  const CAT_FACES = {
    cheese: CAT_COLORS.cheese, mackerel: CAT_COLORS.mackerel, calico: CAT_COLORS.calico,
    tuxedo: Object.assign({}, CAT_COLORS.p_tuxedo, { tux: true }), gray: CAT_COLORS.p_gray,
    white: { label: '흰냥이', body: '#ffffff', dark: '#e6e2dc', light: '#ffffff', belly: '#ffffff' },
    black: { label: '까망이', body: '#2b2830', dark: '#151318', light: '#45414c', belly: '#3a3640', yellowEyes: true },
    siamese: { label: '샴', body: '#f3e6d2', dark: '#6b4a3a', light: '#fff7ea', belly: '#f8efe2', point: true },
  };
  function catFace(al) {
    return make(20, 18, (P) => {
      const earCol = al.point ? al.dark : al.body;
      for (let i = 0; i < 4; i++) { P(al.patches ? al.patches : earCol, 4, 1 + i, i + 1, 1); P(al.patches ? al.dark : earCol, 15 - i, 1 + i, i + 1, 1); }
      P(PINK, 5, 3); P(PINK, 5, 4, 2, 1); P(PINK, 14, 3); P(PINK, 13, 4, 2, 1);
      P(al.body, 4, 5, 12, 10); P(al.body, 3, 6, 14, 8); P(al.body, 5, 15, 10, 1);
      P(al.light, 6, 6, 3, 1);
      if (al.stripes) { P(al.dark, 8, 5, 1, 2); P(al.dark, 11, 5, 1, 2); P(al.dark, 9, 5, 2, 1); P(al.dark, 3, 9, 2, 1); P(al.dark, 15, 9, 2, 1); P(al.dark, 3, 11, 2, 1); P(al.dark, 15, 11, 2, 1); }
      if (al.patches) { P(al.patches, 4, 5, 4, 3); P(al.patches, 3, 6, 2, 3); P(al.dark, 12, 5, 4, 3); P(al.dark, 15, 6, 2, 3); }
      if (al.tux) { P(al.belly, 9, 6, 2, 4); P(al.belly, 6, 10, 8, 5); P(al.belly, 7, 15, 6, 1); }
      if (al.point) { P(al.dark, 6, 10, 8, 5); P(al.dark, 7, 15, 6, 1); }
      P(al.point ? '#f3e6d2' : al.belly, 7, 11, 6, 3); P(al.point ? '#f3e6d2' : al.belly, 8, 14, 4, 1);
      const eye = al.yellowEyes ? '#f2d14b' : al.point ? '#5fa8e8' : EYE;
      P(eye, 6, 9, 2, 2); P(eye, 12, 9, 2, 2);
      if (al.yellowEyes || al.point) { P(EYE, 7, 9, 1, 2); P(EYE, 12, 9, 1, 2); }
      P(WHITE, 6, 9); P(WHITE, 12, 9);
      P(NOSE, 9, 11, 2, 1);
      P(MOUTH, 8, 12); P(MOUTH, 11, 12); P(MOUTH, 9, 13, 2, 1);
      P(PINK, 4, 11, 2, 1); P(PINK, 14, 11, 2, 1);
    });
  }

  /* ---------- 강아지 얼굴 (22×20, 정면) ---------- */
  const DOGS = {
    maltese: { label: '말티즈', fur: '#fffdf8', shade: '#efe6da', muzzle: '#ffffff', ear: 'long', earCol: '#f4ece1', bow: '#ff8fb1', topknot: true },
    poodle: { label: '푸들', fur: '#c27a45', shade: '#a3602f', muzzle: '#d99464', ear: 'fluffy', curly: true },
    bichon: { label: '비숑', fur: '#ffffff', shade: '#ece6dd', muzzle: '#ffffff', ear: 'fluffy', curly: true, round: true },
    pomeranian: { label: '포메라니안', fur: '#f2a65a', shade: '#d98a3d', muzzle: '#fde0bd', ear: 'small', fluff: true },
    shiba: { label: '시바', fur: '#e39a4f', shade: '#c47a33', muzzle: '#fff4e4', ear: 'point', cheeks: '#fff4e4', brows: true },
    corgi: { label: '웰시코기', fur: '#e8a55c', shade: '#c9853e', muzzle: '#ffffff', ear: 'big', blaze: true },
    golden: { label: '골든 리트리버', fur: '#e9b766', shade: '#cf9a4a', muzzle: '#f6d79d', ear: 'flop', tongue: true },
    beagle: { label: '비글', fur: '#c98a4b', shade: '#7a4a2a', muzzle: '#ffffff', ear: 'long', earCol: '#7a4a2a', blaze: true },
    dachshund: { label: '닥스훈트', fur: '#9a5530', shade: '#6e3a1f', muzzle: '#b06a40', ear: 'long', earCol: '#6e3a1f' },
    husky: { label: '허스키', fur: '#6f7784', shade: '#4f5662', muzzle: '#ffffff', ear: 'point', mask: true, eye: '#5fb0ff' },
    chihuahua: { label: '치와와', fur: '#e8c08a', shade: '#cfa36a', muzzle: '#f7dfba', ear: 'huge' },
    frenchie: { label: '프렌치불독', fur: '#d9b48a', shade: '#b48d62', muzzle: '#f3e2cc', ear: 'bat', flat: true, blaze: true },
    shihtzu: { label: '시츄', fur: '#ffffff', shade: '#9a6a43', muzzle: '#ffffff', ear: 'long', earCol: '#9a6a43', topknot: true, bow: '#7fc7ff', patch: '#9a6a43' },
    jindo: { label: '진돗개', fur: '#fffaf2', shade: '#e8dcc8', muzzle: '#ffffff', ear: 'point' },
  };
  function dogFace(o) {
    return make(22, 20, (P, has) => {
      const ear = o.earCol || o.shade;
      // 귀 (머리보다 먼저 그려 머리가 귀 아래를 덮음)
      if (o.ear === 'point' || o.ear === 'big' || o.ear === 'huge') {
        const n = o.ear === 'huge' ? 7 : o.ear === 'big' ? 6 : 5, top = 5 - n + 1;
        for (let i = 0; i < n; i++) {
          const wd = Math.min(i + 1, 5);
          const sh = o.ear === 'huge' ? Math.floor(i / 2) : 0;   // 치와와는 귀가 바깥으로 벌어짐
          P(o.fur, 5 - sh, top + i, wd, 1);
          P(o.fur, 17 + sh - wd, top + i, wd, 1);                // 가운데(10.5) 기준 좌우 대칭
        }
        P(PINK, 6, top + n - 3, 1, 2); P(PINK, 7, top + n - 2); P(PINK, 15, top + n - 3, 1, 2); P(PINK, 14, top + n - 2);
      } else if (o.ear === 'small') {
        P(o.shade, 5, 2, 2, 1); P(o.shade, 5, 3, 3, 1); P(o.shade, 15, 2, 2, 1); P(o.shade, 14, 3, 3, 1);
      } else if (o.ear === 'bat') {
        P(o.fur, 3, 1, 3, 5); P(o.fur, 4, 0, 2, 1); P(o.fur, 16, 1, 3, 5); P(o.fur, 16, 0, 2, 1);
        P(PINK, 4, 2, 1, 3); P(PINK, 17, 2, 1, 3);
      } else if (o.ear === 'flop') {
        P(ear, 2, 6, 3, 7); P(ear, 3, 5, 2, 1); P(ear, 3, 13, 2, 1); P(ear, 17, 6, 3, 7); P(ear, 17, 5, 2, 1); P(ear, 17, 13, 2, 1);
      } else if (o.ear === 'long') {
        P(ear, 1, 6, 4, 10); P(ear, 2, 16, 3, 1); P(ear, 2, 5, 3, 1); P(ear, 17, 6, 4, 10); P(ear, 17, 16, 3, 1); P(ear, 17, 5, 3, 1);
      }
      // 머리
      if (o.ear === 'fluffy') {
        P(o.fur, 6, 1, 10, 1); P(o.fur, 4, 2, 14, 2); P(o.fur, 3, 4, 16, 12); P(o.fur, 4, 16, 14, 2); P(o.fur, 6, 18, 10, 1);
        P(o.fur, 0, 7, 4, 9); P(o.fur, 1, 6, 2, 1); P(o.fur, 18, 7, 4, 9); P(o.fur, 19, 6, 2, 1);
        if (o.round) { P(o.fur, 2, 5, 18, 10); }
      } else {
        P(o.fur, 5, 5, 12, 11); P(o.fur, 4, 6, 14, 9); P(o.fur, 6, 16, 10, 1);
        if (o.fluff) { P(o.fur, 3, 7, 16, 8); P(o.fur, 4, 15, 14, 2); P(o.fur, 6, 17, 10, 1); P(o.fur, 6, 4, 10, 1); }
      }
      if (o.curly) {
        // 곱슬 털 무늬: 털이 있는 칸에만, 얼굴 가운데는 비움
        for (let y = 1; y < 19; y++) for (let x = 0; x < 22; x++) {
          if ((x * 3 + y * 2) % 5 !== 0 || (x >= 6 && x <= 15 && y >= 7 && y <= 17)) continue;
          if (has(x, y) && has(x - 1, y) && has(x + 1, y) && has(x, y - 1) && has(x, y + 1)) P(o.shade, x, y);
        }
      }
      if (o.topknot) { P(o.fur, 8, 2, 6, 3); P(o.fur, 9, 1, 4, 1); }
      if (o.patch) { P(o.patch, 5, 6, 4, 4); P(o.patch, 13, 6, 4, 4); }
      if (o.bow) { P(o.bow, 8, 1, 2, 2); P(o.bow, 12, 1, 2, 2); P(o.bow, 10, 2, 2, 1); }
      if (o.brows) { P(o.cheeks, 7, 7, 2, 1); P(o.cheeks, 13, 7, 2, 1); }
      if (o.cheeks) { P(o.cheeks, 4, 11, 4, 4); P(o.cheeks, 14, 11, 4, 4); }
      if (o.mask) { P(o.muzzle, 4, 10, 14, 6); P(o.muzzle, 6, 16, 10, 1); P(o.muzzle, 10, 4, 2, 6); P(o.muzzle, 7, 7, 2, 1); P(o.muzzle, 13, 7, 2, 1); }
      if (o.blaze) { P(o.muzzle, 10, 4, 2, 7); }
      // 주둥이 · 코 · 입
      if (o.flat) { P(o.muzzle, 7, 11, 8, 4); P(o.muzzle, 8, 15, 6, 1); }
      else { P(o.muzzle, 8, 11, 6, 4); P(o.muzzle, 9, 15, 4, 1); }
      P(DOG_NOSE, 9, 11, 4, 1); P(DOG_NOSE, 10, 12, 2, 1);
      P(MOUTH, 9, 13); P(MOUTH, 12, 13); P(MOUTH, 10, 14, 2, 1);
      if (o.tongue) P(TONGUE, 10, 15, 2, 1);
      // 눈
      const eye = o.eye || EYE;
      P(eye, 7, 9, 2, 2); P(eye, 13, 9, 2, 2);
      if (o.eye) { P(EYE, 8, 9, 1, 2); P(EYE, 13, 9, 1, 2); }
      P(WHITE, 7, 9); P(WHITE, 13, 9);
      P(PINK, 5, 12, 2, 1); P(PINK, 15, 12, 2, 1);
    });
  }

  /* ---------- 다른 동물 얼굴 ---------- */
  const OTHERS = {
    rabbit: { label: '토끼', draw: (P) => {
      const f = '#ffffff', s = '#f1e7ef';
      P(f, 6, 0, 3, 7); P(f, 13, 0, 3, 7); P(PINK, 7, 1, 1, 5); P(PINK, 14, 1, 1, 5);
      P(f, 5, 6, 12, 10); P(f, 4, 7, 14, 8); P(f, 6, 16, 10, 1); P(s, 6, 7, 3, 1);
      P(EYE, 7, 10, 2, 2); P(EYE, 13, 10, 2, 2); P(WHITE, 7, 10); P(WHITE, 13, 10);
      P(NOSE, 10, 12, 2, 1); P(MOUTH, 9, 13); P(MOUTH, 12, 13); P(MOUTH, 10, 14, 2, 1);
      P(PINK, 5, 13, 2, 1); P(PINK, 15, 13, 2, 1);
    }, w: 22, h: 18 },
    bear: { label: '곰', draw: (P) => {
      const f = '#a8744f', t = '#e8c49a';
      P(f, 3, 2, 4, 4); P(f, 15, 2, 4, 4); P(t, 4, 3, 2, 2); P(t, 16, 3, 2, 2);
      P(f, 5, 4, 12, 12); P(f, 4, 5, 14, 10); P(f, 6, 16, 10, 1);
      P(t, 8, 11, 6, 4); P(t, 9, 15, 4, 1);
      P(EYE, 7, 9, 2, 2); P(EYE, 13, 9, 2, 2); P(WHITE, 7, 9); P(WHITE, 13, 9);
      P(DOG_NOSE, 9, 11, 4, 1); P(DOG_NOSE, 10, 12, 2, 1); P(MOUTH, 10, 14, 2, 1);
      P(PINK, 5, 12, 2, 1); P(PINK, 15, 12, 2, 1);
    }, w: 22, h: 18 },
    panda: { label: '판다', draw: (P) => {
      const f = '#ffffff', k = '#2b2830';
      P(k, 3, 2, 4, 4); P(k, 15, 2, 4, 4);
      P(f, 5, 4, 12, 12); P(f, 4, 5, 14, 10); P(f, 6, 16, 10, 1);
      P(k, 6, 8, 4, 4); P(k, 12, 8, 4, 4); P(WHITE, 8, 9); P(WHITE, 13, 9); P(EYE, 7, 10, 1, 1); P(EYE, 14, 10, 1, 1);
      P(k, 10, 12, 2, 1); P(MOUTH, 9, 13); P(MOUTH, 12, 13); P(PINK, 5, 13, 2, 1); P(PINK, 15, 13, 2, 1);
    }, w: 22, h: 18 },
    hamster: { label: '햄스터', draw: (P) => {
      const f = '#f2b26b', w = '#fff5e6';
      P(f, 4, 2, 3, 3); P(f, 15, 2, 3, 3); P(PINK, 5, 3); P(PINK, 16, 3);
      P(f, 5, 3, 12, 13); P(f, 3, 5, 16, 10); P(f, 2, 8, 18, 6); P(f, 5, 16, 12, 1);
      P(w, 3, 10, 5, 5); P(w, 14, 10, 5, 5); P(w, 8, 11, 6, 6); P(w, 10, 5, 2, 4);
      P(EYE, 7, 8, 2, 2); P(EYE, 13, 8, 2, 2); P(WHITE, 7, 8); P(WHITE, 13, 8);
      P(NOSE, 10, 11, 2, 1); P(MOUTH, 9, 12); P(MOUTH, 12, 12); P(PINK, 4, 11, 2, 1); P(PINK, 16, 11, 2, 1);
    }, w: 22, h: 18 },
    chick: { label: '병아리', draw: (P) => {
      const f = '#ffd84d', s = '#ffeb99', b = '#ff9f43';
      P(f, 10, 1, 2, 2); P(f, 9, 2, 1, 1);
      P(f, 6, 3, 10, 12); P(f, 5, 4, 12, 10); P(f, 4, 6, 14, 7); P(f, 7, 15, 8, 1); P(s, 7, 4, 3, 1);
      P(EYE, 7, 8, 2, 2); P(EYE, 13, 8, 2, 2); P(WHITE, 7, 8); P(WHITE, 13, 8);
      P(b, 10, 10, 2, 1); P(b, 9, 11, 4, 1); P(b, 10, 12, 2, 1); P(PINK, 5, 11, 2, 1); P(PINK, 15, 11, 2, 1);
    }, w: 22, h: 18 },
    fox: { label: '여우', draw: (P) => {
      const f = '#f0883e', w = '#ffffff', k = '#3a2a26';
      for (let i = 0; i < 5; i++) { P(f, 4, 1 + i, i + 1, 1); P(f, 17 - i, 1 + i, i + 1, 1); }
      P(k, 4, 1, 1, 2); P(k, 17, 1, 1, 2);
      P(f, 5, 5, 12, 9); P(f, 4, 6, 14, 6); P(w, 4, 10, 5, 3); P(w, 13, 10, 5, 3); P(w, 7, 12, 8, 3); P(w, 9, 15, 4, 1); P(f, 6, 12, 1, 1);
      P(EYE, 7, 8, 2, 2); P(EYE, 13, 8, 2, 2); P(WHITE, 7, 8); P(WHITE, 13, 8);
      P(DOG_NOSE, 10, 13, 2, 1); P(PINK, 5, 11, 1, 1); P(PINK, 16, 11, 1, 1);
    }, w: 22, h: 18 },
  };

  /* ---------- 강아지·다른 동물 몸 전체 (고양이 몸과 같은 틀, 오른쪽을 봄) ----------
   * ear: point|big|flop|long|fluffy|bunny|round, tail: curl|wag|puff|stub|brush|none */
  const BODIES = {
    maltese: { label: '말티즈', body: '#fffdf8', dark: '#e9e0d3', light: '#ffffff', belly: '#ffffff', ear: 'long', tail: 'puff', bow: '#ff8fb1', dog: true },
    poodle: { label: '푸들', body: '#c27a45', dark: '#a3602f', light: '#d99464', belly: '#d99464', ear: 'fluffy', tail: 'puff', curly: true, dog: true },
    bichon: { label: '비숑', body: '#ffffff', dark: '#ece6dd', light: '#ffffff', belly: '#ffffff', ear: 'fluffy', tail: 'puff', curly: true, dog: true },
    pomeranian: { label: '포메라니안', body: '#f2a65a', dark: '#d98a3d', light: '#fde0bd', belly: '#fde0bd', ear: 'point', tail: 'curl', fluff: true, dog: true },
    shiba: { label: '시바', body: '#e39a4f', dark: '#c47a33', light: '#fff4e4', belly: '#fff4e4', ear: 'point', tail: 'curl', dog: true },
    corgi: { label: '웰시코기', body: '#e8a55c', dark: '#c9853e', light: '#ffffff', belly: '#ffffff', ear: 'big', tail: 'none', short: true, blaze: true, dog: true },
    golden: { label: '골든 리트리버', body: '#e9b766', dark: '#cf9a4a', light: '#f6d79d', belly: '#f6d79d', ear: 'flop', tail: 'wag', tongue: true, dog: true },
    beagle: { label: '비글', body: '#c98a4b', dark: '#7a4a2a', light: '#ffffff', belly: '#ffffff', ear: 'long', earCol: '#7a4a2a', tail: 'wag', tailTip: '#ffffff', saddle: '#3a2a26', blaze: true, dog: true },
    dachshund: { label: '닥스훈트', body: '#9a5530', dark: '#6e3a1f', light: '#b06a40', belly: '#b06a40', ear: 'long', earCol: '#6e3a1f', tail: 'wag', short: true, long: 3, dog: true },
    husky: { label: '허스키', body: '#6f7784', dark: '#4f5662', light: '#ffffff', belly: '#ffffff', ear: 'point', tail: 'curl', mask: true, eye: '#5fb0ff', dog: true },
    chihuahua: { label: '치와와', body: '#e8c08a', dark: '#cfa36a', light: '#f7dfba', belly: '#f7dfba', ear: 'big', tail: 'wag', dog: true },
    frenchie: { label: '프렌치불독', body: '#d9b48a', dark: '#b48d62', light: '#f3e2cc', belly: '#f3e2cc', ear: 'big', tail: 'stub', dog: true },
    shihtzu: { label: '시츄', body: '#ffffff', dark: '#9a6a43', light: '#ffffff', belly: '#ffffff', ear: 'long', earCol: '#9a6a43', tail: 'curl', bow: '#7fc7ff', saddle: '#9a6a43', dog: true },
    jindo: { label: '진돗개', body: '#fffaf2', dark: '#e8dcc8', light: '#ffffff', belly: '#ffffff', ear: 'point', tail: 'curl', dog: true },
    rabbit: { label: '토끼', body: '#ffffff', dark: '#ece4ea', light: '#ffffff', belly: '#ffffff', ear: 'bunny', tail: 'puff', short: true },
    bear: { label: '곰', body: '#a8744f', dark: '#86583a', light: '#c79066', belly: '#e8c49a', ear: 'round', tail: 'stub', dog: true },
    panda: { label: '판다', body: '#ffffff', dark: '#2b2830', light: '#ffffff', belly: '#ffffff', ear: 'round', earCol: '#2b2830', tail: 'stub', legs: '#2b2830', eyePatch: '#2b2830', dog: true },
    hamster: { label: '햄스터', body: '#f2b26b', dark: '#d9934d', light: '#fff5e6', belly: '#fff5e6', ear: 'round', tail: 'none', short: true },
    fox: { label: '여우', body: '#f0883e', dark: '#c9682a', light: '#ffffff', belly: '#ffffff', ear: 'big', tail: 'brush', legs: '#3a2a26' },
  };
  function animalBody(o, frame, sit) {
    return make(26, 22, (P, has) => {
      const L = o.long || 0, lg = frame % 2, legH = o.short ? 1 : 2;
      const fur = o.body, earC = o.earCol || o.body;
      const T = o.tailCol || fur;
      // 꼬리
      if (o.tail === 'curl') { P(T, 2, 5, 4, 3); P(T, 1, 6, 2, 2); P(o.light, 3, 6, 2, 1); P(T, 4, 7, 1, 2); }
      else if (o.tail === 'wag') { P(T, 2, 5, 2, 4); P(T, 3, 8, 2, 1); if (o.tailTip) P(o.tailTip, 2, 5, 2, 1); }
      else if (o.tail === 'puff') { P(T, 1, 7, 4, 4); P(T, 2, 6, 2, 1); }
      else if (o.tail === 'stub') { P(T, 3, 8, 2, 2); }
      else if (o.tail === 'brush') { P(T, 0, 6, 5, 4); P(T, 1, 5, 3, 1); P(WHITE, 0, 6, 2, 2); }
      // 몸
      if (sit) { P(fur, 5, 8, 9 + L, 7); P(o.belly, 9 + L, 10, 4, 5); }
      else {
        P(fur, 4, 8, 11 + L, 5); P(o.belly, 6, 11, 7 + L, 2);
        const back = o.legs || o.dark, front = o.legs || fur;
        P(back, 5, 13, 2, Math.max(1, legH - lg)); P(back, 12 + L, 13, 2, Math.max(1, legH - 1 + lg));
        P(front, 7, 13, 2, Math.max(1, legH - 1 + lg)); P(front, 10 + L, 13, 2, Math.max(1, legH - lg));
      }
      if (o.fluff) { P(fur, 4, 7, 4, 1); P(o.light, 12 + L, 9, 3, 3); }
      if (o.saddle) P(o.saddle, 6, 8, 5 + L, 2);
      if (o.legs && sit) { P(o.legs, 6, 12, 3, 3); P(o.legs, 11 + L, 13, 2, 2); }
      // 머리
      const hx = 12 + L, hy = 4;
      if (o.ear === 'fluffy') { P(fur, hx - 1, hy - 1, 10, 8); P(fur, hx - 2, hy + 2, 2, 5); P(fur, hx + 8, hy + 2, 2, 5); }
      P(fur, hx, hy, 8, 7); P(o.light, hx + 1, hy + 1, 3, 1);
      if (o.mask) { P(o.light, hx, hy + 3, 8, 4); P(o.light, hx + 3, hy, 2, 3); }
      if (o.blaze) P(o.light, hx + 3, hy, 2, 4);
      if (o.eyePatch) { P(o.eyePatch, hx + 1, hy + 2, 2, 3); P(o.eyePatch, hx + 5, hy + 2, 2, 3); }
      // 귀
      if (o.ear === 'point') { P(earC, hx, hy - 2, 2, 2); P(earC, hx + 6, hy - 2, 2, 2); P(PINK, hx + 1, hy - 1); P(PINK, hx + 6, hy - 1); }
      else if (o.ear === 'big') { P(earC, hx, hy - 3, 2, 3); P(earC, hx + 6, hy - 3, 2, 3); P(PINK, hx + 1, hy - 2, 1, 2); P(PINK, hx + 6, hy - 2, 1, 2); }
      else if (o.ear === 'flop') { P(o.earCol || o.dark, hx - 1, hy + 1, 2, 4); P(o.earCol || o.dark, hx + 7, hy + 1, 2, 4); }
      else if (o.ear === 'long') { P(o.earCol || o.dark, hx - 1, hy + 1, 2, 6); P(o.earCol || o.dark, hx + 7, hy + 1, 2, 6); }
      else if (o.ear === 'bunny') { P(fur, hx + 1, hy - 5, 2, 5); P(fur, hx + 5, hy - 5, 2, 5); P(PINK, hx + 1, hy - 4, 1, 3); P(PINK, hx + 6, hy - 4, 1, 3); }
      else if (o.ear === 'round') { P(earC, hx, hy - 1, 2, 2); P(earC, hx + 6, hy - 1, 2, 2); }
      if (o.curly) {
        for (let y = -2; y < 16; y++) for (let x = 0; x < 24; x++) {
          if ((x * 3 + y * 2) % 5 !== 0 || (x >= hx + 1 && x <= hx + 6 && y >= hy + 2 && y <= hy + 6)) continue;
          if (has(x, y) && has(x - 1, y) && has(x + 1, y) && has(x, y - 1) && has(x, y + 1)) P(o.dark, x, y);
        }
      }
      if (o.bow) { P(o.bow, hx + 1, hy - 1, 2, 1); P(o.bow, hx + 4, hy - 1, 2, 1); P(o.bow, hx + 3, hy - 1); }
      // 얼굴 (보내 주신 고양이와 같은 자리)
      P(o.belly, hx + 3, hy + 4, 4, 2);
      if (o.dog) { P(DOG_NOSE, hx + 4, hy + 4, 2, 1); P(MOUTH, hx + 4, hy + 5, 2, 1); if (o.tongue) P(TONGUE, hx + 4, hy + 6, 2, 1); }
      else P(NOSE, hx + 4, hy + 4);
      const eye = o.eye || EYE;
      if (o.eyePatch) { P(WHITE, hx + 2, hy + 3); P(WHITE, hx + 5, hy + 3); P(EYE, hx + 2, hy + 4); P(EYE, hx + 5, hy + 4); }
      else { P(eye, hx + 2, hy + 3, 1, 2); P(eye, hx + 5, hy + 3, 1, 2); }
      P(PINK, hx + 1, hy + 5); P(PINK, hx + 6, hy + 5);
    });
  }

  /* ---------- 발바닥 ---------- */
  const PAWS = {
    pink: { label: '젤리 발바닥 (분홍)', fur: '#fff7f0', pad: '#ff9db3' },
    cheese: { label: '젤리 발바닥 (치즈)', fur: '#f2b84b', pad: '#ffb3c1' },
    gray: { label: '젤리 발바닥 (회색)', fur: '#a9b0bb', pad: '#f4a3a3' },
    black: { label: '젤리 발바닥 (까망)', fur: '#2f2c33', pad: '#5a4a52' },
  };
  function paw(o) {
    return make(16, 15, (P) => {
      P(o.fur, 3, 0, 10, 1); P(o.fur, 1, 1, 14, 1); P(o.fur, 0, 2, 16, 10); P(o.fur, 1, 12, 14, 1); P(o.fur, 3, 13, 10, 1);
      for (const [x, y] of [[1, 4], [4, 2], [9, 2], [12, 4]]) { P(o.pad, x, y + 1, 3, 2); P(o.pad, x + 1, y, 1, 3); }
      P(o.pad, 5, 7, 6, 1); P(o.pad, 4, 8, 8, 3); P(o.pad, 5, 11, 6, 1);
      P('#ffffff', 5, 8, 2, 1); P('#ffffff', 2, 5);
    });
  }
  function pawPrint(col, two) {
    const one = (P, ox, oy) => {
      // 발가락 4개는 한 칸씩 띄워서, 가운데 큰 볼록살
      for (const [x, y] of [[0, 4], [4, 0], [9, 0], [13, 4]]) { P(col, ox + x, oy + y + 1, 3, 2); P(col, ox + x + 1, oy + y, 1, 3); }
      P(col, ox + 5, oy + 6, 6, 1); P(col, ox + 4, oy + 7, 8, 3); P(col, ox + 5, oy + 10, 6, 1);
    };
    return make(two ? 34 : 16, two ? 26 : 11, (P) => { one(P, 0, two ? 14 : 0); if (two) one(P, 18, 0); }, 'none');
  }

  /* ---------- 기본 도트 아이콘 (한 줄 문자열 그림) ---------- */
  const ROWS = {
    heart: { label: '하트', pal: { r: '#ff5c8a', w: '#ffd0de' }, line: '#7a2140', rows: [
      '.rr...rr.', 'rrrr.rrrr', 'rwrrrrrrr', 'rwrrrrrrr', 'rrrrrrrrr', '.rrrrrrr.', '..rrrrr..', '...rrr...', '....r....'] },
    star: { label: '별', pal: { y: '#ffd23f', w: '#fff3b8' }, line: '#8a5a00', rows: [
      '.....y.....', '....yyy....', '....ywy....', 'yyyyyyyyyyy', '.yyyyyyyyy.', '..yyyyyyy..', '..yyyyyyy..', '.yyyy.yyyy.', '.yyy...yyy.', '.y.......y.'] },
    planet: { label: '우주 행성', pal: { v: '#9b7bff', w: '#d8ccff', y: '#ffd23f' }, line: '#3d2a80', rows: [
      '.........yy', '...vvvv.yy.', '..vvvvvvy..', '.vvwvvvyvv.', '.vvvvvyvvv.', '.vvvvyvvvv.', '.vvvyvvvvv.', '..vyvvvvv..', '.yyvvvv....', 'yy.........'] },
    rocket: { label: '로켓', pal: { w: '#ffffff', r: '#ff5b5b', b: '#5bb8ff', o: '#ffb84d' }, line: '#2d3550', rows: [
      '.....r.....', '....rrr....', '...wwwww...', '...wwbww...', '...wbbbw...', '...wwbww...', '...wwwww...', '..rwwwwwr..', '.rrwwwwwrr.', '.r.wwwww.r.', '....ooo....', '.....o.....'] },
    moon: { label: '달', pal: { y: '#ffe27a' }, line: '#8a6a00', rows: [
      '...yyyy..', '.yyyy....', '.yyy.....', 'yyy......', 'yyy......', 'yyy......', '.yyy.....', '.yyyy..y.', '...yyyyy.'] },
    cloud: { label: '구름', pal: { w: '#ffffff', b: '#d6ecff' }, line: '#6a8fb3', rows: [
      '...www.....', '..wwwww.ww.', '.wwwwwwwwww', 'wwwwwwwwwww', 'wwwwwwwwwww', '.bbbbbbbbb.'] },
  };
  const ITEMS = {
    // 식물 · 꽃
    cactus: { group: 'plant', label: '선인장', pal: { g: '#5cc16b', l: '#9be3a4', f: '#ff8fb1', o: '#e8956b' }, line: '#2f5a35', rows: [
      '.....ff.....', '....gggg....', '.g..glgg..g.', 'gg..glgg..gg', 'gg..glgg..gg', 'ggg.glgggggg', '.gggglgggg..', '....glgg....', '....gggg....', '..oooooooo..', '...oooooo...', '...oooooo...', '....oooo....'] },
    sprout: { group: 'plant', label: '새싹 화분', pal: { l: '#9be3a4', g: '#4fae5d', o: '#e8956b' }, line: '#2f5a35', rows: [
      '.ll....ll.', 'llll..llll', 'lggl..lggl', '.lggllggl.', '...gllg...', '....gg....', '....gg....', '.oooooooo.', '..oooooo..', '..oooooo..', '...oooo...'] },
    tulip: { group: 'plant', label: '튤립', pal: { r: '#ff6f9c', w: '#ffc2d6', g: '#4fae5d' }, line: '#6b2a40', rows: [
      '..r.r.r..', '..rrrrr..', '.rrwrrrr.', '.rrrrrrr.', '..rrrrr..', '....g....', '.gg.g....', '..ggg.gg.', '....ggg..', '....g....'] },
    sunflower: { group: 'plant', label: '해바라기', pal: { y: '#ffd23f', b: '#9a5a2a', k: '#5a3416', g: '#4fae5d' }, line: '#6b4a10', rows: [
      '...y.y.y...', '..yyyyyyy..', '.yyybbbyyy.', 'yyybbbbbyyy', '.yybbkbbyy.', 'yyybbbbbyyy', '.yyybbbyyy.', '..yyyyyyy..', '...y.y.y...', '.....g.....', '..gg.g.....', '...ggg.gg..', '.....ggg...', '.....g.....'] },
    daisy: { group: 'plant', label: '데이지', pal: { w: '#ffffff', y: '#ffd23f' }, line: '#8a8a6a', rows: [
      '...www...', '..wwwww..', '.w.www.w.', 'wwwyyywww', 'wwwyyywww', 'wwwyyywww', '.w.www.w.', '..wwwww..', '...www...'] },
    blossom: { group: 'plant', label: '벚꽃', pal: { w: '#ffc2d6', y: '#ff6f9c' }, line: '#b5577a', rows: [
      '...www...', '..wwwww..', '.w.www.w.', 'wwwyyywww', 'wwwyyywww', 'wwwyyywww', '.w.www.w.', '..wwwww..', '...www...'] },
    clover: { group: 'plant', label: '네잎클로버', pal: { g: '#5cc16b', l: '#9be3a4' }, line: '#2f5a35', rows: [
      '.gg...gg.', 'glgg.gglg', 'gggg.gggg', '.ggg.ggg.', '....g....', '.ggg.ggg.', 'gggg.gggg', 'glgg.gglg', '.gg...gg.', '...g.....', '..g......'] },
    mushroom: { group: 'plant', label: '버섯', pal: { r: '#ff6b6b', w: '#ffffff', s: '#fff1dc', k: '#3a2a26' }, line: '#6b2a2a', rows: [
      '...rrrrr...', '.rrwwrrrrr.', 'rrrwwrrwwrr', 'rrrrrrrwwrr', 'rrwwrrrrrrr', '.rrrrrrrrr.', '...sssss...', '...sksks...', '...sssss...', '....sss....'] },
    // 소품 · 간식
    headset: { group: 'item', label: '헤드셋', pal: { p: '#ff8fb1', w: '#ffd0de', d: '#5b4a6a' }, line: '#4a2a3a', rows: [
      '....pppppp....', '..ppwwwwwwpp..', '.pw........wp.', '.p..........p.', 'pp..........pp', 'ppd........dpp', 'ppd........dpp', 'ppd........dpp', 'pp..........pp'] },
    controller: { group: 'item', label: '게임기', pal: { g: '#c9c3e6', k: '#5b5470', r: '#ff6b6b', b: '#5bb8ff' }, line: '#3d3655', rows: [
      '..gggg..gggg..', '.gggggggggggg.', 'ggkggggggggrgg', 'gkkkggggggbgrg', 'ggkggggggggbgg', 'gggggggggggggg', 'ggggg....ggggg', '.ggg......ggg.'] },
    camera: { group: 'item', label: '카메라', pal: { k: '#5b5b70', g: '#ffd0de', w: '#ffffff', b: '#7fb8ff', r: '#ff6b6b' }, line: '#33334a', rows: [
      '..kkk.....r.', 'kkkkkkkkkkkk', 'kggggwwwgggk', 'kgggwbbbwggk', 'kgggwbwbwggk', 'kgggwbbbwggk', 'kggggwwwgggk', 'kkkkkkkkkkkk'] },
    music: { group: 'item', label: '음표', pal: { v: '#9b7bff' }, line: '#3d2a80', rows: [
      '.....vv...', '.....vvv..', '.....vvvv.', '.....vv.vv', '.....vv..v', '.....vv...', '..vvvvv...', '.vvvvvv...', '.vvvvv....', '..vvv.....'] },
    gift: { group: 'item', label: '선물 상자', pal: { r: '#ff6f9c', p: '#ffd0de' }, line: '#7a2140', rows: [
      '..rr..rr..', '.r..rr..r.', '..rrrrrr..', 'pppprrpppp', 'pppprrpppp', 'rrrrrrrrrr', '.ppprrppp.', '.ppprrppp.', '.ppprrppp.', '.ppprrppp.'] },
    crown: { group: 'item', label: '왕관', pal: { y: '#ffd23f', r: '#ff6b6b', b: '#5bb8ff' }, line: '#8a5a00', rows: [
      'y....y....y', 'yy..yyy..yy', 'yyy.yyy.yyy', 'yyyyyyyyyyy', 'yryyybyyyry', 'yyyyyyyyyyy'] },
    balloon: { group: 'item', label: '풍선', pal: { p: '#ff8fb1', w: '#ffffff', g: '#8a8a9a' }, line: '#7a2140', rows: [
      '..pppp..', '.pppppp.', 'ppwppppp', 'ppwppppp', 'pppppppp', '.pppppp.', '..pppp..', '...pp...', '...g....', '....g...', '...g....'] },
    rainbow: { group: 'item', label: '무지개', pal: { r: '#ff6b6b', o: '#ffb84d', y: '#ffe14d', g: '#6cdb7a', w: '#ffffff' }, line: '#6b5a7a', rows: [
      '....rrrrrr....', '..rroooooorr..', '.roooyyyyooor.', '.rooyyggyyoor.', 'roygg....ggyor', 'roy........yor', 'ww..........ww', 'www........www'] },
    coffee: { group: 'item', label: '커피', pal: { w: '#ffffff', b: '#9a5a2a', p: '#ff8fb1', s: '#c9c3d6' }, line: '#5a3a2a', rows: [
      '.wwwwwwww...', '.wbbbbbbwww.', '.wbbbbbbw..w', '.wwwwwwww..w', '.wwppwwwwww.', '.wwwwwwww...', '..wwwwww....', 'ssssssssss..'] },
    strawberry: { group: 'item', label: '딸기', pal: { r: '#ff5b6b', g: '#4fae5d', y: '#ffe9a8' }, line: '#7a2130', rows: [
      '...g.g...', '..ggggg..', '.rrrgrrr.', 'rryrrryrr', 'rrrrrrrrr', '.ryrrryr.', '.rrrrrrr.', '..rryrr..', '...rrr...', '....r....'] },
    icecream: { group: 'item', label: '아이스크림', pal: { p: '#ff9dbb', w: '#ffd8e4', o: '#e8a55c', b: '#c47a33' }, line: '#7a3a2a', rows: [
      '...pppp...', '..pppwpp..', '.ppppppwp.', '.pppppppp.', '.pppppppp.', '..oooooo..', '..obobob..', '..oooooo..', '...oooo...', '...obob...', '....oo....'] },
    donut: { group: 'item', label: '도넛', pal: { p: '#ff8fb1', o: '#e8a55c', y: '#ffe14d', b: '#5bb8ff', c: '#6cdb7a' }, line: '#7a3a2a', rows: [
      '...pppp...', '.pppypppp.', 'ppbp..pcpp', 'ppp....ppp', 'pcpp..pppp', '.ooppppyo.', '..oooooo..'] },
  };
  function fromRows(d) {
    const W = Math.max(...d.rows.map((r) => r.length)), H = d.rows.length;
    return make(W + 2, H + 2, (P) => {
      d.rows.forEach((r, y) => [...r].forEach((ch, x) => { if (ch !== '.') P(d.pal[ch] || '#000', x + 1, y + 1); }));
    }, d.line);
  }

  /* ---------- 목록 ---------- */
  const LIST = [];
  const add = (key, label, group, build) => LIST.push({ key, label, group, build });
  for (const k in CAT_FACES) add('catface_' + k, CAT_FACES[k].label, 'cat', () => catFace(CAT_FACES[k]));
  for (const k in CAT_COLORS) {
    add('catwalk_' + k, CAT_COLORS[k].label, 'catbody', () => catBody(CAT_COLORS[k], 0, false));
  }
  for (const k in DOGS) add('dog_' + k, DOGS[k].label, 'dog', () => dogFace(DOGS[k]));
  for (const k in OTHERS) add('animal_' + k, OTHERS[k].label, 'animal', () => make(OTHERS[k].w, OTHERS[k].h, OTHERS[k].draw));
  for (const k in BODIES) {
    const g = BODIES[k].dog && !['bear', 'panda'].includes(k) ? 'dogbody' : 'animalbody';
    add('body_' + k + '_walk', BODIES[k].label, g, () => animalBody(BODIES[k], 0, false));
  }
  for (const k in PAWS) add('paw_' + k, PAWS[k].label, 'paw', () => paw(PAWS[k]));
  add('paw_print', '발자국', 'paw', () => pawPrint('#8a5a3a', false));
  add('paw_prints', '발자국 두 개', 'paw', () => pawPrint('#8a5a3a', true));
  add('paw_print_pink', '발자국 (분홍)', 'paw', () => pawPrint('#ff8fb1', false));
  add('paw_print_black', '발자국 (까망)', 'paw', () => pawPrint('#2b2830', true));
  for (const k in ITEMS) add('item_' + k, ITEMS[k].label, ITEMS[k].group, () => fromRows(ITEMS[k]));
  for (const k in ROWS) add('icon_' + k, ROWS[k].label, 'icon', () => fromRows(ROWS[k]));
  const GROUPS = [['cat', '고양이 얼굴'], ['dog', '강아지 얼굴'], ['animal', '다른 동물 얼굴'], ['catbody', '고양이 (몸 전체)'], ['dogbody', '강아지 (몸 전체)'], ['animalbody', '다른 동물 (몸 전체)'], ['paw', '발바닥 · 발자국'], ['plant', '식물 · 꽃'], ['item', '소품 · 간식'], ['icon', '하트 · 별 · 우주']];

  const cache = new Map();
  function get(key) {
    if (cache.has(key)) return cache.get(key);
    const it = LIST.find((x) => x.key === key) || LIST[0];
    const c = it.build(); cache.set(key, c); return c;
  }
  const info = (key) => LIST.find((x) => x.key === key);

  KTM.pets = { LIST, GROUPS, get, info, catBody, CAT_COLORS };
})(typeof window !== 'undefined' ? window : globalThis);
