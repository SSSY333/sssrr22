// 구달 하우스 — 게임 루프 · 시간 · 구달/강아지 행동 · 대화 · 에피소드 · 입력 · 저장
'use strict';
(() => {
  const W = MG.W, U = MG.U, GD = MG.GD, A = MG.A;
  const $ = id => document.getElementById(id);
  const SAVE_KEY = 'gudal.save.v2';

  // ---------------- 상태 ----------------
  let S = null;
  function newState(name, dog) {
    return { v: 2, name, dog, day: 1, min: 11 * 60, startWd: new Date().getDay(), map: '1f', px: 11.5, py: 13.5,
      gd: { af: 8, st: 35, map: '1f', x: 6.5, y: 1.5 }, facts: {}, inv: {}, done: {}, ev: {}, eps: {}, errandCount: {}, lastBonusWeek: -1, outfit: null, lock: null, myOutfit: 'basic', gdOutfit: 'maid' };
  }
  const Game = MG.Game = { mapId: '1f', modal: 0, player: null, actors: [] };
  let gd = null, dog = null;
  Object.defineProperty(Game, 'S', { get: () => S }); // 검사용
  const save = () => { try { if (S && Game.player) { S.map = Game.mapId; S.px = Game.player.x; S.py = Game.player.y; Object.assign(S.gd, { map: gd.map, x: gd.x, y: gd.y }); localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } } catch (e) { /* 저장 불가 */ } };
  const load = () => { try { const t = localStorage.getItem(SAVE_KEY); return t ? JSON.parse(t) : null; } catch (e) { return null; } };

  // ---------------- 시간 · 날씨 ----------------
  const WD = ['일', '월', '화', '수', '목', '금', '토'];
  const hhmm = m => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(Math.floor(m) % 60).padStart(2, '0')}`;
  const toMin = s => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };
  function season() { const mo = new Date().getMonth() + 1; return mo >= 3 && mo <= 5 ? 'spring' : mo >= 6 && mo <= 8 ? 'summer' : mo >= 9 && mo <= 11 ? 'autumn' : 'winter'; }
  function weather() { const r = U.rng('wx' + S.day)(); if (r < 0.55) return 'clear'; if (r < 0.78) return 'cloudy'; return season() === 'winter' ? 'snow' : 'rain'; }
  const WX = { clear: ['☀️', '맑음'], cloudy: ['☁️', '흐림'], rain: ['🌧️', '비'], snow: ['❄️', '눈'] };
  const isNight = () => S.min >= 19 * 60 || S.min < 6 * 60;
  const week = () => Math.floor((S.day - 1) / 7);

  // ---------------- 관계 · 글 채우기 ----------------
  const stage = () => { let s = GD.STAGES[0]; for (const t of GD.STAGES) if (S.gd.af >= t.min) s = t; return s; };
  const given = () => { const n = S.name; return /^[가-힣]{3}$/.test(n) ? n.slice(1) : n; };
  const fill = t => U.fixJosa(String(t).replace(/\{호\}/g, stage().ho.replace(/\{Y\}/g, given())).replace(/\{Y\}/g, S.name).replace(/\{D\}/g, S.dog).replace(/\{날씨\}/g, WX[weather()][1]), [S.name, given(), S.dog, '주인님']);
  function addRel(af, st) {
    const before = stage().name;
    S.gd.af = U.clamp(S.gd.af + (af || 0), 0, 100); S.gd.st = U.clamp(S.gd.st + (st || 0), 0, 100);
    if (af) floatText(af > 0 ? `💗 +${af}` : `💔 ${af}`, af > 0 ? '#ff7aa2' : '#9aa3ad');
    if (st) setTimeout(() => floatText(st > 0 ? `💢 스트레스 +${st}` : `😮‍💨 스트레스 ${st}`, st > 0 ? '#ff8a3a' : '#7fd3b8'), af ? 350 : 0);
    const after = stage().name;
    if (after !== before) setTimeout(() => toast(`💞 관계 변화: 「${after}」`), 900);
    hud();
  }

  // ---------------- 통로(포털) ----------------
  // {from, tx, ty: 서야 하는 칸, to, ax, ay: 도착 위치, label}
  let PORTALS = [];
  function buildPortals() {
    PORTALS = [];
    for (const id in MG.MAPS) {
      const m = W.maps[id], d = m.def;
      if (m.kind === 'in') {
        if (d.exitTo) PORTALS.push({ from: id, tx: m.exit.x, ty: m.exit.y, to: d.exitTo[0], ax: d.exitTo[1], ay: d.exitTo[2], label: d.exitLabel || '🚪 나가기', exit: true });
        else if (d.parent) { const o = W.maps[d.parent], dr = o.doors.find(q => q.to === id); if (dr) PORTALS.push({ from: id, tx: m.exit.x, ty: m.exit.y, to: d.parent, ax: dr.x + 0.5, ay: dr.y + 0.5, label: '🚪 밖으로', exit: true }); }
      } else {
        for (const dr of m.doors) {
          if (!dr.to || dr.closed) continue;
          const t = W.maps[dr.to];
          const at = t.kind === 'in' ? [t.exit.x + 0.5, t.exit.y - 0.5] : [t.def.arrive[0] + 0.5, t.def.arrive[1] + 0.5];
          PORTALS.push({ from: id, tx: dr.x, ty: dr.y, to: dr.to, ax: at[0], ay: at[1], label: `🚪 ${dr.name}`, door: dr });
        }
      }
      for (const p of d.portals || []) {
        let tx = p.x, ty = p.y, obj = null;
        if (p.spot) { const s = m.spots[p.spot]; if (!s) { console.warn('portal spot', p.spot); continue; } tx = Math.floor(s.x); ty = Math.floor(s.y); obj = s.obj; }
        PORTALS.push({ from: id, tx, ty, to: p.to, ax: p.at[0], ay: p.at[1], label: p.label, obj, tile: !p.spot });
      }
    }
  }
  // 지도 사이 최단 경로의 첫 통로
  function nextHop(from, to) {
    if (from === to) return null;
    const prev = { [from]: null }, q = [from];
    while (q.length) {
      const c = q.shift(); if (c === to) break;
      for (const p of PORTALS) if (p.from === c && !(p.to in prev)) { prev[p.to] = p; q.push(p.to); }
    }
    if (!(to in prev)) return null;
    let p = prev[to]; while (p && p.from !== from) p = prev[p.from];
    return p;
  }

  // ---------------- 스폿 ----------------
  let spotIdx = null;
  function spot(name) {
    if (!spotIdx) { spotIdx = {}; for (const id in MG.MAPS) { const m = W.build(id); for (const k in m.spots) spotIdx[k] = { map: id, s: m.spots[k] }; } }
    return spotIdx[name] || null;
  }
  const ACT_POSE = { '기상 · 마당 구석 담배': 'smoke', '마당 구석 담배': 'smoke', '편의점 앞 담배': 'smoke', '아침 준비': 'work', '점심 준비': 'work', '저녁 준비': 'work', '1층 청소': 'work', '2층 청소': 'work', '수영장 청소': 'work', '빨래 개기': 'work', '설거지': 'work', '잔디 깎기': 'work', '편의점 장보기': 'stand', '베란다 감금': 'stand' };

  // ---------------- 구달 AI ----------------
  const AI = { task: null, think: 0, mutterT: 15, moving: false };
  let planDay = -1, plan = null;
  function todayPlan() { // 날마다 다른 일과 (주말·비 오는 날 포함)
    if (planDay !== S.day) { planDay = S.day; const w = weather(); plan = GD.dayPlan(S.day, U.rng('plan' + S.day), w === 'rain' || w === 'snow'); }
    return plan;
  }
  function schedNow() { const P = todayPlan(); let cur = P[P.length - 1]; for (const e of P) if (toMin(e[0]) <= S.min) cur = e; return { spot: cur[1], act: cur[2], pose: cur[3] || ACT_POSE[cur[2]] }; }
  const curActivity = () => S.lock ? '베란다 감금' : AI.task ? (AI.task.label || '심부름') : schedNow().act;
  function hop(a, p) {
    a.stop(); a.leaveSeat(); a.map = p.to; a.x = p.ax; a.y = p.ay; a.pose = 'idle';
  }
  // 다른 맵까지 이동: 보고 있는 맵이면 걸어서, 아니면 순간이동
  function crossTo(a, target, done) {
    if (a.map === target) return done();
    const p = nextHop(a.map, target);
    if (!p) { const sp = W.maps[target]; a.map = target; a.x = sp.kind === 'in' ? sp.exit.x + 0.5 : sp.w / 2; a.y = sp.kind === 'in' ? sp.exit.y - 0.5 : sp.h / 2; return done(); }
    const go = () => { hop(a, p); crossTo(a, target, done); };
    if (Game.mapId !== a.map) { setTimeout(go, 250); return; }
    const m = W.maps[a.map];
    a.leaveSeat();
    if (!a.goTo(m, p.tx, p.ty, go, { allow: (x, y) => x === p.tx && y === p.ty })) go();
  }
  function goSpot(name, pose, then) {
    const sp = spot(name); if (!sp) return;
    AI.moving = true;
    crossTo(gd, sp.map, () => {
      const m = W.maps[sp.map], s = sp.s;
      const settle = () => {
        AI.moving = false;
        if (s.seat) { if (!gd.sitOn(s.seat)) { const o = s.obj.seats.find(q => !q.by); if (o) gd.sitOn(o); else gd.pose = 'idle'; } }
        else { gd.x = s.x; gd.y = s.y; gd.dir = s.dir; gd.pose = pose || s.pose || 'idle'; }
        then && then();
      };
      if (s.seat) { const a = W.accessTile(m, s.obj); if (!a || !gd.goTo(m, a.x, a.y, settle)) settle(); }
      else if (!gd.goTo(m, Math.floor(s.x), Math.floor(s.y), settle)) { gd.x = s.x; gd.y = s.y; settle(); }
    });
  }
  function goNear(a, who, then, dist = 1) {
    crossTo(a, who.map, () => {
      const m = W.maps[a.map];
      const fin = () => { a.dir = A.vecDir(who.x - a.x, who.y - a.y, a.dir); if (a === gd) gd.pose = 'idle'; then && then(); };
      const n = MG.Path.nearestWalkable(m, Math.floor(who.x) + dist, Math.floor(who.y), 3) || MG.Path.nearestWalkable(m, Math.floor(who.x), Math.floor(who.y), 3);
      if (U.dist(a.x, a.y, who.x, who.y) < 1.6 || !n || !a.goTo(m, n[0], n[1], fin)) fin();
    });
  }
  function goNearPlayer(then) { AI.moving = true; goNear(gd, Game.player, () => { AI.moving = false; then && then(); }); }
  const atSpot = name => { const sp = spot(name); return sp && gd.map === sp.map && (sp.s.seat ? gd.seat === sp.s.seat : U.dist(gd.x, gd.y, sp.s.x, sp.s.y) < 0.3); };

  function aiTick(dt) {
    if (Game.talking) return;
    AI.think -= dt;
    // 베란다 감금
    if (dog.carrier === gd && (S.lock || (curActivity() === '취침' && gd.pose === 'lie') || gd.pose === 'smoke')) carry(null);
    if (S.lock) {
      if (S.day > S.lock.day || S.min >= S.lock.until) { escape(); return; }
      if (gd.map !== 'veranda') { const s = spot('ver.knock'); gd.stop(); gd.leaveSeat(); gd.map = 'veranda'; gd.x = s.s.x; gd.y = s.s.y; gd.dir = 3; }
      if (Math.random() < dt / 9) { gd.pose = Math.random() < 0.5 ? 'smoke' : 'wave'; }
      if (Game.mapId === '2f' && Math.random() < dt / 14 && !Game.modal) toast('🚪 쾅쾅 — 「' + fill(U.pick(GD.MUTTER['베란다 감금'])) + '」');
      return;
    }
    const t = AI.task;
    if (t && t.phase === 'doing' && S.min >= t.until) { t.phase = 'done'; gd.tempPose = null; t.finish && t.finish(); }
    if (AI.moving || gd.path.length || AI.think > 0) return;
    AI.think = 0.6;
    if (t && t.spa) return spaTick(t);
    if (t) return;
    const sc = schedNow();
    if (!atSpot(sc.spot)) goSpot(sc.spot, sc.pose);
    else if (sc.pose && !gd.seat) gd.pose = sc.pose;
  }
  function startTask(o) {
    AI.task = Object.assign({ phase: 'going' }, o);
    const t = AI.task;
    const begin = () => { if (AI.task !== t) return; t.phase = 'doing'; t.until = S.min + (t.min || 10); if (t.pose) gd.pose = t.pose; };
    if (t.dog) { dog.follow = gd; }
    if (t.near) goNearPlayer(begin);
    else if (t.trip) goSpot('store.browse', 'stand', () => { if (AI.task !== t) return; t.phase = 'doing'; t.until = S.min + 6; t.finish = () => { t.phase = 'back'; goNearPlayer(() => deliver(t)); }; });
    else if (t.spot) goSpot(t.spot, t.pose, begin);
    else begin();
  }
  function endTask() { if (AI.task && AI.task.dog) dog.follow = null; AI.task = null; AI.think = 0; }
  function deliver(t) {
    if (t.dog) dog.follow = null;
    if (Game.mapId === gd.map && U.dist(gd.x, gd.y, Game.player.x, Game.player.y) < 6) Game.trigger(async () => { await say(t.post); if (t.gain) toast('😋 ' + fill(t.gain)); endTask(); });
    else { bubble(gd, '다 했어요. …찾으러 가야 돼?', 3); Game.pendingPost = t; endTask(); }
  }
  // 감금 해제 (시간 초과 → 배관 타고 탈출)
  function escape() {
    S.lock = null;
    const sp = spot('yard.smoke'); gd.stop(); gd.map = 'yard'; gd.x = sp.s.x; gd.y = sp.s.y; gd.pose = 'smoke';
    Game.pendingPost = { post: ['G:bored:…배관 타고 내려왔어요. 2층이면 아무것도 아니에요. 옛날 실력.', 'G:angry:다음엔 3층 있는 집으로 이사 가요. 그래야 좀 무섭지.'] };
    addRel(0, -5);
  }

  // ---------------- 강아지 ----------------
  const DOGAI = { t: 2, mode: '', at: null, busy: false, cmd: 0 };
  function carry(who) { // who = 안을 사람 (null이면 내려놓기)
    const c = dog.carrier;
    if (c) { c.carrying = false; const m = W.maps[c.map]; const n = MG.Path.nearestWalkable(m, Math.floor(c.x) + 1, Math.floor(c.y) + 1, 3); dog.z = 0; if (n) { dog.x = n[0] + 0.5; dog.y = n[1] + 0.5; } }
    dog.carrier = who || null; dog.stop();
    if (who) who.carrying = true;
  }
  function holdDog() { // 매 프레임: 품에 안긴 위치
    const c = dog.carrier; if (!c) return;
    dog.map = c.map; dog.dir = c.dir; dog.path = []; dog.moving = false;
    const fwd = [[0.22, 0.22], [0.22, 0.22], [-0.05, -0.05], [-0.05, -0.05]][c.dir];
    dog.x = c.x + fwd[0]; dog.y = c.y + fwd[1];
    dog.z = (c.seat ? c.z : 0) + (c.big ? 17 : 13) - (c.pose === 'sit' ? 5 : 0);
  }
  // 강아지 하루: 잠 · 밥 · 마당 놀기 · 낮잠 · 구달 따라다니기 · 주인 따라다니기 (날마다 순서가 다름)
  const DOG_MODE = { sleep: '자는 중', eat: '밥 먹는 중', yard: '마당에서 노는 중', nap: '낮잠 자는 중', gd: '구달 따라다니는 중', me: '주인 따라다니는 중', call: '주인 옆에 붙어 있음' };
  function dogPlanNow() {
    if (DOGAI.cmd && S.day * 1440 + S.min < DOGAI.cmd) return 'call'; // 주인이 부르면 무조건 우선
    const r = U.rng('dog' + S.day), m = S.min;
    const wake = 7 * 60 + Math.floor(r() * 40), bed = 22 * 60 + Math.floor(r() * 60);
    if (m < wake || m >= bed) return 'sleep';
    if (m < wake + 25 || (m >= 18 * 60 && m < 18 * 60 + 25)) return 'eat';
    const blocks = ['me', 'gd', 'yard', 'me', 'gd', 'nap', 'yard', 'me', 'gd'];
    for (let i = blocks.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [blocks[i], blocks[j]] = [blocks[j], blocks[i]]; }
    let k = blocks[Math.floor((m - wake - 25) / 80) % blocks.length];
    const w = weather();
    if (k === 'yard' && (w === 'rain' || w === 'snow')) k = 'me';
    if (k === 'gd' && (S.lock || gd.map === 'veranda' || isSleeping())) k = 'me';
    return k;
  }
  function dogGoSpot(name, then) {
    const sp = spot(name); if (!sp) return then && then();
    DOGAI.busy = true; dog.pose = 'idle';
    crossTo(dog, sp.map, () => {
      const m = W.maps[sp.map], fin = () => { DOGAI.busy = false; then && then(); };
      const n = MG.Path.nearestWalkable(m, Math.floor(sp.s.x), Math.floor(sp.s.y), 3);
      if (!n || !dog.goTo(m, n[0], n[1], fin)) fin();
    });
  }
  function dogFollow(lead, dt) {
    if (dog.map !== lead.map) { if (DOGAI.t <= 0) { const m = W.maps[lead.map]; const n = MG.Path.nearestWalkable(m, Math.floor(lead.x), Math.floor(lead.y) + 1, 3); dog.stop(); dog.map = lead.map; if (n) { dog.x = n[0] + 0.5; dog.y = n[1] + 0.5; } DOGAI.t = 1; } return; }
    if (dog.path.length || DOGAI.t > 0) return;
    const m = W.maps[dog.map], d = U.dist(dog.x, dog.y, lead.x, lead.y);
    if (d > 3.2) { const n = MG.Path.nearestWalkable(m, Math.floor(lead.x) - 1, Math.floor(lead.y) + 1, 3); if (n) dog.goTo(m, n[0], n[1]); DOGAI.t = 0.8; }
    else if (Math.random() < 0.35) { const n = MG.Path.nearestWalkable(m, Math.floor(dog.x) + U.pick([-2, -1, 1, 2]), Math.floor(dog.y) + U.pick([-2, -1, 1, 2]), 2); if (n && U.dist(n[0], n[1], lead.x, lead.y) < 4) dog.goTo(m, n[0], n[1]); DOGAI.t = 3 + Math.random() * 3; }
    else { DOGAI.t = 2 + Math.random() * 3; if (Math.random() < 0.25 && dog.map === Game.mapId) bubble(dog, U.pick(GD.DOG.bark), 1.4); }
  }
  function dogTick(dt) {
    if (!dog) return;
    if (dog.carrier) return;
    DOGAI.t -= dt;
    // 심부름으로 구달이 데려가는 중이면 그게 우선
    const mode = dog.follow ? 'task' : dogPlanNow();
    if (mode !== DOGAI.mode) { DOGAI.mode = mode; DOGAI.at = null; DOGAI.t = 0; dog.speed = 2.6; if (dog.pose === 'lie') dog.pose = 'idle'; if (!DOGAI.busy) dog.stop(); }
    if (DOGAI.busy) return;
    const here = dog.map === Game.mapId;
    if (mode === 'task') dogFollow(dog.follow, dt);
    else if (mode === 'me' || mode === 'call') dogFollow(Game.player, dt);
    else if (mode === 'gd') dogFollow(gd, dt);
    else if (mode === 'sleep' || mode === 'nap') {
      const bedSpot = mode === 'sleep' && /^(2f|bed2|dress|bath2|veranda)$/.test(Game.player.map) ? '2f.dogbed' : '1f.dogbed';
      if (DOGAI.at !== bedSpot) { DOGAI.at = bedSpot; return dogGoSpot(bedSpot, () => { dog.pose = 'lie'; }); }
      if (dog.pose !== 'lie') dog.pose = 'lie';
      if (DOGAI.t <= 0) { DOGAI.t = 6 + Math.random() * 6; if (here && Math.random() < 0.5) bubble(dog, U.pick(['쿨…', 'zZ', '…끙', '킁… zZ']), 1.8); }
    } else if (mode === 'eat') {
      if (DOGAI.at !== '1f.fridge') { DOGAI.at = '1f.fridge'; return dogGoSpot('1f.fridge', () => { if (dog.map === Game.mapId) bubble(dog, '냠냠', 1.6); }); }
      if (DOGAI.t <= 0) { DOGAI.t = 4 + Math.random() * 4; if (here) bubble(dog, U.pick(['냠냠', '쩝쩝', '왈! (더 줘)', '킁킁']), 1.5); }
    } else if (mode === 'yard') {
      if (DOGAI.at !== 'yard') { DOGAI.at = 'yard'; return dogGoSpot('yard.lawn'); }
      if (dog.path.length || DOGAI.t > 0) return;
      // 잔디밭 아무 데나 뛰어다니기: 가까운 데 · 먼 데(우다다) · 장난감 · 개집
      const m = W.maps.yard, r = Math.random();
      let tgt = null;
      if (r < 0.15) { const o = m.objs.find(q => q.fid === 'dogtoys'); if (o) tgt = MG.Path.nearestWalkable(m, o.x, o.y + 1, 2); if (tgt && here) bubble(dog, '(장난감 물고 흔들기)', 1.6); }
      else if (r < 0.25) { const o = m.objs.find(q => q.fid === 'doghouse'); if (o) tgt = MG.Path.nearestWalkable(m, o.x, o.y + 1, 2); }
      if (!tgt) {
        const far = r > 0.75, R = far ? 10 : 5;
        for (let i = 0; i < 25 && !tgt; i++) {
          const x = Math.floor(dog.x + (Math.random() * 2 - 1) * R), y = Math.floor(dog.y + (Math.random() * 2 - 1) * R);
          if (W.walkable(m, x, y) && m.tiles[y * m.w + x] === 'lawn' && U.dist(x, y, dog.x, dog.y) > 2) tgt = [x, y];
        }
        if (far && tgt && here) bubble(dog, U.pick(['우다다다!', '왈왈!', '(전력 질주)']), 1.4);
      }
      dog.speed = r > 0.75 ? 4.6 : 3.2;
      if (tgt) dog.goTo(m, tgt[0], tgt[1]);
      DOGAI.t = 1 + Math.random() * 2.5;
      if (here && Math.random() < 0.3) bubble(dog, U.pick(['왈!', '헥헥', '(나비다!)', '(데굴데굴)', '킁킁', '(꼬리 붕붕)']), 1.4);
    }
    if (gd.map === dog.map && U.dist(gd.x, gd.y, dog.x, dog.y) < 2.5 && Math.random() < 0.08 * dt * 10 && !Game.modal && here && mode !== 'sleep') bubble(gd, U.pick(GD.DOG.gdMutter), 2.6);
  }
  async function dogMenu() {
    if (Game.modal) return;
    dog.stop();
    if (dog.carrier === gd) return gudalDog();
    const mine = dog.carrier === Game.player;
    const status = DOG_MODE[dogPlanNow()] || '';
    DOGAI.busy = false; if (dog.pose === 'lie') { dog.pose = 'idle'; bubble(dog, '…끙? (눈 비빔)', 1.5); }
    DOGAI.cmd = Math.max(DOGAI.cmd, S.day * 1440 + S.min + 20); // 만지면 잠깐은 주인 옆
    const k0 = await choose([mine ? '⬇️ 내려놓기' : '🤗 안기', '🤲 쓰다듬기', '🦴 간식 주기', '📣 이름 부르기', '닫기'], `${S.dog} · 하얀 페키니즈${mine ? ' · 안고 있다' : ' · ' + status}`);
    if (k0 === 0) { if (mine) { carry(null); toast(`${S.dog}를 내려놓았다`); } else { carry(Game.player); await say([U.pick(GD.DOG.hug)]); } return; }
    const k = k0 - 1;
    if (k === 0) { dog.doPose('idle', 2, 'smile'); await say([U.pick(GD.DOG.pet)]); if (gd.map === Game.mapId && U.dist(gd.x, gd.y, dog.x, dog.y) < 5) bubble(gd, '…{D}는 좋겠다. 망할 팔자 좋은 놈.', 2.5); }
    if (k === 1) { dog.doPose('idle', 2, 'smile'); await say([U.pick(GD.DOG.snack)]); }
    if (k === 2) { if (mine) { await say(['N::품에 안긴 {D}가 귀를 쫑긋한다. 이미 여기 있다.']); return; } await say([U.pick(GD.DOG.call)]); DOGAI.cmd = S.day * 1440 + S.min + 90; toast(`🐶 ${S.dog}가 한동안 주인 옆에 붙어 다닌다`); goNear(dog, Game.player, null, 1); }
  }

  // ---------------- 대화 ----------------
  const portraitCv = () => $('dlg').querySelector('canvas');
  function drawPortrait(who, face) {
    const cv = portraitCv(), g = cv.getContext('2d');
    g.clearRect(0, 0, cv.width, cv.height);
    if (who === 'N') { cv.style.visibility = 'hidden'; return; }
    cv.style.visibility = 'visible'; g.imageSmoothingEnabled = false;
    if (who === 'D') { const f = MG.S.get(GD.DOG_APP, 'idle', 0, 'F', 'smile'); g.drawImage(f.c, (cv.width - f.c.width * 2.5) / 2, 14, f.c.width * 2.5, f.c.height * 2.5); return; }
    const app = who === 'G' ? gdApp() : myApp();
    const f = MG.S.get(app, 'idle', 0, 'F', face || 'normal');
    const sw = app.big ? 30 : 26, sh = app.big ? 34 : 30, sx = f.ax - sw / 2, sy = Math.max(0, f.headY - 6);
    g.drawImage(f.c, sx, sy, sw, sh, (cv.width - sw * 2) / 2, 0, sw * 2, sh * 2);
  }
  let advance = null;
  function sayOne(line) {
    return new Promise(res => {
      const i1 = line.indexOf(':'), i2 = line.indexOf(':', i1 + 1);
      const who = line.slice(0, i1), face = line.slice(i1 + 1, i2) || 'normal', text = fill(line.slice(i2 + 1));
      const box = $('dlg'); box.classList.remove('hidden'); box.classList.toggle('narr', who === 'N');
      box.querySelector('.dname').textContent = who === 'Y' ? S.name : who === 'G' ? '구달' : who === 'D' ? S.dog : '';
      const p = box.querySelector('.dtext'); p.textContent = '';
      drawPortrait(who, face);
      if (who === 'G') { gd.face = face; if (Game.mapId === gd.map) gd.dir = A.vecDir(Game.player.x - gd.x, Game.player.y - gd.y, gd.dir); }
      let i = 0, done = false;
      const nx = box.querySelector('.dnext'); nx.classList.add('hidden');
      const tick = setInterval(() => { i += 1; p.textContent = text.slice(0, i); if (i >= text.length) { clearInterval(tick); done = true; nx.classList.remove('hidden'); } }, 28);
      advance = () => { if (!done) { clearInterval(tick); p.textContent = text; done = true; nx.classList.remove('hidden'); return; } advance = null; res(); };
    });
  }
  async function say(lines) {
    Game.modal++; Game.talking = true;
    for (const l of lines || []) await sayOne(l);
    $('dlg').classList.add('hidden'); gd.face = S.gd.st >= 70 ? 'angry' : 'bored';
    Game.modal--; if (!Game.modal) Game.talking = false;
  }
  function choose(opts, title) {
    return new Promise(res => {
      Game.modal++;
      const box = $('choices'); box.innerHTML = ''; box.classList.remove('hidden');
      if (title) { const h = document.createElement('p'); h.className = 'ctitle'; h.textContent = fill(title); box.appendChild(h); }
      opts.forEach((o0, i) => {
        const o = typeof o0 === 'string' ? { label: o0 } : o0;
        const b = document.createElement('button'); b.textContent = fill(o.label); if (o.dim) b.classList.add('dim');
        if (o.sub) { const s = document.createElement('small'); s.textContent = fill(o.sub); b.appendChild(s); }
        b.onclick = e => { e.stopPropagation(); box.classList.add('hidden'); Game.modal--; res(i); };
        box.appendChild(b);
      });
    });
  }
  Game.trigger = fn => { Promise.resolve().then(fn).catch(e => console.error(e)); };

  // ---------------- 에피소드 ----------------
  async function playEpisode(ep, replay) {
    if (!replay) { S.eps[ep.id] = S.day; }
    await say(ep.lines);
    if (ep.choice) {
      const k = await choose(ep.choice.opts.map(o => o.label), ep.choice.q);
      const o = ep.choice.opts[k];
      await say(o.lines);
      if (!replay) { addRel(o.af, o.st); if (o.outfit) { S.gdOutfit = o.outfit; gd.app = gdApp(); } if (!S.eps[ep.id + '#']) S.eps[ep.id + '#'] = k; }
    } else if (!replay && (ep.af || ep.st)) addRel(ep.af, ep.st);
    if (!replay) setTimeout(() => toast(`📖 에피소드 「${fill(ep.title)}」`), 300);
  }
  const EP = id => GD.EPISODES.find(e => e.id === id);
  function checkAutoEpisodes() {
    const p = Game.player;
    for (const ep of GD.EPISODES) {
      if (!ep.auto || S.eps[ep.id]) continue;
      if (S.min < ep.when[0] || S.min > ep.when[1]) continue;
      if (ep.maps && !ep.maps.includes(Game.mapId)) continue;
      if (ep.minAf && S.gd.af < ep.minAf) continue;
      if (ep.day && S.day < ep.day) continue;
      if (ep.weather && !ep.weather.includes(weather())) continue;
      if (ep.needDog && !(dog.map === Game.mapId && U.dist(dog.x, dog.y, gd.x, gd.y) < 6)) continue;
      if (ep.needSit && !p.seat) continue;
      if (Math.random() > 0.3) continue;
      Game.trigger(() => { gd.stop(); return playEpisode(ep); });
      return true;
    }
    return false;
  }

  // ---------------- 구달 메뉴 ----------------
  const recentTalks = [];
  const appCache = {};
  function gdApp() { const id = (S && S.gdOutfit) || 'maid'; return appCache['g' + id] || (appCache['g' + id] = GD.gdAppOf(id)); }
  const SPA_MAPS = { spa: 1, sauna: 1 };
  function myApp() {
    if (SPA_MAPS[Game.mapId]) return GD.ROBE_APP;
    const id = (S && S.myOutfit) || 'basic'; return appCache['m' + id] || (appCache['m' + id] = GD.myApp(id));
  }
  async function gudalMenu() {
    if (Game.modal) return;
    gd.stop(); AI.moving = false;
    gd.dir = A.vecDir(Game.player.x - gd.x, Game.player.y - gd.y, gd.dir);
    if (Game.pendingPost) { const t = Game.pendingPost; Game.pendingPost = null; await say(t.post); if (t.gain) toast('😋 ' + fill(t.gain)); return; }
    if (S.lock) return lockedTalk();
    if (AI.task && AI.task.spa) {
      const j = await choose(['💆 마사지 해 줘', '🍋 마실 거 줘', '💬 다른 얘기', '🙏 이제 됐어, 쉬어'], '구달 · 스파 시중 중 · 💗' + S.gd.af + ' 💢' + S.gd.st);
      if (j === 0) { const m = W.maps[Game.mapId], bed = m.objs.find(q => q.kind === 'furn' && q.use === 'massage' && q.seats.some(z => !z.by)); if (bed) return massageBed(bed, true); await say(['G:bored:여기 베드가 어딨어요. 스파 쪽으로 와요, 답답하게.']); return; }
      if (j === 1) { await say([U.pick(['G:normal:레몬물. 얼음 두 개. 세 개 넣으면 이 시리다고 지랄하잖아요.', 'G:smirk:식혜. 사우나엔 식혜지, 뭘 몰라. …살얼음 낀 걸로 골라 왔어요.', 'G:bored:탄산수. 라임 짜 넣었어요. 술은 안 돼. 사우나에서 술 마시면 진짜 죽어.']), 'N::시원하다. 목 끝까지 차갑다.']); addRel(1, -3); return; }
      if (j === 3) { await say(['G:bored:…그래요. 수건은 바구니에. 바닥에 던지면 손모가지 날아가요.']); spaStop(); return; }
    }
    const act = curActivity(), sleeping = act === '취침' && gd.pose === 'lie';
    const k = await choose([
      { label: '💬 말 걸기' }, { label: '📋 심부름 시키기', sub: S.gd.st >= 90 ? '파업 직전' : '' }, { label: '🎁 챙겨 주기' }, { label: '😈 놀리기' }, { label: '💗 플러팅' },
      { label: '🔒 베란다에 가두기', sub: '짜증 나게 했을 때' }, { label: dog.carrier === gd ? '🐶 {D} 내려놓으라고 하기' : '🐶 {D} 안고 있으라고 하기' }, { label: '📖 에피소드 다시 보기' }, { label: '닫기', dim: true },
    ], `구달 · ${sleeping ? '자는 중' : act} · 💗${S.gd.af} 💢${S.gd.st}`);
    if (k === 0) return talk(act, sleeping);
    if (k === 1) return errandMenu(sleeping);
    if (k === 2) return careMenu(sleeping);
    if (k === 3) return pickAndRun(GD.TEASE, '놀리기', sleeping);
    if (k === 4) return pickAndRun(GD.FLIRT, '플러팅', sleeping);
    if (k === 5) return lockUp();
    if (k === 6) return gudalDog(sleeping);
    if (k === 7) return openProfile('ep');
  }
  async function gudalDog(sleeping) {
    if (sleeping) await wakeFor();
    if (dog.carrier === gd) { await say(U.pick(GD.DOG.gdPutDown)); carry(null); return; }
    if (dog.map !== gd.map || U.dist(dog.x, dog.y, gd.x, gd.y) > 6) { if (dog.carrier) carry(null); dog.stop(); dog.map = gd.map; const n = MG.Path.nearestWalkable(W.maps[gd.map], Math.floor(gd.x) + 1, Math.floor(gd.y), 3); if (n) { dog.x = n[0] + 0.5; dog.y = n[1] + 0.5; } }
    else if (dog.carrier) carry(null);
    await say(U.pick(GD.DOG.gdHug));
    carry(gd); gd.leaveSeat();
    addRel(2, -2);
  }
  async function wakeGrump() { await say(U.pick(GD.TALK['취침'])); addRel(0, 4); }
  // 유저가 뭘 하자고 하면 무조건 우선: 자고 있으면 깨워서 일으킨다
  const isSleeping = () => curActivity() === '취침' && gd.pose === 'lie';
  async function wakeFor() {
    if (!isSleeping()) return;
    await say(U.pick(GD.TALK['취침']).concat(['G:angry:…아 씨, 일어났어요. 일어났다고. 뭔데요. …급한 거면 말해요.']));
    addRel(0, 3); gd.leaveSeat(); gd.pose = 'idle';
    AI.task = { label: '자다 깸', phase: 'doing', until: S.min + 40, finish() { endTask(); } };
  }
  async function talk(act, sleeping) {
    if (sleeping) { await wakeFor(); act = curActivity(); }
    const now = S.day * 1440 + S.min;
    while (recentTalks.length && now - recentTalks[0] > 15) recentTalks.shift();
    recentTalks.push(now);
    if (recentTalks.length >= 4) { await say(U.pick(GD.SPAM)); addRel(0, 4); return; }
    const key = GD.TALK[act] ? act : GD.TALK_ALIAS[act] || 'idle';
    const pool = Math.random() < 0.35 ? GD.TALK_STAGE[GD.STAGES.indexOf(stage())] : (GD.TALK[key] || GD.TALK.idle);
    await say(U.pick(pool));
    const hk = 'talk' + S.day + '_' + Math.floor(S.min / 120);
    if (!S.done[hk]) { S.done[hk] = 1; addRel(1, 0); }
  }
  async function strike() { await say(U.pick(GD.STRIKE)); startTask({ label: '파업 담배', spot: 'yard.smoke', pose: 'smoke', min: 15, finish() { addRel(0, -15); endTask(); } }); }
  async function errandMenu(sleeping) {
    if (sleeping) await wakeFor();
    const list = GD.ERRANDS.map(e => ({ label: e.label, sub: (S.errandCount[S.day + e.id] ? '오늘 또? ' : '') + `💢+${e.st}` }));
    list.push({ label: '그만두기', dim: true });
    const k = await choose(list, '무슨 심부름을 시킬까?');
    if (k >= GD.ERRANDS.length) return;
    const e = GD.ERRANDS[k], ck = S.day + e.id, again = S.errandCount[ck] || 0;
    S.errandCount[ck] = again + 1;
    let pre = again ? [U.pick(['G:angry:또요? 오늘만 몇 번째예요.', 'G:bored:…아까 했잖아요. 기억 안 나요? 나는 나는데.', 'G:angry:이거 중독이에요, {호}. 심부름 중독.'])].concat(e.pre.slice(-1)) : e.pre;
    if (AI.task && AI.task.label !== '자다 깸') pre = ['G:bored:하던 거 있었는데. …에이 씨, 알았어요. 그거 먼저 해요.'].concat(pre);
    if (S.gd.st >= 90) pre = U.pick(GD.STRIKE).concat(['G:angry:…하, 진짜 더러워서. 그래도 해 줄게요. 내가 안 하면 누가 해.'], pre.slice(-1));
    endTask();
    await say(pre);
    addRel(again ? Math.min(0, e.af) : e.af, Math.round(e.st * (again ? 1.6 : 1)));
    if (e.act === null) return;
    if (e.trip) startTask({ label: '심부름 (편의점)', trip: true, post: e.post, gain: e.gain });
    else startTask({ label: '심부름', near: e.act.near, spot: e.act.spot, pose: e.act.pose, min: e.act.min, dog: e.act.dog, post: e.post, gain: e.gain,
      finish() { if (e.act.map) { this.phase = 'back'; goNearPlayer(() => deliver(this)); } else deliver(this); } });
  }
  async function careMenu(sleeping) {
    if (sleeping) await wakeFor();
    const list = GD.CARE.map(c => {
      let sub = '', dim = false;
      if (c.once && S.done[S.day + c.id]) { sub = '오늘은 이미 했다'; dim = true; }
      if (c.weekly && S.done['w' + week() + c.id]) { sub = '이번 주는 이미 했다'; dim = true; }
      if (c.night && !(S.min >= 19 * 60 || S.min < 2 * 60)) { sub = '저녁 7시 이후에'; dim = true; }
      if (c.item && !S.inv[c.item]) { sub = '편의점에서 사 와야 한다'; dim = true; }
      return { label: c.label, sub, dim };
    });
    list.push({ label: '그만두기', dim: true });
    const k = await choose(list, '구달을 챙겨 주자');
    if (k >= GD.CARE.length) return;
    if (list[k].dim) { toast(fill(list[k].sub)); return; }
    const c = GD.CARE[k];
    if (c.once) S.done[S.day + c.id] = 1;
    if (c.weekly) S.done['w' + week() + c.id] = 1;
    if (c.item) S.inv[c.item]--;
    if (c.ep) { await playEpisode(EP(c.ep), !!S.eps[c.ep]); addRel(c.af, c.st); return; }
    await say(c.lines);
    addRel(c.af, c.st);
    if (c.go) { endTask(); startTask({ label: '담배 타임', spot: c.go, pose: 'smoke', min: 10, finish() { bubble(gd, '…후우. 살았다.', 2.5); endTask(); } }); }
  }
  async function pickAndRun(arr, title, sleeping) {
    if (sleeping) await wakeFor();
    const list = arr.map(o => ({ label: o.label, sub: S.done[S.day + o.id] ? '오늘 이미 했다' : '' }));
    list.push({ label: '그만두기', dim: true });
    const k = await choose(list, title);
    if (k >= arr.length) return;
    const o = arr[k], again = S.done[S.day + o.id];
    S.done[S.day + o.id] = 1;
    let lines = o.lines;
    if (!lines) {
      if (o.needSit && !gd.seat) { await say(['G:bored:서 있는 사람한테 어떻게 기대요. 앉아서 해요, 그런 건.']); return; }
      lines = S.gd.af >= 70 ? o.hi : S.gd.af >= 40 ? o.mid : o.lo;
    }
    if (again && Math.random() < 0.5) lines = [U.pick(['G:bored:그거 아까 했잖아요. 레퍼토리 좀 늘려요.', 'G:smirk:같은 수 두 번 안 통해요. 나 이런 거 선수예요.'])];
    await say(lines);
    addRel(again ? 0 : o.af, again ? Math.max(1, o.st) : o.st);
  }

  // ---------------- 베란다 감금 ----------------
  async function lockUp() {
    if (isSleeping()) await wakeFor();
    const ep = EP('veranda');
    endTask(); gd.stop(); gd.leaveSeat();
    await playEpisode(ep, !!S.eps.veranda);
    S.lock = { day: S.day, from: S.min, until: Math.min(S.min + 120, 1439) };
    const s = spot('ver.knock'); gd.map = 'veranda'; gd.x = s.s.x; gd.y = s.s.y; gd.dir = 3; gd.pose = 'smoke';
    addRel(-1, 12);
    toast('🔒 구달을 2층 베란다에 가뒀다. 2층 유리문에서 열어 줄 수 있다.');
  }
  async function lockedTalk() {
    await say(U.pick(GD.TALK['베란다 감금']));
  }
  async function verandaDoor(p) {
    if (S.lock && Game.mapId === '2f') {
      const k = await choose(['🔓 문 열어 주기', '🔒 조금 더 반성하게 두기'], '유리문 너머로 구달이 이마를 대고 서 있다');
      if (k === 0) {
        S.lock = null;
        const s = spot('2f.veranda'); gd.map = '2f'; gd.x = s.s.x; gd.y = s.s.y;
        await say(['G:bored:…', 'G:bored:반성했어요.', 'Y::뭘.', 'G:angry:…그건 모르겠는데 아무튼 반성했어요.', 'G:smirk:…추웠어요. 진짜로. 오늘 저녁 반찬은 복수할 거예요. 맛있게.']);
        addRel(2, -6);
      } else { bubble(gd, '…아 진짜.', 2); toast('🚪 쾅쾅쾅'); }
      return;
    }
    hopPlayer(p);
  }

  // ---------------- 정보창 ----------------
  function openProfile(tab = 'ep') {
    if (tab === 'gd') tab = 'ep';
    const ME = GD.ME;
    const li = arr => arr.map(x => `<li>${fill(x)}</li>`).join('');
    const tabs = [['ep', '에피소드'], ['me', '나'], ['dog', S.dog]].map(([k, n]) => `<button class="tab${k === tab ? ' on' : ''}" data-tab="${k}">${n}</button>`).join('');
    let body = '';
    if (tab === 'me') {
      body = `<div class="shead"><canvas id="pfCv" width="96" height="132"></canvas><div><h2>${S.name}</h2><p class="job">돈 많은 백수</p><p>${fill(ME.pet)}</p></div></div>
      <h3>외모</h3><ul>${li(ME.looks)}</ul><h3>성격</h3><ul>${li(ME.personality)}</ul><h3>생활</h3><ul>${li(ME.life)}</ul><h3>취향</h3><ul>${li(ME.taste)}</ul>`;
    } else if (tab === 'dog') {
      body = `<div class="shead"><canvas id="pfCv" width="96" height="132"></canvas><div><h2>${S.dog}</h2><p class="job">하얀색 통통한 페키니즈</p><p>도도한 건 주인을 닮았다. 구달의 프릴을 제일 좋아한다.</p></div></div>
      <h3>특징</h3><ul><li>걷는 건지 구르는 건지 모르게 다닌다.</li><li>구달은 ${S.dog}한테만 몰래 존댓말을 쓴다.</li><li>간식은 구달 매트리스 밑에 숨긴다.</li></ul>
      <label class="name">이름 바꾸기 <input id="dogName" maxlength="8" value="${S.dog}" /></label><button id="dogSave" class="ghost">바꾸기</button>`;
    } else {
      body = `<h3>에피소드 (${GD.EPISODES.filter(e => S.eps[e.id]).length}/${GD.EPISODES.length})</h3><ul class="eps">` + GD.EPISODES.map(e => S.eps[e.id]
        ? `<li><button class="replay" data-ep="${e.id}">▶</button> <b>${fill(e.title)}</b> <small>${S.eps[e.id]}일차</small></li>`
        : `<li class="lock">🔒 ??? ${e.act ? '— 무언가를 같이 해 보면' : '— 언젠가 일어난다'}</li>`).join('') + '</ul><p class="why">💡 바비큐는 밤에 마당 그릴에서, 베란다 감금은 구달 메뉴에서.</p>';
    }
    const sheet = $('sheet');
    sheet.innerHTML = `<div class="sbody"><div class="tabs">${tabs}</div>${body}<button id="sheetClose" class="big">닫기</button></div>`;
    if (sheet.classList.contains('hidden')) { sheet.classList.remove('hidden'); Game.modal++; }
    const cv = $('pfCv');
    if (cv) {
      const app = tab === 'me' ? myApp() : GD.DOG_APP, f = MG.S.get(app, 'idle', 0, 'F', 'normal');
      const g = cv.getContext('2d'), sc = tab === 'dog' ? 3 : 2; g.imageSmoothingEnabled = false;
      g.drawImage(f.c, (cv.width - f.c.width * sc) / 2, cv.height - f.c.height * sc - 4, f.c.width * sc, f.c.height * sc);
    }
    sheet.querySelectorAll('.tab').forEach(b => { b.onclick = () => openProfile(b.dataset.tab); });
    sheet.querySelectorAll('.replay').forEach(b => { b.onclick = async () => { closeSheet(); await playEpisode(EP(b.dataset.ep), true); }; });
    if ($('dogSave')) $('dogSave').onclick = () => { const n = $('dogName').value.trim().slice(0, 8); if (n) { S.dog = n; dog.name = n; save(); openProfile('dog'); toast(`🐶 이름을 「${n}」(으)로 바꿨다`); } };
    $('sheetClose').onclick = closeSheet;
  }
  function closeSheet() { const sh = $('sheet'); if (!sh.classList.contains('hidden')) { sh.classList.add('hidden'); Game.modal--; } }

  // ---------------- 맵 이동 ----------------
  function enterMap(id, x, y) {
    const p = Game.player;
    p.leaveSeat(); p.stop();
    Game.mapId = id; p.map = id; p.x = x; p.y = y;
    $('fade').classList.add('on'); setTimeout(() => $('fade').classList.remove('on'), 220);
    Game.enteredAt = performance.now(); Game.doorCool = performance.now() + 1200;
    const from = Game.prevMap; Game.prevMap = id;
    snapCam(); hud(); save(); evCool = 4;
    spaEnter(from, id);
  }
  function hopPlayer(p) {
    if (p.door && p.door.closed) { toast(p.door.closedMsg || p.door.name); return; }
    enterMap(p.to, p.ax, p.ay);
    Game.player.dir = W.maps[p.to].kind === 'in' ? 2 : 0;
  }

  // ---------------- 플레이어 상호작용 ----------------
  const USE_LABEL = { toilet: '🚽 변기', sauna: '🔥 사우나 스토브', shower: '🚿 샤워 부스', spa: '🚿 스파 샤워', scent: '🌸 디퓨저', sniff: '🌸 향수 선반', iron: '🧺 다리미판', piano: '🎹 피아노', gdshelf: '🔍 구달의 선반', bath: '🛁 욕조', bed: '🛏️ 눕기', massage: '💆 마사지 베드', storage: '🗄️ 수납장', workout: '🥊 운동하기', sit: '🪑 앉기', fridge: '🧊 냉장고', kitchen: '🍳 주방', tv: '📺 TV', vanity: '💄 화장대', wardrobe: '👗 드레스룸', shop: '🛒 계산대', vending: '🥤 자판기', smoke: '🚬 재떨이', laundry: '👕 빨래 건조대', washer: '🫧 세탁기', sink: '🚰 싱크대', bbq: '🍖 바비큐 그릴', dogbed: '🐶 강아지 방석' };
  function interactables() {
    const m = W.maps[Game.mapId], list = [];
    if (gd.map === Game.mapId) list.push({ type: 'gd', a: gd, x: gd.x, y: gd.y, label: S.lock && Game.mapId === 'veranda' ? '💬 갇힌 구달' : '💬 구달', fn: gudalMenu });
    if (dog.map === Game.mapId) list.push({ type: 'dog', a: dog, x: dog.x, y: dog.y, label: `🐶 ${S.dog}`, fn: dogMenu });
    for (const p of PORTALS) if (p.from === Game.mapId && !p.door && !p.exit) {
      if (p.obj) { const o = p.obj; list.push({ type: 'furn', o, x: p.tx + 0.5, y: p.ty + 0.5, ox: o.x + o.fw / 2, oy: o.y + o.fd / 2, label: p.label, fn: () => (p.to === 'veranda' ? verandaDoor(p) : hopPlayer(p)) }); }
      else list.push({ type: 'portal', x: p.tx + 0.5, y: p.ty + 0.5, label: p.label, p, fn: () => hopPlayer(p) });
    }
    for (const o of m.objs) {
      if (o.kind === 'furn' && (o.use || (o.seats && o.seats.length)) && o.use !== 'portal') {
        const a = W.accessTile(m, o); if (!a) continue;
        list.push({ type: 'furn', o, x: a.x + 0.5, y: a.y + 0.5, ox: o.x + o.fw / 2, oy: o.y + o.fd / 2, label: USE_LABEL[o.use] || '🪑 앉기', fn: () => useFurn(o) });
      }
      if (o.kind === 'bld' && o.door) { const pd = PORTALS.find(q => q.door && q.door.bld === o); list.push({ type: 'door', o, x: o.door.x + 0.5, y: o.door.y + 0.5, label: o.door.closed ? `🏠 ${o.b.name}` : `🚪 ${o.b.name}`, fn: () => (pd ? hopPlayer(pd) : toast(o.b.closedMsg || o.b.name)) }); }
    }
    const ex = PORTALS.find(q => q.from === Game.mapId && q.exit);
    if (ex) list.push({ type: 'exit', x: ex.tx + 0.5, y: ex.ty + 0.5, label: ex.label, fn: () => hopPlayer(ex) });
    return list;
  }
  function nearest() {
    const p = Game.player; let best = null, bd = 1.7;
    for (const it of interactables()) {
      const d = it.a ? U.dist(p.x, p.y, it.x, it.y) - 0.3 : it.type === 'furn' ? Math.min(U.dist(p.x, p.y, it.x, it.y), U.dist(p.x, p.y, it.ox, it.oy) - 0.6) : U.dist(p.x, p.y, it.x, it.y);
      if (d < bd) { bd = d; best = it; }
    }
    return best;
  }
  function goInteract(it) {
    const p = Game.player, m = W.maps[Game.mapId];
    if (!it) return;
    const close = it.a ? U.dist(p.x, p.y, it.a.x, it.a.y) < 1.8 : U.dist(p.x, p.y, it.x, it.y) < 0.8;
    if (close) return it.fn();
    if (it.a) { const n = MG.Path.nearestWalkable(m, Math.floor(it.a.x), Math.floor(it.a.y) + 1, 3) || [Math.floor(it.a.x), Math.floor(it.a.y)]; p.goTo(m, n[0], n[1], () => it.fn()); return; }
    const tx = Math.floor(it.x), ty = Math.floor(it.y);
    p.goTo(m, tx, ty, () => it.fn(), { allow: (x, y) => x === tx && y === ty });
  }
  // ---------------- 스파 시중 ----------------
  const SPA_SERVE = [
    { fid: 'towelshelf', then: 'me', line: '수건. 데워 놨어요. …감기 걸리면 귀찮으니까.', toast: '🧖 따끈한 수건을 받았다', st: -2 },
    { fid: 'diffuser', line: '향 바꿨어요. 라벤더. 잠 잘 온대서. …아니 그냥 머스크 질려서.', st: -1 },
    { fid: 'hottub', line: '물 38도. 손 넣어 봤어요. 데면 안 되니까. 들어가요.' },
    { fid: 'candles', line: '초 켰어요. 분위기 잡는 거 아니고 씨, 그냥 어두워서.' },
    { fid: 'sunbed', line: '선베드에 수건 깔았어요. 맨살 닿으면 차가워.' },
    { fid: 'towelshelf', then: 'me', line: '레몬물. 다 마셔요. 땀 뺐으면 마셔야지, 미련하게.', toast: '🍋 레몬물을 받았다', st: -2 },
    { fid: 'towelshelf', then: 'me', line: '과일. 딸기 꼭지 다 땄어요. …손 많이 가게 하고 있어, 진짜.', toast: '🍓 과일 접시를 받았다', af: 1 },
    { then: 'me', line: '…끈 풀렸잖아. 가만 있어요. 칠칠맞게.', toast: '🎀 구달이 가운 끈을 다시 묶어 줬다', af: 1 },
    { then: 'me', line: '머리 뚝뚝 떨어지잖아요. 이리 와 봐. …감기 걸리면 내가 고생이야.', toast: '🧖 구달이 머리를 털어 줬다', af: 1, st: -1 },
    { fid: 'towelrack', line: '젖은 수건을 왜 바닥에 던져. …내가 치우면 되지, 뭐.' },
  ];
  const SAUNA_SERVE = ['물 더 끼얹어? …젠장, 나 쪄 죽겠네.', '모래시계 다 떨어지면 나와요. 쓰러지면 업고 나가는 거 나야.', '얼음물. 천천히 마셔요. 체하면 등 두드려 줄 사람 나밖에 없어.', '…메이드복 입고 사우나 서 있는 기분 알아요? 몰라도 돼요.'];
  let spaNoUntil = -1;
  function spaEnter(from, id) {
    if (AI.task && AI.task.spa && !SPA_MAPS[id]) {
      const t = AI.task; spaStop();
      if (t.served > 2) { toast('🧖 구달이 수건이랑 컵을 정리하러 갔다'); addRel(1, 0); }
      return;
    }
    if (id !== 'spa' || SPA_MAPS[from] || (AI.task && AI.task.spa)) return;
    toast('🧖 샤워가운으로 갈아입었다');
    if (S.lock || AI.task || (curActivity() === '취침' && gd.pose === 'lie') || (S.day * 1440 + S.min) < spaNoUntil) return;
    Game.trigger(async () => {
      await new Promise(r => setTimeout(r, 500));
      if (Game.mapId !== 'spa' || Game.modal) return;
      const here = gd.map === 'spa';
      await say([here ? 'G:bored:…스파 쓰게요? 가운은 또 왜 잘 어울리고 난리야.' : 'N::인터폰 너머로 구달의 목소리가 들린다.', 'G:normal:혼자 들어가서 미끄러지면 어쩌려고. …도와줘요? 수건, 마실 거, 마사지까지. 월급에 포함이니까 고마워할 필요 없고.']);
      const k = await choose(['🧖 응, 도와줘', '🙅 혼자 쉴래'], '구달이 스파 시중을 들어 줄까?');
      if (k === 1) { spaNoUntil = S.day * 1440 + S.min + 180; await say(['G:bored:그래요, 그럼. 오래 있지 말고. 어지러우면 바로 불러요. …딴 데서 TV 보고 있을 거니까.']); return; }
      await say(['G:bored:…귀찮게 진짜. 수건 데워서 갈 테니까 먼저 들어가 있어요.']);
      addRel(1, 1);
      AI.task = { spa: true, label: '스파 시중', phase: 'spa', until: S.min + 150, served: 0, i: Math.floor(Math.random() * SPA_SERVE.length), wait: 0 };
      gd.stop(); gd.leaveSeat(); gd.tempPose = null;
      AI.moving = true;
      crossTo(gd, Game.mapId, () => goNear(gd, Game.player, () => { AI.moving = false; bubble(gd, '왔어요. 뭐부터 해 줄까. …빨리 말해요.', 2.5); AI.task && (AI.task.wait = 4); }));
    });
  }
  function spaStop() { if (AI.task && AI.task.spa) { gd.tempPose = null; if (!gd.seat) gd.pose = 'idle'; endTask(); } }
  function spaTick(t) {
    if (!SPA_MAPS[Game.mapId] || S.min >= t.until) { if (S.min >= t.until && SPA_MAPS[Game.mapId]) bubble(gd, '…시간 다 됐어. 나와요. 쓰러지면 죽여 버린다.', 3); return spaStop(); }
    if (t.busy) return;
    if (gd.map !== Game.mapId) { AI.moving = true; crossTo(gd, Game.mapId, () => goNear(gd, Game.player, () => { AI.moving = false; })); return; }
    t.wait -= 0.6; if (t.wait > 0) return;
    t.wait = 7 + Math.random() * 4;
    const done = (line, it) => {
      AI.moving = false; t.served++;
      if (it && it.toast) toast(it.toast);
      if (it) addRel(it.af || 0, it.st || 0);
      bubble(gd, line, 3.2);
    };
    if (Game.mapId === 'sauna') { AI.moving = true; goNear(gd, Game.player, () => done(U.pick(SAUNA_SERVE), { st: -1 })); return; }
    const it = SPA_SERVE[t.i++ % SPA_SERVE.length], m = W.maps[gd.map];
    const toMe = () => { if (it.then === 'me') goNear(gd, Game.player, () => done(it.line, it)); else { gd.doPose('pat', 1.6); done(it.line, it); } };
    AI.moving = true;
    const objs = it.fid ? m.objs.filter(q => q.kind === 'furn' && q.fid === it.fid) : [];
    const o = objs.length ? U.pick(objs) : null, a = o && W.accessTile(m, o);
    if (a && gd.goTo(m, a.x, a.y, () => { gd.dir = A.vecDir(o.x + o.fw / 2 - gd.x, o.y + o.fd / 2 - gd.y, gd.dir); if (it.then === 'me') { gd.doPose('pat', 0.8); setTimeout(toMe, 800); } else toMe(); })) return;
    if (it.then === 'me' || !it.fid) return toMe();
    AI.moving = false;
  }
  async function massageBed(o, asked) {
    const p = Game.player, seat = o.seats.find(s => !s.by);
    if (!seat) { toast('빈 베드가 없다'); return; }
    const helping = AI.task && AI.task.spa && gd.map === Game.mapId;
    if (!helping) { p.sitOn(seat); p.pose = 'lie'; toast('💆 마사지 베드에 엎드렸다. …혼자선 별거 없다.'); return; }
    if (!asked) { const k = await choose(['💆 구달한테 마사지 받기', '😌 그냥 엎드려 있기'], '마사지 베드'); if (k === 1) { p.sitOn(seat); p.pose = 'lie'; return; } }
    const t = AI.task; t.busy = true;
    p.sitOn(seat); p.pose = 'lie'; p.dir = 0;
    const m = W.maps[Game.mapId];
    const side = MG.Path.nearestWalkable(m, Math.floor(o.x) - 1, Math.floor(o.y + o.fd / 2), 2) || MG.Path.nearestWalkable(m, Math.floor(o.x + o.fw), Math.floor(o.y + o.fd / 2), 2);
    await new Promise(res => { gd.leaveSeat(); if (!side || !gd.goTo(m, side[0], side[1], res)) res(); });
    gd.dir = A.vecDir(seat.x - gd.x, seat.y - gd.y, gd.dir); gd.pose = 'pat';
    await say(['N::구달이 손에 오일을 덜어 비빈다. 라벤더 향이 훅 올라온다.', 'G:bored:…어디가 제일 뭉쳤어. 말해요. 다 풀어 줄 테니까.']);
    const k = await choose(['🙆 어깨', '🫸 등', '🦵 종아리'], '어디를 풀어 달라고 할까?');
    const part = ['어깨', '등', '종아리'][k];
    const s = await choose(['🪶 살살', '💪 세게'], '세기는?');
    const L = [
      ['G:bored:어깨가 돌이네, 돌. 망할 핸드폰 좀 그만 봐요.', 'N::엄지가 날갯죽지 밑을 꾹 누른다. 뭉친 데가 와르르 풀린다.'],
      ['G:normal:허리 굳은 거 봐. 소파에 처박혀서 TV만 보니까 그렇지.', 'N::손바닥이 척추를 따라 천천히 내려간다. 따뜻하다.'],
      ['G:smirk:…걸어 다니지도 않으면서 다리는 왜 붓는 건데. 어이없네.', 'N::종아리를 아래서 위로 쓸어 올린다. 손이 의외로 야무지다.'],
    ][k];
    const S2 = s === 0
      ? ['G:bored:살살? …하, 알았어요. 애기 다루듯이 해 줄게.', 'N::손길이 조심스럽다. 졸음이 쏟아진다.', 'G:blush:…자도 돼요. 침만 흘리지 마. 커버 빠는 거 나야.']
      : ['G:smirk:세게? 후회하지 마요. 옛날에 이 손으로 사람 여럿 울렸어.', 'N::으드득. 뭔가 제자리로 돌아가는 소리가 났다.', 'N::아프다. 근데 시원하다. 이상하게 시원하다.', 'G:smile:…거봐. 풀렸잖아. 아프면 진작 말을 하든가, 바보같이.'];
    gd.face = 'normal';
    await say(L.concat(S2, ['N::(' + part + ' 마사지 30분)', U.pick(['G:normal:끝. 오일 닦아 줄 테니까 가만있어요. 감기 들라.', 'G:blush:…이런 거 메이드 업무에 없어요. 이번만이야. 진짜로.', 'G:smirk:팁은 현금으로 받아요. 농담이고. …뭉치면 또 말해요. 혼자 끙끙대지 말고.'])]));
    S.min += 30; addRel(s === 0 ? 3 : 2, s === 0 ? -6 : -4);
    toast('💆 ' + part + '가 가벼워졌다 · 💗+' + (s === 0 ? 3 : 2));
    gd.pose = 'idle'; t.busy = false; t.wait = 6; t.served++;
  }

  async function useFurn(o) {
    const p = Game.player;
    if (o.use === 'massage') return massageBed(o);
    if (o.use === 'bed') {
      if (o.fid === 'futon' || o.fid === 'gdbed') { await say(gd.seat && gd.seat.obj === o ? ['G:angry:…거기 내 자리예요. 이 넓은 집에서 내 유일한 사유지.'] : ['N::구달의 침대. 이불이 칼각으로 접혀 있다. 베개에서 희미하게 담배 냄새가 난다.', 'N::머리맡에 빚 상환 계획표가 테이프로 붙어 있다. 「D-1,038」', 'N::침대 밑에서 강아지 간식이 우르르 나온다.']); return; }
      if (o.fid === 'sunbed') { const seat = o.seats.find(s => !s.by); if (seat) p.sitOn(seat); return; }
      const night = S.min >= 21 * 60 || S.min < 5 * 60;
      const k = await choose([night ? '🌙 자고 내일 일어나기' : '😴 한 시간 낮잠', '그만두기'], '침대');
      if (k === 0) return sleep(night);
      return;
    }
    if (o.seats && o.seats.length && (o.use === 'sit' || o.use === 'tv' || !o.use)) {
      const seat = o.seats.filter(s => !s.by).sort((a, b) => U.dist(p.x, p.y, a.x, a.y) - U.dist(p.x, p.y, b.x, b.y))[0];
      if (!seat) { toast('빈자리가 없다'); return; }
      p.sitOn(seat);
      if (gd.seat && gd.seat.obj === o) bubble(gd, U.pick(['…왜 굳이 옆에 앉아요.', '자리 넓은데. 소파 세 개 있는데.', '…TV 가리지 마요.']), 2.5);
      return;
    }
    switch (o.use) {
      case 'fridge': await say([U.pick(['N::냉장고 안에 반찬통이 각 잡혀 줄 서 있다. 뚜껑마다 마스킹테이프로 날짜가 적혀 있다.', 'N::맥주 칸에 포스트잇: 「구달 거. 손대면 설거지 1주일」', 'N::딸기우유가 열두 개 있다. 포스트잇: 「핑크라서 산 거 아님. 싸서 산 거임」'])]); break;
      case 'kitchen': await say(['N::프라이팬이 반짝반짝하다. 기름때 하나 없다.', gd.map === Game.mapId ? 'G:bored:주방 건들지 마요. 내 구역이에요.' : 'N::주방은 구달의 구역이다.']); break;
      case 'tv': toast('📺 드라마에서 조폭 보스가 정장을 입고 나온다.'); break;
      case 'vanity': toast('💄 거울 속의 고양이상. 오늘도 덤덤하게 예쁘다.'); break;
      case 'wardrobe': return wardrobe();
      case 'laundry': await say(['N::빨래가 칼같이 널려 있다. 호피 양말이 무늬 방향까지 맞춰져 있다.']); break;
      case 'washer': await say(['N::세탁기 위에 「레이스 넣지 마시오 — 구달」 이라고 써 붙어 있다.']); break;
      case 'sink': toast('🚰 물때 하나 없는 싱크대.'); break;
      case 'smoke': await say(['N::재떨이. 꽁초가 전부 같은 브랜드다.']); break;
      case 'piano': await say([U.pick(['N::피아노 뚜껑을 열었다. 아무도 칠 줄 모른다.', 'N::건반을 하나 눌렀다. 1층 어딘가에서 구달의 목소리. 「…그거 조율 비싸요.」', 'N::피아노 위에 구달이 올려 둔 강아지 간식 통이 있다.'])]); break;
      case 'gdshelf': await say(['N::구달의 작은 선반. 다 쓴 라이터 세 개, 강아지 털 돌돌이, 접힌 빚 상환표, 그리고 핑크 머리끈 하나.', 'N::…핑크 머리끈은 왜 여기 있지.']); break;
      case 'dogbed': await say([`N::${S.dog}의 핑크 방석. 털이 소복하다. 구달이 매일 아침 돌돌이로 민다.`]); break;
      case 'vending': toast('🥤 자판기 — 현금이 없다. 카드만 있다.'); break;
      case 'toilet': toast('🚽 변기 시트가 따뜻하다. 핑크 시트 커버까지 씌워져 있다.'); break;
      case 'shower': case 'spa': await say([U.pick(['N::레인 샤워기에서 따뜻한 물이 쏟아진다. 거품 입욕제 향이 퍼진다.', 'N::샤워 부스 유리에 김이 서린다. 누가 하트를 그려 놨다. …구달인가?'])]); break;
      case 'scent': case 'sniff': toast('🌸 은은한 머스크 향. 구달 담배 냄새를 덮으려고 산 것 같다.'); break;
      case 'sauna': {
        const near = gd.map === Game.mapId;
        await say(['N::달궈진 돌에 물을 끼얹었다. 치이익— 뜨거운 김이 확 올라온다.'].concat(near ? [U.pick(['G:bored:…이 옷 입고 사우나 들어오는 메이드는 나밖에 없을 거예요.', 'G:smirk:땀 빼니까 좋네요. 옛날엔 사우나가 회의실이었는데.', 'G:angry:덥다고요, 프릴이 몸에 붙어요.'])] : []));
        S.min += 20; addRel(near ? 1 : 0, -6); break;
      }
      case 'iron': await say(['N::다리미판 위에 메이드복 프릴이 반듯하게 펴져 있다. 프릴 한 장 한 장 각이 서 있다.', 'N::"대충은 체질에 안 맞아서." 라고 써 붙어 있다.']); break;
      case 'bath': toast('🛁 거품 입욕제가 핑크색이다. 구달이 매일 닦는다.'); break;
      case 'storage': toast(U.pick(['🗄️ 수납장 칸마다 라벨이 붙어 있다. 「건전지」「양초」「구달 거 손대지 마」', '🗄️ 수건이 호텔처럼 돌돌 말려 있다.'])); break;
      case 'workout': {
        const near = gd.map === Game.mapId;
        await say([o.fid === 'punchbag' ? 'N::샌드백을 몇 대 쳤다. 손목이 시큰하다.' : 'N::덤벨을 들었다 놨다. …생각보다 무겁다.'].concat(near ? [U.pick(['G:smirk:주먹을 그따위로 쥐면 손가락 나가요. 엄지 밖으로. …이리 줘 봐, 잡아 줄게.', 'G:bored:…그거 내 거거든요. 다치면 어쩌려고. 무게 줄여서 해요.'])] : []));
        S.min += 20; addRel(near ? 1 : 0, -4); break;
      }
      case 'bbq': return bbq();
      case 'shop': return shop();
      default: toast('🔍 ' + (o.f.name || '물건'));
    }
  }
  async function wardrobe() {
    const k = await choose(['👗 내 옷 갈아입기', '🎀 구달 옷 골라 주기', '닫기'], '드레스룸 · 블랙, 핑크, 호피가 빽빽하다');
    if (k === 0) {
      const list = GD.MY_OUTFITS.map(o => ({ label: o.name, sub: o.id === S.myOutfit ? '입는 중' : '' })); list.push({ label: '그만두기', dim: true });
      const j = await choose(list, '무엇을 입을까?'); if (j >= GD.MY_OUTFITS.length) return;
      const o = GD.MY_OUTFITS[j];
      $('fade').classList.add('on'); await new Promise(r => setTimeout(r, 250)); S.myOutfit = o.id; Game.player.app = myApp(); $('fade').classList.remove('on');
      toast(`👗 ${o.name} 로 갈아입었다`);
      if (o.gd && gd.map === Game.mapId && U.dist(gd.x, gd.y, Game.player.x, Game.player.y) < 8 && !S.lock) await say([o.gd].concat(o.after ? [o.after] : []));
      save(); return;
    }
    if (k === 1) {
      if (S.lock) { toast('구달은 베란다에 갇혀 있다.'); return; }
      const list = GD.GD_OUTFITS.map(o => ({ label: o.name, sub: o.id === S.gdOutfit ? '입는 중' : '' })); list.push({ label: '그만두기', dim: true });
      const j = await choose(list, '구달한테 뭘 입힐까?'); if (j >= GD.GD_OUTFITS.length) return;
      const o = GD.GD_OUTFITS[j];
      if (o.id === S.gdOutfit) { toast('이미 입고 있다'); return; }
      endTask(); gd.stop();
      if (gd.map === Game.mapId) { await new Promise(r => { goNearPlayer(r); setTimeout(r, 6000); }); }
      $('fade').classList.add('on'); await new Promise(r => setTimeout(r, 300)); S.gdOutfit = o.id; gd.app = gdApp(); $('fade').classList.remove('on');
      await say(o.lines);
      addRel(1, o.id === 'maid' ? -3 : o.id === 'jersey' ? -6 : 5);
      save();
    }
  }
  async function bbq() {
    if (!(S.min >= 18 * 60 || S.min < 60)) { await say(['N::바비큐 그릴. 숯이 준비돼 있다.', 'N::…해 지고 달 뜨면 하자.']); return; }
    if (S.lock) { toast('구달은 베란다에 갇혀 있다.'); return; }
    if (curActivity() === '취침' && gd.pose === 'lie') { toast('💤 구달은 자고 있다.'); return; }
    const k = await choose(['🍖 구달 불러서 바비큐 하기', '그만두기'], '달이 떴다');
    if (k) return;
    endTask(); Game.modal++;
    toast('📣 "구달, 고기 굽자."');
    await new Promise(r => { AI.moving = true; goSpot('yard.grill', 'work', r); setTimeout(r, 9000); });
    Game.modal--;
    const sp = spot('yard.grill'); if (gd.map !== 'yard') { gd.map = 'yard'; gd.x = sp.s.x; gd.y = sp.s.y; } gd.pose = 'work'; AI.moving = false;
    startTask({ label: '바비큐', spot: null, min: 60, pose: 'work', finish() { endTask(); } });
    Game.moonBoost = 1;
    await playEpisode(EP('bbq'), !!S.eps.bbq);
    Game.moonBoost = 0;
    endTask(); gd.pose = 'idle';
  }
  async function shop() {
    const items = [{ id: 'milk', label: '🍓 딸기우유', sub: '구달과 나눠 먹을 수 있다' }, { id: 'cig', label: '🚬 담배 한 갑', sub: '구달 선물용 (제일 싼 거)' }, { label: '그만두기', dim: true }];
    const k = await choose(items, '알바생: 「어서 오세요~ 아, 곰 메이드 아저씨네 사장님…」');
    if (k >= 2) return;
    const it = items[k];
    S.inv[it.id] = (S.inv[it.id] || 0) + 1;
    if (it.id === 'cig') await say(['N::알바생: 「이거… 그 메이드 아저씨 거죠? 맨날 이거 사 가시던데.」']);
    toast(`🛍️ ${it.label} 구입 (가진 개수 ${S.inv[it.id]})`);
  }
  async function sleep(night) {
    Game.modal++;
    $('fade').classList.add('on', 'long');
    await new Promise(r => setTimeout(r, 900));
    if (night) { if (S.min >= 5 * 60) S.day++; S.min = 10 * 60 + 30; addRel(0, -10); }
    else S.min += 60;
    gd.stop(); AI.task = null; AI.moving = false; if (S.lock) escape();
    placeGdAtSchedule();
    Game.player.leaveSeat();
    $('fade').classList.remove('on', 'long');
    Game.modal--; save(); hud();
    if (night) {
      toast(`🌅 ${S.day}일차 · ${WX[weather()][0]} ${WX[weather()][1]}`);
      Game.trigger(async () => { goNearPlayer(); await say([U.pick(GD.MORNING)]); });
    }
  }
  function placeGdAtSchedule() {
    const sc = schedNow(), sp = spot(sc.spot);
    if (sp) { gd.leaveSeat(); gd.map = sp.map; gd.x = sp.s.x; gd.y = sp.s.y; if (sp.s.seat) gd.sitOn(sp.s.seat); else gd.pose = sc.pose || 'idle'; }
  }

  // ---------------- 입력 ----------------
  let marker = null;
  function tapAt(sx, sy) {
    if (ED.on) return edTap(sx, sy, false);
    if (Game.modal) return;
    const m = W.maps[Game.mapId], p = Game.player, list = interactables();
    const pk = W.pick(sx, sy);
    if (pk) {
      if (pk.a && pk.a !== p) { const it = list.find(i => i.a === pk.a); if (it) return goInteract(it); }
      if (pk.o) {
        const it = list.find(i => i.o === pk.o);
        if (it) return goInteract(it);
        if (pk.o.kind === 'bld') { toast(pk.o.b.closedMsg || `🏠 ${pk.o.b.name}`); return; }
      }
    }
    for (const a of [gd, dog]) if (a.map === Game.mapId && a.screen) { const s = a.screen; if (sx > s.x - 11 && sx < s.x + 11 && sy > s.top + 2 && sy < s.foot + 2) return goInteract(list.find(i => i.a === a)); }
    const [wx, wy] = W.toWorld(sx, sy), tx = Math.floor(wx), ty = Math.floor(wy);
    const pt = list.find(i => (i.type === 'exit' || i.type === 'portal') && Math.floor(i.x) === tx && Math.floor(i.y) === ty);
    if (pt) return goInteract(pt);
    p.leaveSeat();
    if (!p.goTo(m, tx, ty)) return;
    marker = { x: tx + 0.5, y: ty + 0.5, t: 0.6 };
  }
  const keys = {};
  const joy = { x: 0, y: 0, on: false };
  function moveInput(dt) {
    const p = Game.player, m = W.maps[Game.mapId];
    let ix = 0, iy = 0, run = keys.ShiftLeft || keys.ShiftRight;
    // 화면 방향 → 타일 방향 (화면 위 = -x -y, 화면 오른쪽 = +x -y)
    let ux = 0, uy = 0;
    if (keys.ArrowUp || keys.KeyW) uy -= 1; if (keys.ArrowDown || keys.KeyS) uy += 1;
    if (keys.ArrowLeft || keys.KeyA) ux -= 1; if (keys.ArrowRight || keys.KeyD) ux += 1;
    if (joy.on) { ux = joy.x; uy = joy.y; run = Math.hypot(joy.x, joy.y) > 0.92; }
    ix = ux + uy; iy = uy - ux;
    p.kbMoving = false;
    if ((Math.abs(ix) < 0.05 && Math.abs(iy) < 0.05) || Game.modal) return;
    if (p.seat) p.leaveSeat();
    p.stop();
    const l = Math.hypot(ix, iy), sp = (run ? 5.2 : 3.4) * dt * Math.min(1, Math.hypot(ux, uy));
    const dx = ix / l * sp, dy = iy / l * sp;
    const portalAt = (x, y) => PORTALS.find(q => q.from === Game.mapId && (q.exit || q.tile) && Math.floor(x) === q.tx && Math.floor(y) === q.ty);
    const ok = (x, y) => W.walkable(m, Math.floor(x), Math.floor(y)) || !!portalAt(x, y);
    if (ok(p.x + dx, p.y)) p.x += dx; if (ok(p.x, p.y + dy)) p.y += dy;
    p.dir = A.vecDir(dx, dy, p.dir); p.kbMoving = true;
    if (performance.now() < (Game.doorCool || 0)) return;
    const pt = portalAt(p.x, p.y);
    if (pt) { hopPlayer(pt); return; }
    if (m.kind === 'out') for (const d of m.doors) {
      if (Math.abs(p.x - (d.x + 0.5)) < 0.8 && Math.abs(p.y - (d.y + 0.5)) < 0.8) {
        const o = d.bld, tx = Math.floor(p.x + dx * 8), ty = Math.floor(p.y + dy * 8);
        if (tx >= o.x && tx < o.x + o.fw && ty >= o.y && ty < o.y + o.fd) { const pd = PORTALS.find(q => q.door === d); if (pd) hopPlayer(pd); else { toast(d.closedMsg || d.name); Game.doorCool = performance.now() + 1500; } return; }
      }
    }
  }
  function actionBtn() {
    if (Game.modal) return;
    if (Game.player.seat) { Game.player.leaveSeat(); return; }
    const it = nearest(); if (it) it.fn();
  }

  // ---------------- 말풍선 · 토스트 ----------------
  const bubbles = [];
  function bubble(a, text, sec = 2.5) {
    for (const b of bubbles) if (b.a === a) b.t = 0;
    const el = document.createElement('div'); el.className = 'bubble'; el.textContent = fill(text);
    $('bubbles').appendChild(el); bubbles.push({ a, el, t: sec });
  }
  function updBubbles(dt) {
    const sc = W.view.cssScale;
    for (let i = bubbles.length - 1; i >= 0; i--) {
      const b = bubbles[i]; b.t -= dt;
      if (b.t <= 0 || b.a.map !== Game.mapId || !b.a.screen) { b.el.remove(); bubbles.splice(i, 1); continue; }
      b.el.style.left = b.a.screen.x * sc + 'px'; b.el.style.top = (b.a.screen.y - 4) * sc + 'px';
    }
  }
  function toast(t) { const el = document.createElement('div'); el.className = 'toast'; el.textContent = t; $('toasts').appendChild(el); setTimeout(() => el.remove(), 2800); }
  function floatText(t, c) { const el = document.createElement('div'); el.className = 'float'; el.textContent = t; el.style.color = c; $('toasts').appendChild(el); setTimeout(() => el.remove(), 1600); }
  Game.toast = toast; Game.ED = () => ED; Game.enterMap = enterMap; Game.useFurn = useFurn; Game.AI = AI; Game.gudalMenu = gudalMenu;

  // ---------------- HUD ----------------
  function hud() {
    if (!S) return;
    $('hTime').textContent = hhmm(S.min);
    $('hDate').textContent = `${S.day}일차 (${WD[(S.startWd + S.day - 1) % 7]})`;
    const w = WX[weather()]; $('hWx').textContent = `${w[0]} ${w[1]}`;
    const here = gd && gd.map === Game.mapId;
    $('hLoc').textContent = '📍 ' + MG.MAPS[Game.mapId].name.replace('우리 집 · ', '우리 집 ');
    $('gdChip').innerHTML = `<span class="gl"><b>구달</b>${curActivity()}${here ? '' : ' <em>· 다른 곳</em>'}</span><span class="mini"><i class="af" style="width:${S.gd.af}%"></i></span><span class="mini"><i class="st" style="width:${S.gd.st}%"></i></span>`;
  }

  // ---------------- 카메라 ----------------
  const camF = { x: 0, y: 0 };
  function camTarget() {
    const p = Game.player, m = W.maps[Game.mapId];
    if (ED.on && ED.cam) { // 편집 중엔 화면을 끌어서 자유롭게 본다
      const x0 = -m.h * 16, x1 = m.w * 16, y0 = m.kind === 'in' ? -m.def.wallH : -40, y1 = (m.w + m.h) * 8;
      ED.cam[0] = Math.max(x0, Math.min(x1, ED.cam[0])); ED.cam[1] = Math.max(y0, Math.min(y1, ED.cam[1]));
      return ED.cam.slice();
    }
    let [cx, cy] = MG.G.proj(p.x, p.y); cy -= 14;
    const vw = W.view.w, vh = W.view.h, pad = 24;
    const x0 = -m.h * 16 - pad, x1 = m.w * 16 + pad, y0 = m.kind === 'in' ? -m.def.wallH - 20 : -60, y1 = (m.w + m.h) * 8 + pad;
    const cl = (v, a, b) => a > b ? (a + b) / 2 : Math.max(a, Math.min(b, v));
    return [cl(cx, x0 + vw / 2, x1 - vw / 2), cl(cy, y0 + vh / 2, y1 - vh / 2)];
  }
  function applyCam() {
    const v = W.view, sc = v.cssScale || 1;
    v.camX = Math.round(camF.x); v.camY = Math.round(camF.y);
    const tr = `translate(${((v.camX - camF.x) - 1) * sc}px, ${((v.camY - camF.y) - 1) * sc}px)`;
    v.cv.style.transform = tr; $('bubbles').style.transform = tr;
  }
  function snapCam() { const [x, y] = camTarget(); camF.x = x; camF.y = y; applyCam(); }
  function zoom(step) { if (W.zoomBy(step)) snapCam(); }

  // ---------------- 혼잣말 · 자동 에피소드 ----------------
  let evCool = 5;
  function ambient(dt) {
    const p = Game.player, here = gd.map === Game.mapId, d = here ? U.dist(p.x, p.y, gd.x, gd.y) : 99;
    AI.mutterT -= dt;
    if (here && d < 9 && AI.mutterT <= 0 && !Game.modal && !gd.path.length) {
      AI.mutterT = 18 + Math.random() * 22;
      bubble(gd, U.pick(dog.carrier === gd && Math.random() < 0.6 ? GD.DOG.gdHolding : (GD.MUTTER[curActivity()] || ['…', '하아.', '씨… 프릴.'])), 3);
    }
    if (S.gd.st >= 80 && here && Math.random() < dt / 40 && !Game.modal) bubble(gd, U.pick(['…씨발.', '하… 참는다, 참아.', '빚만 아니었어도.']), 2.5);
    evCool -= dt;
    if (evCool > 0 || Game.modal || !here || d > 6 || gd.path.length || S.lock || AI.task) return;
    evCool = 3;
    checkAutoEpisodes();
  }
  // 연기 · 달 · 표시
  const smoke = [];
  function overlay(g) {
    const m = W.maps[Game.mapId];
    if (gd.map === Game.mapId && gd.screen && (gd.tempPose || gd.pose) === 'smoke' && !gd.moving && Math.random() < 0.25) smoke.push({ x: gd.screen.x + ([true, false, false, true][gd.dir] ? -7 : 7), y: gd.screen.y + 14, t: 0 });
    for (let i = smoke.length - 1; i >= 0; i--) {
      const s = smoke[i]; s.t += 1 / 60; s.y -= 0.35; s.x += Math.sin(s.t * 4) * 0.3;
      if (s.t > 1.6) { smoke.splice(i, 1); continue; }
      g.fillStyle = `rgba(220,220,225,${0.55 * (1 - s.t / 1.6)})`; g.fillRect(Math.round(s.x), Math.round(s.y), s.t > 0.8 ? 2 : 1, s.t > 0.8 ? 2 : 1);
    }
    if (marker && marker.t > 0) { const [x, y] = W.toScreen(marker.x, marker.y); g.fillStyle = `rgba(255,209,102,${marker.t})`; g.fillRect(x - 3, y - 1, 6, 2); g.fillRect(x - 1, y - 3, 2, 6); }
  }
  function sky(g) { // 밤 야외: 달과 별 (화면 고정)
    const m = W.maps[Game.mapId];
    if (m.kind !== 'out' || !isNight() || weather() === 'rain' || weather() === 'snow') return;
    const Wd = W.view.w, mx = Math.round(Wd * 0.62), my = 26, r = Game.moonBoost ? 15 : 11;
    g.fillStyle = 'rgba(255,244,210,0.10)'; g.beginPath(); g.arc(mx, my, r * 2.2, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(255,244,210,0.16)'; g.beginPath(); g.arc(mx, my, r * 1.5, 0, Math.PI * 2); g.fill();
    for (let y = -r; y <= r; y++) { const w = Math.round(Math.sqrt(r * r - y * y)); g.fillStyle = '#fff4d6'; g.fillRect(mx - w, my + y, w * 2, 1); }
    g.fillStyle = '#efe2bd'; g.fillRect(mx - 4, my - 3, 3, 3); g.fillRect(mx + 3, my + 2, 4, 3); g.fillRect(mx - 2, my + 5, 2, 2);
    const t = performance.now() / 1000;
    for (let i = 0; i < 24; i++) { const sx = (i * 97) % Wd, sy = (i * 53) % 90 + 4; g.fillStyle = `rgba(255,255,255,${0.35 + 0.35 * Math.sin(t * 2 + i)})`; g.fillRect(sx, sy, 1, 1); }
  }

  // ---------------- 맵 배치 (가구·나무·장식·바닥) ----------------
  // 레이아웃 = { objs: [[가구id, x, y, 회전, 스폿, 맵밖?], …], tiles: {"x,y": 바닥} }
  // 적용 순서: 맵 기본 → MG.LAYOUT_BASE(기본으로 굳힌 배치) → 집꾸미기로 저장한 배치(이 기기)
  const LAYOUT_KEY = 'gudal.layout.v1';
  const BASE = {};
  let userLayouts = {};
  // 구조를 바꾼 맵은 그 전에 저장한 배치를 버린다 (2층: 거실·침실·드레스룸 분리)
  const MAP_REV = { '2f': 2, bed2: 2, dress: 2 };
  const layoutOk = (id, L) => L && (L.rv || 0) >= (MAP_REV[id] || 0);
  function serialize(m) {
    const objs = m.objs.filter(o => o.kind === 'furn').map(o => [o.fid, o.x, o.y, o.r || 0, o.spot || null, o.outside ? 1 : 0]);
    const tiles = {}, bt = BASE[m.id] && BASE[m.id].tiles;
    if (bt) for (let i = 0; i < m.tiles.length; i++) if (m.tiles[i] !== bt[i]) tiles[(i % m.w) + ',' + Math.floor(i / m.w)] = m.tiles[i];
    return { objs, tiles, rv: MAP_REV[m.id] || 0 };
  }
  function applyLayout(id, L, keepTiles) {
    const m = W.maps[id]; if (!m || !L) return;
    for (const a of Game.actors || []) if (a.map === id && a.seat) a.leaveSeat();
    m.objs = m.objs.filter(o => o.kind !== 'furn');
    for (const k in m.spots) if (m.spots[k].obj) delete m.spots[k];
    // 예전에 저장한 배치를 지금 기본 맵에 맞춘다:
    //  · 이제 안 쓰는 구달 자리(예: 거실 세탁 코너)는 잠금을 풀어 지울 수 있게
    //  · 새로 생긴 꼭 필요한 가구(예: 세탁실 문)는 기본 위치에 넣어 준다
    let objs = L.objs || [];
    const baseL = BASE[id] && BASE[id].layout;
    if (baseL && baseL !== L) {
      const baseSpots = new Set(baseL.objs.filter(q => q[4]).map(q => q[4]));
      objs = objs.map(q => (q[4] && !baseSpots.has(q[4]) ? [q[0], q[1], q[2], q[3], null, q[5]] : q));
      const have = new Set(objs.map(q => q[4]).filter(Boolean));
      for (const q of baseL.objs) if (q[4] && !have.has(q[4])) objs.push(q);
    }
    objs.forEach(([fid, x, y, r, spot, out], i) => {
      if (!MG.FURN[fid]) return;
      const o = W.addFurn(m, fid, x, y, r || 0, spot || undefined, 'L' + i);
      if (o && (out || x < 0 || y < 0 || x >= m.w || y >= m.h)) o.outside = true;
    });
    if (!keepTiles) { if (BASE[id]) m.tiles = BASE[id].tiles.slice(); for (const k in L.tiles || {}) { const [x, y] = k.split(',').map(Number); if (x >= 0 && y >= 0 && x < m.w && y < m.h) m.tiles[y * m.w + x] = L.tiles[k]; } }
    m.lights = (m.staticLights || []).slice();
    W.rebuildWalk(m); m.ground = {};
    for (const o of m.objs) if (o.spr) o.spr = null;
  }
  function afterLayoutChange() { buildPortals(); spotIdx = null; }
  function loadLocalLayouts() { try { return JSON.parse(localStorage.getItem(LAYOUT_KEY) || '{}') || {}; } catch (e) { return {}; } }
  function saveLocalLayouts() { try { localStorage.setItem(LAYOUT_KEY, JSON.stringify(userLayouts)); } catch (e) { /* 저장 불가 */ } }
  function initLayouts() {
    for (const id in MG.MAPS) { if (MG.LAYOUT_BASE && MG.LAYOUT_BASE[id]) applyLayout(id, MG.LAYOUT_BASE[id]); }
    for (const id in MG.MAPS) BASE[id] = { tiles: W.maps[id].tiles.slice(), layout: null };
    for (const id in MG.MAPS) BASE[id].layout = serialize(W.maps[id]);
    userLayouts = loadLocalLayouts();
    for (const id in userLayouts) { if (layoutOk(id, userLayouts[id])) applyLayout(id, userLayouts[id]); else delete userLayouts[id]; }
    afterLayoutChange();
  }

  // ---------------- 맵 편집 모드 ----------------
  const ED = { on: false, tool: 'select', sel: null, add: null, undo: [], dirty: {}, cam: null, drag: null, pan: null, saveT: 0 };
  const CAT_ORDER = ['정원·바깥', '거실·가구', '침실·옷', '주방·욕실', '기타'];
  function catOf(id, f) {
    if (/tree|pine|maple|hedge|tulip|lavender|rosearch|birdbath|rose|topiary|bush|flower|planter|fence|stonewall|gatepost|bollard|lamp2|streetlamp|mailbox|bbq|patio|sunbed|parasol|car$|glassrail|sculpture|fountain|swing|doghouse|benchout|rock|lantern|cafe2|ashtray|vending/.test(id)) return '정원·바깥';
    if (/bed|wardrobe|clothes|bagshelf|jewelry|vanity|mirror|maidrack|dresser|neonheart|bunny/.test(id)) return '침실·옷';
    if (/kitchen|fridge|sink|island|stool|cabinet|bath|washer|laundry|winefridge|barcart|stove|iron|toilet|vanity|towel|hottub|sauna|massagebed|shower|spastall|bucket|diffuser|scent/.test(id)) return '주방·욕실';
    if (f.cat === 'home' || /sofa|chair|table|tv|rug|leopard|lamp|plant|shelf|piano|aquarium|art|beanbag|massage|dog/.test(id)) return '거실·가구';
    return '기타';
  }
  const EDITABLE_SKIP = /^(stairs|stairsdown|stairs_b1|glassdoor|roomdoor|roomdoorL|saunadoor|storeshelf|shopcounter|vending)$/; // 문·계단·편의점 가구는 집꾸미기 목록에서 뺌
  function edToast(t) { $('edHint').textContent = t; }
  function edSnapshot() { const m = W.maps[Game.mapId]; ED.undo.push({ id: m.id, L: serialize(m) }); if (ED.undo.length > 40) ED.undo.shift(); ED.dirty[m.id] = 1; }
  function edRefresh() { const m = W.maps[Game.mapId]; m.lights = (m.staticLights || []).slice(); W.rebuildWalk(m); afterLayoutChange(); edAuto(); }
  // 바꿀 때마다 잠깐 뒤 자동 저장 (이 기기)
  function edAuto() { clearTimeout(ED.saveT); $('edHint').dataset.saving = '1'; ED.saveT = setTimeout(() => edSave(true), 700); }
  function edSelect(o) { ED.sel = o; $('edObj').classList.toggle('hidden', !o); if (o) $('edObjName').textContent = (o.f && o.f.name) || o.fid; }
  function edMove(o, x, y) {
    const m = W.maps[Game.mapId];
    for (const a of Game.actors) if (a.seat && a.seat.obj === o) a.leaveSeat();
    o.x = x; o.y = y; o.outside = x < 0 || y < 0 || x + o.fw > m.w || y + o.fd > m.h;
    W.refreshObj(m, o); edRefresh();
  }
  const HOME_MAPS = { yard: 1, '1f': 1, '2f': 1, bed2: 1, dress: 1, b1: 1, bath1: 1, bath2: 1, spa: 1, sauna: 1, laundry: 1, veranda: 1 };
  function editOn() {
    if (Game.modal) return;
    if (!HOME_MAPS[Game.mapId]) { toast('🏠 집꾸미기는 우리 집 안과 마당에서만 할 수 있어요'); return; }
    ED.on = true; Game.editing = true; ED.undo = []; edSelect(null); edTool('select'); ED.cam = [camF.x, camF.y]; $('edSaved').textContent = '🏠 집꾸미기 · 바꾸면 자동 저장';
    $('editBar').classList.remove('hidden'); $('actBtn').classList.add('hidden');
    edToast(HINT_SELECT);
  }
  function editOff(saveIt) {
    clearTimeout(ED.saveT);
    if (saveIt) edSave(); else if (ED.undo.length) { // 이번 편집 전으로 되돌리고 그 상태를 저장
      const first = {}; for (const u of ED.undo) if (!first[u.id]) first[u.id] = u.L; for (const id in first) applyLayout(id, first[id]); afterLayoutChange(); edSave(true); toast('↩️ 이번에 바꾼 건 되돌렸어요');
    }
    ED.on = false; Game.editing = false; ED.undo = []; ED.dirty = {}; edSelect(null); ED.add = null; ED.cam = null; ED.drag = null; ED.pan = null;
    $('editBar').classList.add('hidden');
  }
  async function edSave(quiet) {
    const ids = Object.keys(ED.dirty); if (!ids.length) { if (!quiet) toast('🏠 집꾸미기 끝'); return; }
    const now = Date.now();
    for (const id of ids) userLayouts[id] = Object.assign(serialize(W.maps[id]), { at: now });
    saveLocalLayouts();
    delete $('edHint').dataset.saving;
    if (quiet) { if (ED.on) $('edSaved').textContent = '💾 저장됨 ✓'; return; }
    toast('🏠 집꾸미기 저장 완료');
  }
  function edTool(t) {
    ED.tool = t; ED.add = t === 'add' ? ED.add : null;
    for (const b of document.querySelectorAll('#editBar .etool')) b.classList.toggle('on', b.dataset.t === t);
    if (t === 'select') edToast(HINT_SELECT);
  }
  async function edAddPick() {
    const ids = Object.keys(MG.FURN).filter(id => !EDITABLE_SKIP.test(id));
    const cats = {}; for (const id of ids) (cats[catOf(id, MG.FURN[id])] = cats[catOf(id, MG.FURN[id])] || []).push(id);
    const ck = await choose(CAT_ORDER.filter(c => cats[c]).map(c => ({ label: c, sub: cats[c].length + '개' })).concat([{ label: '그만두기', dim: true }]), '무엇을 놓을까?');
    const cname = CAT_ORDER.filter(c => cats[c])[ck]; if (!cname) return;
    const list = cats[cname].sort((a, b) => (MG.FURN[a].name || a).localeCompare(MG.FURN[b].name || b, 'ko'));
    const k = await choose(list.map(id => ({ label: MG.FURN[id].name || id, sub: `${MG.FURN[id].w}×${MG.FURN[id].d}` })).concat([{ label: '그만두기', dim: true }]), cname);
    if (k >= list.length) return;
    ED.add = list[k]; edTool('add'); ED.add = list[k];
    edToast(`➕ 「${MG.FURN[ED.add].name || ED.add}」 — 놓을 칸을 누르세요 (여러 번 놓을 수 있어요)`);
  }
  const HINT_SELECT = '✋ 물건을 꾹 눌러 끌면 옮겨져요 · 빈 곳을 끌면 화면 이동 · 바꾸면 자동 저장';
  // 끌어서 옮기기: 누른 곳의 물건을 잡는다
  function edGrab(sx, sy) {
    if (ED.tool !== 'select') return false;
    const pk = W.pick(sx, sy); if (!pk || !pk.o || pk.o.kind !== 'furn') return false;
    const o = pk.o, [wx, wy] = W.toWorld(sx, sy);
    edSelect(o); ED.drag = { o, dx: Math.floor(wx) - o.x, dy: Math.floor(wy) - o.y, moved: false, sx, sy };
    return true;
  }
  function edDragTo(sx, sy) {
    const d = ED.drag; if (!d) return; d.sx = sx; d.sy = sy;
    const [wx, wy] = W.toWorld(sx, sy), nx = Math.floor(wx) - d.dx, ny = Math.floor(wy) - d.dy;
    if (nx === d.o.x && ny === d.o.y) return;
    if (!d.moved) { edSnapshot(); d.moved = true; }
    edMove(d.o, nx, ny);
  }
  function edDragEnd() { const d = ED.drag; ED.drag = null; if (d && d.moved) edToast(`✅ 「${(d.o.f && d.o.f.name) || d.o.fid}」 옮겼어요 · 자동 저장`); }
  // 화면 가장자리로 끌면 화면이 따라간다
  function edEdgeScroll(dt) {
    const d = ED.drag; if (!d || !ED.cam) return;
    const v = W.view, sp = 0.6 * v.w * dt; let mx = 0, my = 0; // 화면 비율로 가장자리 판단 (아래쪽은 편집 막대만큼 위)
    if (d.sx < v.w * 0.08) mx = -sp; else if (d.sx > v.w * 0.92) mx = sp;
    if (d.sy < v.h * 0.1) my = -sp; else if (d.sy > v.h * 0.7) my = sp;
    if (mx || my) { ED.cam[0] += mx; ED.cam[1] += my; const [x, y] = camTarget(); camF.x = x; camF.y = y; applyCam(); edDragTo(d.sx, d.sy); }
  }
  function edTap(sx, sy, drag) {
    const m = W.maps[Game.mapId];
    const [wx, wy] = W.toWorld(sx, sy), tx = Math.floor(wx), ty = Math.floor(wy);
    if (drag) return;
    if (ED.tool === 'add' && ED.add) {
      edSnapshot();
      const o = W.addFurn(m, ED.add, tx, ty, 0, undefined, 'E' + Date.now());
      if (o && (tx < 0 || ty < 0 || tx >= m.w || ty >= m.h)) o.outside = true;
      edRefresh(); edSelect(o); return;
    }
    const pk = W.pick(sx, sy);
    if (pk && pk.o && pk.o.kind === 'furn') { edSelect(pk.o); return; }
    if (pk && pk.o && pk.o.kind === 'bld') { edToast('🏠 건물은 옮길 수 없어요. 가구·나무·장식만 바꿀 수 있어요'); return; }
    if (ED.sel) { edSnapshot(); edMove(ED.sel, tx, ty); return; }
    edToast(HINT_SELECT);
  }
  function edAct(a) {
    const o = ED.sel, m = W.maps[Game.mapId];
    if (a === 'undo') { const u = ED.undo.pop(); if (!u) { edToast('되돌릴 게 없어요'); return; } applyLayout(u.id, u.L); afterLayoutChange(); edSelect(null); ED.dirty[u.id] = 1; edAuto(); return; }
    if (!o) return;
    if (a === 'rot') { edSnapshot(); for (const ac of Game.actors) if (ac.seat && ac.seat.obj === o) ac.leaveSeat(); o.r = ((o.r || 0) + 1) % 4; W.refreshObj(m, o); edRefresh(); return; }
    if (a === 'del') {
      if (o.spot) { edToast('🔒 구달이 쓰는 가구라 지울 수 없어요 (옮기기·회전은 돼요)'); return; }
      edSnapshot(); for (const ac of Game.actors) if (ac.seat && ac.seat.obj === o) ac.leaveSeat(); m.objs.splice(m.objs.indexOf(o), 1); edRefresh(); edSelect(null); return;
    }
    if (a === 'dup') { edSnapshot(); const n = W.addFurn(m, o.fid, o.x + 1, o.y + 1, o.r || 0, undefined, 'D' + Date.now()); edRefresh(); edSelect(n); return; }
    const D = { ul: [-1, 0], ur: [0, -1], dl: [0, 1], dr: [1, 0] }[a];
    if (D) { edSnapshot(); edMove(o, o.x + D[0], o.y + D[1]); }
  }
  async function edReset() {
    const k = await choose(['🧹 이 공간을 처음 배치로 되돌리기', '그만두기'], MG.MAPS[Game.mapId].name);
    if (k) return;
    edSnapshot(); applyLayout(Game.mapId, BASE[Game.mapId].layout); m_resetTiles(Game.mapId); afterLayoutChange(); edSelect(null); edAuto();
    edToast('처음 배치로 돌렸어요 (↩️로 취소 가능)');
  }
  function m_resetTiles(id) { const m = W.maps[id]; m.tiles = BASE[id].tiles.slice(); m.ground = {}; W.rebuildWalk(m); }
  function edOverlay(g) {
    if (!ED.on) return;
    const o = ED.sel;
    const box = (x0, y0, x1, y1, col) => { const P = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([x, y]) => W.toScreen(x, y)); g.strokeStyle = col; g.lineWidth = 1; g.beginPath(); g.moveTo(P[0][0] + 0.5, P[0][1] + 0.5); for (const p of P.slice(1)) g.lineTo(p[0] + 0.5, p[1] + 0.5); g.closePath(); g.stroke(); };
    if (o && o.map !== undefined) { /* noop */ }
    if (o) { const t = performance.now() / 200; box(o.x, o.y, o.x + o.fw, o.y + o.fd, Math.sin(t) > 0 ? '#ffd166' : '#ff4fa0'); }
    const m = W.maps[Game.mapId]; g.globalAlpha = 0.18; box(0, 0, m.w, m.h, '#ffffff'); g.globalAlpha = 1;
  }
  function edBuildUI() {
    for (const b of document.querySelectorAll('#editBar .etool')) b.onclick = () => (b.dataset.t === 'add' ? edAddPick() : edTool(b.dataset.t));
    for (const b of document.querySelectorAll('#edObj [data-a]')) b.onclick = () => edAct(b.dataset.a);
    $('edUndo').onclick = () => edAct('undo');
    $('edReset').onclick = edReset;
    $('edSave').onclick = () => editOff(true);
    $('edCancel').onclick = () => editOff(false);
    $('editBtn').onclick = () => (ED.on ? editOff(true) : editOn());
  }

  // ---------------- 생활 지도 (🗺️ 버튼으로 접었다 폈다) ----------------
  // 지금 위치를 쫓는 미니맵이 아니라, 동네에 무엇이 어디 있는지 보여 주는 안내 지도.
  const MINI = { key: '', t: 0, open: false };
  const PLACES = [
    ['2층', [['2f', '🛋️ 거실', '소파 · TV'], ['bed2', '🛏️ 침실', '거실 안쪽 왼문'], ['dress', '👗 드레스룸', '거실 안쪽 오른문']]], ['2층', [['bath2', '🛁 화장실', '거실 왼쪽 문'], ['veranda', '🌙 베란다', '거실 유리문']]],
    ['1층', [['1f', '🛋️ 거실', '주방 · 피아노'], ['bath1', '🚽 화장실', '거실 왼쪽 문'], ['laundry', '🧺 세탁실', '거실 왼쪽 뒤 문']]],
    ['1층', [['spa', '♨️ 스파', '거실 오른쪽 뒷문'], ['sauna', '🔥 사우나', '스파 안쪽']]],
    ['지하', [['b1', '🧹 구달의 방', '거실 오른쪽 계단']]],
    ['밖', [['yard', '🌳 마당', '수영장 · 바비큐'], ['town', '🏘️ 주택가', '대문 밖'], ['store', '🏪 편의점', '24시']]],
  ];
  const TOWN_LABELS = [ // 건물 말고 동네 생활공간
    [10, 12.5, '🚪 대문 · 앞마당'], [9.5, 37, '🌳 작은 공원'], [42, 36, '⛲ 분수 공원'], [32, 32, '☕ 쉼터 · 재떨이'], [33, 18.5, '큰길'], [23.5, 33, '언덕길'],
  ];
  const BLD_LABEL = { t_home: '🏡 우리 집', t_n1: '🏠 옆집 · 회장님 댁', t_n2: '🏠 앞집 · 배우 부부', t_store: '🏪 24시 편의점', t_n3: '🏚️ 건너편 집' };
  function miniColor(t) { try { const d = MG.G.TILE_DEF[t]; return d ? d(MG.G.SEASON_PAL[season()]).base : '#888'; } catch (e) { return '#888'; } }
  function setMap(open) {
    MINI.open = open; MINI.key = ''; MINI.t = 0;
    $('mapPanel').classList.toggle('hidden', !open); $('mapBtn').classList.toggle('on', open);
    try { localStorage.setItem('gudal.mapOpen', open ? '1' : ''); } catch (e) {}
  }
  function drawPlaces() {
    const el = $('places'), cur = Game.mapId, k = cur + '|' + (gd && gd.map);
    if (el.dataset.k === k) return; el.dataset.k = k;
    el.innerHTML = PLACES.map(([fl, list]) => `<div class="row"><span class="fl">${fl}</span>${list.map(([id, nm, sub]) =>
      `<span class="pl${id === cur ? ' here' : ''}">${nm}${gd && gd.map === id ? ' 🖤' : ''}<small>${sub}</small></span>`).join('')}</div>`).join('');
  }
  function drawMini(dt) {
    if (!MINI.open || !S) return;
    MINI.t -= dt; if (MINI.t > 0) return; MINI.t = 0.5;
    drawPlaces();
    const cv = $('mini'), m = W.maps.town; if (!cv || !m) return;
    const key = season() + '|' + m.objs.length + '|' + ED.undo.length;
    if (key === MINI.key) return; MINI.key = key;
    const Wc = 760, pad = 10, s = 2 * (Wc - pad * 2) / (m.w + m.h), Hc = Math.ceil((m.w + m.h) * s / 4) + pad * 2;
    cv.width = Wc; cv.height = Hc;
    const g = cv.getContext('2d'), ox = pad + m.h * s / 2, oy = pad;
    const P = (x, y) => [ox + (x - y) * s / 2, oy + (x + y) * s / 4];
    const dia = (x, y, w, d, col) => { const a = P(x, y), b = P(x + w, y), c = P(x + w, y + d), e = P(x, y + d); g.fillStyle = col; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(c[0], c[1]); g.lineTo(e[0], e[1]); g.closePath(); g.fill(); };
    g.clearRect(0, 0, Wc, Hc);
    const cache = {};
    for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) { const t = m.tiles[y * m.w + x]; dia(x, y, 1.04, 1.04, cache[t] || (cache[t] = miniColor(t))); }
    for (const o of m.objs) {
      if (o.outside || o.kind !== 'furn') continue;
      if (/^(pine|maple|tree|tree2|topiary)$/.test(o.fid)) { const [x, y] = P(o.x + 0.5, o.y + 0.5); g.fillStyle = 'rgba(40,80,40,.85)'; g.beginPath(); g.arc(x, y - 2, s * 0.32, 0, 7); g.fill(); }
      else if (o.fid === 'fountain2') dia(o.x, o.y, o.fw, o.fd, '#7fc8e8');
    }
    for (const o of m.objs) if (o.kind === 'bld') { dia(o.x, o.y, o.fw, o.fd, 'rgba(0,0,0,.35)'); dia(o.x - 0.4, o.y - 0.4, o.fw, o.fd, o.id === 't_home' ? '#ff8fb8' : o.id === 't_store' ? '#7fb2ee' : (o.b.roof || '#d8d4cc')); }
    const pill = (x, y, txt, hot) => {
      g.font = `${hot ? 22 : 19}px Jua, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      const w = g.measureText(txt).width + 14, h = hot ? 30 : 26;
      g.fillStyle = hot ? 'rgba(255,79,160,.95)' : 'rgba(20,16,24,.85)';
      g.beginPath(); g.roundRect ? g.roundRect(x - w / 2, y - h / 2, w, h, 8) : g.rect(x - w / 2, y - h / 2, w, h); g.fill();
      g.fillStyle = hot ? '#fff' : '#f3ecf7'; g.fillText(txt, x, y + 1);
    };
    for (const [x, y, t] of TOWN_LABELS) { const [px, py] = P(x, y); if (/^(큰길|언덕길)$/.test(t)) { g.font = '17px Jua, sans-serif'; g.textAlign = 'center'; g.fillStyle = 'rgba(255,255,255,.55)'; g.fillText(t, px, py); } else pill(px, py, t); }
    for (const o of m.objs) if (o.kind === 'bld' && BLD_LABEL[o.id]) { const [px, py] = P(o.x + o.fw / 2 - 0.4, o.y + o.fd / 2 - 0.4); pill(px, py, BLD_LABEL[o.id], o.id === 't_home'); }
  }

  // ---------------- 루프 ----------------
  let last = performance.now(), saveT = 0, hudT = 0;
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (S && Game.player) {
      if (!Game.modal && !Game.editing) {
        const before = S.min;
        S.min += dt;
        if (S.min >= 1440) { S.min -= 1440; S.day++; toast(`📅 ${S.day}일차`); }
        if (Math.floor(before / 30) !== Math.floor(S.min / 30)) { const rest = /담배|TV|낮잠|취침/.test(curActivity()) ? 3 : 1; S.gd.st = U.clamp(S.gd.st - rest, 0, 100); }
      }
      if (gd.app !== gdApp()) gd.app = gdApp();
      if (Game.player.app !== myApp()) Game.player.app = myApp();
      moveInput(dt);
      for (const a of Game.actors) a.update(dt);
      holdDog();
      if (!Game.editing) { aiTick(dt); dogTick(dt); ambient(dt); }
      if (ED.on) edEdgeScroll(dt);
      const [tx, ty] = camTarget(), k = ED.on ? 1 : 1 - Math.pow(0.0015, dt);
      camF.x += (tx - camF.x) * k; camF.y += (ty - camF.y) * k; applyCam();
      if (marker) marker.t -= dt;
      const env = { season: season(), night: isNight(), min: S.min, weather: weather(), dt, low: false };
      { const d = MG.MAPS[Game.mapId]; if (d.outer === 'lawn') d.bg = season() === 'winter' ? '#93ad8e' : '#5c9e4c'; } // 맵 끝 바탕을 잔디색으로
      W.render(W.maps[Game.mapId], Game.actors, env, { overlay: g => { overlay(g); sky(g); edOverlay(g); } });
      updBubbles(dt); drawMini(dt);
      const it = Game.modal || Game.editing ? null : Game.player.seat ? { label: '⬆️ 일어나기' } : nearest();
      const ab = $('actBtn'); if (it) { ab.textContent = it.label; ab.classList.remove('hidden'); } else ab.classList.add('hidden');
      hudT -= dt; if (hudT <= 0) { hudT = 0.5; hud(); }
      saveT += dt; if (saveT > 30) { saveT = 0; save(); }
    }
    requestAnimationFrame(loop);
  }

  // ---------------- 시작 ----------------
  function start(state, fresh) {
    S = state;
    if (!W.maps[S.map]) S.map = '1f';
    { // 맵 구조가 바뀌어 저장 위치가 벽·가구 속이면 가까운 빈칸으로
      const m = W.maps[S.map], n = !W.walkable(m, Math.floor(S.px), Math.floor(S.py)) && MG.Path.nearestWalkable(m, Math.min(m.w - 1, Math.max(0, Math.floor(S.px))), Math.min(m.h - 1, Math.max(0, Math.floor(S.py))), 8);
      if (n) { S.px = n[0] + 0.5; S.py = n[1] + 0.5; }
    }
    Game.mapId = S.map;
    S.myOutfit = S.myOutfit || 'basic'; S.gdOutfit = S.gdOutfit || 'maid';
    Game.player = new A.Actor('me', myApp(), { name: S.name, map: S.map, x: S.px, y: S.py, speed: 3.6 });
    gd = Game.gd = new A.Actor('gd', gdApp(), { name: '구달', map: S.gd.map, x: S.gd.x, y: S.gd.y, speed: 2.8 });
    dog = Game.dog = new A.Actor('dog', GD.DOG_APP, { name: S.dog, map: S.map, x: S.px - 1, y: S.py + 1, speed: 2.6 });
    gd.face = 'bored';
    Game.actors = [Game.player, gd, dog];
    if (!S.lock) placeGdAtSchedule();
    $('title').classList.add('hidden'); $('hud').classList.remove('hidden');
    W.resize(); snapCam(); hud();
    if (fresh) Game.trigger(async () => {
      await say(['N::구달. 한때는 이름만 대면 동네가 조용해지던 조직의 우두머리였다.', 'N::도박으로 집 두 채, 차 세 대, 체면까지 몽땅 날린 끝에—', 'N::지금은 돈 많은 백수 {Y}의 단독주택에서 프릴 달린 메이드복을 입고 산다.']);
      goNearPlayer();
      await say(['G:bored:…열한 시. 해가 중천인데 이제 기어 나와요? 아침 두 번이나 데웠어요, 젠장.', 'Y::응.', 'G:angry:「응」? 하… 말이 짧네. 씨.', 'D::왈!', 'G:bored:{D}는 일곱 시에 일어나서 밥 다 먹었어요. 개가 주인보다 낫다, 진짜.', 'G:normal:…국 데워 놨으니까 그거부터 먹어요. 빈속에 커피만 들이붓지 말고.', 'G:smirk:쓰러지면 업고 병원 가는 거 나니까. …심부름은 적당히 시켜요, {호}.']);
      toast('💡 구달·강아지·가구를 누르면 상호작용 · 왼쪽 아래를 끌면 이동');
    });
  }
  function title() {
    const old = load(), box = $('titleBtns');
    box.innerHTML = '';
    $('nameIn').value = old ? old.name : ''; $('dogIn').value = old ? old.dog : '';
    const mk = (t, fn, cls) => { const b = document.createElement('button'); b.textContent = t; b.className = cls || 'big'; b.onclick = fn; box.appendChild(b); };
    if (old) mk(`▶ 이어하기 (${old.name} · ${old.day}일차 ${hhmm(old.min)})`, () => start(old, false));
    mk(old ? '새로 시작' : '▶ 시작하기', () => {
      const n = $('nameIn').value.trim().slice(0, 8), d = $('dogIn').value.trim().slice(0, 8);
      if (!n) { $('nameIn').focus(); toast('내 이름을 적어 주세요'); return; }
      if (!d) { $('dogIn').focus(); toast('강아지 이름을 지어 주세요'); return; }
      start(newState(n, d), true);
    }, old ? 'ghost' : 'big');
    const cv = $('titleArt'), g = cv.getContext('2d');
    g.imageSmoothingEnabled = false; g.clearRect(0, 0, cv.width, cv.height);
    const f = MG.S.get(GD.APP, 'smoke', 1, 'F', 'bored'), f2 = MG.S.get(GD.PLAYER_APP, 'idle', 0, 'F', 'normal'), f3 = MG.S.get(GD.DOG_APP, 'idle', 0, 'F', 'smile');
    // 구달 · 강아지 · 나 (바닥선 맞춤, 강아지는 가운데)
    const put = (fr, x, sc) => g.drawImage(fr.c, Math.round(x), Math.round(cv.height - 4 - fr.c.height * sc), Math.round(fr.c.width * sc), Math.round(fr.c.height * sc));
    put(f, 4, 2.6); put(f3, 112, 2.4); put(f2, 168, 2.8);
  }

  function boot() {
    W.setCanvas($('game')); W.resize();
    for (const id in MG.MAPS) W.build(id);
    buildPortals();
    initLayouts();
    edBuildUI();
    window.addEventListener('resize', () => { W.resize(); if (Game.player) snapCam(); });
    const cv = $('game');
    // 탭 · 두 손가락 확대/축소
    const pts = new Map(); let down = null, pinch = null;
    const toCanvas = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W.view.w, (e.clientY - r.top) / r.height * W.view.h]; };
    cv.addEventListener('pointerdown', e => {
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      try { cv.setPointerCapture(e.pointerId); } catch (err) { /* 일부 브라우저 */ }
      if (pts.size === 1) { down = { x: e.clientX, y: e.clientY }; if (ED.on && !edGrab(...toCanvas(e))) ED.pan = { x: e.clientX, y: e.clientY }; }
      if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y); down = null; if (ED.drag) edDragEnd(); ED.pan = null; }
    });
    cv.addEventListener('pointermove', e => {
      if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (ED.on && pts.size === 1 && ED.drag) { if (ED.drag.moved || !down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8) edDragTo(...toCanvas(e)); return; }
      if (ED.on && pts.size === 1 && ED.pan && ED.cam) {
        const r = cv.getBoundingClientRect(), k = W.view.w / r.width;
        ED.cam[0] -= (e.clientX - ED.pan.x) * k; ED.cam[1] -= (e.clientY - ED.pan.y) * k; ED.pan = { x: e.clientX, y: e.clientY }; return;
      }
      if (pts.size === 2 && pinch) { const [a, b] = [...pts.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (d / pinch > 1.25) { zoom(1); pinch = d; } else if (d / pinch < 0.8) { zoom(-1); pinch = d; } }
    });
    const up = e => {
      pts.delete(e.pointerId); if (pts.size < 2) pinch = null;
      if (ED.drag) { const moved = ED.drag.moved; edDragEnd(); if (moved) { down = null; return; } }
      ED.pan = null;
      if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 12) { if (!pts.size) down = null; return; }
      down = null;
      const r = cv.getBoundingClientRect();
      tapAt((e.clientX - r.left) / r.width * W.view.w, (e.clientY - r.top) / r.height * W.view.h);
    };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', e => { pts.delete(e.pointerId); down = null; pinch = null; if (ED.drag) edDragEnd(); ED.pan = null; });
    cv.addEventListener('wheel', e => { e.preventDefault(); zoom(e.deltaY < 0 ? 1 : -1); }, { passive: false });
    // 조이스틱 (왼쪽 아래, 거의 투명)
    const jz = $('joy'), knob = $('knob');
    let jid = null, jc = null;
    const jset = (x, y) => { const R = jz.clientWidth / 2, dx = x - jc.x, dy = y - jc.y, l = Math.hypot(dx, dy), k = l > R ? R / l : 1; knob.style.transform = `translate(${dx * k}px, ${dy * k}px)`; joy.x = dx * k / R; joy.y = dy * k / R; };
    jz.addEventListener('pointerdown', e => { e.stopPropagation(); jid = e.pointerId; jz.setPointerCapture(jid); const r = jz.getBoundingClientRect(); jc = { x: r.left + r.width / 2, y: r.top + r.height / 2 }; joy.on = true; jz.classList.add('on'); Game.player && Game.player.stop(); jset(e.clientX, e.clientY); });
    jz.addEventListener('pointermove', e => { if (e.pointerId === jid) jset(e.clientX, e.clientY); });
    const jend = e => { if (e.pointerId !== jid) return; jid = null; joy.on = false; joy.x = joy.y = 0; knob.style.transform = ''; jz.classList.remove('on'); };
    jz.addEventListener('pointerup', jend); jz.addEventListener('pointercancel', jend);
    $('dlg').addEventListener('click', () => advance && advance());
    window.addEventListener('keydown', e => {
      if (e.target && e.target.tagName === 'INPUT') return;
      keys[e.code] = true;
      const chOpen = !$('choices').classList.contains('hidden');
      if (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyE') { if (advance) advance(); else if (!chOpen && $('sheet').classList.contains('hidden')) actionBtn(); e.preventDefault(); }
      if (/^Digit[1-9]$/.test(e.code) && chOpen) { const b = $('choices').querySelectorAll('button')[Number(e.code.slice(5)) - 1]; if (b) b.click(); }
      if (e.code === 'Equal' || e.code === 'NumpadAdd') zoom(1);
      if (e.code === 'Minus' || e.code === 'NumpadSubtract') zoom(-1);
      if (e.code === 'Escape') { const bs = $('choices').querySelectorAll('button'); if (chOpen && bs.length) bs[bs.length - 1].click(); closeSheet(); }
    });
    window.addEventListener('keyup', e => { keys[e.code] = false; });
    window.addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
    $('actBtn').onclick = actionBtn;
    $('gdChip').onclick = () => { if (!Game.modal) openProfile('ep'); };
    $('callBtn').onclick = async () => {
      if (Game.modal) return;
      if (gd.map === Game.mapId && U.dist(gd.x, gd.y, Game.player.x, Game.player.y) < 2.5) return gudalMenu();
      const k = await choose(['📣 "구달!" 불러서 오게 하기', '그만두기'], '구달 부르기');
      if (k !== 0) return;
      if (S.lock) { toast('🚪 베란다에서 쾅쾅 소리만 난다.'); return; }
      const woke = isSleeping();
      endTask(); gd.stop(); gd.leaveSeat(); gd.pose = 'idle';
      addRel(0, woke ? 6 : 3);
      startTask({ label: '불려 오는 중', near: true, min: 4, pose: 'idle', finish() { endTask(); bubble(gd, woke ? '…자다 깼잖아, 젠장. 무슨 일인데. 어디 아파요?' : U.pick(['불렀어요? 왜. 뭐 필요해요?', '왜요, 또. …다친 건 아니죠?', '왔다, 왔어. 이 망할 집 넓어서 오는 데 한참 걸리네.']), 2.5); } });
      toast(woke ? '📣 자고 있던 구달을 깨워 불렀다. 비몽사몽 오는 중…' : '📣 구달을 불렀다. 투덜대며 오는 중…');
    };
    $('mapBtn').onclick = () => setMap(!MINI.open); $('mapClose').onclick = () => setMap(false);
    try { if (localStorage.getItem('gudal.mapOpen')) setMap(true); } catch (e) {}
    $('zoomIn').onclick = () => zoom(1);
    $('zoomOut').onclick = () => zoom(-1);
    document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
    $('loading').classList.add('hidden'); $('title').classList.remove('hidden');
    title();
    requestAnimationFrame(loop);
  }
  const ready = () => (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(boot);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready); else ready();
})();
