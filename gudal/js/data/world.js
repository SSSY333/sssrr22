// 구달 하우스 — 맵 · 추가 가구 · 지구 동네 팔레트
// 가구 항목: [가구id, x, y, 회전(0~3), 스폿이름?]   스폿만: ['@', x, y, 방향(0=S,1=E,2=N,3=W), 스폿이름, 자세]
// 벽 장식: [벽 'B'(뒷벽) | 'L'(왼벽), 위치, 종류, 폭]
'use strict';
(() => {
  // ---------- 외계 행성 색 → 평범한 한국 동네 색 ----------
  const SP = PX.G.SEASON_PAL;
  Object.assign(SP.spring, { sand: '#b9b2a6', sand2: '#c8c1b5', grass: '#6aa95a', grass2: '#86c06e', flower: '#ffb3d1', leaf: '#5fae5a', leaf2: '#9ad37a', glow: '#fff3c4' });
  Object.assign(SP.summer, { sand: '#b3ab9e', sand2: '#c3bbae', grass: '#4f9a4a', grass2: '#6cb862', flower: '#ffd166', leaf: '#3f9a48', leaf2: '#78c46a', glow: '#fff3c4' });
  Object.assign(SP.autumn, { sand: '#b5aa9a', sand2: '#c6bba9', grass: '#a59a4a', grass2: '#c2b25a', flower: '#ff8b5e', leaf: '#e08a3a', leaf2: '#ffc46a', glow: '#ffe2a0' });
  Object.assign(SP.winter, { sand: '#c4c2c6', sand2: '#d8d6da', grass: '#a9b8ad', grass2: '#cfdad2', flower: '#e8f2ff', leaf: '#8fa89a', leaf2: '#eef4f8', glow: '#fff3c4' });

  // ---------- 추가 가구 ----------
  const F = PX.FURN;
  const P = (x, y, z, w, d, h, c, o) => [x, y, z, w, d, h, c, o];
  const def = (id, o) => { F[id] = Object.assign({ id, w: 1, d: 1, parts: [], det: [], blocks: true, use: null, seats: null, cat: 'misc' }, o); };
  def('futon', { name: '구달의 간이 매트리스', w: 1, d: 2, use: 'bed', seats: [[0.5, 1.0, 0, 5]],
    parts: [P(0.04, 0.05, 0, 0.92, 1.9, 4, '#6b6f7a'), P(0.08, 0.7, 4, 0.84, 1.2, 2, '#3a3d48'), P(0.14, 0.12, 4, 0.7, 0.4, 3, '#d9d6cf')],
    det: [{ p: 1, f: 'T', r: [0.1, 1.2, 0.9, 1.3], c: '#c43d4b' }] });
  def('ashtray', { name: '재떨이 스탠드', use: 'smoke', parts: [P(0.4, 0.4, 0, 0.2, 0.2, 14, '#5a5f66'), P(0.28, 0.28, 14, 0.44, 0.44, 3, '#3a3f45')], det: [{ p: 1, f: 'T', r: [0.34, 0.34, 0.66, 0.66], c: '#9a948c' }] });
  def('trashbins', { name: '분리수거함', w: 2, d: 1, parts: [P(0.05, 0.2, 0, 0.6, 0.6, 14, '#3b7dd8'), P(0.7, 0.2, 0, 0.6, 0.6, 14, '#e8c56a'), P(1.35, 0.2, 0, 0.6, 0.6, 14, '#6aa95a')] });
  def('laundry', { name: '빨래 건조대', w: 2, d: 1, blocks: true, use: 'laundry', parts: [P(0.05, 0.4, 0, 0.08, 0.2, 22, '#c9ced4'), P(1.87, 0.4, 0, 0.08, 0.2, 22, '#c9ced4'), P(0.05, 0.45, 20, 1.9, 0.1, 1, '#c9ced4'), P(0.3, 0.46, 10, 0.4, 0.05, 10, '#ff9ec2'), P(0.85, 0.46, 12, 0.35, 0.05, 8, '#1d1420'), P(1.3, 0.46, 9, 0.45, 0.05, 11, '#9fd8ff')] });
  def('washer', { name: '세탁기', use: 'washer', parts: [P(0.08, 0.1, 0, 0.84, 0.82, 22, '#eef0f4')], det: [{ p: 0, f: 'S', u: [0.2, 0.64], v: [6, 16], c: '#9aa3ad' }, { p: 0, f: 'S', u: [0.28, 0.56], v: [8, 14], c: '#bfe6f2' }] });
  def('shoe', { name: '신발장', w: 2, d: 1, parts: [P(0, 0.3, 0, 2, 0.6, 12, '#c9b48c'), P(-0.02, 0.28, 12, 2.04, 0.64, 1, '#a89470')] });
  def('cartstand', { name: '포장마차', w: 3, d: 2, use: 'stall', parts: [P(0, 0.4, 0, 3, 1.4, 12, '#c43d4b'), P(0.05, 0.4, 12, 2.9, 1.4, 1, '#9aa3ad'), P(0.1, 0.3, 30, 2.8, 1.6, 2, '#ff8a3a'), P(0.1, 0.4, 13, 0.08, 0.08, 17, '#5a5f66'), P(2.82, 0.4, 13, 0.08, 0.08, 17, '#5a5f66')], light: { r: 3.5, c: '#ffb070', z: 26, night: true } });

  const M = PX.MAPS = {};
  const room = (id, o) => { M[id] = Object.assign({ id, kind: 'in', wallH: 84 }, o); };

  // ---------- 예슬의 집 (복층 아님, 투룸 오피스텔) ----------
  room('home', { name: '예슬의 집', w: 14, h: 12, floor: 'wood', wall: '#efe3d6', exit: 11, parent: 'town',
    furn: [
      ['bigbed', 0, 0, 0, 'home.bed'], ['sidetable', 2, 0, 0], ['vanity', 3, 0, 0, 'home.vanity'], ['wardrobe', 4, 0, 0, 'home.wardrobe'], ['moodlamp', 6, 0, 0],
      ['kitchen', 8, 0, 0, 'home.kitchen'], ['@', 9, 1, 2, 'home.cook', 'work'], ['fridge', 10, 0, 0, 'home.fridge'], ['sink', 11, 0, 0, 'home.sink'], ['washer', 12, 0, 0, 'home.washer'], ['bigplant', 13, 0, 0],
      ['table', 9, 3, 0], ['chair', 8, 3, 3, 'home.chair1'], ['chair', 8, 4, 3, 'home.chair2'], ['chair', 11, 4, 1, 'home.chair3'],
      ['tv', 0, 5, 3, 'home.tv'], ['rug', 2, 5, 0], ['sofa', 4, 5, 1, 'home.sofa'], ['lamp', 4, 7, 0], ['sidetable', 4, 4, 0],
      ['futon', 13, 7, 0, 'home.futon'], ['crates', 12, 10, 1], ['@', 12, 7, 1, 'home.window', 'stand'],
      ['laundry', 6, 9, 0, 'home.laundry'], ['@', 7, 8, 0, 'home.fold', 'work'],
      ['shoe', 9, 10, 0], ['plant', 0, 11, 0], ['mirror', 0, 9, 3],
      ['@', 3, 3, 0, 'home.clean1', 'work'], ['@', 6, 4, 1, 'home.clean2', 'work'], ['@', 10, 7, 3, 'home.clean3', 'work'], ['@', 2, 9, 0, 'home.clean4', 'work'],
      ['@', 6, 6, 3, 'home.stand', 'stand'], ['@', 11, 9, 2, 'home.door', 'stand'],
    ],
    walls: [['B', 1.0, 'window', 1.0], ['B', 6.8, 'poster', 0.7], ['L', 2.4, 'clock', 0.5], ['L', 7.6, 'window', 1.0]] });

  // ---------- 편의점 ----------
  room('store', { name: '24시 편의점 「쓰리세븐」', w: 12, h: 9, floor: 'tile', wall: '#e9eef2', exit: 9, parent: 'town',
    furn: [
      ['fridge', 0, 0, 0], ['fridge', 1, 0, 0], ['fridge', 2, 0, 0], ['fridge', 3, 0, 0], ['vending', 5, 0, 0], ['crates', 10, 0, 0],
      ['pxshelf', 1, 3, 0, 'store.shelf1'], ['pxshelf', 5, 3, 0, 'store.shelf2'], ['pxshelf', 1, 6, 0, 'store.shelf3'], ['pxshelf', 5, 6, 0, 'store.shelf4'],
      ['shopcounter', 9, 4, 1, 'store.counter'], ['@', 11, 4, 3, 'store.clerk', 'stand'], ['@', 8, 5, 1, 'store.pay', 'stand'], ['@', 3, 5, 2, 'store.browse', 'stand'],
    ],
    walls: [['B', 7.0, 'notice', 0.9], ['L', 2.0, 'window', 1.0], ['L', 5.2, 'window', 1.0]] });

  // ---------- 동네 ----------
  const town = { id: 'town', name: '망원동 골목', kind: 'out', w: 40, h: 36, fill: 'concrete', buildings: [], decor: [], zones: [] };
  town.buildings = [
    { id: 'b_home', name: '예슬의 오피스텔 「하이빌 302호」', to: 'home', x: 4, y: 4, w: 10, d: 8, h: 70, wall: '#d9cbb8', roof: '#8a7a6a', stripe: '#c25b6a', icon: 'home', door: { f: 'L', u: 5 }, roofDeco: ['ac', 'solar'] },
    { id: 'b_store', name: '24시 편의점 「쓰리세븐」', to: 'store', x: 24, y: 4, w: 9, d: 7, h: 44, wall: '#f2f2ee', roof: '#3b7dd8', stripe: '#ff8a3a', icon: 'box', door: { f: 'L', u: 4 }, roofDeco: ['ac'] },
    { id: 'b_laundry', name: '빨래방 「뽀송」', x: 26, y: 20, w: 7, d: 6, h: 40, wall: '#bfe6f2', roof: '#5b8fd0', stripe: '#ffffff', icon: 'drop', closed: true, door: { f: 'L', u: 3 }, closedMsg: '🫧 빨래방 「뽀송」 — 구달이 맨날 메이드복 빨러 오는 곳. 지금은 공사 중.', roofDeco: ['vents'] },
    { id: 'b_chicken', name: '치킨집 「두마리 형님」', x: 4, y: 22, w: 8, d: 6, h: 42, wall: '#ffd166', roof: '#c43d4b', stripe: '#1d1420', icon: 'fork', closed: true, door: { f: 'L', u: 4 }, closedMsg: '🍗 「두마리 형님」 — 사장님이 구달 옛 부하라는 소문이 있다. 오늘은 휴무.', roofDeco: ['vents'] },
    { id: 'b_mart', name: '부동산 「대박」', x: 33, y: 20, w: 5, d: 5, h: 38, wall: '#c9c1b6', roof: '#7f7560', stripe: '#3b7dd8', icon: 'doc', closed: true, door: { f: 'L', u: 3 }, closedMsg: '🏠 부동산 「대박」 — 유리창에 "보증금 0원 원룸 없음"이라고 써 붙여 있다.', roofDeco: [] },
  ];
  town.roads = [{ x0: 17, y0: 0, x1: 20, y1: 35, axis: 'y' }, { x0: 0, y0: 15, x1: 39, y1: 17, axis: 'x' }];
  town.zones = [
    { t: 'grass', x0: 23, y0: 28, x1: 37, y1: 34 }, { t: 'dirt', x0: 26, y0: 30, x1: 34, y1: 33 },
    { t: 'grass', x0: 1, y0: 30, x1: 10, y1: 34 },
  ];
  const D = town.decor;
  for (const y of [3, 10, 22, 29]) D.push(['streetlamp', 16, y, 0]);
  for (const x of [4, 11, 26, 34]) D.push(['streetlamp', x, 14, 0]);
  D.push(['ashtray', 34, 9, 0, null], ['benchout', 34, 6, 1], ['vending', 33, 4, 0], ['trashbins', 22, 9, 1]);
  D.push(['trashbins', 2, 12, 0], ['bush', 1, 5, 0], ['bush', 1, 8, 0], ['planter', 13, 13, 0]);
  D.push(['tree', 24, 28, 0], ['tree2', 36, 29, 0], ['tree', 37, 33, 0], ['tree2', 23, 33, 0], ['benchout', 28, 28, 0], ['benchout', 31, 34, 2], ['parasol', 27, 31, 0]);
  D.push(['tree', 2, 31, 0], ['tree2', 8, 33, 0], ['bush', 5, 30, 0], ['benchout', 4, 33, 0]);
  D.push(['cartstand', 11, 19, 0], ['crates', 22, 23, 1], ['tree', 38, 18, 0]);
  town.spots = {
    'town.smoke': [34, 10, 1, 'stand'], 'town.bench': [35, 7, 3, 'stand'], 'town.door': [9, 13, 0, 'stand'], 'town.storefront': [28, 12, 0, 'stand'],
    'town.park': [30, 30, 2, 'stand'], 'town.cart': [12, 21, 2, 'stand'], 'town.corner': [21, 18, 0, 'stand'],
  };
  M.town = town;
})();
