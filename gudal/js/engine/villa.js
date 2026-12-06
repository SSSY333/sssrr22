// 구달 하우스 전용 그래픽: 고급 주택가 바닥 타일 · 2층 모던 주택 · 정원/실내 가구
'use strict';
(() => {
  const G = PX.G, O = PX.O, { shade } = PX.U;

  // ---------------- 바닥 타일 ----------------
  const T = G.TILE_DEF;
  const winter = P => P === G.SEASON_PAL.winter;
  T.lawn = P => winter(P) ? { base: '#93ad8e', dots: [['#a9c2a4', .12], ['#e9f0f2', .05]] } : { base: '#5c9e4c', dots: [['#6db05a', .14], ['#4f8c42', .1]], mow: '#67a956' };
  // 꽃밭 잔디: 계절과 상관없이 알록달록 (겨울엔 조금 차분하게)
  T.flowers = P => winter(P) ? { base: '#93ad8e', dots: [['#a9c2a4', .12], ['#ff9ec2', .05], ['#ffffff', .05], ['#c9a3ff', .02]] }
    : { base: '#5c9e4c', dots: [['#6db05a', .12], ['#ff7aa2', .06], ['#ffd166', .04], ['#ffffff', .04], ['#c86bff', .03]] };
  T.paving = () => ({ base: '#d9d3c8', dots: [['#e4dfd6', .1], ['#cbc4b8', .06]], pavers: '#bdb5a8' });
  T.granite = () => ({ base: '#c4c0ba', dots: [['#d2cec8', .12], ['#b2aea8', .08], ['#9a968f', .02]], seam: '#aaa59e' });
  T.deck = () => ({ base: '#9c7656', planks: '#7f5c40', dots: [['#a8805f', .06]] });
  T.road = () => ({ base: '#55545a', dots: [['#5f5e64', .12], ['#4b4a50', .08]] });
  T.marble = () => ({ base: '#f1efec', dots: [['#e2dfdb', .08], ['#d6d2cd', .02]], seam: '#e6e3df' });
  T.oak = () => ({ base: '#c9a983', planks: '#b39370', dots: [['#d3b48f', .06]] });
  T.pinkcarpet = () => ({ base: '#f2c4d2', dots: [['#f7d3de', .2], ['#e9b3c4', .12]] });
  T.pooltile = () => ({ base: '#59c3e0', dots: [['#8fdcf0', .16], ['#4ab0cd', .1], ['#ffffff', .02]] });

  // ---------------- 가구 ----------------
  const F = PX.FURN;
  const P = (x, y, z, w, d, h, c, o) => [x, y, z, w, d, h, c, o];
  const def = (id, o) => { F[id] = Object.assign({ id, w: 1, d: 1, parts: [], det: [], blocks: true, use: null, seats: null, cat: 'misc' }, o); };
  const legs4 = (w, d, h, c, i = 0.08, s = 0.1) => [P(i, i, 0, s, s, h, c), P(w - i - s, i, 0, s, s, h, c), P(i, d - i - s, 0, s, s, h, c), P(w - i - s, d - i - s, 0, s, s, h, c)];
  // 기존 가구를 색만 바꿔 복제
  function recolor(id, nid, name, map, extra) {
    const f = F[id], cm = c => (typeof c === 'string' && map[c.toLowerCase()]) || c;
    F[nid] = Object.assign({}, f, { id: nid, name, parts: f.parts.map(p => p.map((v, i) => (i === 6 ? cm(v) : v))), det: (f.det || []).map(d => Object.assign({}, d, { c: cm(d.c) })) }, extra || {});
  }
  const colorsOf = id => [...new Set(F[id].parts.map(p => p[6]).concat((F[id].det || []).map(d => d.c)))];
  void colorsOf;

  // 정원 · 외부
  def('hedge', { name: '생울타리', parts: [P(0.04, 0.04, 0, 0.92, 0.92, 13, '#3f7d3a'), P(0.1, 0.1, 13, 0.8, 0.8, 3, '#4f9246')] });
  def('hedge3', { name: '생울타리', w: 3, d: 1, parts: [P(0.04, 0.06, 0, 2.92, 0.88, 13, '#3f7d3a'), P(0.1, 0.12, 13, 2.8, 0.76, 3, '#4f9246')] });
  def('topiary', { name: '둥근 정원수', parts: [P(0.42, 0.42, 0, 0.16, 0.16, 6, '#6a4a34'), P(0.18, 0.18, 6, 0.64, 0.64, 12, '#3f8a3e'), P(0.26, 0.26, 18, 0.48, 0.48, 4, '#55a650')] });
  def('pine', { name: '소나무', parts: [P(0.44, 0.44, 0, 0.12, 0.12, 14, '#6a4a34'), P(0.08, 0.08, 12, 0.84, 0.84, 9, '#2f6a3a'), P(0.18, 0.18, 21, 0.64, 0.64, 9, '#3a7a44'), P(0.3, 0.3, 30, 0.4, 0.4, 8, '#468a4e'), P(0.4, 0.4, 38, 0.2, 0.2, 5, '#55a05c')] });
  def('maple', { name: '단풍나무', parts: [P(0.44, 0.44, 0, 0.12, 0.12, 20, '#5a3f2c'), P(0.05, 0.05, 18, 0.9, 0.9, 10, '@leaf'), P(0.15, 0.15, 28, 0.7, 0.7, 7, '@leaf2')] });
  def('stonewall', { name: '돌담', w: 3, d: 1, parts: [P(0, 0.3, 0, 3, 0.5, 11, '#cfc6b8'), P(-0.03, 0.27, 11, 3.06, 0.56, 2, '#e8e1d6')], det: [{ p: 0, f: 'S', u: [0, 3], v: [5, 5.6], c: '#b9b0a2' }] });
  def('gatepost', { name: '대문 기둥', parts: [P(0.2, 0.2, 0, 0.6, 0.6, 22, '#d8d0c3'), P(0.15, 0.15, 22, 0.7, 0.7, 3, '#3a3a40'), P(0.35, 0.35, 25, 0.3, 0.3, 4, '#fff1c9')], light: { r: 2.6, c: '#ffe2a8', z: 26, night: true } });
  def('bollard', { name: '정원등', blocks: false, parts: [P(0.4, 0.4, 0, 0.2, 0.2, 7, '#2f2f35'), P(0.38, 0.38, 7, 0.24, 0.24, 2, '#fff1c9')], light: { r: 1.8, c: '#ffe2a8', z: 8, night: true } });
  def('lamp2', { name: '가로등', parts: [P(0.42, 0.42, 0, 0.16, 0.16, 42, '#2f2f35'), P(0.3, 0.3, 42, 0.4, 0.4, 2, '#2f2f35'), P(0.34, 0.34, 39, 0.32, 0.32, 3, '#fff3c4')], light: { r: 4.2, c: '#ffe8b8', z: 40, night: true } });
  def('mailbox', { name: '우편함', parts: [P(0.45, 0.45, 0, 0.1, 0.1, 10, '#2f2f35'), P(0.3, 0.35, 10, 0.4, 0.3, 6, '#1d1a22')], det: [{ p: 1, f: 'S', u: [0.05, 0.35], v: [3, 4], c: '#ff7aa2' }] });
  def('bbq', { name: '바비큐 그릴', w: 2, d: 1, use: 'bbq', parts: [...legs4(2, 0.9, 10, '#2a2a30', 0.1), P(0.05, 0.05, 10, 1.9, 0.8, 3, '#3a3a42'), P(0.3, 0.15, 13, 1.1, 0.6, 1, '#1d1d22'), P(0.32, 0.17, 14, 1.06, 0.56, 1, '#ff6a2a'), P(1.5, 0.15, 13, 0.4, 0.6, 2, '#c9ced4')], light: { r: 2.2, c: '#ff8a4a', z: 14, night: true } });
  def('patiotable', { name: '정원 테이블', w: 2, d: 2, parts: [...legs4(2, 2, 11, '#2f2f35', 0.3), P(0.15, 0.15, 11, 1.7, 1.7, 1, '#f4efe8')] });
  def('patiochair', { name: '라탄 의자', use: 'sit', seats: [[0.5, 0.5, 0, 7]], parts: [P(0.15, 0.15, 0, 0.7, 0.7, 6, '#b08a5c'), P(0.2, 0.2, 6, 0.6, 0.6, 2, '#f4efe8'), P(0.15, 0.15, 6, 0.7, 0.12, 9, '#b08a5c')] });
  def('sunbed', { name: '선베드', w: 1, d: 2, use: 'bed', seats: [[0.5, 1.0, 0, 6]], parts: [P(0.1, 0.05, 0, 0.8, 1.9, 5, '#f4efe8'), P(0.15, 0.1, 5, 0.7, 1.8, 2, '#ff9ec2'), P(0.15, 0.1, 7, 0.7, 0.5, 5, '#ff9ec2')] });
  def('car', { name: '검정 세단', w: 2, d: 4, parts: [P(0.1, 0.1, 2, 1.8, 3.8, 10, '#1b1a20'), P(0.25, 1.0, 12, 1.5, 1.9, 8, '#26252c'), P(0.3, 1.05, 12, 1.4, 1.8, 7, '#7f9fb5', { a: 1 }), P(0.05, 0.4, 0, 0.3, 0.6, 5, '#0d0c10'), P(1.65, 0.4, 0, 0.3, 0.6, 5, '#0d0c10'), P(0.05, 2.9, 0, 0.3, 0.6, 5, '#0d0c10'), P(1.65, 2.9, 0, 0.3, 0.6, 5, '#0d0c10')],
    det: [{ p: 0, f: 'S', u: [0.15, 0.45], v: [5, 7], c: '#fff3c4' }, { p: 0, f: 'S', u: [1.35, 1.65], v: [5, 7], c: '#fff3c4' }] });
  def('glassrail', { name: '유리 난간', w: 3, d: 1, blocks: true, parts: [P(0, 0.45, 0, 3, 0.1, 13, '#bfe6f2', { a: 1 }), P(0, 0.43, 13, 3, 0.14, 1, '#c9ced4')] });
  def('glassrailv', { name: '유리 난간', w: 1, d: 3, blocks: true, parts: [P(0.45, 0, 0, 0.1, 3, 13, '#bfe6f2', { a: 1 }), P(0.43, 0, 13, 0.14, 3, 1, '#c9ced4')] });
  def('ashtray', { name: '재떨이 스탠드', use: 'smoke', parts: [P(0.4, 0.4, 0, 0.2, 0.2, 14, '#5a5f66'), P(0.28, 0.28, 14, 0.44, 0.44, 3, '#3a3f45')], det: [{ p: 1, f: 'T', r: [0.34, 0.34, 0.66, 0.66], c: '#9a948c' }] });
  def('sculpture', { name: '정원 조각', parts: [P(0.25, 0.25, 0, 0.5, 0.5, 6, '#d8d0c3'), P(0.38, 0.38, 6, 0.24, 0.24, 14, '#ff7aa2'), P(0.32, 0.32, 20, 0.36, 0.36, 4, '#ff9ec2')] });
  def('flowerpot', { name: '꽃 화분', parts: [P(0.25, 0.25, 0, 0.5, 0.5, 6, '#3a3a40'), P(0.2, 0.2, 6, 0.6, 0.6, 4, '#4f9246'), P(0.3, 0.3, 10, 0.15, 0.15, 2, '#ff7aa2'), P(0.55, 0.4, 10, 0.15, 0.15, 2, '#ffffff'), P(0.4, 0.55, 10, 0.15, 0.15, 2, '#ff7aa2')] });
  def('poolladder', { name: '수영장 사다리', blocks: false, parts: [P(0.3, 0.4, 0, 0.06, 0.06, 12, '#c9ced4'), P(0.64, 0.4, 0, 0.06, 0.06, 12, '#c9ced4')] });
  def('cafe2', { name: '카페 테이블', parts: [P(0.42, 0.42, 0, 0.16, 0.16, 11, '#2f2f35'), P(0.15, 0.15, 11, 0.7, 0.7, 1, '#f4efe8')] });
  def('fountain2', { name: '분수', w: 3, d: 3, parts: [P(0, 0, 0, 3, 3, 6, '#d8d0c3'), P(0.25, 0.25, 6, 2.5, 2.5, 1, '#59c3e0'), P(1.2, 1.2, 6, 0.6, 0.6, 14, '#e6dfd4'), P(1.35, 1.35, 20, 0.3, 0.3, 6, '#bfefff', { a: 1 })] });

  // 실내 (모던 + 갸루: 블랙 · 핑크 · 화려함)
  recolor('sofa', 'sofa_black', '블랙 가죽 소파', { '#6c4f8f': '#1d1a22', '#8a6db0': '#34303a', '#5d4380': '#141218' });
  recolor('sofa', 'sofa_pink', '핑크 벨벳 소파', { '#6c4f8f': '#ff8fb5', '#8a6db0': '#ffc0d6', '#5d4380': '#e5779e' });
  recolor('roundbed', 'bed_gal', '블랙 & 핑크 원형 침대', { '#5a2f3f': '#1d1a22', '#c9a0b4': '#ff8fb5', '#c2546f': '#ff4fa0' });
  recolor('wardrobe', 'wardrobe_black', '블랙 유광 옷장', { '#9b7653': '#1d1a22', '#83603f': '#111015', '#a9835e': '#2c2832', '#e8c56a': '#ff7aa2' });
  recolor('stool', 'stool_black', '바 스툴', { '#555': '#2f2f35', '#d0563b': '#1d1a22' });
  def('island', { name: '아일랜드 식탁', w: 3, d: 1, parts: [P(0.05, 0.1, 0, 2.9, 0.8, 14, '#2a2830'), P(-0.03, 0.05, 14, 3.06, 0.9, 2, '#f4f1ee')], det: [{ p: 1, f: 'T', r: [0.3, 0.3, 0.9, 0.7], c: '#d6d2cd' }] });
  def('neonheart', { name: '핑크 네온 하트', blocks: true, parts: [P(0.42, 0.45, 0, 0.16, 0.1, 22, '#2f2f35'), P(0.15, 0.42, 22, 0.7, 0.16, 14, '#1d1a22')], det: [{ p: 1, f: 'S', u: [0.12, 0.32], v: [6, 11], c: '#ff4fa0' }, { p: 1, f: 'S', u: [0.38, 0.58], v: [6, 11], c: '#ff4fa0' }, { p: 1, f: 'S', u: [0.2, 0.5], v: [2, 7], c: '#ff4fa0' }], light: { r: 2.4, c: '#ff6fb5', z: 28 } });
  def('leopard', { name: '호피 러그', w: 2, d: 2, blocks: false, flat: true, parts: [P(0, 0, 0, 2, 2, 1, '#d9a35a')], det: [0.2, 0.6, 1.1, 1.5].flatMap((a, i) => [{ p: 0, f: 'T', r: [a, 0.2 + i * 0.4, a + 0.18, 0.36 + i * 0.4], c: '#3a2618' }, { p: 0, f: 'T', r: [1.7 - a, 1.4 - i * 0.3, 1.86 - a, 1.55 - i * 0.3], c: '#3a2618' }]) });
  def('dogbed', { name: '강아지 방석', blocks: false, use: 'dogbed', parts: [P(0.1, 0.15, 0, 0.8, 0.7, 3, '#ff9ec2'), P(0.2, 0.25, 3, 0.6, 0.5, 1, '#fff0f5')] });
  def('stairs', { name: '계단', w: 2, d: 3, use: 'portal', parts: [0, 1, 2, 3, 4, 5].map(i => P(0, 3 - (i + 1) * 0.5, 0, 2, 0.5, (i + 1) * 9, i % 2 ? '#c9a983' : '#bf9f79')).concat([P(1.9, 0, 0, 0.1, 3, 60, '#2a2830')]) });
  def('stairsdown', { name: '내려가는 계단', w: 2, d: 2, blocks: true, flat: false, parts: [P(0, 0, 0, 2, 2, 1, '#3a3640'), P(0, 0, 1, 2, 0.1, 14, '#bfe6f2', { a: 1 }), P(1.9, 0, 1, 0.1, 2, 14, '#bfe6f2', { a: 1 })], det: [{ p: 0, f: 'T', r: [0.1, 0.3, 1.8, 0.6], c: '#c9a983' }, { p: 0, f: 'T', r: [0.1, 0.8, 1.8, 1.1], c: '#b39370' }, { p: 0, f: 'T', r: [0.1, 1.3, 1.8, 1.6], c: '#a5865f' }] });
  def('glassdoor', { name: '베란다 유리문', w: 1, d: 2, use: 'portal', parts: [P(0, 0, 0, 0.12, 2, 38, '#bfe6f2', { a: 1 }), P(0, 0, 38, 0.16, 2, 3, '#2a2830'), P(0, 0.96, 0, 0.14, 0.08, 38, '#2a2830')] });
  def('shoeshelf', { name: '명품 신발장', w: 2, d: 1, parts: [P(0, 0.3, 0, 2, 0.6, 26, '#f4f1ee')], det: [{ p: 0, f: 'S', u: [0.15, 0.5], v: [3, 6], c: '#ff4fa0' }, { p: 0, f: 'S', u: [0.7, 1.05], v: [3, 6], c: '#1d1a22' }, { p: 0, f: 'S', u: [1.3, 1.7], v: [12, 15], c: '#e8c56a' }, { p: 0, f: 'S', u: [0.3, 0.7], v: [12, 15], c: '#ff9ec2' }, { p: 0, f: 'S', u: [1.0, 1.4], v: [20, 23], c: '#1d1a22' }] });
  def('bigtv', { name: '대형 TV', w: 3, d: 1, use: 'tv', parts: [P(0, 0.35, 0, 3, 0.55, 8, '#1d1a22'), P(0.3, 0.6, 8, 2.4, 0.1, 22, '#111015')], det: [{ p: 1, f: 'S', u: [0.08, 2.32], v: [2, 20], c: '#2a3550' }] });
  def('floorlamp', { name: '아크 조명', parts: [P(0.3, 0.3, 0, 0.4, 0.4, 2, '#e8c56a'), P(0.47, 0.47, 2, 0.06, 0.06, 34, '#e8c56a'), P(0.3, 0.3, 32, 0.4, 0.4, 6, '#fff3c4')], light: { r: 2.6, c: '#ffe2a8', z: 34 } });
  def('futon', { name: '구달의 간이 매트리스', w: 1, d: 2, use: 'bed', seats: [[0.5, 1.0, 0, 5]],
    parts: [P(0.04, 0.05, 0, 0.92, 1.9, 4, '#6b6f7a'), P(0.08, 0.7, 4, 0.84, 1.2, 2, '#3a3d48'), P(0.14, 0.12, 4, 0.7, 0.4, 3, '#d9d6cf')], det: [{ p: 1, f: 'T', r: [0.1, 1.2, 0.9, 1.3], c: '#c43d4b' }] });
  def('laundry', { name: '빨래 건조대', w: 2, d: 1, use: 'laundry', parts: [P(0.05, 0.4, 0, 0.08, 0.2, 22, '#c9ced4'), P(1.87, 0.4, 0, 0.08, 0.2, 22, '#c9ced4'), P(0.05, 0.45, 20, 1.9, 0.1, 1, '#c9ced4'), P(0.3, 0.46, 10, 0.4, 0.05, 10, '#ff9ec2'), P(0.85, 0.46, 12, 0.35, 0.05, 8, '#1d1420'), P(1.3, 0.46, 9, 0.45, 0.05, 11, '#f4efe4')] });
  def('washer', { name: '세탁기', use: 'washer', parts: [P(0.08, 0.1, 0, 0.84, 0.82, 22, '#eef0f4')], det: [{ p: 0, f: 'S', u: [0.2, 0.64], v: [6, 16], c: '#9aa3ad' }, { p: 0, f: 'S', u: [0.28, 0.56], v: [8, 14], c: '#bfe6f2' }] });

  // 꾸밈 가구 (집을 채우는 것들)
  const hang = (x0, cols) => cols.map((c, i) => P(x0 + i * 0.22, 0.38, 8 + (i % 3), 0.16, 0.24, 18 - (i % 3) * 2, c));
  def('clothesrack', { name: '행거', w: 2, d: 1, use: 'wardrobe', parts: [P(0.05, 0.45, 0, 0.06, 0.1, 30, '#e8c56a'), P(1.89, 0.45, 0, 0.06, 0.1, 30, '#e8c56a'), P(0.05, 0.46, 29, 1.9, 0.08, 1, '#e8c56a'), ...hang(0.15, ['#ff7aa2', '#1d1a22', '#f4efe8', '#d9a35a', '#ff4fa0', '#1d1a22', '#9fd8ff', '#ffc0d6'])] });
  def('clothesrack2', { name: '행거', w: 2, d: 1, use: 'wardrobe', parts: [P(0.05, 0.45, 0, 0.06, 0.1, 30, '#c9ced4'), P(1.89, 0.45, 0, 0.06, 0.1, 30, '#c9ced4'), P(0.05, 0.46, 29, 1.9, 0.08, 1, '#c9ced4'), ...hang(0.15, ['#1d1a22', '#2a2830', '#f4efe8', '#1d1a22', '#3a3f4a', '#d9a35a', '#1d1a22', '#4f4858'])] });
  def('bagshelf', { name: '명품 가방장', w: 2, d: 1, parts: [P(0, 0.3, 0, 2, 0.6, 30, '#1d1a22'), P(0.15, 0.4, 3, 0.5, 0.4, 6, '#ff7aa2'), P(0.85, 0.4, 3, 0.45, 0.4, 7, '#e8c56a'), P(1.45, 0.4, 3, 0.4, 0.4, 5, '#f4efe8'), P(0.2, 0.4, 16, 0.45, 0.4, 6, '#d9a35a'), P(0.9, 0.4, 16, 0.5, 0.4, 7, '#ff4fa0'), P(1.5, 0.4, 16, 0.35, 0.4, 5, '#1d1a22')] });
  def('jewelry', { name: '주얼리 진열장', parts: [P(0.1, 0.1, 0, 0.8, 0.8, 10, '#f4f1ee'), P(0.12, 0.12, 10, 0.76, 0.76, 8, '#d9f2fb', { a: 1 }), P(0.3, 0.3, 11, 0.12, 0.12, 2, '#e8c56a'), P(0.55, 0.45, 11, 0.1, 0.1, 2, '#ff9ec2'), P(0.4, 0.6, 11, 0.1, 0.1, 2, '#ffffff')] });
  def('piano', { name: '그랜드 피아노', w: 2, d: 2, use: 'piano', parts: [...legs4(2, 1.6, 10, '#111015', 0.15), P(0, 0, 10, 2, 1.6, 6, '#141218'), P(0.1, 1.45, 10, 1.8, 0.4, 3, '#f4f1ee'), P(0.1, 0.05, 16, 1.4, 1.2, 8, '#1d1a22')], det: [{ p: 5, f: 'T', r: [0.1, 1.5, 1.9, 1.8], c: '#f4f1ee' }] });
  def('bookshelf', { name: '화이트 책장', w: 2, d: 1, parts: [P(0, 0.3, 0, 2, 0.6, 32, '#f4f1ee'), ...[3, 13, 23].flatMap((z, k) => [0, 1, 2, 3, 4, 5].map(i => P(0.12 + i * 0.29, 0.35, z, 0.2, 0.45, 7 - (i + k) % 3, ['#ff7aa2', '#1d1a22', '#d9a35a', '#f4efe8', '#ff4fa0', '#4f4858'][(i + k) % 6])))] });
  def('coffeetable', { name: '대리석 커피 테이블', w: 2, d: 1, parts: [P(0.3, 0.3, 0, 1.4, 0.4, 6, '#2a2830'), P(0.05, 0.05, 6, 1.9, 0.9, 2, '#f4f1ee'), P(0.3, 0.3, 8, 0.3, 0.3, 4, '#ff9ec2'), P(1.2, 0.35, 8, 0.4, 0.3, 1, '#1d1a22')] });
  def('barcart', { name: '바 카트', parts: [P(0.15, 0.15, 0, 0.7, 0.7, 2, '#e8c56a'), P(0.15, 0.15, 10, 0.7, 0.7, 1, '#e8c56a'), P(0.15, 0.15, 0, 0.05, 0.05, 11, '#e8c56a'), P(0.8, 0.8, 0, 0.05, 0.05, 11, '#e8c56a'), P(0.25, 0.3, 11, 0.12, 0.12, 7, '#7a2f45'), P(0.45, 0.3, 11, 0.12, 0.12, 6, '#e8c56a'), P(0.6, 0.5, 11, 0.12, 0.12, 8, '#2f6a3a')] });
  def('winefridge', { name: '와인 냉장고', parts: [P(0.1, 0.15, 0, 0.8, 0.75, 30, '#1d1a22')], det: [{ p: 0, f: 'S', u: [0.08, 0.72], v: [3, 27], c: '#3a2a3a' }, { p: 0, f: 'S', u: [0.15, 0.65], v: [8, 9], c: '#7a2f45' }, { p: 0, f: 'S', u: [0.15, 0.65], v: [15, 16], c: '#7a2f45' }, { p: 0, f: 'S', u: [0.15, 0.65], v: [22, 23], c: '#7a2f45' }], light: { r: 1.4, c: '#ff9ec2', z: 20 } });
  def('aquarium2', { name: '열대어 수조', w: 2, d: 1, parts: [P(0, 0.2, 0, 2, 0.7, 10, '#1d1a22'), P(0.05, 0.25, 10, 1.9, 0.6, 14, '#59c3e0', { a: 1 })], det: [{ p: 1, f: 'S', u: [0.3, 0.45], v: [5, 7], c: '#ff8a3a' }, { p: 1, f: 'S', u: [1.2, 1.35], v: [8, 10], c: '#ffd166' }, { p: 1, f: 'S', u: [0.8, 0.9], v: [2, 6], c: '#3f9a48' }], light: { r: 1.8, c: '#7fdcf0', z: 18 } });
  def('artframe', { name: '핑크 추상화', parts: [P(0.1, 0.45, 0, 0.8, 0.1, 30, '#e8c56a')], det: [{ p: 0, f: 'S', u: [0.06, 0.74], v: [2, 28], c: '#f4efe8' }, { p: 0, f: 'S', u: [0.12, 0.5], v: [6, 20], c: '#ff7aa2' }, { p: 0, f: 'S', u: [0.35, 0.68], v: [14, 26], c: '#1d1a22' }, { p: 0, f: 'S', u: [0.5, 0.6], v: [4, 10], c: '#ff4fa0' }] });
  def('beanbag', { name: '핑크 빈백', use: 'sit', seats: [[0.5, 0.5, 0, 5]], parts: [P(0.1, 0.1, 0, 0.8, 0.8, 5, '#ff9ec2'), P(0.15, 0.1, 5, 0.7, 0.3, 6, '#ffb3d1')] });
  def('dogtoys', { name: '강아지 장난감', blocks: false, flat: true, parts: [P(0.2, 0.3, 0, 0.2, 0.2, 2, '#ff4fa0'), P(0.55, 0.5, 0, 0.3, 0.1, 2, '#ffd166'), P(0.4, 0.7, 0, 0.15, 0.15, 2, '#9fd8ff')] });
  def('doghouse', { name: '핑크 강아지 집', parts: [P(0.1, 0.1, 0, 0.8, 0.8, 12, '#ffb3d1'), P(0.05, 0.05, 12, 0.9, 0.9, 3, '#1d1a22')], det: [{ p: 0, f: 'S', u: [0.3, 0.5], v: [0, 8], c: '#5a3a4a' }, { p: 0, f: 'S', u: [0.6, 0.72], v: [9, 11], c: '#ffffff' }] });
  def('swing', { name: '정원 그네 벤치', w: 2, d: 1, use: 'sit', seats: [[0.55, 0.55, 0, 8], [1.45, 0.55, 0, 8]], parts: [P(0.02, 0.4, 0, 0.08, 0.2, 34, '#f4efe8'), P(1.9, 0.4, 0, 0.08, 0.2, 34, '#f4efe8'), P(0.02, 0.4, 34, 1.96, 0.2, 2, '#f4efe8'), P(0.15, 0.25, 6, 1.7, 0.6, 2, '#b08a5c'), P(0.15, 0.25, 8, 1.7, 0.15, 8, '#b08a5c'), P(0.3, 0.3, 8, 0.5, 0.4, 2, '#ff9ec2')] });
  def('flowerbox', { name: '꽃밭', w: 2, d: 1, parts: [P(0, 0.1, 0, 2, 0.8, 5, '#d8d0c3'), P(0.1, 0.2, 5, 1.8, 0.6, 2, '#4f9246'), ...[0.2, 0.5, 0.8, 1.1, 1.4, 1.7].map((x, i) => P(x, 0.3 + (i % 2) * 0.2, 7, 0.14, 0.14, 2, i % 2 ? '#ffffff' : '#ff7aa2'))] });
  // 꽃 정원 (집 주변을 꽃밭 공원처럼)
  const dots = (xs, ys, z, cols, sz = 0.14) => xs.map((x, i) => P(x, ys[i % ys.length], z, sz, sz, 2, cols[i % cols.length]));
  def('rosebush', { name: '장미 덤불', parts: [P(0.15, 0.15, 0, 0.7, 0.7, 9, '#3f7f3a'), P(0.22, 0.22, 9, 0.56, 0.56, 3, '#4f9246'), ...dots([0.2, 0.45, 0.7, 0.3, 0.6, 0.45], [0.2, 0.55, 0.3, 0.7, 0.7, 0.4], 11, ['#ff4f7a', '#ff9ec2', '#ffffff'], 0.16)] });
  def('tulips', { name: '튤립 화단', w: 2, d: 1, parts: [P(0, 0.15, 0, 2, 0.7, 3, '#7a5a40'), ...[0.15, 0.45, 0.75, 1.05, 1.35, 1.65].map((x, i) => P(x + 0.06, 0.35 + (i % 2) * 0.15, 3, 0.04, 0.04, 6, '#4f9246')), ...dots([0.15, 0.45, 0.75, 1.05, 1.35, 1.65], [0.32, 0.47], 9, ['#ff4f7a', '#ffd166', '#ff9ec2', '#ffffff', '#c86bff', '#ff7aa2'], 0.16)] });
  def('lavender', { name: '라벤더 줄', w: 2, d: 1, parts: [P(0.05, 0.2, 0, 1.9, 0.6, 5, '#5c8a52'), ...dots([0.1, 0.35, 0.6, 0.85, 1.1, 1.35, 1.6, 1.8], [0.25, 0.5, 0.35, 0.6], 5, ['#a77bf0', '#c9a3ff', '#8f5fe0'], 0.13)] });
  def('flowerbed2', { name: '원형 꽃밭', w: 2, d: 2, parts: [P(0, 0, 0, 2, 2, 3, '#e4ddd0'), P(0.15, 0.15, 3, 1.7, 1.7, 2, '#6a4c36'), P(0.25, 0.25, 5, 1.5, 1.5, 3, '#4f9246'), P(0.85, 0.85, 8, 0.3, 0.3, 6, '#3f7f3a'),
    ...dots([0.3, 0.6, 1.0, 1.4, 1.6, 0.4, 1.2, 0.7, 1.5, 0.35, 1.0, 1.35], [0.35, 1.4, 0.3, 1.0, 0.5, 1.0, 1.55, 0.8, 1.3, 0.65, 1.2, 0.3], 8, ['#ff4f7a', '#ffd166', '#ffffff', '#ff9ec2', '#c86bff'], 0.17), P(0.9, 0.9, 14, 0.2, 0.2, 2, '#ff4fa0')] });
  def('rosearch', { name: '장미 아치', w: 3, d: 1, blocks: false, parts: [P(0.05, 0.4, 0, 0.14, 0.2, 40, '#f4efe8'), P(2.81, 0.4, 0, 0.14, 0.2, 40, '#f4efe8'), P(0.05, 0.4, 40, 2.9, 0.2, 3, '#f4efe8'),
    P(0, 0.35, 30, 0.25, 0.3, 14, '#3f7f3a'), P(2.75, 0.35, 30, 0.25, 0.3, 14, '#3f7f3a'), P(0.2, 0.35, 41, 2.6, 0.3, 4, '#4f9246'),
    ...dots([0.05, 0.12, 2.82, 2.9, 0.4, 0.8, 1.2, 1.6, 2.0, 2.4, 0.1, 2.85], [0.32], 44, ['#ff4f7a', '#ff9ec2', '#ffffff'], 0.16).map((q, i) => (i < 4 ? (q[2] = 32 + (i % 2) * 6, q) : i >= 10 ? (q[2] = 24, q) : q))] });
  { const A = F.rosearch, k = 4 / 3; def('rosearch4', { name: '장미 아치 (넓은)', w: 4, d: 1, blocks: false, parts: A.parts.map(q => [q[0] * k, q[1], q[2], q[3] > 2 ? q[3] * k : q[3], q[4], q[5], q[6], q[7]]) }); }
  def('birdbath', { name: '새 물그릇', parts: [P(0.35, 0.35, 0, 0.3, 0.3, 4, '#d8d0c3'), P(0.43, 0.43, 4, 0.14, 0.14, 10, '#e4ddd0'), P(0.2, 0.2, 14, 0.6, 0.6, 3, '#e4ddd0'), P(0.27, 0.27, 17, 0.46, 0.46, 1, '#7fc8e8')] });
  def('massage', { name: '안마 의자', use: 'sit', seats: [[0.5, 0.55, 0, 8]], parts: [P(0.1, 0.1, 0, 0.8, 0.85, 8, '#1d1a22'), P(0.1, 0.1, 8, 0.8, 0.2, 16, '#2a2830'), P(0.05, 0.2, 8, 0.12, 0.6, 5, '#2a2830'), P(0.83, 0.2, 8, 0.12, 0.6, 5, '#2a2830')] });
  def('gdshelf', { name: '구달의 작은 선반', parts: [P(0.1, 0.3, 0, 0.8, 0.6, 14, '#8a6a4c'), P(0.2, 0.4, 14, 0.25, 0.3, 4, '#c9ced4'), P(0.55, 0.45, 14, 0.2, 0.2, 2, '#3a3f45')], use: 'gdshelf' });

  // 지하: 구달의 방
  recolor('stairsdown', 'stairs_b1', '지하로 내려가는 계단', { '#bfe6f2': '#9aa3ad' }, { use: 'portal' });
  recolor('bed', 'gdbed', '구달의 침대', { '#8a5a3c': '#2f2f35', '#74482d': '#1d1a22', '#5b7fc7': '#3a3d48', '#4a6bb0': '#c43d4b' });
  // 세탁실 (마당 별채)
  def('dryer', { name: '건조기', use: 'washer', parts: [P(0.08, 0.1, 0, 0.84, 0.82, 22, '#3a3640')], det: [{ p: 0, f: 'S', u: [0.2, 0.64], v: [6, 16], c: '#6a6570' }, { p: 0, f: 'S', u: [0.28, 0.56], v: [8, 14], c: '#ff9ec2' }] });
  def('detergent', { name: '세제 선반', parts: [P(0.1, 0.35, 0, 0.8, 0.55, 26, '#f4efe8'), P(0.15, 0.4, 8, 0.2, 0.2, 7, '#ff7aa2'), P(0.45, 0.4, 8, 0.2, 0.2, 9, '#7fc8e8'), P(0.2, 0.4, 18, 0.25, 0.25, 6, '#ffd166'), P(0.55, 0.4, 18, 0.25, 0.2, 6, '#ffffff')] });
  def('basket', { name: '빨래 바구니', use: 'laundry', parts: [P(0.2, 0.2, 0, 0.6, 0.6, 7, '#d9b98a'), P(0.25, 0.25, 7, 0.5, 0.5, 2, '#ff9ec2'), P(0.4, 0.3, 8, 0.3, 0.3, 2, '#ffffff')] });
  def('foldtable', { name: '빨래 개는 테이블', w: 2, d: 1, parts: [P(0.05, 0.1, 0, 0.1, 0.1, 14, '#c9ced4'), P(1.85, 0.1, 0, 0.1, 0.1, 14, '#c9ced4'), P(0.05, 0.75, 0, 0.1, 0.1, 14, '#c9ced4'), P(1.85, 0.75, 0, 0.1, 0.1, 14, '#c9ced4'), P(0, 0.05, 14, 2, 0.9, 2, '#f4efe8'), P(0.3, 0.3, 16, 0.5, 0.4, 3, '#ffb3d1'), P(1.1, 0.3, 16, 0.5, 0.4, 2, '#1d1420')] });
  def('ironboard', { name: '다리미판', w: 2, d: 1, use: 'iron', parts: [P(0.3, 0.45, 0, 0.06, 0.1, 12, '#9aa3ad'), P(1.6, 0.45, 0, 0.06, 0.1, 12, '#9aa3ad'), P(0.05, 0.3, 12, 1.9, 0.4, 1, '#f4efe8'), P(1.4, 0.35, 13, 0.35, 0.25, 3, '#c9ced4')] });
  def('maidrack', { name: '메이드복 행거', w: 2, d: 1, use: 'wardrobe', parts: [P(0.05, 0.45, 0, 0.06, 0.1, 30, '#2f2f35'), P(1.89, 0.45, 0, 0.06, 0.1, 30, '#2f2f35'), P(0.05, 0.46, 29, 1.9, 0.08, 1, '#2f2f35'), P(0.2, 0.36, 8, 0.36, 0.28, 20, '#1d1a22'), P(0.24, 0.35, 12, 0.28, 0.02, 14, '#f4efe4'), P(0.7, 0.36, 8, 0.36, 0.28, 20, '#1d1a22'), P(0.74, 0.35, 12, 0.28, 0.02, 14, '#f4efe4'), P(1.2, 0.36, 8, 0.36, 0.28, 20, '#ff8fb5'), P(1.24, 0.35, 12, 0.28, 0.02, 14, '#1d1a22')] });

  // 욕실 · 스파 · 사우나
  T.pinkmarble = () => ({ base: '#f6dbe3', dots: [['#fbe9ee', .1], ['#e9c3cf', .05], ['#ffffff', .02]], seam: '#efd0da' });
  T.blackmarble = () => ({ base: '#2a2730', dots: [['#353240', .1], ['#d8b56a', .015], ['#4a4652', .04]], seam: '#3a3642' });
  T.saunawood = () => ({ base: '#c08a56', planks: '#9c6a3e', dots: [['#cc9864', .06]] });
  def('roomdoor', { name: '문', use: 'portal', blocks: true, parts: [P(0.08, 0, 0, 0.84, 0.12, 40, '#2a2830'), P(0.14, 0.02, 0, 0.72, 0.12, 37, '#f4efe8')], det: [{ p: 1, f: 'S', u: [0.56, 0.62], v: [16, 20], c: '#d8b56a' }] });
  def('roomdoorL', { name: '문', use: 'portal', blocks: true, parts: [P(0, 0.08, 0, 0.12, 0.84, 40, '#2a2830'), P(0.02, 0.14, 0, 0.12, 0.72, 37, '#f4efe8')], det: [{ p: 1, f: 'E', u: [0.56, 0.62], v: [16, 20], c: '#d8b56a' }] });
  def('saunadoor', { name: '사우나 문', use: 'portal', blocks: true, parts: [P(0.08, 0, 0, 0.84, 0.12, 40, '#6a4a34'), P(0.18, 0.02, 6, 0.64, 0.12, 30, '#e6b98a', { a: 1 })] });
  def('toilet', { name: '변기', use: 'toilet', parts: [P(0.25, 0.1, 0, 0.5, 0.25, 22, '#f4f1ee'), P(0.22, 0.3, 0, 0.56, 0.55, 10, '#f4f1ee'), P(0.24, 0.32, 10, 0.52, 0.5, 1, '#e8c56a')] });
  def('doublevanity', { name: '더블 세면대', w: 2, d: 1, use: 'vanity', parts: [P(0.05, 0.25, 0, 1.9, 0.7, 13, '#1d1a22'), P(0, 0.2, 13, 2, 0.8, 2, '#f6dbe3'), P(0.3, 0.35, 15, 0.45, 0.4, 1, '#ffffff'), P(1.25, 0.35, 15, 0.45, 0.4, 1, '#ffffff'), P(0.05, 0.1, 15, 1.9, 0.08, 24, '#d8b56a'), P(0.1, 0.12, 17, 1.8, 0.08, 20, '#dff3fb')] });
  def('towelrack', { name: '수건 선반', parts: [P(0.1, 0.35, 0, 0.8, 0.4, 30, '#d8b56a'), P(0.15, 0.4, 4, 0.7, 0.3, 5, '#ffffff'), P(0.15, 0.4, 12, 0.7, 0.3, 5, '#ffc0d6'), P(0.15, 0.4, 20, 0.7, 0.3, 5, '#ffffff')] });
  def('hottub', { name: '월풀 스파', w: 3, d: 3, use: 'sit', seats: [[0.8, 1.5, 1, 3], [2.2, 1.5, 3, 3], [1.5, 0.8, 0, 3]], parts: [P(0, 0, 0, 3, 3, 9, '#2a2730'), P(0.2, 0.2, 9, 2.6, 2.6, 1, '#7fd3ef'), P(-0.03, -0.03, 9, 3.06, 0.2, 2, '#d8b56a'), P(-0.03, 2.83, 9, 3.06, 0.2, 2, '#d8b56a')], det: [{ p: 1, f: 'T', r: [0.6, 0.6, 1.0, 0.9], c: '#ffffff' }, { p: 1, f: 'T', r: [1.8, 1.6, 2.2, 1.9], c: '#ffffff' }], light: { r: 2.4, c: '#9fe6ff', z: 10 } });
  def('massagebed', { name: '마사지 베드', w: 1, d: 2, use: 'sit', seats: [[0.5, 1.0, 0, 9]], parts: [...legs4(1, 2, 8, '#d8b56a', 0.12), P(0.05, 0.05, 8, 0.9, 1.9, 3, '#f4efe8'), P(0.1, 0.1, 11, 0.8, 0.4, 2, '#ffc0d6')] });
  def('towelshelf', { name: '타월 · 오일 장', w: 2, d: 1, parts: [P(0, 0.35, 0, 2, 0.55, 28, '#f4efe8'), ...[0.15, 0.6, 1.05, 1.5].map((x, i) => P(x, 0.45, 4 + (i % 2) * 10, 0.35, 0.35, 5, i % 2 ? '#ffc0d6' : '#ffffff')), P(0.3, 0.45, 20, 0.12, 0.12, 6, '#e8c56a'), P(1.2, 0.45, 20, 0.12, 0.12, 5, '#7a2f45')] });
  def('saunabench', { name: '사우나 계단 벤치', w: 4, d: 2, use: 'sit', seats: [[0.7, 0.5, 0, 16], [2.0, 0.5, 0, 16], [3.3, 0.5, 0, 16], [0.7, 1.5, 0, 8], [2.0, 1.5, 0, 8], [3.3, 1.5, 0, 8]], parts: [P(0, 0, 0, 4, 1, 16, '#b07a4a'), P(0, 1, 0, 4, 1, 8, '#c48c56')], det: [{ p: 0, f: 'T', r: [0, 0.45, 4, 0.55], c: '#9c6a3e' }, { p: 1, f: 'T', r: [0, 0.45, 4, 0.55], c: '#9c6a3e' }] });
  def('saunastove', { name: '사우나 스토브', use: 'sauna', parts: [P(0.1, 0.1, 0, 0.8, 0.8, 16, '#3a3a40'), P(0.15, 0.15, 16, 0.7, 0.7, 6, '#7a7f86'), P(0.25, 0.25, 22, 0.2, 0.2, 2, '#9aa3ad'), P(0.55, 0.45, 22, 0.2, 0.2, 2, '#9aa3ad')], det: [{ p: 0, f: 'S', u: [0.2, 0.6], v: [4, 9], c: '#ff6a2a' }], light: { r: 2.6, c: '#ffb070', z: 12 } });
  def('bucket', { name: '나무 바가지 · 통', blocks: false, parts: [P(0.3, 0.3, 0, 0.4, 0.4, 7, '#b07a4a'), P(0.32, 0.32, 7, 0.36, 0.36, 1, '#7fd3ef'), P(0.55, 0.45, 8, 0.3, 0.06, 1, '#9c6a3e')] });
  def('goldmirror', { name: '골드 거울', parts: [P(0.2, 0.42, 0, 0.6, 0.12, 34, '#d8b56a')], det: [{ p: 0, f: 'S', u: [0.05, 0.55], v: [3, 31], c: '#dff3fb' }] });
  def('chandelier', { name: '샹들리에 스탠드', parts: [P(0.4, 0.4, 0, 0.2, 0.2, 2, '#d8b56a'), P(0.47, 0.47, 2, 0.06, 0.06, 30, '#d8b56a'), P(0.2, 0.2, 30, 0.6, 0.6, 5, '#fff3c4'), P(0.3, 0.3, 26, 0.4, 0.4, 3, '#ffe2a8')], light: { r: 3, c: '#ffe8b8', z: 32 } });

  // ---------------- 2층 모던 주택 ----------------
  const baseBuilding = O.building;
  const PAL = {
    white: { w1: '#f1eee9', w2: '#3a383f', wood: '#9c7656', roof: '#e7e3dd', trim: '#2a2830', neon: '#ff6fb5' },
    grey: { w1: '#d9d4cc', w2: '#2f3238', wood: '#7f5c40', roof: '#cfc9c0', trim: '#26282d' },
    beige: { w1: '#e6dccb', w2: '#5a4a3a', wood: '#b08a5c', roof: '#d8cfbf', trim: '#3a3026' },
    dark: { w1: '#3b3a40', w2: '#e9e5df', wood: '#9c7656', roof: '#2f2e34', trim: '#1d1c21' },
    shop: { w1: '#f4f1ec', w2: '#f4f1ec', wood: '#9c7656', roof: '#e7e3dd', trim: '#2a2830' },
  };
  function villa(b, season, night) {
    const C = PAL[b.pal] || PAL.white;
    const H1 = b.shop ? 40 : 42, H2 = 38, two = !b.shop && !b.single;
    const ground = { x: 0, y: 0, z: 0, w: b.w, d: b.d, h: H1, c: C.w1, top: shade(C.roof, -0.05) };
    const uw = Math.max(3, Math.round(b.w * (b.upper || 0.62))), ud = Math.max(3, b.d - 1);
    const upper = { x: 0, y: 0, z: H1, w: uw, d: ud, h: H2, c: C.w2 };
    const slab1 = { x: -0.25, y: -0.25, z: H1, w: b.w + 0.5, d: b.d + 0.5, h: 3, c: C.roof };
    const slab2 = { x: -0.35, y: -0.35, z: H1 + H2, w: uw + 0.7, d: ud + 0.7, h: 4, c: C.roof };
    const rail = { x: uw + 0.15, y: b.d - 0.12, z: H1 + 3, w: b.w - uw - 0.3, d: 0.08, h: 10, c: '#bfe6f2' };
    const railR = { x: b.w - 0.12, y: 0.2, z: H1 + 3, w: 0.08, d: b.d - 0.4, h: 10, c: '#bfe6f2' };
    const boxes = two ? [ground, slab1, upper, slab2, rail] : [ground, slab1];
    const spr = G.makeSprite(boxes, (g, ox, oy) => {
      g.globalAlpha = 0.2; G.topRect(g, ox, oy, -0.4, -0.4, b.w + 0.7, b.d + 0.7, 0, '#000'); g.globalAlpha = 1;
      G.box(g, ox, oy, ground);
      // 기단 · 걸레받이
      G.faceRect(g, ox, oy, ground, 'L', 0, b.w, 0, 3, shade(C.w1, -0.35));
      G.faceRect(g, ox, oy, ground, 'R', 0, b.d, 0, 3, shade(C.w1, -0.45));
      const glass = (lit, f) => lit ? (f === 'R' ? '#f0cf8a' : '#ffe2a0') : night ? '#26304a' : (f === 'R' ? '#7fa9be' : '#9cc6da');
      const door = b.door, dw = door ? (door.wide ? 3 : 2) : 0;
      // 1층: 큰 통창 (멀리언 포함)
      for (const f of ['L', 'R']) {
        const len = f === 'L' ? b.w : b.d;
        const segs = [];
        let u = 0.5;
        while (u < len - 0.5) {
          const e = Math.min(len - 0.5, u + 2.6);
          if (door && door.f === f && e > door.u - 0.2 && u < door.u + dw + 0.2) { u = door.u + dw + 0.5; continue; }
          if (e - u > 0.8) segs.push([u, e]);
          u = e + 0.7;
        }
        for (const [a, e] of segs) {
          const lit = night && ((a * 7 + len) % 3 > 0.8);
          G.faceRect(g, ox, oy, ground, f, a - 0.05, e + 0.05, 5, H1 - 5, C.trim);
          G.faceRect(g, ox, oy, ground, f, a, e, 6, H1 - 6, glass(lit, f));
          for (let m = a + 0.85; m < e - 0.2; m += 0.85) G.faceRect(g, ox, oy, ground, f, m, m + 0.06, 6, H1 - 6, C.trim);
          if (!night) G.faceRect(g, ox, oy, ground, f, a + 0.12, a + 0.3, 10, H1 - 12, '#dff3fb');
        }
      }
      // 현관: 원목 문 + 캐노피
      if (door) {
        const f = door.f;
        G.faceRect(g, ox, oy, ground, f, door.u - 0.1, door.u + dw + 0.1, 0, 32, C.trim);
        G.faceRect(g, ox, oy, ground, f, door.u, door.u + dw, 0, 31, b.closed && !b.shop ? shade(C.wood, -0.2) : C.wood);
        for (let k = 1; k < dw * 4; k++) G.faceRect(g, ox, oy, ground, f, door.u + k * 0.25, door.u + k * 0.25 + 0.04, 0, 31, shade(C.wood, -0.15));
        G.faceRect(g, ox, oy, ground, f, door.u + dw - 0.25, door.u + dw - 0.18, 12, 20, '#e8c56a');
        if (b.shop) { G.faceRect(g, ox, oy, ground, f, door.u + 0.1, door.u + dw - 0.1, 4, 28, glass(night, f)); }
        const can = f === 'L' ? { x: door.u - 0.5, y: b.d, z: 33, w: dw + 1, d: 0.7, h: 2, c: C.trim } : { x: b.w, y: door.u - 0.5, z: 33, w: 0.7, d: dw + 1, h: 2, c: C.trim };
        G.box(g, ox, oy, can);
        if (b.sign) { // 문패
          const su = door.u + dw + 0.25;
          G.faceRect(g, ox, oy, ground, f, su, su + 0.7, 18, 23, '#2a2830'); G.faceRect(g, ox, oy, ground, f, su + 0.05, su + 0.65, 19, 22, b.sign);
        }
      }
      G.box(g, ox, oy, slab1);
      if (two) {
        // 테라스 바닥 (1층 지붕) 데크
        G.topRect(g, ox, oy, uw + 0.1, 0.1, b.w - 0.1, b.d - 0.1, H1 + 3, shade(C.wood, 0.05));
        for (let x = uw + 0.4; x < b.w - 0.1; x += 0.5) G.topRect(g, ox, oy, x, 0.1, x + 0.05, b.d - 0.1, H1 + 3, shade(C.wood, -0.15));
        G.box(g, ox, oy, upper);
        // 2층 목재 루버
        if (b.pal !== 'dark') for (let u = 0.2; u < uw; u += 0.35) G.faceRect(g, ox, oy, upper, 'L', u, u + 0.12, 3, H2 - 4, shade(C.w2, 0.08));
        // 2층 가로 창
        for (const f of ['L', 'R']) {
          const len = f === 'L' ? uw : ud;
          const a = 0.6, e = len - 0.6;
          const lit = night;
          G.faceRect(g, ox, oy, upper, f, a - 0.05, e + 0.05, 10, H2 - 9, C.trim);
          G.faceRect(g, ox, oy, upper, f, a, e, 11, H2 - 10, glass(lit, f));
          for (let m = a + 1.2; m < e - 0.2; m += 1.2) G.faceRect(g, ox, oy, upper, f, m, m + 0.06, 11, H2 - 10, C.trim);
        }
        G.box(g, ox, oy, slab2);
        // 처마 아래 간접조명 (밤)
        if (night) { G.faceRect(g, ox, oy, { x: -0.35, y: -0.35, z: H1 + H2, w: uw + 0.7, d: ud + 0.7, h: 4 }, 'L', 0, uw + 0.7, -1, 0, C.neon || '#ffe2a0'); }
        g.globalAlpha = 0.6; G.box(g, ox, oy, rail); g.globalAlpha = 1;
        if (b.w - uw > 1) { g.globalAlpha = 0.6; G.box(g, ox, oy, railR); g.globalAlpha = 1; }
      } else if (b.shopSign) {
        G.faceRect(g, ox, oy, ground, 'L', 0.3, b.w - 0.3, H1 - 4, H1 - 1, b.shopSign);
      }
    });
    return spr;
  }
  O.building = (b, season, night) => {
    if (!b.villa) return baseBuilding(b, season, night);
    const key = 'V|' + b.id + '|' + season + '|' + (night ? 1 : 0);
    if (O.cache.has(key)) return O.cache.get(key);
    const s = villa(b, season, night); O.cache.set(key, s); return s;
  };
})();
