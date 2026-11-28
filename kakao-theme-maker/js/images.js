/* 이미지 렌더링: 업로드 이미지 맞춤 + 기본 이미지 자동 생성 (브라우저 전용) */
(function (G) {
  'use strict';
  const KTM = G.KTM = G.KTM || {};

  /* ---------- 공용 ---------- */
  const imgCache = new Map();
  function loadImage(src) {
    if (imgCache.has(src)) return imgCache.get(src);
    const p = new Promise((res, rej) => {
      const im = new Image();
      im.onload = () => res(im);
      im.onerror = () => rej(new Error('이미지를 읽을 수 없습니다'));
      im.src = src;
    });
    imgCache.set(src, p);
    p.catch(() => imgCache.delete(src));
    return p;
  }

  function canvas(w, h) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h));
    return c;
  }
  function rgba(hex, a) {
    const n = parseInt(hex.slice(1), 16);
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a === undefined ? 1 : a})`;
  }
  function mix(hex, other, t) {
    const a = parseInt(hex.slice(1), 16), b = parseInt(other.slice(1), 16);
    const ch = (s) => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t);
    return '#' + ((1 << 24) | (ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).slice(1);
  }
  function luminance(hex) {
    const n = parseInt(hex.slice(1), 16);
    const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    return 0.2126 * f((n >> 16) & 255) + 0.7152 * f((n >> 8) & 255) + 0.0722 * f(n & 255);
  }
  function roundRect(ctx, x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.arcTo(x + w, y, x + w, y + r, r);
    ctx.lineTo(x + w, y + h - r); ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
    ctx.lineTo(x + r, y + h); ctx.arcTo(x, y + h, x, y + h - r, r);
    ctx.lineTo(x, y + r); ctx.arcTo(x, y, x + r, y, r); ctx.closePath();
  }

  /* 업로드 이미지를 w×h 에 맞춰 그리기 */
  function drawFit(ctx, im, w, h, o) {
    o = o || {};
    if (o.fill) { ctx.fillStyle = o.fill; ctx.fillRect(0, 0, w, h); }
    const iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height;
    const zoom = (o.zoom || 100) / 100;
    let dw, dh;
    const fit = o.fit || 'cover';
    if (fit === 'stretch') { dw = w * zoom; dh = h * zoom; }
    else {
      const s = fit === 'contain' ? Math.min(w / iw, h / ih) : fit === 'original' ? (o.scaleRef || 1) : Math.max(w / iw, h / ih);
      dw = iw * s * zoom; dh = ih * s * zoom;
    }
    // ox, oy: -100(왼쪽/위 끝) ~ 100(오른쪽/아래 끝)
    const ox = (o.ox || 0) / 100, oy = (o.oy || 0) / 100;
    const x = (w - dw) / 2 - ox * Math.abs(w - dw) / 2 * (dw > w ? 1 : -1);
    const y = (h - dh) / 2 - oy * Math.abs(h - dh) / 2 * (dh > h ? 1 : -1);
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(im, x, y, dw, dh);
  }

  /* ---------- 기본 아이콘 (24×24 좌표) ---------- */
  const GLYPH = {
    friends: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M4.5 20c0-3.6 3.4-6 7.5-6s7.5 2.4 7.5 6z',
    chats: 'M12 4.5c-4.7 0-8.5 2.9-8.5 6.6 0 2.3 1.5 4.3 3.7 5.5L6.4 20l3.6-2.1c.6.1 1.3.2 2 .2 4.7 0 8.5-3 8.5-6.6S16.7 4.5 12 4.5z',
    now: 'M12 3.5l2.1 6.4 6.4 2.1-6.4 2.1L12 20.5l-2.1-6.4L3.5 12l6.4-2.1z',
    shopping: 'M5.5 8.5h13l-1 11.5h-11z M9 8.5V7a3 3 0 0 1 6 0v1.5',
    more: 'M6 12m-1.6 0a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0-3.2 0 M12 12m-1.6 0a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0-3.2 0 M18 12m-1.6 0a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0-3.2 0',
    call: 'M7 4h2.6l1.3 4-2 1.4a10.5 10.5 0 0 0 5.7 5.7l1.4-2 4 1.3V17a2.5 2.5 0 0 1-2.7 2.5A15 15 0 0 1 4.5 6.7 2.5 2.5 0 0 1 7 4z',
    local: 'M12 20.5s-6.5-5.8-6.5-10.3a6.5 6.5 0 0 1 13 0c0 4.5-6.5 10.3-6.5 10.3z M12 12.4a2.3 2.3 0 1 0 0-4.6 2.3 2.3 0 0 0 0 4.6z',
    piccoma: 'M4.5 6A1.5 1.5 0 0 1 6 4.5h5V19H6a1.5 1.5 0 0 1-1.5-1.5z M13 4.5h5A1.5 1.5 0 0 1 19.5 6v11.5A1.5 1.5 0 0 1 18 19h-5z',
    bubble: 'M12 4.5c-4.7 0-8.5 2.9-8.5 6.6 0 2.3 1.5 4.3 3.7 5.5L6.4 20l3.6-2.1c.6.1 1.3.2 2 .2 4.7 0 8.5-3 8.5-6.6S16.7 4.5 12 4.5z',
    person: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M4.5 20c0-3.6 3.4-6 7.5-6s7.5 2.4 7.5 6z',
    addfriend: 'M10 11.5a3.6 3.6 0 1 0 0-7.2 3.6 3.6 0 0 0 0 7.2z M3.5 19c0-3.2 2.9-5.4 6.5-5.4s6.5 2.2 6.5 5.4z M18.5 6.5v6 M15.5 9.5h6',
  };
  function drawGlyph(ctx, name, x, y, size, color, filled, lw) {
    const p = new Path2D(GLYPH[name]);
    ctx.save(); ctx.translate(x, y); ctx.scale(size / 24, size / 24);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    if (filled || name === 'more') { ctx.fillStyle = color; ctx.fill(p); }
    if (name !== 'more') { ctx.strokeStyle = color; ctx.lineWidth = lw || 1.7; ctx.stroke(p); }
    ctx.restore();
  }

  /* ---------- 말풍선 기본 그림 ---------- */
  /* 반환: { canvas, capX, capY, ins:{t,l,b,r} } — 단위 pt, 그림은 @3x */
  function bubbleGeometry(g, side, tail) {
    const tw = g.tail;                       // 꼬리 공간(pt) — 이어지는 말풍선도 같은 폭의 빈 공간을 둬 줄을 맞춤
    const W = g.w + tw, Hh = g.h;
    const bodyX = side === 'send' ? 0 : tw;
    return { W, H: Hh, bodyX, tw, drawTail: tail };
  }
  function drawBubble(g, side, tail, fillHex, borderHex) {
    const geo = bubbleGeometry(g, side, tail);
    const S = 3;
    const c = canvas(geo.W * S, geo.H * S); const ctx = c.getContext('2d');
    ctx.scale(S, S);
    const bw = g.border || 0;
    const x = geo.bodyX + bw / 2, y = bw / 2, w = g.w - bw, h = g.h - bw;
    const path = new Path2D();
    const r = Math.min(g.r, w / 2, h / 2);
    // 몸통
    path.moveTo(x + r, y); path.lineTo(x + w - r, y); path.arcTo(x + w, y, x + w, y + r, r);
    path.lineTo(x + w, y + h - r); path.arcTo(x + w, y + h, x + w - r, y + h, r);
    path.lineTo(x + r, y + h); path.arcTo(x, y + h, x, y + h - r, r);
    path.lineTo(x, y + r); path.arcTo(x, y, x + r, y, r); path.closePath();
    // 꼬리
    const tp = new Path2D();
    if (tail && geo.tw > 0) {
      const ty = Math.min(g.tailY, h - r - 2);
      const t = geo.tw, sgn = side === 'send' ? 1 : -1, ex = side === 'send' ? x + w : x;
      // 꼬리 시작·끝을 몸통 안쪽에 두어 틈이 생기지 않게 함 (겹친 부분의 테두리는 채우기로 덮임)
      tp.moveTo(ex - sgn * 6, ty - 3);
      tp.quadraticCurveTo(ex + sgn * t * 0.3, ty - 5, ex + sgn * (t - bw / 2), ty - 8);
      tp.quadraticCurveTo(ex + sgn * t * 0.4, ty + 1, ex - sgn * 4, ty + 6);
      tp.closePath();
    }
    if (bw > 0) {
      ctx.lineWidth = bw; ctx.strokeStyle = borderHex; ctx.lineJoin = 'round';
      ctx.stroke(path); if (tail) ctx.stroke(tp);
    }
    ctx.fillStyle = fillHex; ctx.fill(path); if (tail) ctx.fill(tp);
    const capX = Math.round(geo.bodyX + g.w / 2), capY = Math.round(g.h / 2);
    const tailSide = geo.tw;
    const ins = side === 'send'
      ? { t: g.pt, l: g.pl, b: g.pb, r: g.pr + tailSide }
      : { t: g.pt, l: g.pl + tailSide, b: g.pb, r: g.pr };
    return { canvas: c, capX, capY, ins };
  }

  function darken(src, amount) {
    const c = canvas(src.width, src.height); const ctx = c.getContext('2d');
    ctx.drawImage(src, 0, 0);
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = `rgba(0,0,0,${amount})`; ctx.fillRect(0, 0, c.width, c.height);
    return c;
  }

  KTM.img = { loadImage, canvas, rgba, mix, luminance, roundRect, drawFit, drawGlyph, drawBubble, darken, GLYPH };
})(typeof window !== 'undefined' ? window : globalThis);
