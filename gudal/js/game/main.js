// 구달 하우스 — 게임 루프 · 시간 · 구달 행동 · 대화 · 입력 · 저장
'use strict';
(() => {
  const W = PX.W, U = PX.U, GD = PX.GD, A = PX.A;
  const $ = id => document.getElementById(id);
  const SAVE_KEY = 'gudal.save.v1';

  // ---------------- 상태 ----------------
  let S = null; // 저장되는 상태
  function newState(name) {
    return { v: 1, name: name || '한예슬', day: 1, min: 9 * 60, startWd: new Date().getDay(), map: 'home', px: 6.5, py: 8.5,
      gd: { af: 8, st: 35, map: 'home', x: 9.5, y: 1.5 }, facts: {}, inv: {}, done: {}, ev: {}, errandCount: {}, lastBonusWeek: -1, seenIntro: false };
  }
  const save = () => { try { if (S) { S.map = Game.mapId; S.px = Game.player.x; S.py = Game.player.y; Object.assign(S.gd, { map: gd.map, x: gd.x, y: gd.y }); localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } } catch (e) { /* 저장 불가 환경 */ } };
  const load = () => { try { const t = localStorage.getItem(SAVE_KEY); return t ? JSON.parse(t) : null; } catch (e) { return null; } };

  const Game = PX.Game = { mapId: 'home', modal: 0, player: null, actors: [] };
  let gd = null; // 구달
  Object.defineProperty(Game, 'S', { get: () => S }); // 디버그·검사용

  // ---------------- 시간 · 날씨 ----------------
  const WD = ['일', '월', '화', '수', '목', '금', '토'];
  const hhmm = m => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(Math.floor(m) % 60).padStart(2, '0')}`;
  const toMin = s => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };
  function season() { const mo = new Date().getMonth() + 1; return mo >= 3 && mo <= 5 ? 'spring' : mo <= 8 && mo >= 6 ? 'summer' : mo >= 9 && mo <= 11 ? 'autumn' : 'winter'; }
  function weather() {
    const r = U.rng('wx' + S.day)(), s = season();
    if (r < 0.55) return 'clear'; if (r < 0.78) return 'cloudy';
    return s === 'winter' ? 'snow' : 'rain';
  }
  const WX = { clear: ['☀️', '맑음'], cloudy: ['☁️', '흐림'], rain: ['🌧️', '비'], snow: ['❄️', '눈'] };
  const isNight = () => S.min >= 19 * 60 || S.min < 6 * 60;
  const week = () => Math.floor((S.day - 1) / 7);

  // ---------------- 관계 ----------------
  const stage = () => { let s = GD.STAGES[0]; for (const t of GD.STAGES) if (S.gd.af >= t.min) s = t; return s; };
  const fill = t => U.fixJosa(t.replace(/\{호\}/g, stage().ho.replace(/\{Y\}/g, given())).replace(/\{Y\}/g, S.name).replace(/\{날씨\}/g, WX[weather()][1]), [S.name, given()]);
  function given() { const n = S.name; return n.length >= 3 ? n.slice(1) : n; } // 성 빼고 이름만
  function addRel(af, st) {
    const before = stage().name;
    S.gd.af = U.clamp(S.gd.af + (af || 0), 0, 100); S.gd.st = U.clamp(S.gd.st + (st || 0), 0, 100);
    if (af) floatText(af > 0 ? `💗 +${af}` : `💔 ${af}`, af > 0 ? '#ff7aa2' : '#9aa3ad');
    if (st) setTimeout(() => floatText(st > 0 ? `💢 스트레스 +${st}` : `😮‍💨 스트레스 ${st}`, st > 0 ? '#ff8a3a' : '#7fd3b8'), af ? 350 : 0);
    const after = stage().name;
    if (after !== before) setTimeout(() => toast(`💞 관계 변화: 「${after}」`), 900);
    hud();
  }

  // ---------------- 스폿 색인 ----------------
  let spotIdx = null;
  function spot(name) {
    if (!spotIdx) { spotIdx = {}; for (const id in PX.MAPS) { const m = W.build(id); for (const k in m.spots) spotIdx[k] = { map: id, s: m.spots[k] }; } }
    return spotIdx[name] || null;
  }
  const ACT_POSE = { '기상 · 몰래 창문 담배': 'smoke', '흡연구역에서 담배': 'smoke', '아침 준비': 'work', '점심 준비': 'work', '저녁 준비': 'work', '청소': 'work', '빨래 개기': 'work', '설거지': 'work', '편의점 장보기': 'stand' };

  // ---------------- 구달 AI ----------------
  // task: { kind, spot | near, pose, until(게임분), then() }
  const AI = { task: null, think: 0, mutterT: 15, activity: '' };
  function schedNow() {
    let cur = GD.SCHED[GD.SCHED.length - 1];
    for (const e of GD.SCHED) if (toMin(e[0]) <= S.min) cur = e;
    return { spot: cur[1], act: cur[2] };
  }
  const curActivity = () => AI.task ? (AI.task.label || '심부름') : schedNow().act;
  // 다른 맵으로 이동: 플레이어가 보는 맵이면 걸어서, 아니면 순간이동
  function crossTo(targetMap, done) {
    const from = gd.map;
    if (from === targetMap) return done();
    const viewing = Game.mapId === from;
    const fm = W.maps[from];
    const arrive = () => {
      // 다음 맵의 입구에 나타난다
      let nextMap, x, y;
      if (fm.kind === 'in') { nextMap = fm.def.parent; const out = W.maps[nextMap], d = out.doors.find(d => d.to === from); x = d.x + 0.5; y = d.y + 0.5; }
      else { nextMap = targetMap; const im = W.maps[targetMap]; x = im.exit.x + 0.5; y = im.exit.y - 0.5; }
      if (nextMap !== targetMap && Game.mapId !== nextMap && W.maps[targetMap].kind === 'in' && Game.mapId !== targetMap) { // 아무도 안 보는 바깥은 건너뛴다
        const im = W.maps[targetMap]; nextMap = targetMap; x = im.exit.x + 0.5; y = im.exit.y - 0.5;
      }
      gd.stop(); gd.leaveSeat(); gd.map = nextMap; gd.x = x; gd.y = y; gd.pose = 'idle';
      crossTo(targetMap, done);
    };
    if (!viewing) { setTimeout(arrive, 300); return; }
    gd.leaveSeat();
    if (fm.kind === 'in') {
      const ok = gd.goTo(fm, fm.exit.x, fm.exit.y, arrive, { allow: (x, y) => x === fm.exit.x && y === fm.exit.y });
      if (!ok) arrive();
    } else {
      const d = fm.doors.find(d => d.to === targetMap) || fm.doors.find(d => d.to);
      const ok = d && gd.goTo(fm, d.x, d.y, arrive);
      if (!ok) arrive();
    }
  }
  function goSpot(name, pose, then) {
    const sp = spot(name); if (!sp) return;
    AI.moving = true;
    crossTo(sp.map, () => {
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
  function goNearPlayer(then) {
    const p = Game.player;
    AI.moving = true;
    crossTo(Game.mapId, () => {
      const m = W.maps[gd.map];
      const fin = () => { AI.moving = false; gd.dir = A.vecDir(p.x - gd.x, p.y - gd.y, gd.dir); gd.pose = 'idle'; then && then(); };
      const near = PX.Path.nearestWalkable(m, Math.floor(p.x) + 1, Math.floor(p.y), 3) || [Math.floor(p.x), Math.floor(p.y)];
      if (U.dist(gd.x, gd.y, p.x, p.y) < 1.6 || !gd.goTo(m, near[0], near[1], fin)) fin();
    });
  }
  const atSpot = name => { const sp = spot(name); return sp && gd.map === sp.map && (sp.s.seat ? gd.seat === sp.s.seat : U.dist(gd.x, gd.y, sp.s.x, sp.s.y) < 0.3); };

  function aiTick(dt) {
    if (Game.modal && Game.talking) return; // 대화 중엔 제자리
    AI.think -= dt;
    // 심부름 진행
    const t = AI.task;
    if (t && t.phase === 'doing' && S.min >= t.until) { t.phase = 'done'; gd.tempPose = null; t.finish && t.finish(); }
    if (AI.moving || gd.path.length || AI.think > 0) return;
    AI.think = 0.6;
    if (t) return;
    // 일정
    const sc = schedNow();
    if (AI.activity !== sc.act) { AI.activity = sc.act; }
    if (!atSpot(sc.spot)) goSpot(sc.spot, ACT_POSE[sc.act]);
    else if (ACT_POSE[sc.act] && !gd.seat) gd.pose = ACT_POSE[sc.act];
  }
  // 심부름/행동을 맡긴다
  function startTask(o) {
    AI.task = Object.assign({ phase: 'going' }, o);
    const t = AI.task;
    const begin = () => { if (AI.task !== t) return; t.phase = 'doing'; t.until = S.min + (t.min || 10); if (t.pose) gd.pose = t.pose; };
    if (t.near) goNearPlayer(begin);
    else if (t.trip) { goSpot('store.browse', 'stand', () => { if (AI.task !== t) return; t.phase = 'doing'; t.until = S.min + 6; t.finish = () => { t.phase = 'back'; goNearPlayer(() => deliver(t)); }; }); }
    else if (t.spot) goSpot(t.spot, t.pose, begin);
    else begin();
  }
  function endTask() { AI.task = null; AI.think = 0; }
  // 끝난 심부름 보고
  function deliver(t) {
    if (Game.mapId === gd.map && U.dist(gd.x, gd.y, Game.player.x, Game.player.y) < 6) {
      Game.trigger(async () => { await say(t.post); if (t.gain) toast('😋 ' + t.gain); endTask(); });
    } else { bubble(gd, '다 했어요. …찾으러 가야 돼?', 3); Game.pendingPost = t; endTask(); }
  }

  // ---------------- 대화 ----------------
  const NAMES = { G: '구달', N: '' };
  const portraitCv = () => $('dlg').querySelector('canvas');
  function drawPortrait(who, face) {
    const cv = portraitCv(), g = cv.getContext('2d');
    g.clearRect(0, 0, cv.width, cv.height);
    if (who === 'N') { cv.style.visibility = 'hidden'; return; }
    cv.style.visibility = 'visible';
    const app = who === 'G' ? GD.APP : GD.PLAYER_APP;
    const f = PX.S.get(app, 'idle', 0, 'F', face || 'normal');
    const sw = app.big ? 30 : 26, sh = app.big ? 34 : 30, sx = f.ax - sw / 2, sy = Math.max(0, f.headY - 6);
    g.imageSmoothingEnabled = false;
    g.drawImage(f.c, sx, sy, sw, sh, (cv.width - sw * 2) / 2, 0, sw * 2, sh * 2);
  }
  let advance = null;
  function sayOne(line) {
    return new Promise(res => {
      const i1 = line.indexOf(':'), i2 = line.indexOf(':', i1 + 1);
      const who = line.slice(0, i1), face = line.slice(i1 + 1, i2) || 'normal', text = fill(line.slice(i2 + 1));
      const box = $('dlg'); box.classList.remove('hidden'); box.classList.toggle('narr', who === 'N');
      box.querySelector('.dname').textContent = who === 'Y' ? S.name : NAMES[who] || '';
      const p = box.querySelector('.dtext'); p.textContent = '';
      drawPortrait(who, who === 'Y' ? (face === 'normal' ? 'smile' : face) : face);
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
    Game.modal--; Game.talking = Game.modal > 0 && Game.talking;
  }
  function choose(opts, title) {
    return new Promise(res => {
      Game.modal++;
      const box = $('choices'); box.innerHTML = ''; box.classList.remove('hidden');
      if (title) { const h = document.createElement('p'); h.className = 'ctitle'; h.textContent = title; box.appendChild(h); }
      opts.forEach((o, i) => {
        const b = document.createElement('button'); b.textContent = o.label || o; if (o.dim) b.classList.add('dim'); if (o.sub) { const s = document.createElement('small'); s.textContent = o.sub; b.appendChild(s); }
        b.onclick = e => { e.stopPropagation(); box.classList.add('hidden'); Game.modal--; res(i); };
        box.appendChild(b);
      });
    });
  }
  Game.trigger = fn => { Promise.resolve().then(fn).catch(e => console.error(e)); };

  // ---------------- 구달과 상호작용 ----------------
  const recentTalks = [];
  async function gudalMenu() {
    if (Game.modal) return;
    gd.stop(); AI.moving = false;
    gd.dir = A.vecDir(Game.player.x - gd.x, Game.player.y - gd.y, gd.dir);
    if (Game.pendingPost) { const t = Game.pendingPost; Game.pendingPost = null; await say(t.post); if (t.gain) toast('😋 ' + t.gain); return; }
    const act = curActivity();
    const sleeping = act === '취침' && gd.pose === 'lie';
    const k = await choose([
      { label: '💬 말 걸기' }, { label: '📋 심부름 시키기', sub: S.gd.st >= 90 ? '파업 직전' : '' }, { label: '🎁 챙겨 주기' }, { label: '😈 놀리기' }, { label: '💗 플러팅' }, { label: '📒 구달 정보' }, { label: '닫기', dim: true },
    ], `구달 · ${sleeping ? '자는 중' : act} · 💗${S.gd.af} 💢${S.gd.st}`);
    if (k === 0) return talk(act, sleeping);
    if (k === 1) return errandMenu(sleeping);
    if (k === 2) return careMenu(sleeping);
    if (k === 3) return pickAndRun(GD.TEASE, '놀리기', sleeping);
    if (k === 4) return pickAndRun(GD.FLIRT, '플러팅', sleeping);
    if (k === 5) return openProfile();
  }
  async function wakeGrump() { await say(U.pick(GD.TALK['취침'])); addRel(0, 4); }
  async function talk(act, sleeping) {
    if (sleeping) return wakeGrump();
    const now = S.day * 1440 + S.min;
    while (recentTalks.length && now - recentTalks[0] > 15) recentTalks.shift();
    recentTalks.push(now);
    if (recentTalks.length >= 4) { await say(U.pick(GD.SPAM)); addRel(0, 4); return; }
    const key = GD.TALK[act] ? act : GD.TALK_ALIAS[act] || 'idle';
    const si = GD.STAGES.indexOf(stage());
    const pool = Math.random() < 0.35 ? GD.TALK_STAGE[si] : (GD.TALK[key] || GD.TALK.idle);
    await say(U.pick(pool));
    const hk = 'talk' + S.day + '_' + Math.floor(S.min / 120);
    if (!S.done[hk]) { S.done[hk] = 1; addRel(1, 0); }
  }
  async function strike() { await say(U.pick(GD.STRIKE)); startTask({ label: '파업 담배', spot: gd.map === 'home' ? 'home.window' : 'town.smoke', pose: 'smoke', min: 15, finish() { addRel(0, -15); endTask(); } }); }
  async function errandMenu(sleeping) {
    if (sleeping) return wakeGrump();
    if (AI.task) { await say(['G:angry:지금 하던 거 하고 있잖아요. 하나씩 해요, 하나씩.']); return; }
    const list = GD.ERRANDS.map(e => ({ label: e.label, sub: (S.errandCount[S.day + e.id] ? '오늘 또? ' : '') + `💢+${e.st}` }));
    list.push({ label: '그만두기', dim: true });
    const k = await choose(list, '무슨 심부름을 시킬까?');
    if (k >= GD.ERRANDS.length) return;
    if (S.gd.st >= 90) return strike();
    const e = GD.ERRANDS[k], ck = S.day + e.id, again = S.errandCount[ck] || 0;
    S.errandCount[ck] = again + 1;
    const pre = again ? [U.pick(['G:angry:또요? 오늘만 몇 번째예요.', 'G:bored:…아까 했잖아요. 기억 안 나요? 나는 나는데.', 'G:angry:이거 중독이에요, {호}. 심부름 중독.'])].concat(e.pre.slice(-1)) : e.pre;
    await say(pre);
    addRel(again ? Math.min(0, e.af) : e.af, Math.round(e.st * (again ? 1.6 : 1)));
    if (e.act === null) return;
    if (e.trip) startTask({ label: '심부름 (편의점)', trip: true, post: e.post, gain: e.gain });
    else startTask({ label: '심부름', near: e.act.near, spot: e.act.spot, pose: e.act.pose, min: e.act.min, post: e.post, gain: e.gain,
      finish() { if (e.act.map) { this.phase = 'back'; goNearPlayer(() => deliver(this)); } else deliver(this); } });
  }
  async function careMenu(sleeping) {
    if (sleeping) return wakeGrump();
    const list = GD.CARE.map(c => {
      let sub = '', dim = false;
      if (c.once && S.done[S.day + c.id]) { sub = '오늘은 이미 했다'; dim = true; }
      if (c.weekly && S.lastBonusWeek === week()) { sub = '이번 주는 이미 줬다'; dim = true; }
      if (c.night && !(S.min >= 19 * 60 || S.min < 2 * 60)) { sub = '저녁 7시 이후에'; dim = true; }
      if (c.item && !S.inv[c.item]) { sub = '편의점에서 사 와야 한다'; dim = true; }
      return { label: c.label, sub, dim };
    });
    list.push({ label: '그만두기', dim: true });
    const k = await choose(list, '구달을 챙겨 주자');
    if (k >= GD.CARE.length) return;
    if (list[k].dim) { toast(list[k].sub); return; }
    const c = GD.CARE[k];
    if (c.once) S.done[S.day + c.id] = 1;
    if (c.weekly) S.lastBonusWeek = week();
    if (c.item) S.inv[c.item]--;
    await say(c.lines);
    addRel(c.af, c.st);
    if (c.id === 'cigpack') unlock('cig');
    if (c.go && !AI.task) startTask({ label: '담배 타임', spot: c.go, pose: 'smoke', min: 10, finish() { bubble(gd, '…후우. 살았다.', 2.5); endTask(); } });
  }
  async function pickAndRun(arr, title, sleeping) {
    if (sleeping) return wakeGrump();
    const list = arr.map(o => ({ label: o.label, sub: S.done[S.day + o.id] ? '오늘 이미 했다 (효과 줄어듦)' : '' }));
    list.push({ label: '그만두기', dim: true });
    const k = await choose(list, title);
    if (k >= arr.length) return;
    const o = arr[k], again = S.done[S.day + o.id];
    S.done[S.day + o.id] = 1;
    let lines = o.lines;
    if (!lines) { // 플러팅: 호감에 따라
      if (o.needSit && !gd.seat) { await say(['G:bored:서 있는 사람한테 어떻게 기대요. 앉아서 해요, 그런 건.']); return; }
      lines = S.gd.af >= 70 ? o.hi : S.gd.af >= 40 ? o.mid : o.lo;
    }
    if (again && Math.random() < 0.5) lines = [U.pick(['G:bored:그거 아까 했잖아요. 레퍼토리 좀 늘려요.', 'G:smirk:같은 수 두 번 안 통해요. 나 이런 거 선수예요.'])];
    await say(lines);
    addRel(again ? 0 : o.af, again ? Math.max(1, o.st) : o.st);
    if (o.fact && !again) unlock(o.fact);
  }
  function unlock(f) { if (S.facts[f]) return; S.facts[f] = 1; setTimeout(() => toast('📒 구달에 대해 새로 알았다'), 600); }

  // ---------------- 정보창 ----------------
  function openProfile() {
    const P = GD.PROFILE, st = stage(), bar = (v, c) => `<span class="bar"><i style="width:${v}%;background:${c}"></i></span>`;
    const facts = Object.keys(GD.FACTS).map(k => S.facts[k] ? `<li>${GD.FACTS[k]}</li>` : '<li class="lock">??? — 더 친해지거나 말을 걸어 보자</li>').join('');
    const sched = GD.SCHED.slice(1).map(([t, , a]) => `<li><b>${t}</b> ${a}</li>`).join('');
    const sheet = $('sheet');
    sheet.innerHTML = `<div class="sbody">
      <div class="shead"><canvas id="pfCv" width="88" height="120"></canvas><div><h2>${P.name} <small>${P.age}세 · ${P.gender} · ${P.height}cm</small></h2><p class="job">${P.job}</p><p>${fill(P.summary)}</p></div></div>
      <div class="stats"><div>💗 호감 ${S.gd.af} ${bar(S.gd.af, '#ff7aa2')}</div><div>💢 스트레스 ${S.gd.st} ${bar(S.gd.st, '#ff8a3a')}</div>
      <p class="stage">관계: <b>${st.name}</b> — ${fill(st.desc)}</p><p class="stage">지금: ${curActivity()}</p></div>
      <h3>외모</h3><ul>${P.looks.map(x => `<li>${x}</li>`).join('')}</ul>
      <h3>성격</h3><ul>${P.personality.map(x => `<li>${x}</li>`).join('')}</ul>
      <h3>스트레스 원인</h3><ul>${P.stress.map(x => `<li>${fill(x)}</li>`).join('')}</ul><p class="why">${P.why}</p>
      <h3>알아낸 것 (${Object.keys(S.facts).length}/${Object.keys(GD.FACTS).length})</h3><ul>${facts}</ul>
      <h3>구달의 하루</h3><ul class="sched">${sched}</ul>
      <button id="sheetClose" class="big">닫기</button></div>`;
    sheet.classList.remove('hidden'); Game.modal++;
    const cv = $('pfCv'), g = cv.getContext('2d'), f = PX.S.get(GD.APP, 'idle', 0, 'F', 'bored');
    g.imageSmoothingEnabled = false; g.drawImage(f.c, (cv.width - f.c.width * 2) / 2, 0, f.c.width * 2, f.c.height * 2);
    $('sheetClose').onclick = () => { sheet.classList.add('hidden'); Game.modal--; };
  }

  // ---------------- 맵 이동 ----------------
  function enterMap(id, x, y) {
    const p = Game.player;
    p.leaveSeat(); p.stop();
    Game.mapId = id; p.map = id; p.x = x; p.y = y;
    $('fade').classList.add('on'); setTimeout(() => $('fade').classList.remove('on'), 220);
    Game.enteredAt = performance.now();
    snapCam(); hud(); save();
    // 근처 이벤트 확인을 잠깐 늦춘다
    evCool = 4;
  }
  function leaveRoom() {
    const m = W.maps[Game.mapId], out = W.maps[m.def.parent], d = out.doors.find(d => d.to === m.id);
    enterMap(out.id, d.x + 0.5, d.y + 0.5); Game.player.dir = 0; Game.doorCool = performance.now() + 1200;
  }
  function enterBuilding(d) {
    if (d.closed) { toast(d.closedMsg || `🚧 ${d.name}`); return; }
    const m = W.maps[d.to]; enterMap(d.to, m.exit.x + 0.5, m.exit.y - 0.5); Game.player.dir = 2;
  }

  // ---------------- 플레이어 상호작용 ----------------
  const USE_LABEL = { bed: '🛏️ 눕기', sit: '🪑 앉기', fridge: '🧊 냉장고', kitchen: '🍳 주방', tv: '📺 TV', vanity: '💄 화장대', wardrobe: '👗 옷장', shop: '🛒 계산대', vending: '🥤 자판기', smoke: '🚬 재떨이', laundry: '👕 빨래 건조대', washer: '🫧 세탁기', sink: '🚰 싱크대', stall: '🍢 포장마차' };
  function interactables() {
    const m = W.maps[Game.mapId], list = [];
    if (gd.map === Game.mapId) list.push({ type: 'gd', a: gd, x: gd.x, y: gd.y, label: '💬 구달', fn: gudalMenu });
    for (const o of m.objs) {
      if (o.kind === 'furn' && (o.use || (o.seats && o.seats.length))) {
        const a = W.accessTile(m, o); if (!a) continue;
        list.push({ type: 'furn', o, x: a.x + 0.5, y: a.y + 0.5, ox: o.x + o.fw / 2, oy: o.y + o.fd / 2, label: USE_LABEL[o.use] || '🪑 앉기', fn: () => useFurn(o) });
      }
      if (o.kind === 'bld' && o.door) list.push({ type: 'door', o, x: o.door.x + 0.5, y: o.door.y + 0.5, label: o.door.closed ? `🚧 ${o.b.name}` : `🚪 ${o.b.name}`, fn: () => enterBuilding(m.doors.find(d => d.bld === o)) });
    }
    if (m.kind === 'in') list.push({ type: 'exit', x: m.exit.x + 0.5, y: m.exit.y + 0.5, label: '🚪 밖으로', fn: leaveRoom });
    return list;
  }
  function nearest() {
    const p = Game.player; let best = null, bd = 1.7;
    for (const it of interactables()) {
      const d = it.type === 'gd' ? U.dist(p.x, p.y, it.x, it.y) - 0.3 : it.type === 'furn' ? Math.min(U.dist(p.x, p.y, it.x, it.y), U.dist(p.x, p.y, it.ox, it.oy) - 0.6) : U.dist(p.x, p.y, it.x, it.y);
      if (d < bd) { bd = d; best = it; }
    }
    return best;
  }
  function goInteract(it) {
    const p = Game.player, m = W.maps[Game.mapId];
    if (!it) return;
    const close = it.type === 'gd' ? U.dist(p.x, p.y, it.a.x, it.a.y) < 1.8 : U.dist(p.x, p.y, it.x, it.y) < 0.8;
    if (close) return it.fn();
    const tx = it.type === 'gd' ? Math.floor(it.a.x) : Math.floor(it.x), ty = it.type === 'gd' ? Math.floor(it.a.y) : Math.floor(it.y);
    const allow = it.type === 'exit' ? (x, y) => x === m.exit.x && y === m.exit.y : undefined;
    if (it.type === 'gd') { const n = PX.Path.nearestWalkable(m, tx, ty + 1, 3) || [tx, ty]; p.goTo(m, n[0], n[1], () => it.fn()); }
    else if (it.type === 'door') p.goTo(m, Math.floor(it.x), Math.floor(it.y), () => it.fn());
    else p.goTo(m, tx, ty, () => it.fn(), allow ? { allow } : undefined);
  }
  async function useFurn(o) {
    const p = Game.player;
    if (o.use === 'bed') {
      if (o.fid === 'futon') { await say(gd.seat && gd.seat.obj === o ? ['G:angry:…거기 내 자리예요. 내 유일한 사유지.'] : ['N::구달의 간이 매트리스. 얇다. 베개에서 담배 냄새가 난다.', 'N::머리맡에 빚 상환 계획표가 테이프로 붙어 있다. 「D-1,038」']); return; }
      const night = S.min >= 21 * 60 || S.min < 5 * 60;
      const k = await choose([night ? '🌙 자고 내일 아침 7시에 일어나기' : '😴 한 시간 낮잠 자기', '그만두기'], '침대');
      if (k === 0) return sleep(night);
      return;
    }
    if (o.seats && o.seats.length && (o.use === 'sit' || o.use === 'tv' || !o.use)) {
      const seat = o.seats.filter(s => !s.by).sort((a, b) => U.dist(p.x, p.y, a.x, a.y) - U.dist(p.x, p.y, b.x, b.y))[0];
      if (!seat) { toast('빈자리가 없다'); return; }
      p.sitOn(seat);
      if (gd.seat && gd.seat.obj === o) { bubble(gd, U.pick(['…왜 굳이 옆에 앉아요.', '자리 넓은데.', '…TV 가리지 마요.']), 2.5); }
      return;
    }
    switch (o.use) {
      case 'fridge': await say([U.pick(['N::냉장고 안에 반찬통이 각 잡혀 줄 서 있다. 뚜껑마다 마스킹테이프로 날짜가 적혀 있다.', 'N::맥주 칸에 포스트잇: 「구달 거. 손대면 설거지 1주일」', 'N::김치찌개가 냄비째 들어 있다. 포스트잇: 「데워 먹어요. 끓이지 말고 데워.」'])]); break;
      case 'kitchen': await say(['N::프라이팬이 반짝반짝하다. 기름때 하나 없다.', gd.map === 'home' ? 'G:bored:주방 건들지 마요. 내 구역이에요.' : 'N::주방은 구달의 구역이다.']); break;
      case 'tv': toast('📺 드라마에서 조폭 보스가 정장을 입고 나온다.'); break;
      case 'vanity': toast('💄 거울 속의 ' + S.name + '. 오늘도 괜찮다.'); break;
      case 'wardrobe': await say(['N::옷장 한쪽에 다림질된 검정 메이드복 세 벌이 걸려 있다. 4XL 태그가 보인다.']); unlock('size'); break;
      case 'laundry': await say(['N::빨래가 칼같이 널려 있다. 양말이 색깔별로 정렬돼 있다.']); break;
      case 'washer': await say(['N::세탁기 위에 「레이스 넣지 마시오 — 구달」 이라고 써 붙어 있다.']); unlock('frill'); break;
      case 'sink': toast('🚰 물때 하나 없는 싱크대.'); break;
      case 'smoke': await say(['N::동네 유일한 재떨이. 꽁초 대부분이 같은 브랜드다.']); break;
      case 'stall': await say(['N::포장마차 사장님: 「그 큰 메이드 총각네 아가씨지? 떡볶이 서비스 줄게!」', 'N::구달이 이 동네에서 꽤 유명한 모양이다.']); break;
      case 'vending': toast('🥤 자판기 — 동전이 없다.'); break;
      case 'shop': return shop();
      default: toast('🔍 ' + (o.f.name || '물건'));
    }
  }
  async function shop() {
    const items = [{ id: 'milk', label: '🍌 바나나우유', sub: '구달과 나눠 먹을 수 있다' }, { id: 'cig', label: '🚬 담배 한 갑', sub: '구달 선물용 (제일 싼 거)' }, { label: '그만두기', dim: true }];
    const k = await choose(items, '편의점 알바생: 「어서 오세요~ 아, 곰 메이드 아저씨네…」');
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
    if (night) { if (S.min >= 5 * 60) S.day++; S.min = 7 * 60; addRel(0, -10); }
    else S.min += 60;
    gd.stop(); AI.task = null; AI.moving = false;
    const sc = schedNow(), sp = spot(sc.spot);
    if (sp) { gd.leaveSeat(); gd.map = sp.map; gd.x = sp.s.x; gd.y = sp.s.y; if (sp.s.seat) gd.sitOn(sp.s.seat); else gd.pose = ACT_POSE[sc.act] || 'idle'; }
    Game.player.leaveSeat();
    $('fade').classList.remove('on', 'long');
    Game.modal--;
    save(); hud();
    if (night) {
      toast(`🌅 ${S.day}일차 아침 · ${WX[weather()][0]} ${WX[weather()][1]}`);
      if (gd.map === 'home') Game.trigger(() => say([U.pick(GD.MORNING)]));
    }
  }

  // ---------------- 입력 ----------------
  function tapAt(sx, sy) {
    if (Game.modal) return;
    const m = W.maps[Game.mapId], p = Game.player, list = interactables();
    const pk = W.pick(sx, sy);
    if (pk) {
      if (pk.a === gd) return goInteract(list.find(i => i.type === 'gd'));
      if (pk.o) {
        const it = list.find(i => i.o === pk.o);
        if (it) return goInteract(it);
        if (pk.o.kind === 'bld') { toast(pk.o.closedMsg || `🏢 ${pk.o.b.name}`); return; }
      }
    }
    if (gd.map === Game.mapId && gd.screen) { const s = gd.screen; if (sx > s.x - 11 && sx < s.x + 11 && sy > s.top + 2 && sy < s.foot + 2) return goInteract(list.find(i => i.type === 'gd')); }
    const [wx, wy] = W.toWorld(sx, sy), tx = Math.floor(wx), ty = Math.floor(wy);
    if (m.kind === 'in' && tx === m.exit.x && ty === m.exit.y) return goInteract(list.find(i => i.type === 'exit'));
    p.leaveSeat();
    if (!p.goTo(m, tx, ty)) return;
    marker = { x: tx + 0.5, y: ty + 0.5, t: 0.6 };
  }
  let marker = null;
  const keys = {};
  function keyMove(dt) {
    const p = Game.player, m = W.maps[Game.mapId];
    let ix = 0, iy = 0;
    if (keys.ArrowUp || keys.KeyW) { ix -= 1; iy -= 1; }
    if (keys.ArrowDown || keys.KeyS) { ix += 1; iy += 1; }
    if (keys.ArrowLeft || keys.KeyA) { ix -= 1; iy += 1; }
    if (keys.ArrowRight || keys.KeyD) { ix += 1; iy -= 1; }
    p.kbMoving = false;
    if ((!ix && !iy) || Game.modal) return;
    if (p.seat) p.leaveSeat();
    p.stop();
    const l = Math.hypot(ix, iy), sp = (keys.ShiftLeft || keys.ShiftRight ? 5.2 : 3.4) * dt;
    const dx = ix / l * sp, dy = iy / l * sp;
    const ok = (x, y) => W.walkable(m, Math.floor(x), Math.floor(y)) || (m.kind === 'in' && Math.floor(x) === m.exit.x && Math.floor(y) === m.exit.y);
    if (ok(p.x + dx, p.y)) p.x += dx; if (ok(p.x, p.y + dy)) p.y += dy;
    p.dir = A.vecDir(dx, dy, p.dir); p.kbMoving = true;
    if (m.kind === 'in' && Math.floor(p.x) === m.exit.x && Math.floor(p.y) === m.exit.y && dy > 0 && performance.now() - Game.enteredAt > 700) leaveRoom();
    if (m.kind === 'out' && performance.now() > (Game.doorCool || 0)) for (const d of m.doors) {
      if (Math.abs(p.x - (d.x + 0.5)) < 0.8 && Math.abs(p.y - (d.y + 0.5)) < 0.8) { const o = d.bld, tx = Math.floor(p.x + dx * 8), ty = Math.floor(p.y + dy * 8); if (tx >= o.x && tx < o.x + o.fw && ty >= o.y && ty < o.y + o.fd) { Game.doorCool = performance.now() + 1500; enterBuilding(d); return; } }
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
    const el = document.createElement('div'); el.className = 'bubble'; el.textContent = fill(text);
    $('bubbles').appendChild(el);
    const b = { a, el, t: sec }; bubbles.push(b);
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
  Game.toast = toast;

  // ---------------- HUD ----------------
  function hud() {
    if (!S) return;
    const wd = WD[(S.startWd + S.day - 1) % 7];
    $('hTime').textContent = hhmm(S.min);
    $('hDate').textContent = `${S.day}일차 (${wd})`;
    const w = WX[weather()]; $('hWx').textContent = `${w[0]} ${w[1]}`;
    $('hLoc').textContent = PX.MAPS[Game.mapId].name;
    const act = curActivity(), here = gd && gd.map === Game.mapId;
    $('gdChip').innerHTML = `<b>구달</b> ${act}${here ? '' : ' <em>(다른 곳)</em>'}<span class="mini"><i class="af" style="width:${S.gd.af}%"></i></span><span class="mini"><i class="st" style="width:${S.gd.st}%"></i></span>`;
  }

  // ---------------- 카메라 ----------------
  const camF = { x: 0, y: 0 };
  function camTarget() {
    const p = Game.player, m = W.maps[Game.mapId];
    let [cx, cy] = PX.G.proj(p.x, p.y); cy -= 14;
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

  // ---------------- 이벤트 · 혼잣말 ----------------
  let evCool = 5;
  function ambient(dt) {
    const p = Game.player, here = gd.map === Game.mapId, d = here ? U.dist(p.x, p.y, gd.x, gd.y) : 99;
    AI.mutterT -= dt;
    if (here && d < 9 && AI.mutterT <= 0 && !Game.modal && !gd.path.length) {
      AI.mutterT = 18 + Math.random() * 22;
      const pool = GD.MUTTER[curActivity()] || ['…', '하아.', '씨… 프릴.'];
      bubble(gd, U.pick(pool), 3);
    }
    if (S.gd.st >= 80 && here && Math.random() < dt / 40 && !Game.modal) bubble(gd, U.pick(['…씨발.', '하… 참는다, 참아.', '빚만 아니었어도.']), 2.5);
    evCool -= dt;
    if (evCool > 0 || Game.modal || !here || d > 5 || gd.path.length) return;
    evCool = 3;
    for (const e of GD.EVENTS) {
      if (S.ev[S.day + e.id]) continue;
      if (S.min < e.when[0] || S.min > e.when[1]) continue;
      if (e.map && e.map !== Game.mapId) continue;
      if (Math.random() > 0.25) continue;
      S.ev[S.day + e.id] = 1;
      Game.trigger(() => say(e.lines));
      return;
    }
  }
  // 연기
  const smoke = [];
  function overlay(g) {
    if (gd.map === Game.mapId && gd.screen && (gd.tempPose || gd.pose) === 'smoke' && !gd.moving) {
      if (Math.random() < 0.25) smoke.push({ x: gd.screen.x + (PX.A && [true, false, false, true][gd.dir] ? -7 : 7), y: gd.screen.y + 14, t: 0 });
    }
    for (let i = smoke.length - 1; i >= 0; i--) {
      const s = smoke[i]; s.t += 1 / 60; s.y -= 0.35; s.x += Math.sin(s.t * 4) * 0.3;
      if (s.t > 1.6) { smoke.splice(i, 1); continue; }
      g.fillStyle = `rgba(220,220,225,${0.55 * (1 - s.t / 1.6)})`; g.fillRect(Math.round(s.x), Math.round(s.y), s.t > 0.8 ? 2 : 1, s.t > 0.8 ? 2 : 1);
    }
    if (marker && marker.t > 0) { const [x, y] = W.toScreen(marker.x, marker.y); g.fillStyle = `rgba(255,209,102,${marker.t})`; g.fillRect(x - 3, y - 1, 6, 2); g.fillRect(x - 1, y - 3, 2, 6); }
  }

  // ---------------- 루프 ----------------
  let last = performance.now(), saveT = 0, hudT = 0;
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (S && Game.player) {
      if (!Game.modal) {
        const before = S.min;
        S.min += dt; // 현실 1초 = 게임 1분
        if (S.min >= 1440) { S.min -= 1440; S.day++; toast(`📅 ${S.day}일차`); }
        if (Math.floor(before / 30) !== Math.floor(S.min / 30)) addRelQuiet(); // 30분마다 스트레스 자연 회복
      }
      keyMove(dt);
      for (const a of Game.actors) a.update(dt);
      aiTick(dt); ambient(dt);
      const [tx, ty] = camTarget(); const k = 1 - Math.pow(0.0015, dt);
      camF.x += (tx - camF.x) * k; camF.y += (ty - camF.y) * k; applyCam();
      if (marker) marker.t -= dt;
      const env = { season: season(), night: isNight(), min: S.min, weather: weather(), dt, low: false };
      W.render(W.maps[Game.mapId], Game.actors, env, { overlay });
      updBubbles(dt);
      const it = Game.modal ? null : Game.player.seat ? { label: '⬆️ 일어나기' } : nearest();
      const ab = $('actBtn'); if (it) { ab.textContent = it.label; ab.classList.remove('hidden'); } else ab.classList.add('hidden');
      hudT -= dt; if (hudT <= 0) { hudT = 0.5; hud(); }
      saveT += dt; if (saveT > 30) { saveT = 0; save(); }
    }
    requestAnimationFrame(loop);
  }
  function addRelQuiet() {
    const act = curActivity();
    const rest = /담배|TV|낮잠|취침/.test(act) ? 3 : 1;
    S.gd.st = U.clamp(S.gd.st - rest, 0, 100);
  }

  // ---------------- 시작 ----------------
  function start(state, fresh) {
    S = state;
    Game.mapId = S.map;
    Game.player = new A.Actor('me', GD.PLAYER_APP, { name: S.name, map: S.map, x: S.px, y: S.py, speed: 3.6 });
    gd = Game.gd = new A.Actor('gd', GD.APP, { name: '구달', map: S.gd.map, x: S.gd.x, y: S.gd.y, speed: 2.8 });
    gd.face = 'bored';
    Game.actors = [Game.player, gd];
    // 지금 일정 자리로 바로 보낸다
    const sc = schedNow(), sp = spot(sc.spot);
    if (sp) { gd.map = sp.map; gd.x = sp.s.x; gd.y = sp.s.y; if (sp.s.seat) gd.sitOn(sp.s.seat); else gd.pose = ACT_POSE[sc.act] || 'idle'; AI.activity = sc.act; }
    $('title').classList.add('hidden'); $('hud').classList.remove('hidden');
    W.resize(); snapCam(); hud();
    if (fresh) Game.trigger(async () => {
      await say(['N::전직 조폭 우두머리, 구달. 34세. 198cm.', 'N::도박으로 집 두 채와 차 세 대, 그리고 자존심을 날린 그는…', 'N::지금, {Y}의 집에서 프릴 달린 메이드복을 입고 있다.']);
      await say(['G:bored:…일어났어요? 아침 다 됐어요.', 'G:bored:뭘 그렇게 봐요. 메이드 처음 봐요?', 'G:smirk:…아, 이런 메이드는 처음이겠네.', 'G:normal:오늘도 잘 부탁드립니다, {호}. …심부름은 적당히.']);
      toast('💡 구달을 누르면 말 걸기 · 심부름 · 놀리기 · 플러팅을 할 수 있어요');
    });
    requestAnimationFrame(t => { last = t; });
  }
  function title() {
    const old = load();
    const box = $('titleBtns');
    box.innerHTML = '';
    const inp = $('nameIn'); inp.value = old ? old.name : '한예슬';
    const mk = (t, fn, cls) => { const b = document.createElement('button'); b.textContent = t; b.className = cls || 'big'; b.onclick = fn; box.appendChild(b); };
    if (old) mk(`▶ 이어하기 (${old.day}일차 ${hhmm(old.min)})`, () => start(old, false));
    mk(old ? '새로 시작' : '▶ 시작하기', () => { const n = (inp.value || '').trim().slice(0, 8) || '한예슬'; start(newState(n), true); }, old ? 'ghost' : 'big');
    // 타이틀 그림
    const cv = $('titleArt'), g = cv.getContext('2d');
    g.imageSmoothingEnabled = false;
    const f = PX.S.get(GD.APP, 'smoke', 1, 'F', 'bored'), f2 = PX.S.get(GD.PLAYER_APP, 'idle', 0, 'F', 'smile');
    g.clearRect(0, 0, cv.width, cv.height);
    g.drawImage(f.c, 40, 6, f.c.width * 3, f.c.height * 3);
    g.drawImage(f2.c, 160, 48, f2.c.width * 3, f2.c.height * 3);
  }

  function boot() {
    W.setCanvas($('game'));
    W.resize();
    window.addEventListener('resize', () => { W.resize(); if (Game.player) snapCam(); });
    const cv = $('game');
    let down = null;
    cv.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY }; });
    cv.addEventListener('pointerup', e => {
      if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 12) { down = null; return; }
      down = null;
      const r = cv.getBoundingClientRect();
      tapAt((e.clientX - r.left) / r.width * W.view.w, (e.clientY - r.top) / r.height * W.view.h);
    });
    $('dlg').addEventListener('click', () => advance && advance());
    window.addEventListener('keydown', e => {
      keys[e.code] = true;
      if (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyE') { if (advance) advance(); else if (!$('choices').classList.contains('hidden')) { /* 선택지는 숫자키 */ } else actionBtn(); e.preventDefault(); }
      if (/^Digit[1-9]$/.test(e.code)) { const bs = $('choices').querySelectorAll('button'); const b = bs[Number(e.code.slice(5)) - 1]; if (b && !$('choices').classList.contains('hidden')) b.click(); }
      if (e.code === 'Escape') { const bs = $('choices').querySelectorAll('button'); if (!$('choices').classList.contains('hidden') && bs.length) bs[bs.length - 1].click(); if (!$('sheet').classList.contains('hidden')) $('sheetClose').click(); }
    });
    window.addEventListener('keyup', e => { keys[e.code] = false; });
    window.addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
    $('actBtn').onclick = actionBtn;
    $('gdChip').onclick = () => { if (!Game.modal) openProfile(); };
    $('callBtn').onclick = async () => {
      if (Game.modal) return;
      if (gd.map === Game.mapId && U.dist(gd.x, gd.y, Game.player.x, Game.player.y) < 2.5) return gudalMenu();
      const k = await choose(['📣 "구달 씨~!" 불러서 오게 하기', '그만두기'], '구달 부르기');
      if (k !== 0) return;
      if (curActivity() === '취침') { toast('💤 구달은 자고 있다. 깨우려면 직접 가자.'); return; }
      if (AI.task) { toast('구달은 심부름 중이다.'); return; }
      addRel(0, 3);
      startTask({ label: '불려 오는 중', near: true, min: 4, pose: 'idle', finish() { endTask(); bubble(gd, U.pick(['불렀어요? 왜요.', '왜요. 또 뭔데요.', '…네네, 왔어요.']), 2.5); } });
      toast('📣 구달을 불렀다. 투덜대며 오는 중…');
    };
    $('zoomIn').onclick = () => { W.zoomBy(1); snapCam(); };
    $('zoomOut').onclick = () => { W.zoomBy(-1); snapCam(); };
    document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
    for (const id in PX.MAPS) W.build(id);
    $('loading').classList.add('hidden'); $('title').classList.remove('hidden');
    title();
    requestAnimationFrame(loop);
  }
  const ready = () => (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(boot);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready); else ready();
})();
