// SD 도트 캐릭터 생성기 — 외형 데이터로 프레임을 직접 찍어 캐시한다
// 자세: idle walk sit lie wave hug hold pat carry work eat workout bend surprise bump
'use strict';
MG.S = (() => {
  const G = MG.G, { shade } = MG.U;
  const SKINS = ['#fde3cf', '#f6cba6', '#e2a77c', '#b97a52', '#8a5438'];
  // 신체 비율
  const BODY = {
    n: { fw: 32, fh: 48, ax: 16, ay: 45, hw: 16, hh: 15, tw: 10, th: 8, aw: 2, lh: 8, lw: 4, gap: 2 },
    big: { fw: 44, fh: 60, ax: 22, ay: 57, hw: 15, hh: 16, tw: 18, th: 13, aw: 4, lh: 11, lw: 6, gap: 2 },
    huge: { fw: 48, fh: 66, ax: 24, ay: 63, hw: 15, hh: 15, tw: 20, th: 15, aw: 5, lh: 12, lw: 6, gap: 2 },
  };

  // 하얀 통통 페키니즈 (24×18)
  function peke(app, fr, view) {
    const c = G.canvas(24, 18), g = c.getContext('2d');
    const R = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
    const disc = (cx, cy, rx, ry, col) => { g.fillStyle = col; for (let y = -ry; y <= ry; y++) { const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry)))); g.fillRect(cx - w, cy + y, w * 2 + 1, 1); } };
    const W1 = '#fbf8f3', W2 = '#ebe3d8', W3 = '#d9cdbd', moving = app.moving;
    const b = moving ? (fr % 2) : (fr % 2 ? 1 : 0) * 0;
    // 다리 (털에 거의 묻힘)
    const lf = moving ? [0, 1, 0, -1][fr % 4] : 0;
    R(7 + lf, 15, 2, 2, W3); R(15 - lf, 15, 2, 2, W3); R(10 - lf, 15, 2, 2, W2); R(13 + lf, 15, 2, 2, W2);
    // 몸통
    disc(12, 11 - b, 8, 5, W2); disc(12, 10 - b, 7, 5, W1);
    for (let x = 6; x < 19; x += 2) R(x, 15 - b, 1, 1, W3); // 털 끝
    // 꼬리 (등 위로 말린 깃털)
    if (view === 'B') { disc(12, 7 - b, 5, 3, W1); R(10, 5 - b, 4, 1, W2); }
    else { disc(18, 6 - b, 3, 3, W1); R(19, 4 - b, 2, 1, W2); }
    if (view !== 'B') {
      // 머리 (납작한 얼굴)
      disc(9, 7 - b, 5, 4, W1);
      disc(4, 8 - b, 2, 4, W2); disc(14, 8 - b, 2, 4, W2); // 늘어진 귀털
      R(3, 11 - b, 1, 1, W3); R(15, 11 - b, 1, 1, W3);
      R(6, 6 - b, 2, 2, '#1d1420'); R(11, 6 - b, 2, 2, '#1d1420'); R(6, 6 - b, 1, 1, '#ffffff'); R(11, 6 - b, 1, 1, '#ffffff');
      R(8, 8 - b, 3, 2, '#2a2228'); R(9, 10 - b, 1, 1, '#c9a7a0');
      if (app.happy) R(9, 10 - b, 2, 2, '#ff8fa8');
      R(5, 9 - b, 1, 1, '#ffc1cc'); R(13, 9 - b, 1, 1, '#ffc1cc');
      if (app.ribbon) { R(12, 2 - b, 3, 2, app.ribbon); R(13, 3 - b, 1, 1, '#ffffff'); }
    } else { disc(9, 6 - b, 4, 3, W1); disc(5, 8 - b, 2, 3, W2); disc(13, 8 - b, 2, 3, W2); if (app.ribbon) R(8, 3 - b, 3, 2, app.ribbon); }
    G.outline(c, '#4a3f48');
    return { c, ax: 12, ay: 17, headY: 2, B: BODY.n };
  }
  function critter(app, fr) {
    const c = G.canvas(20, 16), g = c.getContext('2d');
    const R = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
    if (app.critter === 'lizard') { R(4, 10, 11, 4, '#b8543a'); R(13, 9, 5, 4, '#c4613f'); R(16, 10, 1, 1, '#1d1420'); R(1, 11 + (fr % 2), 4, 2, '#a04a35'); R(6, 13 + (fr % 2), 2, 2, '#8a3b30'); R(11, 13 + ((fr + 1) % 2), 2, 2, '#8a3b30'); }
    else { const b = fr % 2; R(5, 3 + b, 10, 6, 'rgba(160,230,255,0.85)'); R(7, 2 + b, 6, 2, 'rgba(220,250,255,0.9)'); for (let i = 0; i < 4; i++) R(6 + i * 2, 9 + b, 1, 4 + ((i + fr) % 2), 'rgba(160,230,255,0.7)'); R(8, 5 + b, 1, 1, '#ffffff'); }
    G.outline(c, '#20172a');
    return { c, ax: 10, ay: 15, headY: 2, B: BODY.n };
  }
  function frame(app, pose = 'idle', fr = 0, view = 'F', face = 'normal') {
    if (app.critter === 'peke') return peke(Object.assign({}, app, { moving: pose === 'walk', happy: face === 'smile' }), fr, view);
    if (app.critter) return critter(app, fr);
    const B = BODY[app.body || (app.big ? 'big' : 'n')];
    const lie = pose === 'lie', LX = lie ? 32 : 0, AX = B.ax + (lie ? 8 : 0); // 누우면 몸이 대각선으로 뻗어서 캔버스를 넓힘
    const c = G.canvas(B.fw + LX, B.fh + (lie ? 14 : 0)), g = c.getContext('2d');
    const R = (x, y, w, h, col) => { if (w > 0 && h > 0) { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); } };
    const skin = app.skin, top = app.top, bot = app.bottom, shoe = app.shoe || '#3a3340';
    const hair = app.hairColor;
    const cx = lie ? AX + 10 : B.ax; // 누우면 머리는 베개 쪽(오른쪽 위)
    let footY = B.ay;
    const sit = pose === 'sit' || pose === 'eat';
    // gw_<grip>_<L|R> = 걸으며 접촉, gi_… = 서서 접촉 (grip: hand 손 · arm 팔짱 · waist 허리 · shoulder 어깨 · free 접촉 없이 나란히)
    const walk = pose === 'walk' || pose === 'walkcarry' || pose === 'walkhold' || pose === 'walkholdL';
    const phase = walk ? [0, 1, 0, -1][fr % 4] : 0;
    const bob = walk ? (fr % 2) : (pose === 'idle' ? (fr % 2) : 0);
    // 다리
    const legTop = footY - B.lh - 3;
    const lx = cx - B.gap / 2 - B.lw, rx = cx + B.gap / 2;
    if (lie) lyingBody(g, app, B, cx, footY - B.hh - 8 + B.hh - 2);
    else if (sit) {
      // 앉으면 몸이 내려가고 무릎이 앞으로
      R(lx, legTop + 4, B.lw, 4, bot); R(rx, legTop + 4, B.lw, 4, bot);
      if (view === 'F') { R(lx, legTop + 8, B.lw, 2, shoe); R(rx, legTop + 8, B.lw, 2, shoe); }
    } else {
      const lOff = -Math.max(0, phase), rOff = -Math.max(0, -phase);
      if (app.skirt || app.dress || app.robe) {
        const sl = app.dress || app.robe ? B.lh - 1 : 6; // 원피스·가운은 무릎 아래까지
        R(lx + 1, legTop + 5 + lOff, B.lw - 1, B.lh - 2, skin); R(rx, legTop + 5 + rOff, B.lw - 1, B.lh - 2, skin);
        R(lx - 1, legTop, B.lw * 2 + B.gap + 2, sl, bot);
        if (app.dress || app.robe) { R(lx - 2, legTop + sl - 2, B.lw * 2 + B.gap + 4, 2, bot); R(lx - 1, legTop + sl - 1, B.lw * 2 + B.gap + 2, 1, shade(bot, -0.18)); }
        if (app.robe) R(cx, legTop, 1, sl, shade(bot, -0.15));
        if (app.apron && view === 'F') { R(lx + 1, legTop, B.lw * 2 + B.gap - 2, sl - 2, app.apron); for (let k = 0; k < B.lw * 2 + B.gap - 2; k += 2) R(lx + 1 + k, legTop + sl - 2, 1, 1, app.apron); }
        if (app.petticoat) for (let k = -2; k < B.lw * 2 + B.gap + 2; k += 2) R(lx + k, legTop + sl - 1 + (app.dress ? 0 : 0), 1, 1, app.petticoat);
      } else {
        R(lx, legTop + lOff, B.lw, B.lh + 1, bot); R(rx, legTop + rOff, B.lw, B.lh + 1, bot);
        R(lx, legTop + lOff, B.lw, 1, shade(bot, -0.15));
      }
      R(lx - (view === 'F' ? 0 : 0), footY - 3 + lOff, B.lw, 3, shoe); R(rx, footY - 3 + rOff, B.lw, 3, shoe);
    }
    // 몸통
    const sitDrop = sit ? B.lh - 2 : 0;
    const tTop = legTop - B.th - bob + sitDrop + (pose === 'bend' ? 2 : 0);
    const tx = cx - B.tw / 2;
    if (pose !== 'lie') {
      const tank = app.sleeve === 'none';
      if (tank) {
        R(tx, tTop, B.tw, B.th, skin);
        R(tx + 2, tTop + 1, B.tw - 4, B.th - 1, top);
        R(tx + 1, tTop + 2, B.tw - 2, B.th - 2, top);
      } else R(tx, tTop, B.tw, B.th, top);
      if (app.coat) { R(tx, tTop, 2, B.th + 2, app.coat); R(tx + B.tw - 2, tTop, 2, B.th + 2, app.coat); }
      if (app.big) { // 굵은 가슴 근육 음영
        R(tx + 2, tTop + 5, B.tw / 2 - 3, 1, shade(top, -0.25)); R(cx + 1, tTop + 5, B.tw / 2 - 3, 1, shade(top, -0.25));
        R(cx, tTop + 2, 1, B.th - 4, shade(top, -0.18));
      }
      if (!sit && !app.skirt && !app.dress && !app.robe) R(tx, tTop + B.th - 2, B.tw, 2, shade(bot, -0.25)); // 벨트
      if (app.stripe) for (let k = 2; k < B.th - 2; k += 3) R(tx, tTop + k, B.tw, 1, app.stripe);
      if (app.trim) { R(tx, tTop + B.th - 1, B.tw, 1, app.trim); if (view === 'F') R(cx - 2, tTop, 4, 1, app.trim); }
      if (app.robe) { if (view === 'F') { R(cx - 1, tTop, 2, 3, skin); R(cx - 2, tTop, 1, 4, shade(top, -0.15)); R(cx + 1, tTop, 1, 4, shade(top, -0.15)); } R(tx, tTop + B.th - 3, B.tw, 2, app.robe); if (view === 'F') R(cx + 2, tTop + B.th - 1, 2, 3, app.robe); }
      if (app.scarf) { R(tx - 1, tTop, B.tw + 2, 2, app.scarf); if (view === 'F') R(tx + 2, tTop + 2, 2, 5, app.scarf); }
      if (sit) { // 앉으면 허벅지와 신발이 몸 아래로 보인다
        const ky = tTop + B.th;
        R(lx, ky - 1, B.lw, 3, bot); R(rx, ky - 1, B.lw, 3, bot);
        if (view === 'F') { R(lx, ky + 2, B.lw, 2, shoe); R(rx, ky + 2, B.lw, 2, shoe); }
      }
      if (app.apron && view === 'F') { R(tx + 2, tTop + 4, B.tw - 4, B.th - 4, app.apron); R(tx + 2, tTop, 1, 4, app.apron); R(tx + B.tw - 3, tTop, 1, 4, app.apron); for (let k = 0; k < B.tw - 4; k += 2) R(tx + 2 + k, tTop + 3, 1, 1, app.apron); }
      if (app.apron && view === 'B') { R(cx - 2, tTop + B.th - 3, 4, 2, app.apron); R(cx - 3, tTop + B.th - 1, 2, 3, app.apron); R(cx + 1, tTop + B.th - 1, 2, 3, app.apron); }
      if (app.collar && view === 'F') { R(cx - 4, tTop, 3, 2, app.collar); R(cx + 1, tTop, 3, 2, app.collar); R(cx - 1, tTop + 1, 2, 2, app.ribbon || '#1d1a22'); R(cx - 3, tTop + 2, 2, 1, app.ribbon || '#1d1a22'); R(cx + 1, tTop + 2, 2, 1, app.ribbon || '#1d1a22'); }
      if (app.vest) { R(tx + 1, tTop + 1, 2, B.th - 3, app.vest); R(tx + B.tw - 3, tTop + 1, 2, B.th - 3, app.vest); }
      if (view === 'F' && !tank) R(cx - 1, tTop, 2, 2, shade(top, -0.3)); // 목깃
      if (app.badge && view === 'F') R(tx + B.tw - 4, tTop + 2, 2, 2, app.badge);
      if (app.jacket) { // 앞이 열린 위장 재킷
        const jw = Math.max(3, Math.round(B.tw / 4)), jd = shade(app.jacket, -0.25);
        if (view === 'F') { R(tx, tTop, jw, B.th, app.jacket); R(tx + B.tw - jw, tTop, jw, B.th, app.jacket); R(tx + 1, tTop + 2, 1, 2, jd); R(tx + B.tw - 2, tTop + 5, 1, 2, jd); R(tx + jw - 1, tTop, 1, B.th, jd); R(tx + B.tw - jw, tTop, 1, B.th, jd); }
        else { R(tx, tTop, B.tw, B.th, app.jacket); for (let k = 0; k < 6; k++) R(tx + 2 + (k * 5) % (B.tw - 3), tTop + 1 + (k * 3) % (B.th - 2), 2, 1, jd); }
      }
      if (app.tag && view === 'F') { const tc = '#cfd4da'; R(cx - 3, tTop, 1, 1, tc); R(cx - 2, tTop + 1, 1, 1, tc); R(cx - 1, tTop + 2, 1, 1, tc); R(cx + 2, tTop, 1, 1, tc); R(cx + 1, tTop + 1, 1, 1, tc); R(cx, tTop + 2, 1, 1, tc); R(cx - 1, tTop + 3, 2, 3, '#e6e9ee'); R(cx - 1, tTop + 5, 2, 1, '#9aa3ad'); }
      if (app.hood && view === 'F') { R(tx + 1, tTop, B.tw - 2, 2, shade(app.top, -0.12)); R(cx - 2, tTop + 2, 1, 3, '#ffffff'); R(cx + 1, tTop + 2, 1, 3, '#ffffff'); R(tx + 2, tTop + B.th - 4, B.tw - 4, 2, shade(app.top, -0.08)); }
      // 팔
      const aw = B.aw, ay0 = tTop + 1;
      const sleeveLen = app.jacket ? 5 : app.sleeve === 'none' ? 0 : app.sleeve === 'short' ? 3 : B.th - 2;
      const slv = app.jacket || app.top; // 소매는 재킷 색
      const arm = (x, y, len, dir) => { // dir: 0 아래, 1 앞(가운데로), 2 위, 3 옆
        if (dir === 0) { R(x, y, aw, len, skin); if (app.tattoo) for (let k = sleeveLen; k < len; k++) if ((k + x) % 2 === 0) R(x + (k % 3 ? 0 : aw - 1), y + k, 1, 1, app.tattoo); if (sleeveLen) R(x, y, aw, Math.min(len, sleeveLen), slv); if (app.puff && sleeveLen) R(x - 1, y, aw + 2, Math.min(len, sleeveLen) - 1, slv); R(x, y + len, aw, 2, skin); }
        else if (dir === 2) { R(x, y - len, aw, len + 1, skin); if (sleeveLen) R(x, y - Math.min(len, sleeveLen) + 1, aw, Math.min(len, sleeveLen), slv); }
        else if (dir === 3) { const sx = x < cx ? x - len : x; R(sx, y, len + aw, aw, skin); if (sleeveLen) R(x < cx ? x - 1 : x, y, aw + 1, aw, slv); }
      };
      const L = tx - aw, Rr = tx + B.tw, alen = B.th - 1;
      const swing = walk ? phase : 0;
      const armPose = pose === 'walkcarry' || pose === 'carrydog' ? 'hug' : pose === 'walkhold' ? 'hold' : pose === 'walkholdL' ? 'holdL' : pose;
      switch (armPose) {
        case 'wave': arm(L, ay0 + swing, alen, 0); arm(Rr, ay0, alen, 2); R(Rr - 1, ay0 - alen - 2 - (fr % 2), aw + 2, 2, skin); break;
        case 'hug': case 'carry': case 'work': {
          const o = pose === 'work' ? (fr % 2) : 0;
          R(L + 1, ay0 + 2 - o, aw + 2, aw + 1, sleeveLen ? slv : skin); R(Rr - 3, ay0 + 2 + o, aw + 2, aw + 1, sleeveLen ? slv : skin);
          if (view !== 'B') { R(tx + 1, ay0 + 4 - o, 3, 2, skin); R(tx + B.tw - 4, ay0 + 4 + o, 3, 2, skin); } // 뒷모습: 앞으로 모은 손은 안 보인다
          if (pose === 'carry') R(tx - 1, ay0 + 1, B.tw + 2, 5, '#c9a86a');
          break;
        }
        case 'hold': arm(L, ay0, alen, 0); arm(Rr, ay0 + 3, 4, 3); break;
        case 'smoke': arm(L, ay0, alen, 0); R(Rr, ay0, aw, 5, app.puff ? slv : skin); if (app.tattoo) R(Rr + 1, ay0 + 6, 1, 1, app.tattoo); R(Rr - 2, ay0 - 1, aw + 1, 3, skin); R(Rr - 3, ay0 - 3, aw, 3, skin); break;
        case 'arms': R(tx - 1, ay0 + 3, B.tw + 2, aw + 1, sleeveLen ? slv : skin); R(tx + 1, ay0 + 3, B.tw - 2, aw, skin); if (app.tattoo) for (let k = 2; k < B.tw - 2; k += 3) R(tx + k, ay0 + 4, 1, 1, app.tattoo); break;
        case 'holdL': arm(L, ay0 + 3, 4, 3); arm(Rr, ay0, alen, 0); break;
        case 'pat': arm(L, ay0, alen, 0); R(Rr, ay0 - 6, aw, 8, skin); if (sleeveLen) R(Rr, ay0, aw, 2, slv); R(Rr - 2, ay0 - 8, aw + 3, 3, skin); break;
        case 'eat': arm(L, ay0, alen - 2, 0); R(Rr - 1, ay0 - 1 - (fr % 2) * 2, aw + 1, 5, skin); break;
        case 'workout': if (fr % 2) { arm(L, ay0, alen, 2); arm(Rr, ay0, alen, 2); R(L - 2, ay0 - alen - 2, B.tw + aw * 2 + 4, 2, '#555'); } else { arm(L, ay0, alen - 3, 0); arm(Rr, ay0, alen - 3, 0); } break;
        case 'surprise': case 'bump': arm(L, ay0, 5, 2); arm(Rr, ay0, 5, 2); break;
        default: arm(L, ay0 + Math.max(0, swing), alen, 0); arm(Rr, ay0 + Math.max(0, -swing), alen, 0);
      }
    }
    // 머리
    const hw = B.hw, hh = B.hh;
    const hx = cx - Math.floor(hw / 2);
    const neckH = app.big ? 2 : 2;
    const hy = pose === 'lie' ? footY - hh - 8 : tTop - hh - neckH + 1 + (pose === 'bend' ? 2 : 0) + (pose === 'bump' ? 1 : 0);
    // 목
    if (pose !== 'lie') { const nw = app.big ? 6 : 4; R(cx - nw / 2, hy + hh - 2, nw, neckH + 2, shade(skin, -0.12)); if (app.tattoo && view === 'F') { R(cx - nw / 2, hy + hh - 1, 1, 2, app.tattoo); R(cx + nw / 2 - 1, hy + hh, 1, 2, app.tattoo); } }
    // 머리 뒤 머리카락 (긴 머리 등)
    if (view === 'F' && pose !== 'lie') { // 뒷머리는 몸 '뒤'에 그린다 (어깨를 덮지 않게)
      g.globalCompositeOperation = 'destination-over';
      backHair(R, app, hx, hy, hw, hh, hair, B);
      g.globalCompositeOperation = 'source-over';
    }
    if (app.big) { // 큰 덩치(구달): 갸름한 턱선
      R(hx + 1, hy, hw - 2, hh - 2, skin); R(hx, hy + 1, hw, hh - 4, skin); R(hx + 2, hy + hh - 2, hw - 4, 1, skin); R(hx + 3, hy + hh - 1, hw - 6, 1, skin);
    } else { // 동글동글한 얼굴
      R(hx + 2, hy, hw - 4, hh, skin); R(hx + 1, hy + 1, hw - 2, hh - 2, skin); R(hx, hy + 3, hw, hh - 6, skin);
    }
    R(hx - 1, hy + 8, 1, 3, skin); R(hx + hw, hy + 8, 1, 3, skin); // 귀
    if (app.earring) { R(hx - 1, hy + 11, 1, 1, app.earring); R(hx + hw, hy + 11, 1, 1, app.earring); }
    if (view === 'F') faceDraw(R, app, hx, hy, hw, hh, pose === 'lie' ? 'sleep' : face, fr);
    hairDraw(R, app, hx, hy, hw, hh, hair, view, B);
    if (app.frill) { const fc = app.frill; R(hx + 1, hy - 3, hw - 2, 2, fc); for (let k = 1; k < hw - 1; k += 2) R(hx + k, hy - 4, 1, 1, fc); R(hx + 2, hy - 2, hw - 4, 1, shade(fc, -0.12)); }
    if (pose === 'smoke' && view === 'F') { const my = hy + hh - 3; R(cx + 2, my, 4, 1, '#f4efe4'); R(cx + 6, my, 1, 1, (fr % 2) ? '#ff8a3a' : '#ff4a2a'); }
    if (app.hat) { R(hx - 1, hy - 1, hw + 2, 4, app.hat); R(view === 'F' ? hx + 2 : hx, hy + 2, hw - 2, 2, shade(app.hat, -0.2)); }
    G.outline(c, '#20172a');
    return { c, ax: AX, ay: B.ay, headY: hy, B };
  }
  // 누운 몸: 가로로 그린 몸을 침대 축(화면 왼쪽 아래 대각선)으로 기울여 붙인다
  function lyingBody(g, app, B, hcx, neckY) {
    const skin = app.skin, top = app.top, bot = app.bottom;
    const slv = app.sleeve === 'none' ? skin : (app.coat || top);
    const tw = B.tw, th = B.th + 3, lh = B.lh + 4, aw = B.aw, lw = B.lw, gap = B.gap;
    const L = th + lh + 3, Hh = tw + aw * 2;
    const t = G.canvas(L, Hh), q = t.getContext('2d');
    const r = (x, y, w, h, col) => { if (w > 0 && h > 0) { q.fillStyle = col; q.fillRect(x, y, w, h); } };
    const mid = Math.floor(Hh / 2), ly0 = mid - Math.floor((lw * 2 + gap) / 2);
    // 발 · 다리
    r(0, ly0, 3, lw, skin); r(0, ly0 + lw + gap, 3, lw, skin);
    const long = app.dress || app.robe, skirt = app.skirt;
    if (long || skirt) {
      r(3, ly0, lh, lw, skin); r(3, ly0 + lw + gap, lh, lw, skin);
      const sl = long ? lh - 1 : Math.ceil(lh / 2);
      r(3 + lh - sl, ly0 - 1, sl, lw * 2 + gap + 2, bot);
      if (app.robe) r(3 + lh - sl, mid, sl, 1, shade(bot, -0.15));
      if (app.apron) r(3 + lh - sl + 1, ly0 + 1, sl - 1, lw * 2 + gap - 2, app.apron);
    } else {
      r(3, ly0, lh, lw, bot); r(3, ly0 + lw + gap, lh, lw, bot); r(3, ly0, 1, lw * 2 + gap, shade(bot, -0.15));
    }
    // 몸통 · 팔
    const tx = 3 + lh, ty = mid - Math.floor(tw / 2);
    r(tx, ty, th, tw, top);
    if (app.coat) { r(tx, ty, th, 2, app.coat); r(tx, ty + tw - 2, th, 2, app.coat); }
    if (app.apron) r(tx, ty + 2, th - 2, tw - 4, app.apron);
    if (app.robe) { r(tx + th - 3, mid - 1, 3, 2, skin); r(tx + 2, ty, 2, tw, app.robe); }
    if (app.stripe) for (let k = tx + 1; k < tx + th; k += 3) r(k, ty, 1, tw, app.stripe);
    r(tx + 1, ty - aw, th - 2, aw, slv); r(tx + 1, ty + tw, th - 2, aw, slv);
    r(tx - 1, ty - aw, 2, aw, skin); r(tx - 1, ty + tw, 2, aw, skin); // 손
    if (app.collar) r(tx + th - 2, mid - 2, 2, 4, app.collar);
    // 화면에 붙이기: u(몸 축) → (1, -0.5) · v(몸 폭) → (0.5, 0.7)
    const nx = hcx - 3, ny = neckY + 1;
    g.save(); g.imageSmoothingEnabled = false;
    g.setTransform(1, -0.5, 0.5, 0.7, nx - L - 0.5 * mid, ny + 0.5 * L - 0.7 * mid);
    g.drawImage(t, 0, 0); g.restore();
  }

  function faceDraw(R, app, hx, hy, hw, hh, face, fr) {
    const ey = hy + (app.big ? 9 : 8), eL = hx + 4, eR = hx + hw - 6;
    const eye = app.eye, blushC = '#ff9aa8';
    const blink = face === 'normal' && fr % 23 === 22;
    if (app.eyeStyle === 'hand' && face !== 'sleep' && face !== 'smile' && !blink) {
      const lash = '#1a1418', lid = shade(app.skin, -0.28);
      for (const [ex, out] of [[eL, -1], [eR, 1]]) {
        R(ex - 1, ey - 2, 3, 1, lash);                 // 윗 속눈썹 라인
        R(out < 0 ? ex - 2 : ex + 3, ey - 1, 1, 1, lash); // 살짝 내려간 눈꼬리 (나른함)
        const h = face === 'surprise' ? 3 : 2;
        R(ex, ey - 1, 2, h, eye);
        R(ex + (out < 0 ? 0 : 1), ey - 1, 1, 1, '#ffffff');
      }
      const bc = app.brows, by = ey - (face === 'angry' ? 4 : 5);
      R(eL - 1, by, 3, 1, bc); R(eL - 2, by + 1, 1, 1, bc); R(eR, by, 3, 1, bc); R(eR + 3, by + 1, 1, 1, bc);
      if (face === 'angry') { R(eL + 2, by + 1, 1, 1, bc); R(eR - 1, by + 1, 1, 1, bc); }
    } else if (face === 'smile' || face === 'sleep' || blink) {

      R(eL, ey + 1, 2, 1, eye); R(eR, ey + 1, 2, 1, eye);
      if (face === 'smile') { R(eL - 1, ey + 2, 1, 1, eye); R(eR + 2, ey + 2, 1, 1, eye); }
    } else if (face === 'surprise') {
      R(eL, ey - 1, 2, 3, eye); R(eR, ey - 1, 2, 3, eye); R(eL, ey - 1, 1, 1, '#fff'); R(eR, ey - 1, 1, 1, '#fff');
    } else if (face === 'angry') {
      R(eL, ey, 2, 2, eye); R(eR, ey, 2, 2, eye); R(eL - 1, ey - 2, 3, 1, eye); R(eR, ey - 2, 3, 1, eye);
    } else if (face === 'bored') {
      const lid = shade(app.skin, -0.5);
      R(eL - 1, ey, 3, 1, lid); R(eR, ey, 3, 1, lid); R(eL, ey + 1, 2, 1, eye); R(eR, ey + 1, 2, 1, eye);
    } else if (app.eyeStyle === 'lazy' && face !== 'sleep') { // 나른하게 내려앉은 눈꺼풀 + 가늘고 날카로운 눈동자
      const lid = shade(app.skin, -0.55), sh = shade(app.skin, -0.16);
      R(eL - 1, ey - 1, 4, 2, lid); R(eR - 1, ey - 1, 4, 2, lid);
      R(eL - 2, ey, 1, 1, lid); R(eR + 3, ey, 1, 1, lid);
      R(eL, ey + 1, 2, 1, face === 'surprise' ? '#ffffff' : eye); R(eR, ey + 1, 2, 1, face === 'surprise' ? '#ffffff' : eye);
      if (face === 'surprise') { R(eL, ey + 1, 1, 1, eye); R(eR + 1, ey + 1, 1, 1, eye); }
      R(eL, ey + 2, 2, 1, sh); R(eR, ey + 2, 2, 1, sh);
    } else if (app.eyeStyle === 'cat' && face !== 'sleep') { // 고양이상: 또렷한 눈 + 바깥으로 올라간 눈꼬리
      const ln = '#1d1420', tall = face === 'smirk' ? 2 : 3;
      R(eL, ey - 1, 2, tall, eye); R(eR, ey - 1, 2, tall, eye);
      R(eL + 1, ey - 1, 1, 1, '#ffffff'); R(eR + 1, ey - 1, 1, 1, '#ffffff');
      R(eL, ey - 2, 2, 1, ln); R(eR, ey - 2, 2, 1, ln);
      R(eL - 1, ey - 3, 1, 1, ln); R(eR + 2, ey - 3, 1, 1, ln);
      if (face === 'surprise') { R(eL, ey - 2, 2, 1, eye); R(eR, ey - 2, 2, 1, eye); }
    } else {
      R(eL, ey - 1, 2, 3, eye); R(eR, ey - 1, 2, 3, eye); R(eL, ey - 1, 1, 1, '#ffffff'); R(eR, ey - 1, 1, 1, '#ffffff');
      if (face === 'smirk') { R(eL, ey - 1, 2, 1, shade(app.skin, -0.1)); }
      if (face === 'sad') { R(eL - 1, ey - 2, 2, 1, eye); R(eR + 1, ey - 2, 2, 1, eye); }
    }
    if (app.eyeStyle === 'hand') { /* 눈썹은 위에서 */ } else if (app.brows) { R(eL - 1, ey - 2, 3, 1, app.brows); R(eR, ey - 2, 3, 1, app.brows); }
    // 입
    const my = hy + hh - 3, mx = hx + Math.floor(hw / 2) - 1;
    const mc = app.big ? '#9a5048' : '#c0506a';
    if (face === 'surprise') R(mx, my - 1, 2, 2, mc);
    else if (face === 'smirk') { R(mx - 1, my, 3, 1, mc); R(mx + 2, my - 1, 1, 1, mc); if (app.big) R(mx, my + 1, 2, 1, shade(app.skin, -0.12)); }
    else if (face === 'smile') { R(mx - 1, my - 1, 1, 1, mc); R(mx, my, 2, 1, mc); R(mx + 2, my - 1, 1, 1, mc); }
    else if (face === 'sad') { R(mx, my, 2, 1, mc); R(mx - 1, my + 1, 1, 1, mc); R(mx + 2, my + 1, 1, 1, mc); }
    else if (face !== 'sleep') R(mx, my, 2, 1, mc);
    // 볼터치
    const bc = face === 'blush' ? '#ff7a8f' : blushC;
    if ((!app.scar && !app.noBlush) || face === 'blush') { R(eL - 1, ey + 3, 2, 1, bc); R(eR + 1, ey + 3, 2, 1, bc); }
    if (face === 'blush') { R(hx + 1, hy + 10, 3, 1, bc); R(hx + hw - 4, hy + 10, 3, 1, bc); R(hx + 2, hy + 12, 1, 1, bc); R(hx + hw - 3, hy + 12, 1, 1, bc); }
    // 구달: 코를 가로지르는 옛 흉터
    if (app.scars) { const sc = shade(app.skin, 0.22); R(hx + 2, hy + hh - 7, 1, 1, sc); R(hx + 3, hy + hh - 6, 1, 1, sc); R(hx + 4, hy + hh - 5, 1, 1, sc); R(hx + 5, hy + hh - 4, 1, 1, sc); }
    if (app.browCut) { R(eR + 1, ey - 3, 1, 1, app.skin); }
    if (app.stubble) { const st = app.stubble; for (let x = hx + 3; x < hx + hw - 3; x += 3) R(x, hy + hh - 2, 1, 1, st); R(hx + 2, hy + hh - 4, 1, 1, st); R(hx + hw - 3, hy + hh - 4, 1, 1, st); }
    if (app.scar) {
      const sc = '#c8746a';
      for (let i = 0; i < 5; i++) R(hx + 5 + i, ey + 2 + Math.floor(i / 2), 1, 1, '#f0c3ae');
    }
  }

  function backHair(R, app, hx, hy, hw, hh, col, B) {
    if (app.hair === 'long') R(hx - 1, hy + 4, hw + 2, hh + 7, shade(col, -0.15));
  }
  function hairDraw(R, app, hx, hy, hw, hh, col, view, B) {
    const hl = shade(col, 0.25), dk = shade(col, -0.18);
    const st = app.hair;
    if (view === 'B') { // 뒷모습: 머리 전체
      const len = st === 'long' ? hh + 2 : hh - 3;
      if (app.big) { R(hx - 1, hy - 1, hw + 2, Math.min(len, hh) + 1, col); R(hx, hy - 2, hw, 2, col); }
      else { R(hx, hy, hw, Math.min(len, hh), col); R(hx + 2, hy - 1, hw - 4, 1, col); R(hx - 1, hy + 2, hw + 2, Math.min(len, hh) - 2, col); }
      if (len > hh) R(hx - 1, hy + hh, hw + 2, len - hh, col);
      R(hx + 3, hy, 3, 1, hl);
      if (st === 'mens') { R(hx - 1, hy + hh - 6, hw + 2, 3, col); R(hx, hy + hh - 3, hw, 1, dk); R(hx + 4, hy + 1, 6, 1, hl); }
      return;
    }
    // 앞모습
    if (app.big) { R(hx, hy - 2, hw, 3, col); R(hx - 1, hy, hw + 2, 3, col); } // 정수리
    else { R(hx + 2, hy - 1, hw - 4, 1, col); R(hx + 1, hy, hw - 2, 2, col); R(hx, hy + 1, hw, 2, col); }
    switch (st) {
      case 'mens': // 귀를 살짝 덮는 남자 머리 + 옆으로 넘긴 앞머리
        R(hx - 1, hy - 2, hw + 2, 4, col); R(hx + 1, hy - 3, hw - 3, 1, col);
        R(hx - 1, hy + 2, 2, 7, col); R(hx + hw - 1, hy + 2, 2, 7, col); R(hx - 2, hy + 3, 1, 5, dk); R(hx + hw + 1, hy + 3, 1, 5, dk);
        R(hx + 1, hy + 2, hw - 3, 2, col); R(hx + 1, hy + 4, 5, 1, col); R(hx + 1, hy + 5, 3, 1, col); R(hx + hw - 4, hy + 4, 2, 1, col);
        R(hx + 6, hy + 4, 1, 1, dk); R(hx + 3, hy - 2, 6, 1, hl); R(hx + 9, hy - 1, 3, 1, hl); break;
      case 'long': R(hx - 1, hy + 2, 2, hh + 6, col); R(hx + hw - 1, hy + 2, 2, hh + 6, col); R(hx + 1, hy + 2, hw - 2, 3, col); R(hx + 5, hy + 4, 2, 1, col); R(hx + 3, hy - 1, 3, 1, hl); break;
    }
  }

  // ---------- 캐시 ----------
  const cache = new Map();
  function key(app) { return app._k || (app._k = JSON.stringify(app)); }
  function get(app, pose, fr, view, face) {
    const k = key(app) + pose + fr + view + face;
    let f = cache.get(k);
    if (!f) { f = frame(app, pose, fr, view, face); cache.set(k, f); if (cache.size > 3000) cache.clear(); }
    return f;
  }
  function invalidate(app) { delete app._k; }

  return { frame, get, invalidate, SKINS, BODY };
})();
