// 캐릭터: 이동 · 앉기 · 프레임 선택
'use strict';
MG.A = (() => {
  const DIR_FLIP = [true, false, false, true]; // S E N W
  const DIR_VIEW = ['F', 'F', 'B', 'B'];
  function vecDir(dx, dy, cur) {
    const sx = dx - dy, sy = dx + dy;
    if (Math.abs(sx) < 0.001 && Math.abs(sy) < 0.001) return cur;
    if (sy > 0.001) return sx >= 0 ? 1 : 0;
    if (sy < -0.001) return sx >= 0 ? 2 : 3;
    return sx > 0 ? 1 : 0;
  }
  class Actor {
    constructor(id, app, o = {}) {
      Object.assign(this, { id, app, name: o.name || id, map: o.map || null, x: o.x || 0, y: o.y || 0, z: 0, dir: 0, path: [], speed: o.speed || 3.2,
        pose: 'idle', seat: null, face: 'normal', t: Math.random() * 10, tempPose: null, poseUntil: 0, big: !!app.big, blinkT: 2 + Math.random() * 3 });
    }
    stop() { this.path = []; this.onArrive = null; }
    walkPath(path, onArrive) {
      this.leaveSeat();
      this.path = path ? path.map(([x, y]) => [x + 0.5, y + 0.5]) : [];
      this.onArrive = onArrive || null;
      if (!path) return false;
      if (!path.length && onArrive) { this.onArrive = null; onArrive(); }
      return true;
    }
    goTo(m, tx, ty, onArrive, opt) {
      const tgt = MG.Path.nearestWalkable(m, tx, ty, 5);
      if (!tgt) return false;
      const p = MG.Path.find(m, Math.floor(this.x), Math.floor(this.y), tgt[0], tgt[1], opt);
      if (!p) return false;
      return this.walkPath(p, onArrive);
    }
    sitOn(seat) {
      if (seat.by && seat.by !== this.id) return false;
      this.leaveSeat();
      seat.by = this.id; this.seat = seat;
      this.x = seat.x; this.y = seat.y; this.z = seat.z; this.dir = seat.dir;
      this.pose = seat.obj.use === 'bed' ? 'lie' : 'sit';
      return true;
    }
    leaveSeat() {
      if (!this.seat) return;
      const m = MG.W.maps[this.map], o = this.seat.obj;
      if (this.seat.by === this.id) this.seat.by = null;
      this.seat = null; this.z = 0;
      if (m) { const a = MG.W.accessTile(m, o); if (a) { this.x = a.x + 0.5; this.y = a.y + 0.5; } }
      if (this.pose === 'sit' || this.pose === 'lie') this.pose = 'idle';
    }
    doPose(p, sec, face) { this.tempPose = p; this.poseUntil = performance.now() + sec * 1000; this.tempFace = face || null; }
    update(dt) {
      this.t += dt;
      this.blinkT -= dt; if (this.blinkT < -0.15) this.blinkT = 2 + Math.random() * 4;
      if (this.tempPose && performance.now() > this.poseUntil) { this.tempPose = null; this.tempFace = null; }
      if (this.path.length) {
        const [nx, ny] = this.path[0];
        const dx = nx - this.x, dy = ny - this.y, d = Math.hypot(dx, dy), sp = this.speed;
        if (d < sp * dt + 0.001) {
          this.x = nx; this.y = ny; this.path.shift();
          if (!this.path.length) { this.moving = false; if (this.onArrive) { const f = this.onArrive; this.onArrive = null; f(); } }
        } else { this.x += dx / d * sp * dt; this.y += dy / d * sp * dt; this.dir = vecDir(dx, dy, this.dir); this.moving = true; }
      } else this.moving = this.kbMoving || false;
    }
    frameInfo() {
      let pose = this.tempPose || this.pose, fr = 0;
      if (this.carrying && !this.tempPose && pose !== 'sit' && pose !== 'lie') { pose = this.moving ? 'walkcarry' : 'carrydog'; fr = this.moving ? Math.floor(this.t * 8) % 4 : 0; }
      else if (this.moving && !this.tempPose) { pose = 'walk'; fr = Math.floor(this.t * 8) % 4; }
      else if (pose === 'idle' || pose === 'stand') { pose = 'idle'; fr = Math.floor(this.t * 1.6) % 2; }
      else if (['work', 'eat', 'wave', 'carry', 'pat', 'smoke'].includes(pose)) fr = Math.floor(this.t * 3) % 2;
      let face = this.tempFace || this.face;
      if ((face === 'normal' || face === 'bored') && this.blinkT < 0) face = 'sleep';
      if (pose === 'lie') face = 'sleep';
      let view = DIR_VIEW[this.dir], flip = DIR_FLIP[this.dir];
      if (this.app.critter) flip = !flip;
      if (pose === 'lie' || pose === 'smoke') { view = 'F'; flip = pose === 'smoke' ? DIR_FLIP[this.dir] : this.dir % 2 === 1; } // 누울 땐 침대 축(+y → 왼쪽 아래, +x → 오른쪽 아래)
      const f = MG.S.get(this.app, pose, fr, view, face);
      return { c: f.c, ax: flip && pose === 'lie' ? f.c.width - f.ax : f.ax, ay: f.ay, headY: f.headY, flip };
    }
  }
  return { Actor, vecDir };
})();
