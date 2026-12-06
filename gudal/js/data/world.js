// 구달 하우스 — 맵 (넓은 마당이 있는 2층 단독주택 · 넓직한 고급 주택가)
// 가구 항목: [가구id, x, y, 회전(0~3), 스폿이름?]   스폿만: ['@', x, y, 방향(0=S,1=E,2=N,3=W), 스폿이름, 자세]
// portals: 다른 맵으로 가는 통로 {spot | x,y, to, at:[x,y], label}
'use strict';
(() => {
  // ---------- 계절 색: 평범한 지구 동네 ----------
  const SP = MG.G.SEASON_PAL;
  Object.assign(SP.spring, { sand: '#c9c2b6', sand2: '#d6d0c4', grass: '#6aa95a', grass2: '#86c06e', flower: '#ffb3d1', leaf: '#ff9ec2', leaf2: '#ffd1e3', glow: '#fff3c4' });
  Object.assign(SP.summer, { sand: '#c3bcb0', sand2: '#d1cabe', grass: '#4f9a4a', grass2: '#6cb862', flower: '#ffd166', leaf: '#3f9a48', leaf2: '#78c46a', glow: '#fff3c4' });
  Object.assign(SP.autumn, { sand: '#c5baa9', sand2: '#d3c8b7', grass: '#a59a4a', grass2: '#c2b25a', flower: '#ff8b5e', leaf: '#d9553a', leaf2: '#f2994a', glow: '#ffe2a0' });
  Object.assign(SP.winter, { sand: '#cfcdd1', sand2: '#e0dee2', grass: '#a9b8ad', grass2: '#cfdad2', flower: '#e8f2ff', leaf: '#b7c4bd', leaf2: '#f2f6f8', glow: '#fff3c4' });

  const M = MG.MAPS = {};
  // 맵 바깥(걸을 수 없는 곳)에 나무를 둘러 심는다 — 길이 이어지는 칸은 비운다
  function ring(w, h, keepX, keepY, seed, zones) {
    let r = seed; const rnd = () => (r = (r * 9301 + 49297) % 233280) / 233280;
    const out = [], kinds = ['pine', 'maple', 'topiary', 'pine', 'maple', 'bush'];
    const free = (x, y) => !keepX.some(([a, b]) => x >= a - 1 && x <= b + 1) && !keepY.some(([a, b]) => y >= a - 1 && y <= b + 1);
    for (let y = -12; y < h + 12; y += 2) for (let x = -12; x < w + 12; x += 2) {
      if (x >= -1 && y >= -1 && x <= w && y <= h) continue;
      const xx = x + Math.floor(rnd() * 2), yy = y + Math.floor(rnd() * 2);
      const inX = xx >= 0 && xx < w, inY = yy >= 0 && yy < h;
      if ((inX && keepX.length && !free(xx, -99)) || (inY && keepY.length && !free(-99, yy))) continue;
      if ((zones || []).some(z => xx >= z.x0 - 1 && xx <= z.x1 + 1 && yy >= z.y0 - 1 && yy <= z.y1 + 1)) continue;
      if (rnd() < 0.62) out.push([kinds[Math.floor(rnd() * kinds.length)], xx, yy, 0]);
    }
    return out;
  }
  const room = (id, o) => { M[id] = Object.assign({ id, kind: 'in', wallH: 84 }, o); };
  const out = (id, o) => { M[id] = Object.assign({ id, kind: 'out', buildings: [], decor: [], zones: [], spots: {}, portals: [], apron: 'granite' }, o); };

  // =============== 마당 (34×30) ===============
  const yard = { name: '우리 집 · 마당', w: 34, h: 30, fill: 'lawn', arrive: [13, 27], margin: 30, outer: 'lawn', bg: '#4f7a46' };
  // 대문 밖: 인도 + 찻길 (동네로 이어지는 길)
  yard.outerZones = [{ t: 'granite', x0: 12, y0: 30, x1: 14, y1: 30 }, { t: 'granite', x0: 21, y0: 30, x1: 28, y1: 30 },
    { t: 'paving', x0: -24, y0: 31, x1: 57, y1: 31 }, { t: 'road', x0: -24, y0: 32, x1: 57, y1: 35 }, { t: 'paving', x0: -24, y0: 36, x1: 57, y1: 36 }];
  yard.outerDecor = [['lamp2', 11, 31, 0], ['lamp2', 16, 31, 0], ['lamp2', 29, 31, 0], ['mailbox', 15, 30, 0]]; // 맵 밖엔 나무를 두지 않는다
  yard.buildings = [
    { id: 'b_house', villa: true, pal: 'white', upper: 0.6, name: '우리 집', to: '1f', x: 6, y: 3, w: 14, d: 9, h: 84, sign: '#ff7aa2', door: { f: 'L', u: 5, wide: true } },
  ];
  yard.zones = [
    { t: 'granite', x0: 12, y0: 12, x1: 14, y1: 29 },                  // 현관 → 대문 돌길
    { t: 'deck', x0: 21, y0: 3, x1: 32, y1: 12 }, { t: 'pooltile', x0: 23, y0: 5, x1: 30, y1: 9 }, // 수영장 데크
    { t: 'granite', x0: 21, y0: 15, x1: 28, y1: 29 },                  // 차고 앞
    { t: 'deck', x0: 1, y0: 16, x1: 9, y1: 24 },                       // 바비큐 데크
  ];
  const yd = yard.decor = [];
  for (let x = 0; x <= 30; x += 3) yd.push(['hedge3', x, 0, 0]);
  yd.push(['hedge', 33, 0, 0]);
  for (let y = 1; y < 28; y++) { yd.push(['hedge', 0, y, 0]); yd.push(['hedge', 33, y, 0]); }
  for (const x of [0, 3, 6]) yd.push(['stonewall', x, 28, 0]);
  yd.push(['hedge', 9, 28, 0], ['hedge', 10, 28, 0]);
  yd.push(['gatepost', 11, 28, 0], ['gatepost', 15, 28, 0], ['stonewall', 16, 28, 0], ['gatepost', 19, 28, 0], ['gatepost', 29, 28, 0], ['stonewall', 30, 28, 0]);
  yd.push(['pine', 1, 1, 0], ['pine', 32, 1, 0], ['pine', 1, 26, 0], ['pine', 32, 26, 0], ['maple', 2, 10, 0], ['maple', 31, 14, 0], ['maple', 10, 25, 0], ['maple', 17, 24, 0]);
  yd.push(['topiary', 6, 13, 0], ['topiary', 19, 13, 0], ['flowerpot', 11, 13, 0], ['flowerpot', 15, 13, 0], ['sculpture', 17, 18, 0]);
  for (const y of [16, 20, 24]) { yd.push(['bollard', 11, y, 0], ['bollard', 15, y, 0]); }
  // 수영장
  yd.push(['sunbed', 24, 10, 0, 'yard.sunbed'], ['sunbed', 26, 10, 0, 'yard.sunbed2'], ['sunbed', 28, 10, 0], ['poolladder', 22, 6, 0], ['flowerpot', 31, 3, 0], ['flowerpot', 21, 12, 0]);
  // 차고
  yd.push(['car', 23, 18, 0], ['bollard', 21, 16, 0], ['bollard', 28, 16, 0]);
  // 바비큐 데크
  yd.push(['bbq', 2, 17, 0, 'yard.bbq'], ['patiotable', 5, 19, 0], ['patiochair', 4, 19, 1, 'yard.chair1'], ['patiochair', 7, 20, 3, 'yard.chair2'], ['patiochair', 5, 21, 2, 'yard.chair3'], ['patiochair', 6, 18, 0], ['benchout', 3, 23, 0, 'yard.moon'], ['bollard', 1, 16, 0], ['bollard', 9, 24, 0]);
  // 구달의 흡연 구역 (집 안은 금연)
  yd.push(['ashtray', 31, 23, 0]);
  yd.push(['doghouse', 6, 26, 0], ['swing', 18, 21, 0, 'yard.swing'], ['flowerbox', 8, 13, 0], ['flowerbox', 16, 13, 0], ['flowerbox', 2, 13, 0], ['flowerpot', 21, 14, 0], ['dogtoys', 7, 24, 0]);
  // 꽃 정원: 집 둘레를 꽃밭 공원처럼
  yard.zones.push({ t: 'flowers', x0: 1, y0: 2, x1: 5, y1: 12 }, { t: 'flowers', x0: 16, y0: 13, x1: 20, y1: 17 }, { t: 'flowers', x0: 16, y0: 25, x1: 20, y1: 27 }, { t: 'flowers', x0: 1, y0: 25, x1: 5, y1: 27 }, { t: 'flowers', x0: 29, y0: 13, x1: 32, y1: 20 });
  yd.push(['flowerbed2', 2, 4, 0], ['flowerbed2', 2, 8, 0], ['rosebush', 4, 2, 0], ['rosebush', 4, 11, 0], ['birdbath', 4, 6, 0],
    ['rosearch', 12, 26, 0], ['tulips', 16, 14, 0], ['tulips', 19, 15, 0], ['rosebush', 20, 18, 0], ['birdbath', 16, 16, 0], ['tulips', 16, 26, 0], ['rosebush', 19, 26, 0],
    ['rosebush', 2, 25, 0], ['lavender', 3, 27, 0], ['lavender', 29, 13, 0], ['lavender', 29, 19, 0], ['rosebush', 32, 16, 0], ['tulips', 9, 15, 0]);
  yard.spots = { 'yard.smoke': [30, 23, 1, 'stand'], 'yard.lawn': [9, 27, 0, 'stand'], 'yard.pool': [22, 8, 1, 'stand'], 'yard.gate': [13, 27, 0, 'stand'], 'yard.grill': [3, 18, 2, 'stand'] };
  yard.portals = [{ x: 13, y: 29, to: 'town', at: [9.5, 15.5], label: '🚪 대문 밖으로' }];
  out('yard', yard);

  // =============== 1층 세탁실 (거실 뒤쪽 문) ===============
  room('laundry', { name: '우리 집 · 1층 세탁실', w: 9, h: 7, floor: 'tile', wall: '#e8f2f6', exit: 4, exitTo: ['1f', 1.5, 1.5], exitLabel: '🚪 거실로', wallH: 70,
    furn: [
      ['washer', 0, 0, 0, 'laundry.washer'], ['washer', 1, 0, 0], ['dryer', 2, 0, 0], ['dryer', 3, 0, 0], ['detergent', 4, 0, 0], ['sink', 5, 0, 0],
      ['laundry', 7, 0, 0, 'laundry.rack'], ['laundry', 7, 3, 1], ['basket', 0, 3, 0], ['basket', 0, 4, 0],
      ['foldtable', 2, 3, 0, 'laundry.table'], ['@', 3, 4, 2, 'laundry.fold', 'work'], ['ironboard', 6, 5, 0], ['plant', 8, 6, 0],
    ],
    walls: [['B', 6.6, 'window', 1.0], ['L', 2.0, 'window', 1.0]] });

  // =============== 1층 (16×13) ===============
  room('1f', { name: '우리 집 · 1층 거실', w: 22, h: 17, floor: 'marble', wall: '#f3f0eb', exit: 11, parent: 'yard',
    furn: [
      // 세탁실 문 (왼쪽 뒤 벽) · 책장
      ['bigplant', 0, 0, 0], ['roomdoor', 1, 0, 0, '1f.laundryroom'], ['bookshelf', 3, 0, 0], ['bookshelf', 5, 0, 0],
      // 주방 (가운데 뒤)
      ['kitchen', 8, 0, 0, '1f.kitchen'], ['@', 9, 1, 2, '1f.cook', 'work'], ['fridge', 10, 0, 0, '1f.fridge'], ['sink', 11, 0, 0, '1f.sink'], ['cabinet', 12, 0, 0], ['winefridge', 14, 0, 0], ['barcart', 15, 0, 0],
      ['island', 8, 4, 0], ['stool_black', 8, 5, 2, '1f.stool1'], ['stool_black', 9, 5, 2, '1f.stool2'], ['stool_black', 10, 5, 2, '1f.stool3'],
      // 식사 공간 (오른쪽)
      ['table', 15, 4, 0], ['chair', 14, 4, 3], ['chair', 14, 5, 3, '1f.chair'], ['chair', 17, 4, 1], ['chair', 17, 5, 1],
      ['plant', 18, 0, 0], ['stairs', 20, 0, 0, '1f.stairs'], ['roomdoor', 17, 0, 0, '1f.spa'], ['roomdoorL', 0, 6, 0, '1f.bath'],
      // 거실 (왼쪽 앞)
      ['aquarium2', 0, 3, 3], ['bigtv', 0, 8, 3, '1f.tv'], ['leopard', 3, 8, 0], ['coffeetable', 3, 10, 0], ['sofa_black', 6, 8, 1, '1f.sofa'], ['floorlamp', 6, 11, 0], ['neonheart', 0, 13, 0],
      ['dogbed', 2, 14, 0, '1f.dogbed'], ['dogtoys', 3, 14, 0], ['beanbag', 5, 14, 0, '1f.beanbag'],
      // 피아노 · 그림 · 안마 의자
      ['piano', 10, 9, 0, '1f.piano'], ['artframe', 16, 8, 0], ['massage', 17, 10, 3, '1f.massage'], ['bigplant', 13, 8, 0],
      // 구달 구석 (오른쪽 앞)
      ['stairs_b1', 20, 11, 0, '1f.basement'], ['crates', 19, 15, 0], ['plant', 21, 15, 0],
      // 현관
      ['shoeshelf', 13, 15, 0], ['bigplant', 9, 15, 0],
      ['@', 4, 5, 0, '1f.clean1', 'work'], ['@', 15, 8, 3, '1f.clean2', 'work'], ['@', 12, 12, 0, '1f.clean3', 'work'],
    ],
    walls: [['B', 2.8, 'window', 1.2], ['B', 15.2, 'window', 1.2], ['L', 11.2, 'window', 1.4], ['L', 15.0, 'clock', 0.5]],
    portals: [{ spot: '1f.stairs', to: '2f', at: [11.5, 10.5], label: '⬆️ 2층으로' }, { spot: '1f.basement', to: 'b1', at: [9.5, 8.5], label: '⬇️ 지하 · 구달의 방' }, { spot: '1f.spa', to: 'spa', at: [7.5, 9.5], label: '🫧 스파' }, { spot: '1f.bath', to: 'bath1', at: [4.5, 5.5], label: '🚽 1층 화장실' }, { spot: '1f.laundryroom', to: 'laundry', at: [4.5, 5.5], label: '🧺 세탁실' }] });

  // =============== 지하 (12×10) — 구달의 방 (입주 메이드 방) ===============
  room('b1', { name: '우리 집 · 지하 · 구달의 방', w: 12, h: 10, floor: 'darkwood', wall: '#d9d2c6', exit: 9, exitTo: ['1f', 19.5, 12.5], exitLabel: '⬆️ 1층으로', wallH: 76,
    furn: [
      ['gdbed', 0, 0, 0, 'b1.bed'], ['sidetable', 1, 0, 0], ['moodlamp', 2, 0, 0], ['maidrack', 4, 0, 0, 'b1.rack'], ['wardrobe', 6, 0, 0, 'b1.wardrobe'],
      ['desk', 9, 0, 0], ['chair', 10, 1, 2, 'b1.desk'], ['gdshelf', 11, 3, 3, 'b1.gdshelf'],
      ['tv', 0, 5, 3, 'b1.tv'], ['rug', 1, 5, 0], ['sofa_green', 4, 5, 1, 'b1.sofa'], ['lamp', 4, 7, 0],
      ['ironboard', 6, 3, 0, 'b1.iron'], ['@', 7, 4, 2, 'b1.ironing', 'work'], ['punchbag', 11, 7, 0, 'b1.gym'], ['weights', 8, 7, 0], ['plant', 0, 9, 0],
    ],
    walls: [['B', 2.6, 'window', 0.8], ['B', 7.8, 'clock', 0.5], ['L', 3.2, 'poster', 0.7], ['L', 7.4, 'board', 1.2]] });


  // =============== 2층 (20×15) — 블랙 & 핑크 ===============
  room('2f', { name: '우리 집 · 2층 거실', w: 16, h: 12, floor: 'oak', wall: '#f6ecf0', exit: 12, exitTo: ['1f', 20.5, 3.5], exitLabel: '⬇️ 1층으로',
    furn: [
      ['bigplant', 0, 0, 0], ['roomdoor', 1, 0, 0, '2f.bedroom'], ['neonheart', 2, 0, 0], ['moodlamp', 3, 0, 0], ['bunnyplush', 4, 0, 0], ['flowerpot', 5, 0, 0], ['tv', 6, 0, 0, '2f.tv'], ['artframe', 8, 0, 0],
      ['flowerpot', 9, 0, 0], ['roomdoor', 10, 0, 0, '2f.dressroom'], ['bigplant', 11, 0, 0], ['flowerpot', 15, 0, 0],
      ['glassdoor', 0, 4, 0, '2f.veranda'], ['roomdoorL', 0, 8, 0, '2f.bath'],
      ['leopard', 6, 2, 0], ['sofa_pink', 6, 5, 2, '2f.sofa'], ['floorlamp', 8, 5, 0],
      ['beanbag', 3, 4, 0, '2f.beanbag'], ['beanbag', 10, 4, 0], ['plant', 15, 4, 0], ['coffeetable', 12, 4, 0],
      ['dogbed', 2, 10, 0, '2f.dogbed'], ['dogtoys', 3, 10, 0], ['bigplant', 0, 11, 0], ['flowerpot', 15, 6, 0], ['bigplant', 15, 11, 0],
      ['stairsdown', 13, 8, 0],
      ['@', 9, 8, 0, '2f.clean1', 'work'], ['@', 4, 7, 0, '2f.clean2', 'work'],
    ],
    walls: [['B', 13.4, 'window', 1.0], ['L', 2.0, 'window', 1.0], ['L', 10.4, 'window', 0.9]],
    portals: [{ spot: '2f.veranda', to: 'veranda', at: [1.5, 1.5], label: '🌙 베란다로' }, { spot: '2f.bath', to: 'bath2', at: [5.5, 6.5], label: '🛁 2층 화장실' },
      { spot: '2f.bedroom', to: 'bed2', at: [2.5, 6.5], label: '🛏️ 침실' }, { spot: '2f.dressroom', to: 'dress', at: [4.5, 5.5], label: '👗 드레스룸' }] });

  // =============== 2층 침실 (10×8) ===============
  room('bed2', { name: '우리 집 · 2층 침실', w: 10, h: 8, floor: 'oak', wall: '#f6e4ec', exit: 2, exitTo: ['2f', 1.5, 1.5], exitLabel: '🚪 거실로', wallH: 76,
    furn: [
      ['flowerpot', 0, 0, 0], ['bed_gal', 1, 0, 0, '2f.bed'], ['sidetable', 3, 0, 0], ['moodlamp', 4, 0, 0], ['vanity', 7, 0, 0, '2f.vanity'], ['mirror', 8, 0, 0], ['bigplant', 9, 0, 0],
      ['rug', 4, 3, 0], ['bunnyplush', 0, 3, 0], ['candles', 9, 3, 0], ['flowerpot', 0, 7, 0], ['plant', 9, 7, 0],
    ],
    walls: [['B', 5.6, 'window', 1.0], ['L', 4.0, 'window', 1.0]] });

  // =============== 2층 드레스룸 (9×7) ===============
  room('dress', { name: '우리 집 · 2층 드레스룸', w: 9, h: 7, floor: 'oak', wall: '#f3e8ee', exit: 4, exitTo: ['2f', 10.5, 1.5], exitLabel: '🚪 거실로', wallH: 76,
    furn: [
      ['wardrobe_black', 0, 0, 0, '2f.wardrobe'], ['clothesrack', 2, 0, 0], ['clothesrack2', 4, 0, 0], ['shoeshelf', 6, 0, 0], ['mirror', 8, 0, 0],
      ['bagshelf', 8, 2, 3], ['scentshelf', 0, 3, 3], ['jewelry', 4, 3, 0], ['bigplant', 0, 6, 0], ['flowerpot', 8, 6, 0],
    ],
    walls: [['L', 1.6, 'poster', 0.6]] });

  // =============== 1층 파우더룸 화장실 (9×7) ===============
  room('bath1', { name: '우리 집 · 1층 화장실', w: 9, h: 7, floor: 'pinkmarble', wall: '#f7e4ea', exit: 4, exitTo: ['1f', 1.5, 6.5], exitLabel: '🚪 거실로', wallH: 78,
    furn: [['doublevanity', 1, 0, 0, 'bath1.vanity'], ['goldmirror', 3, 0, 0], ['toilet', 7, 0, 0, 'bath1.toilet'], ['scentshelf', 4, 0, 0], ['towelrack', 0, 3, 3], ['chandelier', 8, 4, 0], ['flowerpot', 0, 6, 0], ['candles', 6, 3, 0], ['flowerpot', 8, 6, 0]],
    walls: [['B', 6.2, 'window', 0.6], ['L', 1.4, 'poster', 0.6]] });

  // =============== 1층 스파 (14×11) ===============
  room('spa', { name: '우리 집 · 1층 스파', w: 14, h: 11, floor: 'blackmarble', wall: '#efe6dc', exit: 7, exitTo: ['1f', 17.5, 1.5], exitLabel: '🚪 거실로', wallH: 84,
    furn: [
      ['bigplant', 0, 0, 0], ['towelshelf', 1, 0, 0], ['spastall', 3, 0, 0, 'spa.shower'], ['spastall', 4, 0, 0], ['candles', 5, 0, 0], ['diffuser', 6, 0, 0],
      ['saunadoor', 8, 0, 0, 'spa.sauna'], ['chandelier', 10, 0, 0], ['bigplant', 13, 0, 0],
      ['hottub', 5, 3, 0, 'spa.tub'], ['candles', 4, 4, 0], ['candles', 8, 6, 0],
      ['sunbed', 0, 4, 0, 'spa.lounge1'], ['sunbed', 1, 4, 0, 'spa.lounge2'], ['flowerpot', 0, 7, 0],
      ['massagebed', 11, 3, 0, 'spa.massage'], ['towelrack', 13, 3, 3], ['massagebed', 11, 6, 0], ['floorlamp', 13, 6, 0],
      ['chandelier', 0, 10, 0], ['bigplant', 13, 10, 0], ['flowerpot', 4, 10, 0], ['flowerpot', 10, 10, 0],
    ],
    walls: [['B', 9.8, 'window', 1.6], ['L', 2.0, 'mirrorw', 1.4], ['L', 7.4, 'window', 1.2]],
    portals: [{ spot: 'spa.sauna', to: 'sauna', at: [4.5, 5.5], label: '🔥 사우나' }] });

  // =============== 사우나 (8×7) — 스파 안쪽 ===============
  room('sauna', { name: '우리 집 · 사우나', w: 8, h: 7, floor: 'saunawood', wall: '#b98251', exit: 4, exitTo: ['spa', 8.5, 1.5], exitLabel: '🚪 스파로', wallH: 70, amb: 0.15, tint: ['#ff9a4a', 0.12],
    furn: [['saunabench', 0, 0, 0, 'sauna.bench'], ['saunabench', 4, 0, 0, 'sauna.bench2'], ['saunastove', 7, 3, 0, 'sauna.stove'], ['bucket', 6, 3, 0], ['towelrack', 0, 4, 3]],
    walls: [['B', 3.4, 'clock', 0.5]] });

  // =============== 2층 화장실 (11×8) — 블랙 & 핑크 ===============
  room('bath2', { name: '우리 집 · 2층 화장실', w: 11, h: 8, floor: 'blackmarble', wall: '#f6d6e2', exit: 5, exitTo: ['2f', 1.5, 8.5], exitLabel: '🚪 거실로', wallH: 80,
    furn: [['bathtub', 0, 0, 0, 'bath2.tub'], ['candles', 2, 0, 0], ['doublevanity', 3, 0, 0, 'bath2.vanity'], ['goldmirror', 5, 0, 0], ['neonheart', 6, 0, 0], ['showerstall', 8, 0, 0, 'bath2.shower'], ['toilet', 10, 0, 0, 'bath2.toilet'],
      ['towelrack', 0, 4, 3], ['scentshelf', 9, 3, 1], ['chandelier', 3, 4, 0], ['flowerpot', 0, 7, 0], ['flowerpot', 10, 7, 0], ['leopard', 4, 3, 0]],
    walls: [['B', 1.2, 'window', 0.8], ['L', 5.4, 'mirrorw', 1.2]] });


  // =============== 2층 베란다 (9×6) ===============
  out('veranda', { name: '우리 집 · 2층 베란다', w: 9, h: 6, fill: 'deck', bg: '#16142a',
    decor: [['glassrail', 0, 5, 0], ['glassrail', 3, 5, 0], ['glassrail', 6, 5, 0], ['glassrailv', 8, 0, 0], ['glassrailv', 8, 3, 0],
      ['glassdoor', 0, 1, 0, null], ['flowerpot', 1, 4, 0], ['flowerpot', 7, 0, 0], ['patiochair', 5, 2, 0, null], ['ashtray', 7, 4, 0], ['bollard', 4, 0, 0]],
    spots: { 'ver.knock': [1, 2, 3, 'stand'], 'ver.chair': [5, 3, 0, 'stand'] },
    portals: [{ x: 1, y: 1, to: '2f', at: [1.5, 6.5], label: '🚪 안으로', door: true }] });

  // =============== 편의점 ===============
  room('store', { name: '24시 편의점', w: 12, h: 9, floor: 'tile', wall: '#f2f2ee', exit: 9, parent: 'town',
    furn: [
      ['fridge', 0, 0, 0], ['fridge', 1, 0, 0], ['fridge', 2, 0, 0], ['fridge', 3, 0, 0], ['vending', 5, 0, 0], ['crates', 10, 0, 0],
      ['storeshelf', 1, 3, 0], ['storeshelf', 5, 3, 0], ['storeshelf', 1, 6, 0], ['storeshelf', 5, 6, 0],
      ['shopcounter', 9, 4, 1, 'store.counter'], ['@', 3, 5, 2, 'store.browse', 'stand'],
    ],
    walls: [['B', 7.0, 'notice', 0.9], ['L', 2.0, 'window', 1.0], ['L', 5.2, 'window', 1.0]] });

  // =============== 동네 (48×40): 넓직한 고급 주택가 ===============
  const town = { name: '주택가 언덕길', w: 48, h: 40, fill: 'lawn', arrive: [10, 16], margin: 30, outer: 'lawn', bg: '#4f7a46' };
  // 동네 뒷편(화면 위쪽 맵 밖) 빈 공간 → 꽃밭 산책 공원. 나무는 띄엄띄엄, 꽃 위주.
  town.outerZones = []; town.outerDecor = [];
  {
    const Z = town.outerZones, D = town.outerDecor;
    // 산책로: 위쪽(y=-5)과 왼쪽(x=-5)으로 ㄱ자, 모서리에 분수 광장
    Z.push({ t: 'granite', x0: -5, y0: -5, x1: 52, y1: -5 }, { t: 'granite', x0: -5, y0: -5, x1: -5, y1: 44 }, { t: 'granite', x0: -9, y0: -9, x1: -2, y1: -2 });
    // 산책로 양옆 꽃밭 잔디 (띄엄띄엄)
    for (let x = 0; x < 50; x += 8) Z.push({ t: 'flowers', x0: x, y0: -4, x1: x + 4, y1: -2 }, { t: 'flowers', x0: x + 3, y0: -9, x1: x + 7, y1: -6 });
    for (let y = 0; y < 42; y += 8) Z.push({ t: 'flowers', x0: -4, y0: y, x1: -2, y1: y + 4 }, { t: 'flowers', x0: -9, y0: y + 3, x1: -6, y1: y + 7 });
    D.push(['fountain2', -7, -7, 0], ['benchout', -9, -4, 1], ['benchout', -4, -9, 0], ['flowerbed2', -3, -3, 0]);
    const along = ['flowerbed2', 'tulips', 'rosebush', 'benchout', 'lavender', 'rosebush', 'tulips', 'birdbath'];
    let i = 0;
    for (let x = 1; x < 50; x += 4) { D.push([along[i % along.length], x, -3, 0]); D.push([along[(i + 3) % along.length], x + 2, -7, 0]); i++; }
    i = 2;
    for (let y = 1; y < 42; y += 4) { D.push([along[i % along.length], -3, y, 1]); D.push([along[(i + 3) % along.length], -8, y + 2, 1]); i++; }
    for (let x = 3; x < 50; x += 12) D.push(['lamp2', x, -6, 0]);
    for (let y = 6; y < 42; y += 12) D.push(['lamp2', -6, y, 0]);
    // 나무: 산책로 바깥쪽에 7~8칸 간격
    const tk = ['maple', 'pine', 'maple', 'topiary'];
    for (let x = 0, k = 0; x < 52; x += 8, k++) D.push([tk[k % 4], x + (k % 2) * 3, -12, 0]);
    for (let y = 2, k = 1; y < 44; y += 8, k++) D.push([tk[k % 4], -12, y + (k % 2) * 3, 0]);
    // 큰길은 맵 밖까지 이어지게 (공원 산책로와는 건널목처럼 만남)
    Z.push({ t: 'paving', x0: 21, y0: -30, x1: 21, y1: 69 }, { t: 'paving', x0: 26, y0: -30, x1: 26, y1: 69 }, { t: 'road', x0: 22, y0: -30, x1: 25, y1: 69 },
      { t: 'paving', x0: -30, y0: 16, x1: 77, y1: 16 }, { t: 'paving', x0: -30, y0: 21, x1: 77, y1: 21 }, { t: 'road', x0: -30, y0: 17, x1: 77, y1: 20 });
    for (let k = D.length - 1; k >= 0; k--) { const [, x, y] = D[k]; if ((x >= 19 && x <= 26) || (y >= 15 && y <= 21)) D.splice(k, 1); }
  }
  town.autoTrees = { gap: 3, minDist: 3, chance: 0.85 }; // 동네 잔디에 나무를 고르게
  town.zones = [
    { t: 'paving', x0: 0, y0: 16, x1: 47, y1: 16 }, { t: 'road', x0: 0, y0: 17, x1: 47, y1: 20 }, { t: 'paving', x0: 0, y0: 21, x1: 47, y1: 21 },
    { t: 'paving', x0: 21, y0: 0, x1: 21, y1: 39 }, { t: 'road', x0: 22, y0: 0, x1: 25, y1: 39 }, { t: 'paving', x0: 26, y0: 0, x1: 26, y1: 39 },
    { t: 'granite', x0: 8, y0: 9, x1: 11, y1: 15 }, { t: 'granite', x0: 39, y0: 34, x1: 45, y1: 38 },
  ];
  town.buildings = [
    { id: 't_home', villa: true, pal: 'white', upper: 0.6, name: '우리 집', x: 4, y: 1, w: 12, d: 7, h: 84, sign: '#ff7aa2', closed: true, closedMsg: '🏡 우리 집 — 앞마당 대문으로 들어가요', door: { f: 'L', u: 4, wide: true } },
    { id: 't_n1', villa: true, pal: 'grey', upper: 0.55, name: '옆집', x: 30, y: 4, w: 12, d: 8, h: 84, closed: true, door: { f: 'L', u: 4, wide: true }, closedMsg: '🏠 옆집 — 회장님 댁. 구달을 볼 때마다 경비를 한 명씩 늘린다는 소문.' },
    { id: 't_n2', villa: true, pal: 'beige', upper: 0.6, name: '앞집', x: 4, y: 26, w: 12, d: 8, h: 84, closed: true, door: { f: 'L', u: 4, wide: true }, closedMsg: '🏠 앞집 — 은퇴한 배우 부부. 구달을 「메이드 총각」이라 부르며 귤을 준다.' },
    { id: 't_store', villa: true, pal: 'shop', shop: true, shopSign: '#3b7dd8', name: '24시 편의점', to: 'store', x: 29, y: 24, w: 7, d: 5, h: 44, door: { f: 'L', u: 2 } },
    { id: 't_n3', villa: true, pal: 'dark', upper: 0.65, name: '건너편 집', x: 38, y: 23, w: 8, d: 7, h: 84, closed: true, door: { f: 'L', u: 2, wide: true }, closedMsg: '🏠 건너편 집 — 아무도 안 사는 것 같은데 밤마다 불이 켜진다.' },
  ];
  const td = town.decor = [];
  for (const y of [2, 8, 14, 26, 32, 38]) td.push(['lamp2', 27, y + 1, 0]);
  for (const y of [14, 26, 32]) td.push(['maple', 19, y, 0]); // 길가 나무는 띄엄띄엄
  for (const x of [2, 6, 16, 30, 37, 44]) { td.push(['lamp2', x, 15, 0], ['maple', x + 2, 22, 0]); }
  td.push(['hedge3', 1, 14, 0], ['hedge3', 4, 14, 0], ['hedge3', 13, 14, 0], ['hedge3', 16, 14, 0]);
  td.push(['gatepost', 7, 14, 0], ['gatepost', 12, 14, 0], ['mailbox', 13, 15, 0], ['pine', 1, 1, 0], ['pine', 17, 1, 0], );
  // 앞마당 (집을 뒤로 물리고 대문 안쪽이 보이게)
  td.push(['topiary', 5, 10, 0], ['topiary', 14, 10, 0], ['flowerbox', 5, 12, 0], ['flowerbox', 13, 12, 0], ['maple', 2, 10, 0], ['maple', 17, 10, 0], ['bollard', 7, 10, 0], ['bollard', 12, 10, 0], ['bollard', 7, 12, 0], ['bollard', 12, 12, 0], ['flowerpot', 7, 8, 0], ['flowerpot', 12, 8, 0]);
  // 우리 집 앞마당 꽃밭
  town.zones.push({ t: 'flowers', x0: 2, y0: 9, x1: 6, y1: 13 }, { t: 'flowers', x0: 13, y0: 9, x1: 17, y1: 13 }, { t: 'flowers', x0: 1, y0: 2, x1: 3, y1: 7 }, { t: 'flowers', x0: 17, y0: 2, x1: 19, y1: 7 });
  td.push(['rosebush', 3, 12, 0], ['rosebush', 16, 12, 0], ['tulips', 3, 9, 0], ['tulips', 15, 9, 0], ['lavender', 2, 4, 0], ['lavender', 17, 4, 0], ['rosebush', 2, 6, 0], ['rosebush', 18, 6, 0], ['rosearch4', 8, 13, 0]);
  for (let x = 28; x < 46; x += 3) td.push(['hedge3', x, 14, 0]);
  td.push(['pine', 44, 1, 0], ['pine', 28, 1, 0], ['topiary', 29, 12, 0], ['topiary', 42, 12, 0]);
  for (let x = 1; x < 18; x += 3) td.push(['hedge3', x, 24, 0]);
  td.push(['hedge', 19, 24, 0], ['hedge', 20, 24, 0]);
  td.push(['topiary', 3, 34, 0], ['topiary', 16, 34, 0]);
  // 앞집 아래 작은 공원: 나무는 4칸 이상 띄우고 꽃밭·벤치를 사이사이에
  td.push(['maple', 2, 37, 0], ['pine', 7, 38, 0], ['maple', 12, 37, 0], ['pine', 17, 38, 0],
    ['flowerbox', 4, 36, 0], ['benchout', 9, 36, 0], ['flowerbox', 14, 36, 0], ['bollard', 6, 36, 0], ['bollard', 13, 36, 0]);
  // 편의점 아래 산책 잔디
  td.push(['maple', 28, 35, 0], ['pine', 33, 38, 0], ['maple', 37, 37, 0], ['flowerbox', 30, 36, 0], ['benchout', 33, 35, 0], ['bollard', 29, 33, 0]);
  td.push(['ashtray', 36, 31, 0], ['cafe2', 30, 31, 0], ['cafe2', 32, 31, 0], ['vending', 28, 24, 0]);
  td.push(['fountain2', 41, 35, 0], ['benchout', 39, 38, 0, 'town.bench'], ['benchout', 44, 38, 0], ['maple', 38, 33, 0], ['maple', 46, 33, 0], ['flowerpot', 40, 34, 0], ['flowerpot', 45, 34, 0]);
  town.spots = { 'town.smoke': [35, 31, 1, 'stand'], 'town.gate': [10, 16, 0, 'stand'], 'town.storefront': [31, 30, 0, 'stand'], 'town.park': [42, 38, 2, 'stand'] };
  town.portals = [8, 9, 10, 11].map(x => ({ x, y: 14, to: 'yard', at: [13.5, 27.5], label: '🏡 대문 안 마당으로' }));
  out('town', town);
})();
