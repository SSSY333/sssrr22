/* 프로젝트 상태, 색상 계산, 이미지 출력, 검사 */
(function (G) {
  'use strict';
  const KTM = G.KTM = G.KTM || {};
  const S = KTM.spec;

  function randomId() { return 'mytheme' + Math.floor(1000 + Math.random() * 9000); }

  function defaultBubbleGen(side) {
    return side === 'send'
      ? { w: 40, h: 36, r: 16, tail: 6, tailY: 11, pt: 9, pl: 12, pb: 9, pr: 12, border: 0, borderColor: '#000000', fill: { link: 'sendBubble' } }
      : { w: 40, h: 36, r: 16, tail: 6, tailY: 11, pt: 9, pl: 12, pb: 9, pr: 12, border: 1, borderColor: '#EDEDED', fill: { link: 'recvBubble' } };
  }

  function defaults() {
    const id = randomId();
    const st = {
      v: 1,
      meta: {
        name: '나의 카카오톡 테마', author: '', version: '1.0.0', url: 'http://www.kakao.com',
        iosId: 'theme-' + id, pkg: 'com.kakao.talk.theme.theme_' + id, pkgLinked: true,
        versionCode: 1, versionName: '1.0.0', appName: '', strings: {},
      },
      palette: {}, colors: {}, images: {}, bubbles: {},
      gen: {
        iconFill: true, iconSize: 58, iconStroke: 1.7,
        tabbarLine: 0.08, adaptiveScale: 100, adaptiveFill: '#FFFFFF',
        splashText: true, splashIcon: true,
        bubbleSel: 'darken', bubbleSelAmount: 0.08,
        bubble: { send: defaultBubbleGen('send'), recv: defaultBubbleGen('recv') },
        bulletSize: 14, bulletRing: 1.6, bulletEmpty: { link: 'subText', alpha: 0.45 }, bulletFill: { link: 'accent', alpha: 1 },
        keypadPressed: { link: 'accent', alpha: 0.18 },
      },
    };
    for (const p of S.PALETTE) st.palette[p.k] = p.def;
    for (const c of S.COLORS) st.colors[c.id] = Object.assign({}, c.def);
    for (const a of S.ASSETS) st.images[a.id] = blankImage();
    for (const b of S.BUBBLES) st.bubbles[b.k] = { manual: false, capX: 0, capY: 0, ins: { t: 9, l: 12, b: 9, r: 12 }, scale: 100 };
    for (const s of S.STRINGS) st.meta.strings[s.k] = Object.assign({}, s.def);
    return st;
  }
  function blankImage() { return { src: null, fit: 'cover', zoom: 100, ox: 0, oy: 0, fill: '' }; }

  /* 이전 버전 프로젝트나 일부만 있는 데이터를 안전하게 채움 */
  function normalize(st) {
    const d = defaults();
    if (!st || typeof st !== 'object') return d;
    const out = d;
    Object.assign(out.meta, st.meta || {});
    out.meta.strings = Object.assign(d.meta.strings, (st.meta && st.meta.strings) || {});
    for (const k in out.palette) if (st.palette && /^#[0-9a-fA-F]{6}$/.test(st.palette[k])) out.palette[k] = st.palette[k];
    for (const k in out.colors) if (st.colors && st.colors[k]) out.colors[k] = sanitizeColor(st.colors[k], out.colors[k]);
    for (const k in out.images) if (st.images && st.images[k]) out.images[k] = Object.assign(blankImage(), st.images[k]);
    for (const k in out.bubbles) if (st.bubbles && st.bubbles[k]) {
      const b = st.bubbles[k];
      out.bubbles[k] = Object.assign(out.bubbles[k], b, { ins: Object.assign({}, out.bubbles[k].ins, b.ins || {}) });
    }
    if (st.gen) {
      const g = st.gen;
      Object.assign(out.gen, g, { bubble: { send: Object.assign(defaultBubbleGen('send'), g.bubble && g.bubble.send), recv: Object.assign(defaultBubbleGen('recv'), g.bubble && g.bubble.recv) } });
    }
    out.meta.versionCode = parseInt(out.meta.versionCode, 10) || 1;
    return out;
  }
  function sanitizeColor(v, fallback) {
    const o = {};
    if (v.link && S.PALETTE.some((p) => p.k === v.link)) o.link = v.link;
    else if (/^#[0-9a-fA-F]{6}$/.test(v.hex || '')) o.hex = v.hex.toUpperCase();
    else return Object.assign({}, fallback);
    o.alpha = Math.max(0, Math.min(1, isNaN(+v.alpha) ? 1 : +v.alpha));
    return o;
  }

  /* ---------- 색상 ---------- */
  function resolveRef(st, ref) {
    const hex = ref.link ? st.palette[ref.link] : ref.hex;
    return { hex: (hex || '#000000').toUpperCase(), alpha: ref.alpha === undefined ? 1 : +ref.alpha };
  }
  function color(st, id) {
    const v = st.colors[id];
    if (!v) throw new Error('색상 항목 없음: ' + id);
    const row = S.COLORS.find((c) => c.id === id);
    const r = resolveRef(st, v);
    if (row && !row.alpha) r.alpha = 1;
    return r;
  }
  function argb(c) { return ((Math.round(c.alpha * 255) << 24) | parseInt(c.hex.slice(1), 16)) >>> 0; }
  function cssColor(c) { return KTM.img.rgba(c.hex, c.alpha); }
  function androidColors(st) {
    const out = {};
    for (const row of S.COLORS) for (const n of row.and) out[n] = argb(color(st, row.id));
    return out;
  }

  /* ---------- 이미지 ---------- */
  const asset = (id) => S.ASSETS.find((a) => a.id === id);

  function srcFor(st, a) {
    const im = st.images[a.id];
    if (im && im.src) return { src: im.src, opt: im };
    if (a.fallback && st.images[a.fallback] && st.images[a.fallback].src) {
      const f = st.images[a.fallback];
      return { src: f.src, opt: a.id === 'splash_land' ? Object.assign({}, f, { fit: 'cover', ox: 0, oy: 0 }) : f };
    }
    return null;
  }

  async function bubbleBase(st, k) {
    const b = S.BUBBLES.find((x) => x.k === k);
    const a = asset('bubble_' + k);
    const im = st.images[a.id];
    const bs = st.bubbles[k];
    if (im && im.src) {
      const el = await KTM.img.loadImage(im.src);
      const sc = (bs.scale || 100) / 100;
      const w = Math.max(3, Math.round(el.naturalWidth * sc)), h = Math.max(3, Math.round(el.naturalHeight * sc));
      const c = KTM.img.canvas(w, h); c.getContext('2d').imageSmoothingQuality = 'high';
      c.getContext('2d').drawImage(el, 0, 0, w, h);
      return { canvas: c, capX: bs.capX, capY: bs.capY, ins: Object.assign({}, bs.ins), uploaded: true };
    }
    const g = st.gen.bubble[b.side];
    const fill = resolveRef(st, g.fill);
    const r = KTM.img.drawBubble(g, b.side, b.tail, KTM.img.rgba(fill.hex, fill.alpha === undefined ? 1 : fill.alpha), g.borderColor);
    if (bs.manual) { r.capX = bs.capX; r.capY = bs.capY; r.ins = Object.assign({}, bs.ins); }
    return r;
  }
  async function bubbleSelected(st, k, base) {
    const im = st.images['bubble_' + k + '_sel'];
    if (im && im.src) {
      const el = await KTM.img.loadImage(im.src);
      const c = KTM.img.canvas(base.canvas.width, base.canvas.height);
      const ctx = c.getContext('2d'); ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(el, 0, 0, c.width, c.height);
      return c;
    }
    if (st.gen.bubbleSel === 'darken') return KTM.img.darken(base.canvas, st.gen.bubbleSelAmount || 0.08);
    return base.canvas;
  }
  /* CSS / 9-patch 용 말풍선 정보 (pt) */
  async function bubbleInfo(st, k) {
    const b = await bubbleBase(st, k);
    return { capX: b.capX, capY: b.capY, insets: b.ins, W: b.canvas.width, H: b.canvas.height, canvas: b.canvas };
  }

  function gen(st, a, out, w, h) {
    const I = KTM.img;
    const c = I.canvas(w, h); const ctx = c.getContext('2d');
    const [kind, p1, p2] = a.gen.split(':');
    const P = st.palette;
    const ref = (r) => resolveRef(st, r);
    switch (kind) {
      case 'solid': { const col = color(st, p1); ctx.fillStyle = col.hex; ctx.fillRect(0, 0, w, h); break; }
      case 'tabbarBg': {
        const col = color(st, 'tabbar_bg'); ctx.fillStyle = col.hex; ctx.fillRect(0, 0, w, h);
        if (st.gen.tabbarLine > 0) { ctx.fillStyle = I.rgba(P.line, st.gen.tabbarLine); ctx.fillRect(0, 0, w, Math.max(1, Math.round(h / 70))); }
        break;
      }
      case 'tabIcon': {
        const sel = p2 === '1';
        const s = w * st.gen.iconSize / 100;
        I.drawGlyph(ctx, p1, (w - s) / 2, (h - s) / 2, s, sel ? P.tabIconSel : P.tabIcon, sel && st.gen.iconFill, st.gen.iconStroke);
        break;
      }
      case 'bullet': {
        const sel = p2 === '1';
        const u = w / 44; const r = st.gen.bulletSize * u / 2;
        ctx.beginPath(); ctx.arc(w / 2, h / 2, r, 0, Math.PI * 2);
        if (sel) { const f = ref(st.gen.bulletFill); ctx.fillStyle = I.rgba(f.hex, f.alpha); ctx.fill(); }
        else {
          const e = ref(st.gen.bulletEmpty); const lw = st.gen.bulletRing * u;
          ctx.beginPath(); ctx.arc(w / 2, h / 2, r - lw / 2, 0, Math.PI * 2);
          ctx.lineWidth = lw; ctx.strokeStyle = I.rgba(e.hex, e.alpha); ctx.stroke();
        }
        break;
      }
      case 'keypadPressed': {
        const f = ref(st.gen.keypadPressed);
        ctx.beginPath(); ctx.arc(w / 2, h / 2, w * 0.46, 0, Math.PI * 2); ctx.fillStyle = I.rgba(f.hex, f.alpha); ctx.fill(); break;
      }
      case 'profile': {
        ctx.fillStyle = I.mix(P.accent, '#FFFFFF', 0.62); ctx.fillRect(0, 0, w, h);
        const s = w * 0.62; I.drawGlyph(ctx, 'person', (w - s) / 2, h * 0.2, s, '#FFFFFF', true, 0.01); break;
      }
      case 'addFriend': {
        const s = h * 0.62; ctx.globalAlpha = p1 === '1' ? 0.45 : 1;
        I.drawGlyph(ctx, 'addfriend', (w - s) / 2, (h - s) / 2, s, P.text, false, 1.6); ctx.globalAlpha = 1; break;
      }
      case 'themeIcon': {
        const g = ctx.createLinearGradient(0, 0, w, h);
        g.addColorStop(0, I.mix(P.accent, '#FFFFFF', 0.25)); g.addColorStop(1, P.accent);
        ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
        const s = w * 0.56; I.drawGlyph(ctx, 'bubble', (w - s) / 2, (h - s) / 2 + w * 0.02, s, '#FFFFFF', true, 0.01);
        break;
      }
      case 'splash': case 'splashLand': break; // renderSplash 에서 처리
      default: throw new Error('알 수 없는 생성기: ' + a.gen);
    }
    return c;
  }

  async function renderIconSquare(st, size) {
    const a = asset('icon');
    const s = srcFor(st, a);
    if (s) {
      const c = KTM.img.canvas(size, size);
      KTM.img.drawFit(c.getContext('2d'), await KTM.img.loadImage(s.src), size, size, s.opt);
      return c;
    }
    return gen(st, a, null, size, size);
  }

  async function renderSplash(st, w, h) {
    const I = KTM.img; const P = st.palette;
    const c = I.canvas(w, h); const ctx = c.getContext('2d');
    const bg = color(st, 'main_bg'); ctx.fillStyle = bg.hex; ctx.fillRect(0, 0, w, h);
    const mainSrc = srcFor(st, asset('main_bg'));
    if (mainSrc) I.drawFit(ctx, await I.loadImage(mainSrc.src), w, h, Object.assign({}, mainSrc.opt, { fit: 'cover' }));
    const m = Math.min(w, h);
    let y = h / 2 - m * 0.1;
    if (st.gen.splashIcon) {
      const s = Math.round(m * 0.26);
      const ic = await renderIconSquare(st, s);
      ctx.save(); I.roundRect(ctx, (w - s) / 2, y - s / 2, s, s, s * 0.23); ctx.clip(); ctx.drawImage(ic, (w - s) / 2, y - s / 2); ctx.restore();
      y += s / 2 + m * 0.07;
    }
    if (st.gen.splashText) {
      ctx.fillStyle = P.text; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = `700 ${Math.round(m * 0.05)}px "Pretendard", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif`;
      ctx.fillText(st.meta.name || '', w / 2, y, w * 0.9);
    }
    return c;
  }

  /* 한 출력물 렌더 (sf: 미리보기 축소 비율) */
  async function renderOut(st, a, out, sf) {
    sf = sf || 1;
    if (a.kind === 'bubble') {
      const base = await bubbleBase(st, a.bubble);
      return a.selectedOf ? bubbleSelected(st, a.bubble, base) : base.canvas;
    }
    const w = Math.max(1, Math.round(out.w * sf)), h = Math.max(1, Math.round(out.h * sf));
    if (out.adaptive === 'fg') return KTM.img.canvas(w, h);
    if (a.id === 'icon') {
      if (out.adaptive === 'bg') {
        const c = KTM.img.canvas(w, h); const ctx = c.getContext('2d');
        ctx.fillStyle = st.gen.adaptiveFill || '#FFFFFF'; ctx.fillRect(0, 0, w, h);
        const s = Math.round(w * (st.gen.adaptiveScale || 100) / 100);
        ctx.drawImage(await renderIconSquare(st, s), (w - s) / 2, (h - s) / 2);
        return c;
      }
      const ic = await renderIconSquare(st, w);
      if (!out.opaque) return ic;
      const c = KTM.img.canvas(w, h); const ctx = c.getContext('2d');
      ctx.fillStyle = st.gen.adaptiveFill || '#FFFFFF'; ctx.fillRect(0, 0, w, h); ctx.drawImage(ic, 0, 0);
      return c;
    }
    const s = srcFor(st, a);
    if (s) {
      const c = KTM.img.canvas(w, h);
      KTM.img.drawFit(c.getContext('2d'), await KTM.img.loadImage(s.src), w, h, s.opt);
      return c;
    }
    if (a.gen === 'splash' || a.gen === 'splashLand') return renderSplash(st, w, h);
    return gen(st, a, out, w, h);
  }

  function toPng(c) {
    return new Promise((res, rej) => c.toBlob((b) => {
      if (!b) return rej(new Error('PNG 만들기 실패 (이미지가 너무 큽니다)'));
      b.arrayBuffer().then((ab) => res(new Uint8Array(ab)), rej);
    }, 'image/png'));
  }

  /* ---------- 검사 ---------- */
  async function validate(st) {
    const errs = [], warns = [];
    const m = st.meta;
    if (!m.name.trim()) errs.push('테마 이름을 입력하세요.');
    if (m.name.length > 60) warns.push('테마 이름이 깁니다 (60자 이하 권장).');
    if (!m.author.trim()) warns.push('제작자 이름이 비어 있습니다.');
    if (!m.version.trim()) errs.push('iOS 테마 버전을 입력하세요.');
    if (!/^[A-Za-z0-9._-]{3,80}$/.test(m.iosId)) errs.push('iOS 테마 ID 는 영문·숫자·. _ - 만 쓸 수 있습니다 (3~80자).');
    if (!KTM.PKG_RE.test(m.pkg)) errs.push('안드로이드 패키지 이름 형식이 올바르지 않습니다 (예: com.kakao.talk.theme.mytheme).');
    else if (!m.pkg.startsWith('com.kakao.talk.theme.')) warns.push('안드로이드 패키지 이름은 보통 com.kakao.talk.theme. 으로 시작합니다.');
    const vc = Number(m.versionCode);
    if (!Number.isInteger(vc) || vc < 1 || vc > 2100000000) errs.push('안드로이드 버전 코드는 1 이상의 정수여야 합니다.');
    if (!String(m.versionName).trim()) errs.push('안드로이드 버전 이름을 입력하세요.');
    for (const s of S.STRINGS) if (!String((m.strings[s.k] || {}).def || '').trim()) errs.push(s.label + ' (기본) 이 비어 있습니다.');
    for (const a of S.ASSETS) {
      const im = st.images[a.id];
      if (im && im.src) { try { await KTM.img.loadImage(im.src); } catch (e) { errs.push(a.label + ': 이미지를 읽을 수 없습니다.'); } }
    }
    for (const b of S.BUBBLES) {
      let info;
      try { info = await bubbleInfo(st, b.k); } catch (e) { errs.push(b.label + ': ' + e.message); continue; }
      const Wp = info.W / 3, Hp = info.H / 3;
      const nm = b.label;
      if (info.W < 6 || info.H < 6) errs.push(nm + ': 이미지가 너무 작습니다.');
      if (info.W > 1200 || info.H > 1200) warns.push(nm + ': 이미지가 매우 큽니다 (' + info.W + '×' + info.H + 'px). 말풍선은 보통 300px 이하입니다.');
      if (!(info.capX >= 1 && info.capX * 3 + 3 <= info.W - 1)) errs.push(nm + ': 늘어나는 위치(가로)가 이미지 밖입니다. 1 ~ ' + Math.floor((info.W - 4) / 3) + ' 사이로 지정하세요.');
      if (!(info.capY >= 1 && info.capY * 3 + 3 <= info.H - 1)) errs.push(nm + ': 늘어나는 위치(세로)가 이미지 밖입니다. 1 ~ ' + Math.floor((info.H - 4) / 3) + ' 사이로 지정하세요.');
      const I = info.insets;
      if ([I.t, I.l, I.b, I.r].some((v) => !(v >= 0) || !Number.isFinite(+v))) errs.push(nm + ': 글자 여백은 0 이상의 숫자여야 합니다.');
      if (I.l + I.r >= Wp + 200 || I.t + I.b >= Hp + 200) warns.push(nm + ': 글자 여백이 너무 큽니다.');
      [info.capX, info.capY, I.t, I.l, I.b, I.r].forEach((v) => { if (!Number.isInteger(+v)) warns.push(nm + ': 위치·여백은 정수(pt)로 반올림됩니다.'); });
    }
    return { errs: [...new Set(errs)], warns: [...new Set(warns)] };
  }

  /* ---------- 전체 출력 ---------- */
  async function exportFiles(st, platforms, progress) {
    const ios = new Map(), and = new Map();
    const say = progress || (() => {});
    const bubbleCache = {};
    for (const b of S.BUBBLES) bubbleCache[b.k] = await bubbleInfo(st, b.k);
    const list = [];
    for (const a of S.ASSETS) for (const o of a.outs) if (platforms[o.p]) list.push([a, o]);
    let n = 0;
    const memo = new Map();
    for (const [a, o] of list) {
      n++; if (n % 6 === 0) say(`이미지 만드는 중 ${n}/${list.length}`);
      const key = a.id + '|' + o.w + 'x' + o.h + '|' + (o.adaptive || '') + (o.opaque ? 'o' : '');
      let png = memo.get(key);
      if (!png) { png = await toPng(await renderOut(st, a, o, 1)); memo.set(key, png); }
      if (o.nine === 'bubble') {
        const bi = bubbleCache[a.bubble];
        const cx = Math.round(bi.capX) * 3, cy = Math.round(bi.capY) * 3;
        const I = bi.insets; const r3 = (v) => Math.max(0, Math.round(v)) * 3;
        png = KTM.png9.ninePatch(png, { xDivs: [cx, cx + 3], yDivs: [cy, cy + 3], padding: [r3(I.l), r3(I.r), r3(I.t), r3(I.b)] });
      } else if (o.nine === 'tabbar') {
        png = KTM.png9.ninePatch(png, { xDivs: [], yDivs: [o.h - 10, o.h - 9], padding: [0, 0, 0, 0] });
      }
      (o.p === 'ios' ? ios : and).set(o.path, png);
    }
    return { ios, and, bubbles: bubbleCache };
  }

  function cssModel(st, bubbles) {
    return {
      meta: { name: st.meta.name, version: st.meta.version, url: st.meta.url, author: st.meta.author || st.meta.name, id: st.meta.iosId },
      color: (id) => color(st, id),
      bubble: (k) => ({ capX: Math.round(bubbles[k].capX), capY: Math.round(bubbles[k].capY), insets: mapObj(bubbles[k].insets, Math.round) }),
    };
  }
  function mapObj(o, f) { const r = {}; for (const k in o) r[k] = f(o[k]); return r; }

  function androidStrings(st) {
    const m = st.meta;
    const name = (m.appName || m.name).trim();
    const out = { app_name: { def: name }, theme_title: { def: m.name.trim() } };
    for (const s of S.STRINGS) out[s.k] = Object.assign({}, m.strings[s.k]);
    return out;
  }

  KTM.model = { defaults, normalize, blankImage, color, resolveRef, argb, cssColor, androidColors, asset, renderOut, renderIconSquare, bubbleBase, bubbleInfo, toPng, validate, exportFiles, cssModel, androidStrings, randomId, defaultBubbleGen };
})(typeof window !== 'undefined' ? window : globalThis);
