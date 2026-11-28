/* 도트 동물 그림: 고양이 몸(걷기·앉기), 고양이·강아지·다른 동물 얼굴, 기본 도트 아이콘
 * 모든 그림은 작은 캔버스에 한 칸=한 점으로 그리고, 둘레 외곽선은 자동으로 칠함 */
(function (G) {
  'use strict';
  const KTM = G.KTM = G.KTM || {};

  const EYE = '#2a2130', PINK = '#f4a3a3', NOSE = '#f08a96', MOUTH = '#6b3f3f', OUTLINE = '#3a2a26';
  const DOG_NOSE = '#2a2024', TONGUE = '#ff8fa3', WHITE = '#ffffff';

  /* 작은 캔버스에 그리고 외곽선 추가 (투명 칸 중 상하좌우에 그림이 닿는 칸) */
  function make(w, h, paint, outline) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d');
    const P = (col, x, y, ww = 1, hh = 1) => { g.fillStyle = col; g.fillRect(x, y, ww, hh); };
    const has = (x, y) => x >= 0 && y >= 0 && x < w && y < h && g.getImageData(x, y, 1, 1).data[3] > 0;
    paint(P, has);
    const d = g.getImageData(0, 0, w, h), a = d.data, src = new Uint8Array(w * h);
    for (let i = 0; i < src.length; i++) src[i] = a[i * 4 + 3] > 0 ? 1 : 0;
    const n = parseInt((outline || OUTLINE).slice(1), 16), rgb = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x; if (src[i]) continue;
      if ((x > 0 && src[i - 1]) || (x < w - 1 && src[i + 1]) || (y > 0 && src[i - w]) || (y < h - 1 && src[i + w])) {
        a[i * 4] = rgb[0]; a[i * 4 + 1] = rgb[1]; a[i * 4 + 2] = rgb[2]; a[i * 4 + 3] = 255;
      }
    }
    g.putImageData(d, 0, 0);
    return c;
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
    add('catsit_' + k, CAT_COLORS[k].label + ' (앉은 모습)', 'catbody', () => catBody(CAT_COLORS[k], 0, true));
    add('catwalk_' + k, CAT_COLORS[k].label + ' (걷는 모습)', 'catbody', () => catBody(CAT_COLORS[k], 0, false));
  }
  for (const k in DOGS) add('dog_' + k, DOGS[k].label, 'dog', () => dogFace(DOGS[k]));
  for (const k in OTHERS) add('animal_' + k, OTHERS[k].label, 'animal', () => make(OTHERS[k].w, OTHERS[k].h, OTHERS[k].draw));
  for (const k in ROWS) add('icon_' + k, ROWS[k].label, 'icon', () => fromRows(ROWS[k]));
  const GROUPS = [['cat', '고양이 얼굴'], ['dog', '강아지 얼굴'], ['animal', '다른 동물'], ['catbody', '고양이 (몸 전체)'], ['icon', '하트 · 별 · 우주']];

  const cache = new Map();
  function get(key) {
    if (cache.has(key)) return cache.get(key);
    const it = LIST.find((x) => x.key === key) || LIST[0];
    const c = it.build(); cache.set(key, c); return c;
  }
  const info = (key) => LIST.find((x) => x.key === key);

  KTM.pets = { LIST, GROUPS, get, info, catBody, CAT_COLORS };
})(typeof window !== 'undefined' ? window : globalThis);
