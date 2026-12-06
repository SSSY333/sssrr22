// 가구 · 건물 · 실내 벽 스프라이트 생성 (회전 지원, 계절/밤 변형 캐시)
'use strict';
MG.O = (() => {
  const G = MG.G, { shade, mix } = MG.U;
  const DIRV = [[0, 1], [1, 0], [0, -1], [-1, 0]]; // S E N W
  const vecToDir = (dx, dy) => (dy > 0.5 ? 0 : dx > 0.5 ? 1 : dy < -0.5 ? 2 : 3);

  function footprint(f, r) { return r % 2 ? [f.d, f.w] : [f.w, f.d]; }
  function rotPt(px, py, W, D, r) {
    switch (r & 3) { case 0: return [px, py]; case 1: return [D - py, px]; case 2: return [W - px, D - py]; default: return [py, W - px]; }
  }
  function rotDir(dir, r) {
    let [dx, dy] = DIRV[dir];
    for (let i = 0; i < (r & 3); i++) [dx, dy] = [-dy, dx];
    return vecToDir(dx, dy);
  }
  function rotBox(p, W, D, r) {
    const a = rotPt(p[0], p[1], W, D, r), b = rotPt(p[0] + p[3], p[1] + p[4], W, D, r);
    return { x: Math.min(a[0], b[0]), y: Math.min(a[1], b[1]), w: Math.abs(a[0] - b[0]), d: Math.abs(a[1] - b[1]), z: p[2], h: p[5] };
  }
  const col = (c, season) => (c && c[0] === '@' ? G.SEASON_PAL[season][c.slice(1)] : c);

  // 상자들끼리 앞뒤 정렬 (A가 B 뒤에 있으면 먼저)
  function behind(a, b) {
    const e = 0.001;
    if (a.x + a.w <= b.x + e || a.y + a.d <= b.y + e) return true;
    if (b.x + b.w <= a.x + e || b.y + b.d <= a.y + e) return false;
    return a.z + a.h <= b.z + 0.01 && !(b.z + b.h <= a.z + 0.01);
  }
  function sortBoxes(list) {
    const out = [], used = new Array(list.length).fill(false);
    for (let k = 0; k < list.length; k++) {
      let pick = -1;
      for (let i = 0; i < list.length && pick < 0; i++) {
        if (used[i]) continue;
        let ok = true;
        for (let j = 0; j < list.length; j++) if (j !== i && !used[j] && behind(list[j], list[i]) && !behind(list[i], list[j])) { ok = false; break; }
        if (ok) pick = i;
      }
      if (pick < 0) pick = used.indexOf(false);
      used[pick] = true; out.push(list[pick]);
    }
    return out;
  }

  // ---------- 가구 ----------
  const cache = new Map();
  function furniture(id, r, season = 'spring') {
    const key = id + '|' + r + '|' + season;
    if (cache.has(key)) return cache.get(key);
    const f = MG.FURN[id];
    const W = f.w, D = f.d;
    const boxes = f.parts.map((p, i) => Object.assign(rotBox(p, W, D, r), { c: col(p[6], season), a: p[7] && p[7].a, i }));
    const sorted = sortBoxes(boxes);
    const spr = G.makeSprite(boxes, (g, ox, oy) => {
      for (const b of sorted) {
        if (b.a) g.globalAlpha = 0.6;
        G.box(g, ox, oy, b);
        g.globalAlpha = 1;
        for (const dt of f.det) if (dt.p === b.i) detail(g, ox, oy, f, dt, b, r, season, W, D);
      }
    }, { outlineColor: '#1b1424' });
    cache.set(key, spr);
    return spr;
  }
  function detail(g, ox, oy, f, dt, wb, r, season, W, D) {
    const p = f.parts[dt.p];
    const c = col(dt.c, season);
    if (dt.f === 'T') {
      const a = rotPt(dt.r[0], dt.r[1], W, D, r), b = rotPt(dt.r[2], dt.r[3], W, D, r);
      G.topRect(g, ox, oy, Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1]), wb.z + wb.h, c);
      return;
    }
    const fi = 'SENW'.indexOf(dt.f);
    const wdir = rotDir(fi, r);
    if (wdir !== 0 && wdir !== 1) return; // 보이지 않는 면
    const loc = u => {
      const [bx, by, , bw, bd] = p;
      switch (dt.f) { case 'S': return [bx + u, by + bd]; case 'E': return [bx + bw, by + u]; case 'N': return [bx + u, by]; default: return [bx, by + u]; }
    };
    const w0 = rotPt(...loc(dt.u[0]), W, D, r), w1 = rotPt(...loc(dt.u[1]), W, D, r);
    const face = wdir === 0 ? 'L' : 'R';
    const u0 = face === 'L' ? w0[0] - wb.x : w0[1] - wb.y, u1 = face === 'L' ? w1[0] - wb.x : w1[1] - wb.y;
    G.faceRect(g, ox, oy, wb, face, Math.min(u0, u1), Math.max(u0, u1), dt.v[0], dt.v[1], c);
  }
  // 앉는 자리 / 조명 위치 (월드 기준, 가구 원점 기준 상대)
  function seatsOf(f, r) {
    if (!f.seats) return [];
    return f.seats.map(([sx, sy, dir, z]) => { const p = rotPt(sx, sy, f.w, f.d, r); return { x: p[0], y: p[1], dir: rotDir(dir, r), z }; });
  }

  // ---------- 건물 ----------
  // 건물 그림은 villa.js 가 채운다 (2층 모던 주택 · 편의점)
  let building = () => { throw new Error('building renderer not set'); };

  // 실내: 뒷벽(y=0) · 왼벽(x=0) + 벽 장식. 바닥 캔버스에 직접 그린다
  function drawRoomShell(g, ox, oy, m, night) {
    const H = m.wallH, t = 0.35;
    const wc = m.wall;
    // 바닥 판 두께 (디오라마 느낌)
    const slab = { x: 0, y: 0, z: -10, w: m.w, d: m.h, h: 10, c: shade(wc, -0.55), noTop: true, edge: false };
    G.box(g, ox, oy, slab);
    // 벽은 바닥 높이(z=0)에서 시작한다: 아래로 내려오면 첫 줄 바닥 타일을 벽 색으로 덮어 '벽이 바닥을 침범'해 보인다
    const back = { x: -t, y: -t, z: 0, w: m.w + t, d: t, h: H, c: wc, lf: wc, top: shade(wc, -0.3) };
    const left = { x: -t, y: 0, z: 0, w: t, d: m.h, h: H, c: wc, rf: shade(wc, -0.12), top: shade(wc, -0.3) };
    G.box(g, ox, oy, back); G.box(g, ox, oy, left);
    // 걸레받이
    const bb = { x: 0, y: -t, z: 0, w: m.w, d: t, h: 0 }, lb = { x: -t, y: 0, z: 0, w: t, d: m.h, h: 0 };
    G.faceRect(g, ox, oy, bb, 'L', 0, m.w, 0, 3, shade(wc, -0.3));
    G.faceRect(g, ox, oy, lb, 'R', 0, m.h, 0, 3, shade(wc, -0.38));
    // 벽 위쪽 몰딩
    G.faceRect(g, ox, oy, bb, 'L', 0, m.w, H - 4, H - 2, shade(wc, 0.25));
    G.faceRect(g, ox, oy, lb, 'R', 0, m.h, H - 4, H - 2, shade(wc, 0.15));
    for (const [wall, u, kind, wd] of m.walls || []) wallDecor(g, ox, oy, wall === 'B' ? bb : lb, wall === 'B' ? 'L' : 'R', u, wd || 1, kind, night, H);
  }
  function wallDecor(g, ox, oy, b, face, u, w, kind, night, H) {
    const R = (u0, u1, v0, v1, c) => G.faceRect(g, ox, oy, b, face, u0, u1, v0, v1, c);
    const dark = face === 'R' ? -0.1 : 0;
    const C = c => shade(c, dark);
    switch (kind) {
      case 'window': {
        R(u - 0.08, u + w + 0.08, 18, 46, C('#f4efe4'));
        R(u, u + w, 20, 44, C(night ? '#1c2440' : '#a9d8ef'));
        R(u, u + w, 20, 30, C(night ? '#24305a' : '#d4eefa'));
        if (night) { R(u + 0.2, u + 0.25, 38, 39, '#ffffff'); R(u + w * 0.7, u + w * 0.7 + 0.05, 33, 34, '#ffffff'); }
        else { R(u + w * 0.15, u + w * 0.45, 24, 26, C('#ffffff')); R(u + w * 0.55, u + w * 0.8, 27, 28, C('#ffffff')); }
        R(u + w / 2 - 0.03, u + w / 2 + 0.03, 20, 44, C('#f4efe4'));
        R(u, u + w, 31.5, 32.5, C('#f4efe4'));
        break;
      }
      case 'poster': R(u, u + w, 22, 40, C('#2f5a3a')); R(u + 0.08, u + w - 0.08, 24, 38, C('#e8c56a')); R(u + 0.2, u + w - 0.2, 30, 35, C('#2f5a3a')); break;
      case 'clock': R(u, u + w, 34, 42, C('#3a3f45')); R(u + 0.06, u + w - 0.06, 35, 41, C('#ffffff')); R(u + w / 2 - 0.02, u + w / 2 + 0.03, 37, 40, '#000'); break;
      case 'board': R(u, u + w, 22, 42, C('#8a6a4c')); R(u + 0.06, u + w - 0.06, 23, 41, C('#d9c29a')); R(u + 0.2, u + 0.5, 32, 38, C('#ffffff')); R(u + 0.7, u + 1.0, 28, 35, C('#ffd166')); R(u + 1.0, u + 1.25, 34, 39, C('#9fd8ff')); break;
      case 'notice': R(u, u + w, 24, 42, C('#ffffff')); R(u + 0.1, u + w - 0.1, 37, 40, C('#d36b4a')); for (let v = 27; v < 35; v += 3) R(u + 0.1, u + w - 0.2, v, v + 1, C('#9aa3ad')); break;
      case 'mirrorw': R(u, u + w, 16, 44, C('#9aa3ad')); R(u + 0.06, u + w - 0.06, 17, 43, C('#cfe6f2')); R(u + 0.2, u + 0.35, 24, 40, '#ffffff'); break;
    }
  }

  return { footprint, rotPt, rotDir, furniture, seatsOf, get building() { return building; }, set building(fn) { building = fn; }, drawRoomShell, DIRV, cache };
})();
