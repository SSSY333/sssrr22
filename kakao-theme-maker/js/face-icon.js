/* 얼굴 아이콘 메이커: 사진을 모양대로 오려 투명 PNG 아이콘을 만듦 (테마 메이커의 "얼굴 아이콘" 탭) */
(function (G) {
  'use strict';
  const KTM = G.KTM = G.KTM || {};
  const FI = {};
  const MARKUP = '<div class="studio">\n    <section class="board" aria-label="작업판">\n      <div class="stage" id="fi-stage">\n        <canvas id="fi-view" width="720" height="720" aria-label="미리보기"></canvas>\n        <div class="drop" id="fi-drop"><div><b>사진을 올려 주세요</b>여기에 끌어다 놓거나 아래 버튼을 누르세요.<br>아래 예시 아이콘을 눌러 바로 만들어 볼 수도 있어요.</div></div>\n      </div>\n      <p class="hint" id="fi-hint">사진을 끌어서 위치를, 마우스 휠이나 두 손가락으로 크기를 맞추세요.</p>\n      <div class="row">\n        <label class="btn wide filebtn" for="fi-file" id="fi-btnPick" tabindex="0" role="button">사진 올리기</label>\n        <button class="btn" id="fi-btnFace" type="button" hidden>얼굴 자동 맞추기</button>\n        <button class="btn" id="fi-btnReset" type="button">위치 처음으로</button>\n      </div>\n      <input type="file" id="fi-file" accept="image/*" class="vis-hidden">\n      <textarea id="fi-pasteBox" class="pastebox" rows="1" placeholder="사진 선택 창이 안 열리면: 사진을 복사한 뒤 여기를 길게 눌러(또는 Ctrl+V) 붙여넣기" aria-label="사진 붙여넣기 칸"></textarea>\n      <div class="row">\n        <label for="fi-outSize" class="sub">저장 크기</label>\n        <select id="fi-outSize">\n          <option value="132">132 px (비밀번호 칸)</option>\n          <option value="256">256 px</option>\n          <option value="512" selected>512 px (탭 아이콘·프로필)</option>\n          <option value="1024">1024 px (테마 아이콘·크게)</option>\n        </select>\n        <button class="btn wide" id="fi-btnSave" type="button">PNG 저장</button>\n        <button class="btn primary wide" id="fi-btnUse" type="button">테마에 넣기</button>\n      </div>\n    </section>\n\n    <div class="fi-ctl">\n      <section class="group" aria-labelledby="fi-h-shape">\n        <h2 id="fi-h-shape">모양</h2>\n        <div class="shapes" id="fi-shapes"></div>\n      </section>\n\n      <section class="group" aria-labelledby="fi-h-photo">\n        <h2 id="fi-h-photo">사진 맞추기</h2>\n        <div class="ctrl"><label for="fi-zoom">확대</label><input type="range" id="fi-zoom" min="20" max="500" value="100"><output id="fi-zoomOut">100%</output></div>\n        <div class="ctrl"><label for="fi-rot">회전</label><input type="range" id="fi-rot" min="-180" max="180" value="0"><output id="fi-rotOut">0°</output></div>\n        <label class="check"><input type="checkbox" id="fi-flip"> 좌우 뒤집기 (도트 고양이를 왼쪽으로 보게 할 때도)</label>\n        <div class="row"><span class="sub">모양 안 바탕색</span><div class="swatches" id="fi-fillSw"></div><input type="color" id="fi-fillPick" value="#ffe3ec" aria-label="바탕색 직접 고르기"></div>\n        <p class="sub">바탕색은 사진이 모양을 다 채우지 못할 때나 예시 아이콘 뒤에 보여요.</p>\n      </section>\n\n      <section class="group" aria-labelledby="fi-h-border">\n        <h2 id="fi-h-border">테두리</h2>\n        <div class="chips" id="fi-borderStyle" role="group" aria-label="테두리 종류"></div>\n        <div class="ctrl"><label for="fi-bw">두께</label><input type="range" id="fi-bw" min="0" max="16" step="0.5" value="5"><output id="fi-bwOut">5</output></div>\n        <div class="row"><span class="sub">색</span><div class="swatches" id="fi-borderSw"></div><input type="color" id="fi-borderPick" value="#ff6f9c" aria-label="테두리 색 직접 고르기"></div>\n        <div class="row" id="fi-secondRow"><span class="sub" id="fi-secondLabel">두 번째 색</span><div class="swatches" id="fi-border2Sw"></div><input type="color" id="fi-border2Pick" value="#ffffff" aria-label="두 번째 색 직접 고르기"></div>\n      </section>\n\n      <section class="group" aria-labelledby="fi-h-deco">\n        <h2 id="fi-h-deco">꾸미기 스티커</h2>\n        <div class="chips" id="fi-stickerSw" role="group" aria-label="스티커"></div>\n        <div class="row">\n          <label for="fi-stickerPos" class="sub">위치</label>\n          <select id="fi-stickerPos"><option value="br">오른쪽 아래</option><option value="bl">왼쪽 아래</option><option value="tr">오른쪽 위</option><option value="tl">왼쪽 위</option></select>\n        </div>\n        <div class="ctrl"><label for="fi-stickerSize">크기</label><input type="range" id="fi-stickerSize" min="10" max="45" value="26"><output id="fi-stickerSizeOut">26%</output></div>\n      </section>\n    </div>\n  </div>\n\n  <section class="gallery" aria-labelledby="fi-h-ex">\n    <div class="row">\n      <h2 id="fi-h-ex">귀여운 도트 예시</h2>\n      <button class="btn" id="fi-btnZip" type="button">예시 전부 zip 으로 저장</button>\n    </div>\n    <p class="sub">고양이·강아지 얼굴, 고양이 몸 전체(앉은·걷는 모습), 다른 동물을 도트로 그렸어요. 누르면 작업판으로 불러와 모양·테두리·바탕색을 바꿔 저장할 수 있어요.</p>\n    <div id="fi-exGroups"></div>\n  </section>';
  /* 사진 파일 열기: data: 주소로 읽고, 안 되면 createImageBitmap 으로 다시 시도. 너무 크면 maxSide 로 줄임 */
  function decodeFile(file, maxSide) {
    const isHeic = /\.(heic|heif)$/i.test(file.name || '') || /heic|heif/i.test(file.type || '');
    const fail = () => new Error(isHeic
      ? '아이폰 HEIC 사진은 이 브라우저에서 열 수 없어요. 사진을 JPG 로 바꾸거나(설정 › 카메라 › 포맷 › 높은 호환성) 스크린샷으로 올려 주세요.'
      : '이 사진을 열 수 없어요. JPG · PNG 사진으로 다시 시도해 주세요.');
    const shrink = (src, w, h) => {
      const s = maxSide && Math.max(w, h) > maxSide ? maxSide / Math.max(w, h) : 1;
      const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * s)); c.height = Math.max(1, Math.round(h * s));
      const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(src, 0, 0, c.width, c.height);
      return c;
    };
    const viaReader = () => new Promise((res, rej) => {
      const fr = new FileReader();
      fr.onerror = () => rej(fail());
      fr.onload = () => {
        const im = new Image();
        im.onload = () => {
          if (!im.naturalWidth) return rej(fail());
          if (maxSide && Math.max(im.naturalWidth, im.naturalHeight) > maxSide) {
            const c = shrink(im, im.naturalWidth, im.naturalHeight);
            const im2 = new Image(); im2.onload = () => res(im2); im2.onerror = () => res(im); im2.src = c.toDataURL('image/png');
          } else res(im);
        };
        im.onerror = () => rej(fail());
        im.src = fr.result;
      };
      fr.readAsDataURL(file);
    });
    const viaBitmap = async () => {
      if (!window.createImageBitmap) throw fail();
      const bm = await createImageBitmap(file).catch(() => { throw fail(); });
      const c = shrink(bm, bm.width, bm.height);
      return new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => rej(fail()); im.src = c.toDataURL('image/png'); });
    };
    return viaReader().catch(() => viaBitmap());
  }

  /* root: 담을 요소, api: { toast(msg), save(bytes, name), useAsIcon(dataUrl) } */
  function mount(root, api) {
  root.classList.add('fi');
  root.innerHTML = MARKUP;

  const $ = (id) => root.querySelector('#fi-' + id);
  const view = $('view'), vctx = view.getContext('2d');

  const STICKERS = ['', '💖', '⭐', '🎀', '🌸', '👑', '✨', '🐾', '🍓', '🌙'];
  const SWATCH = ['#ff6f9c', '#ffb84d', '#ffd23f', '#6cdb7a', '#5bb8ff', '#9b7bff', '#ffffff', '#2b2230'];
  const FILLS = ['#ffe3ec', '#fff2c4', '#dff5e3', '#dceeff', '#ece3ff', '#ffffff', '#2b2230'];

  /* ---------------- 상태 ---------------- */
  const st = FI.state || (FI.state = {
    mode: 'none', img: null, pixel: 'catface_cheese', emoji: '🐱', flip: false,
    shape: 'circle', zoom: 1, rot: 0, ox: 0, oy: 0, fill: '#ffe3ec',
    bstyle: 'solid', bw: 5, c1: '#ff6f9c', c2: '#ffffff',
    sticker: '', spos: 'br', ssize: 26,
  });

  /* ---------------- 모양 (0~1 좌표의 다각형) ---------------- */
  function poly(fn, n) { const p = []; for (let i = 0; i < n; i++) p.push(fn((i / n) * Math.PI * 2)); return p; }
  function fitUnit(pts) {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const [x, y] of pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    const s = Math.max(x1 - x0, y1 - y0);
    return pts.map(([x, y]) => [(x - x0) / s + (1 - (x1 - x0) / s) / 2, (y - y0) / s + (1 - (y1 - y0) / s) / 2]);
  }
  /* 여러 도형을 합친 바깥선: 가운데에서 바깥으로 광선을 쏘아 가장 먼 안쪽 점을 찾음 */
  function unionOutline(parts, cx, cy) {
    const c = document.createElement('canvas').getContext('2d');
    const paths = parts.map((f) => { const p = new Path2D(); f(p); return p; });
    const inside = (x, y) => paths.some((p) => c.isPointInPath(p, x * 1000, y * 1000));
    return poly((t) => {
      let lo = 0, hi = 0.75;
      for (let k = 0; k < 22; k++) { const m = (lo + hi) / 2; if (inside(cx + Math.cos(t) * m, cy + Math.sin(t) * m)) lo = m; else hi = m; }
      return [cx + Math.cos(t) * lo, cy + Math.sin(t) * lo];
    }, 360);
  }
  const S1000 = (f) => (p) => f(p, 1000);
  const SHAPES = {
    plain: { label: '그대로', round: 0 },
    circle: { label: '동그라미', pts: () => poly((t) => [0.5 + 0.5 * Math.cos(t), 0.5 + 0.5 * Math.sin(t)], 180) },
    rounded: { label: '둥근네모', round: 0.24 },
    square: { label: '네모', round: 0.04 },
    heart: { label: '하트', pts: () => fitUnit(poly((t) => { const s = Math.sin(t); return [16 * s * s * s, -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))]; }, 240)) },
    star: { label: '별', pts: () => fitUnit(poly((t) => { const k = Math.round(t / (Math.PI / 5)); const r = k % 2 ? 0.52 : 1; const a = k * Math.PI / 5 - Math.PI / 2; return [r * Math.cos(a), r * Math.sin(a)]; }, 10)), join: 'round' },
    flower: { label: '꽃', pts: () => poly((t) => { const r = 0.5 * (0.84 + 0.16 * Math.cos(8 * t)); return [0.5 + r * Math.cos(t), 0.5 + r * Math.sin(t)]; }, 360) },
    cat: { label: '고양이', pts: () => fitUnit(unionOutline([
      S1000((p, k) => p.arc(0.5 * k, 0.56 * k, 0.4 * k, 0, Math.PI * 2)),
      S1000((p, k) => { p.moveTo(0.13 * k, 0.5 * k); p.lineTo(0.17 * k, 0.06 * k); p.lineTo(0.46 * k, 0.24 * k); p.closePath(); }),
      S1000((p, k) => { p.moveTo(0.87 * k, 0.5 * k); p.lineTo(0.83 * k, 0.06 * k); p.lineTo(0.54 * k, 0.24 * k); p.closePath(); }),
    ], 0.5, 0.55)) },
    bear: { label: '곰돌이', pts: () => fitUnit(unionOutline([
      S1000((p, k) => p.arc(0.5 * k, 0.56 * k, 0.4 * k, 0, Math.PI * 2)),
      S1000((p, k) => p.arc(0.19 * k, 0.2 * k, 0.15 * k, 0, Math.PI * 2)),
      S1000((p, k) => p.arc(0.81 * k, 0.2 * k, 0.15 * k, 0, Math.PI * 2)),
    ], 0.5, 0.55)) },
  };
  if (!FI.cache) { FI.cache = {}; for (const k in SHAPES) if (SHAPES[k].pts) FI.cache[k] = SHAPES[k].pts(); }
  for (const k in SHAPES) if (FI.cache[k]) SHAPES[k].cache = FI.cache[k];
  function shapePath(name, x, y, w) {
    const s = SHAPES[name], p = new Path2D();
    if (s.round !== undefined) { p.roundRect(x, y, w, w, w * s.round); return p; }
    s.cache.forEach(([u, v], i) => (i ? p.lineTo(x + u * w, y + v * w) : p.moveTo(x + u * w, y + v * w)));
    p.closePath();
    return p;
  }

  /* ---------------- 그리기 ---------------- */
  function drawPixel(ctx, name, cx, cy, size) {
    const spr = KTM.pets.get(name);
    const cell = Math.max(1, Math.floor(size / Math.max(spr.width, spr.height)));
    const w = spr.width * cell, hh = spr.height * cell;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(spr, Math.round(cx - w / 2), Math.round(cy - hh / 2), w, hh);
  }
  function borderPaint(ctx, S) {
    if (st.bstyle === 'rainbow') {
      const g = ctx.createConicGradient ? ctx.createConicGradient(-Math.PI / 2, S / 2, S / 2) : ctx.createLinearGradient(0, 0, S, S);
      ['#ff5b5b', '#ffb84d', '#ffe14d', '#6cdb7a', '#5bb8ff', '#9b7bff', '#ff5bb0', '#ff5b5b'].forEach((c, i, a) => g.addColorStop(i / (a.length - 1), c));
      return g;
    }
    if (st.bstyle === 'gradient') { const g = ctx.createLinearGradient(0, 0, S, S); g.addColorStop(0, st.c1); g.addColorStop(1, st.c2); return g; }
    return st.c1;
  }
  function render(ctx, S, opts) {
    opts = opts || {};
    ctx.clearRect(0, 0, S, S);
    const plain = st.shape === 'plain';
    const bw = st.bstyle === 'none' || plain ? 0 : (st.bw / 100) * S;
    const extra = st.bstyle === 'dots' ? bw * 0.9 : bw;
    const m = plain ? 0 : extra + S * 0.015;
    const box = S - 2 * m;
    const path = shapePath(st.shape, m, m, box);
    // 안쪽: 바탕색 → 사진/그림
    ctx.save();
    if (!plain) { ctx.clip(path); ctx.fillStyle = st.fill; ctx.fillRect(0, 0, S, S); }
    if (st.mode === 'photo' && st.img) {
      const iw = st.img.naturalWidth, ih = st.img.naturalHeight;
      const sc = Math.max(box / iw, box / ih) * st.zoom;
      ctx.translate(S / 2 + st.ox * S, S / 2 + st.oy * S); ctx.rotate((st.rot * Math.PI) / 180); if (st.flip) ctx.scale(-1, 1);
      ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(st.img, (-iw * sc) / 2, (-ih * sc) / 2, iw * sc, ih * sc);
    } else if (st.mode === 'pixel') {
      ctx.imageSmoothingEnabled = false;
      const sc = box * (plain ? 0.96 : 0.74) * st.zoom;
      ctx.translate(S / 2 + st.ox * S, S / 2 + st.oy * S); ctx.rotate((st.rot * Math.PI) / 180); if (st.flip) ctx.scale(-1, 1);
      drawPixel(ctx, st.pixel, 0, 0, sc);
    } else if (st.mode === 'emoji') {
      ctx.translate(S / 2 + st.ox * S, S / 2 + st.oy * S); ctx.rotate((st.rot * Math.PI) / 180);
      ctx.font = `${Math.round(box * 0.56 * st.zoom)}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(st.emoji, 0, box * 0.04);
    }
    ctx.restore();
    // 테두리
    if (bw > 0) {
      ctx.save();
      const paint = borderPaint(ctx, S);
      ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      if (st.bstyle === 'dots') {
        const r = bw * 0.9; ctx.lineWidth = r * 2; ctx.strokeStyle = paint;
        ctx.setLineDash([0.001, r * 2.6]); ctx.stroke(path);
      } else if (st.bstyle === 'polka') {
        // 도트(물방울 무늬): 테두리 띠를 바탕색으로 칠하고 그 위에 줄마다 엇갈린 동그란 점을 찍음
        const off = document.createElement('canvas'); off.width = off.height = S;
        const o = off.getContext('2d');
        o.lineJoin = 'round'; o.lineWidth = bw * 2; o.strokeStyle = st.c1; o.stroke(path);
        o.globalCompositeOperation = 'source-atop'; o.fillStyle = st.c2;
        const sp = Math.max(4, bw * 0.78), r = sp * 0.17;
        for (let y = 0, row = 0; y < S + sp; y += sp / 2, row++) {
          for (let x = (row % 2) * (sp / 2); x < S + sp; x += sp) { o.beginPath(); o.arc(x, y, r, 0, Math.PI * 2); o.fill(); }
        }
        ctx.drawImage(off, 0, 0);
      } else if (st.bstyle === 'double') {
        ctx.lineWidth = bw * 2; ctx.strokeStyle = st.c1; ctx.stroke(path);
        ctx.lineWidth = bw * 0.7; ctx.strokeStyle = st.c2; ctx.stroke(path);
      } else {
        ctx.lineWidth = bw * 2; ctx.strokeStyle = paint; ctx.stroke(path);
      }
      ctx.restore();
    }
    // 스티커
    if (st.sticker) {
      const s = (st.ssize / 100) * S;
      const px = st.spos.includes('r') ? S - s * 0.62 : s * 0.62;
      const py = st.spos.includes('b') ? S - s * 0.6 : s * 0.62;
      ctx.save();
      ctx.font = `${Math.round(s)}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.shadowColor = 'rgba(0,0,0,.18)'; ctx.shadowBlur = s * 0.08;
      ctx.fillText(st.sticker, px, py);
      ctx.restore();
    }
  }
  let raf = 0;
  function draw() { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { render(vctx, view.width); $('drop').hidden = st.mode !== 'none'; }); }

  /* ---------------- 저장 ---------------- */
  const toast = (m) => api.toast(m);
  async function saveBlob(blob, name) { await api.save(new Uint8Array(await blob.arrayBuffer()), name); }
  const pngOf = (c) => new Promise((res) => c.toBlob(res, 'image/png'));
  function nameFor() {
    const base = st.mode === 'photo' ? 'face' : st.mode === 'pixel' ? 'dot-' + st.pixel.replace(/_/g, '-') : 'emoji';
    return `${base}-${st.shape}-${$('outSize').value}.png`;
  }
  $('btnSave').addEventListener('click', async () => {
    if (st.mode === 'none') { toast('먼저 사진을 올리거나 예시를 골라 주세요'); return; }
    const S = +$('outSize').value;
    const c = document.createElement('canvas'); c.width = c.height = S;
    render(c.getContext('2d'), S);
    saveBlob(await pngOf(c), nameFor());
  });

  /* 아주 작은 zip (무압축) */
  function crc32(b) { let c, crc = -1; for (let i = 0; i < b.length; i++) { c = (crc ^ b[i]) & 255; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; crc = (crc >>> 8) ^ c; } return (crc ^ -1) >>> 0; }
  function zip(files) {
    const enc = new TextEncoder(); const parts = []; const cd = []; let off = 0;
    for (const f of files) {
      const n = enc.encode(f.name), d = f.data, crc = crc32(d);
      const h = new DataView(new ArrayBuffer(30));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 10, true); h.setUint32(14, crc, true); h.setUint32(18, d.length, true); h.setUint32(22, d.length, true); h.setUint16(26, n.length, true);
      parts.push(new Uint8Array(h.buffer), n, d);
      const c = new DataView(new ArrayBuffer(46));
      c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 10, true); c.setUint32(16, crc, true); c.setUint32(20, d.length, true); c.setUint32(24, d.length, true); c.setUint16(28, n.length, true); c.setUint32(42, off, true);
      cd.push(new Uint8Array(c.buffer), n);
      off += 30 + n.length + d.length;
    }
    const cdSize = cd.reduce((s, a) => s + a.length, 0);
    const e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, cdSize, true); e.setUint32(16, off, true);
    return new Blob([...parts, ...cd, new Uint8Array(e.buffer)], { type: 'application/zip' });
  }

  /* ---------------- 예시 ---------------- */
  /* 예시마다 다른 모양·테두리를 돌려 가며 입힘 */
  const LOOKS = [
    ['circle', '#ffe3ec', 'polka', '#ff9dbb', '#ffffff'], ['rounded', '#fff2c4', 'solid', '#ffb84d', '#ffffff'],
    ['heart', '#ffe3ec', 'solid', '#ff6f9c', '#ffffff'], ['circle', '#dceeff', 'polka', '#9fb4f2', '#ffffff'],
    ['flower', '#dff5e3', 'solid', '#6cdb7a', '#ffffff'], ['rounded', '#ffffff', 'polka', '#b9e3d6', '#ffffff'],
    ['circle', '#ece3ff', 'dots', '#9b7bff', '#ffffff'], ['bear', '#fff2c4', 'polka', '#ffb84d', '#ffffff'],
    ['cat', '#ffe3ec', 'solid', '#ff9dbb', '#ffffff'], ['circle', '#ffffff', 'double', '#5bb8ff', '#ffffff'],
  ];
  const examples = KTM.pets.LIST.map((it) => ({ label: it.label, group: it.group, file: it.key,
    set: { mode: 'pixel', pixel: it.key, shape: 'plain', bstyle: 'none', flip: false } }));
  function withState(patch, fn) {
    const saved = Object.assign({}, st);
    Object.assign(st, { zoom: 1, rot: 0, ox: 0, oy: 0, sticker: '' }, patch);
    try { return fn(); } finally { Object.assign(st, saved); }
  }
  function groupBox(g) {
    let grid = root.querySelector('.exgrid[data-g="' + g + '"]');
    if (!grid) {
      const meta = KTM.pets.GROUPS.find((x) => x[0] === g);
      const h3 = document.createElement('h3'); h3.className = 'exhead'; h3.textContent = meta ? meta[1] : g;
      grid = document.createElement('div'); grid.className = 'exgrid'; grid.dataset.g = g;
      $('exGroups').append(h3, grid);
    }
    return grid;
  }
  function buildGallery() {
    for (const g of KTM.pets.GROUPS) groupBox(g[0]);
    for (const ex of examples) {
      const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'ex';
      const c = document.createElement('canvas'); c.width = c.height = 176;
      withState(ex.set, () => render(c.getContext('2d'), 176));
      const sp = document.createElement('span'); sp.textContent = ex.label;
      btn.append(c, sp); btn.setAttribute('aria-label', ex.label + ' 예시 불러오기');
      btn.addEventListener('click', () => {
        Object.assign(st, { zoom: 1, rot: 0, ox: 0, oy: 0 }, ex.set);
        $('hint').textContent = '도트 그림 그대로예요 (바탕 투명). 모양을 고르면 그 모양 안에 넣을 수도 있어요.';
        syncControls(); draw(); $('stage').scrollIntoView({ behavior: 'smooth', block: 'start' });
        toast(ex.label + ' 예시를 불러왔어요');
      });
      groupBox(ex.group).append(btn);
    }
  }
  $('btnZip').addEventListener('click', async () => {
    const S = +$('outSize').value; const files = [];
    for (const ex of examples) {
      const c = document.createElement('canvas'); c.width = c.height = S;
      withState(ex.set, () => render(c.getContext('2d'), S));
      files.push({ name: ex.group + '/' + ex.file + '.png', data: new Uint8Array(await (await pngOf(c)).arrayBuffer()) });
    }
    saveBlob(zip(files), 'dot-icons-' + S + '.zip');
  });

  /* ---------------- 조절판 ---------------- */
  function pressed(container, val, attr) { for (const b of container.children) b.setAttribute('aria-pressed', String(b.dataset[attr] === val)); }
  function shapeButtons() {
    for (const k in SHAPES) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'shape'; b.dataset.shape = k;
      const c = document.createElement('canvas'); c.width = c.height = 72;
      const x = c.getContext('2d');
      if (k === 'plain') { x.setLineDash([6, 5]); x.lineWidth = 4; x.strokeStyle = '#ff6f9c'; x.strokeRect(8, 8, 56, 56); }
      else { x.fillStyle = '#ff6f9c'; x.fill(shapePath(k, 6, 6, 60)); }
      const s = document.createElement('span'); s.textContent = SHAPES[k].label;
      b.append(c, s);
      b.addEventListener('click', () => { st.shape = k; pressed($('shapes'), k, 'shape'); draw(); });
      $('shapes').append(b);
    }
  }
  function swatchRow(el, colors, key, pick) {
    el.innerHTML = '';
    for (const col of colors) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'sw'; b.dataset.c = col; b.style.background = col; b.setAttribute('aria-label', col);
      b.addEventListener('click', () => { st[key] = col; pick.value = col; pressed(el, col, 'c'); draw(); });
      el.append(b);
    }
    pick.addEventListener('input', () => { st[key] = pick.value; pressed(el, '', 'c'); draw(); });
  }
  const BSTYLES = [['solid', '실선'], ['polka', '도트'], ['dots', '구슬'], ['double', '이중선'], ['gradient', '그라데이션'], ['rainbow', '무지개'], ['none', '없음']];
  function styleChips() {
    for (const [k, l] of BSTYLES) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.dataset.k = k; b.textContent = l;
      b.addEventListener('click', () => { st.bstyle = k; syncControls(); draw(); });
      $('borderStyle').append(b);
    }
  }
  function stickerChips() {
    for (const s of STICKERS) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.dataset.k = s; b.textContent = s || '없음';
      b.addEventListener('click', () => { st.sticker = s; pressed($('stickerSw'), s, 'k'); draw(); });
      $('stickerSw').append(b);
    }
  }
  function syncControls() {
    pressed($('shapes'), st.shape, 'shape');
    pressed($('borderStyle'), st.bstyle, 'k');
    pressed($('stickerSw'), st.sticker, 'k');
    $('zoom').value = Math.round(st.zoom * 100); $('zoomOut').textContent = Math.round(st.zoom * 100) + '%';
    $('rot').value = st.rot; $('rotOut').textContent = st.rot + '°';
    $('bw').value = st.bw; $('bwOut').textContent = st.bw;
    $('fillPick').value = st.fill; pressed($('fillSw'), st.fill, 'c');
    $('borderPick').value = st.c1; pressed($('borderSw'), st.c1, 'c');
    $('border2Pick').value = st.c2; pressed($('border2Sw'), st.c2, 'c');
    $('secondRow').hidden = !(st.bstyle === 'double' || st.bstyle === 'gradient' || st.bstyle === 'polka');
    $('secondLabel').textContent = st.bstyle === 'double' ? '안쪽 줄 색' : st.bstyle === 'polka' ? '도트 색' : '끝 색';
    $('bw').disabled = st.bstyle === 'none';
  }
  const bindRange = (id, fn) => $(id).addEventListener('input', (e) => { fn(+e.target.value); syncControls(); draw(); });
  bindRange('zoom', (v) => { st.zoom = v / 100; });
  bindRange('rot', (v) => { st.rot = v; });
  bindRange('bw', (v) => { st.bw = v; });
  bindRange('stickerSize', (v) => { st.ssize = v; $('stickerSizeOut').textContent = v + '%'; });
  $('stickerPos').addEventListener('change', (e) => { st.spos = e.target.value; draw(); });

  /* ---------------- 사진 올리기 ---------------- */
  async function loadFile(f) {
    if (!f) { $('hint').textContent = '선택된 사진이 없어요. 다시 눌러 골라 주세요.'; return; }
    $('hint').textContent = '사진을 여는 중…';
    try {
      const im = await decodeFile(f, 2400);
      st.img = im; st.mode = 'photo'; Object.assign(st, { zoom: 1, rot: 0, ox: 0, oy: 0, flip: false });
      if (st.shape === 'plain') { st.shape = 'circle'; if (st.bstyle === 'none') st.bstyle = 'solid'; }
      if (st.fill === '#2b2230') st.fill = '#ffffff';
      syncControls(); draw();
      $('hint').textContent = '사진을 끌어서 얼굴을 가운데로, 휠·두 손가락·확대 막대로 얼굴이 꽉 차게 맞추세요.';
      if ('FaceDetector' in window) autoFace(true);
    } catch (e) {
      $('hint').textContent = e.message + ' (파일: ' + (f.name || '이름 없음') + ', ' + (f.type || '형식 없음') + ', ' + Math.round((f.size || 0) / 1024) + 'KB)';
      toast(e.message);
    }
  }
  $('file').addEventListener('change', (e) => { const f = e.target.files && e.target.files[0]; loadFile(f); e.target.value = ''; });
  $('btnPick').addEventListener('click', () => { $('hint').textContent = '사진 고르는 창을 여는 중… 창이 뜨지 않으면 아래 "붙여넣기 칸"이나 끌어다 놓기를 써 주세요.'; });
  const pasteBox = $('pasteBox');
  pasteBox.addEventListener('paste', (e) => {
    const items = [...((e.clipboardData && e.clipboardData.items) || [])];
    const it = items.find((x) => x.kind === 'file' && /^image\//.test(x.type)) || items.find((x) => x.kind === 'file');
    const f = it && it.getAsFile();
    e.preventDefault(); pasteBox.value = '';
    if (f) loadFile(f); else $('hint').textContent = '붙여넣은 것 중에 사진이 없어요. 사진을 "복사"한 뒤 붙여넣어 주세요.';
  });
  $('btnPick').addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('file').click(); } });
  const stage = $('stage');
  stage.addEventListener('dragover', (e) => { e.preventDefault(); stage.classList.add('over'); });
  stage.addEventListener('dragleave', () => stage.classList.remove('over'));
  stage.addEventListener('drop', (e) => { e.preventDefault(); stage.classList.remove('over'); loadFile(e.dataTransfer.files[0]); });
  FI.paste = loadFile;
  if (!FI.pasteBound) { FI.pasteBound = true; window.addEventListener('paste', (e) => { const f = [...(e.clipboardData ? e.clipboardData.files : [])][0]; if (f && FI.paste && document.contains(FI.root)) FI.paste(f); }); }
  FI.root = root;
  $('btnReset').addEventListener('click', () => { Object.assign(st, { zoom: 1, rot: 0, ox: 0, oy: 0 }); syncControls(); draw(); });

  /* 얼굴 자동 맞추기 (브라우저가 얼굴 찾기를 지원할 때만) */
  if ('FaceDetector' in window) $('btnFace').hidden = false;
  async function autoFace(quiet) {
    if (!st.img || !('FaceDetector' in window)) return;
    try {
      const faces = await new window.FaceDetector({ fastMode: false, maxDetectedFaces: 5 }).detect(st.img);
      if (!faces.length) { if (!quiet) toast('얼굴을 찾지 못했어요. 직접 맞춰 주세요'); return; }
      const f = faces.sort((a, b) => b.boundingBox.width * b.boundingBox.height - a.boundingBox.width * a.boundingBox.height)[0].boundingBox;
      const iw = st.img.naturalWidth, ih = st.img.naturalHeight, S = view.width;
      const box = S * 0.9, base = Math.max(box / iw, box / ih);
      const want = (box * 0.62) / (Math.max(f.width, f.height) * 1.25);
      st.zoom = Math.max(0.2, Math.min(5, want / base)); st.rot = 0;
      const sc = base * st.zoom;
      st.ox = -((f.x + f.width / 2 - iw / 2) * sc) / S; st.oy = -((f.y + f.height / 2 - ih / 2) * sc) / S + 0.03;
      syncControls(); draw(); toast('얼굴에 맞췄어요');
    } catch (e) { if (!quiet) toast('이 브라우저에서는 얼굴 찾기를 쓸 수 없어요'); }
  }
  $('btnFace').addEventListener('click', () => autoFace(false));

  /* 끌기 · 확대 (마우스, 터치 두 손가락) */
  const ptrs = new Map(); let pinch = null;
  stage.addEventListener('pointerdown', (e) => { if (st.mode === 'none') return; stage.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); });
  stage.addEventListener('pointermove', (e) => {
    if (!ptrs.has(e.pointerId)) return;
    const prev = ptrs.get(e.pointerId); const cur = { x: e.clientX, y: e.clientY }; ptrs.set(e.pointerId, cur);
    const w = stage.getBoundingClientRect().width;
    if (ptrs.size === 1) { st.ox += (cur.x - prev.x) / w; st.oy += (cur.y - prev.y) / w; }
    else if (ptrs.size === 2) {
      const [a, b] = [...ptrs.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinch) st.zoom = Math.max(0.2, Math.min(5, st.zoom * (d / pinch)));
      pinch = d;
    }
    syncControls(); draw();
  });
  const up = (e) => { ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch = null; };
  stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
  stage.addEventListener('wheel', (e) => { if (st.mode === 'none') return; e.preventDefault(); st.zoom = Math.max(0.2, Math.min(5, st.zoom * Math.exp(-e.deltaY * 0.0015))); syncControls(); draw(); }, { passive: false });
  stage.addEventListener('keydown', (e) => {
    const k = { ArrowLeft: [-0.01, 0], ArrowRight: [0.01, 0], ArrowUp: [0, -0.01], ArrowDown: [0, 0.01] }[e.key];
    if (k) { e.preventDefault(); st.ox += k[0]; st.oy += k[1]; draw(); }
  });
  stage.tabIndex = 0;

  /* ---------------- 시작 ---------------- */
  shapeButtons(); styleChips(); stickerChips();
  swatchRow($('fillSw'), FILLS, 'fill', $('fillPick'));
  swatchRow($('borderSw'), SWATCH, 'c1', $('borderPick'));
  swatchRow($('border2Sw'), SWATCH, 'c2', $('border2Pick'));
  buildGallery();
  if (!api.useAsIcon) $('btnUse').hidden = true;
  $('flip').checked = !!st.flip;
  $('flip').addEventListener('change', (e) => { st.flip = e.target.checked; draw(); });
  $('btnUse').addEventListener('click', () => {
    if (st.mode === 'none') { toast('먼저 사진을 올리거나 예시를 골라 주세요'); return; }
    const c = document.createElement('canvas'); c.width = c.height = 512;
    render(c.getContext('2d'), 512);
    api.useAsIcon(c.toDataURL('image/png'));
  });
  if (!FI.started || st.v !== 2) { FI.started = true; st.v = 2; Object.assign(st, examples[0].set); }
  syncControls(); draw();
  $('stickerSize').value = st.ssize; $('stickerSizeOut').textContent = st.ssize + '%'; $('stickerPos').value = st.spos;
  $('hint').textContent = st.mode === 'photo' ? '사진을 끌어서 얼굴을 가운데로, 휠·두 손가락·확대 막대로 얼굴이 꽉 차게 맞추세요.' : '지금은 예시 그림이에요. "사진 올리기"로 사진을 넣어 보세요.';

  }
  KTM.faceIcon = { mount, decodeFile };
})(typeof window !== 'undefined' ? window : globalThis);
