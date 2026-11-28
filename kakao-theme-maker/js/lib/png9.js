/* PNG 청크 처리 + 컴파일된 9-patch(npTc) 생성 */
(function (G) {
  'use strict';
  const KTM = G.KTM = G.KTM || {};
  const { ByteWriter, rd, crc32, concat } = KTM.bytes;
  const SIG = [137, 80, 78, 71, 13, 10, 26, 10];

  function chunks(png) {
    for (let i = 0; i < 8; i++) if (png[i] !== SIG[i]) throw new Error('PNG 파일이 아닙니다');
    const out = []; let p = 8;
    while (p < png.length) {
      const n = rd.u32be(png, p);
      const type = String.fromCharCode(png[p + 4], png[p + 5], png[p + 6], png[p + 7]);
      out.push({ type, start: p, end: p + 12 + n, data: png.subarray(p + 8, p + 8 + n) });
      p += 12 + n;
      if (type === 'IEND') break;
    }
    return out;
  }

  function makeChunk(type, data) {
    const w = new ByteWriter(data.length + 12);
    w.u32be(data.length);
    const tb = new Uint8Array([type.charCodeAt(0), type.charCodeAt(1), type.charCodeAt(2), type.charCodeAt(3)]);
    w.bytes(tb).bytes(data).u32be(crc32(concat([tb, data])));
    return w.toBytes();
  }

  function size(png) {
    const c = chunks(png)[0];
    if (c.type !== 'IHDR') throw new Error('PNG IHDR 없음');
    return { w: rd.u32be(c.data, 0), h: rd.u32be(c.data, 4) };
  }

  /* aapt 컴파일 형식: 오프셋은 리틀엔디언, 패딩/분할/색상은 빅엔디언 */
  function npTc(p) {
    const xd = p.xDivs || [], yd = p.yDivs || [];
    const numColors = p.colors ? p.colors.length : (xd.length + 1) * (yd.length + 1);
    if (xd.length > 255 || yd.length > 255 || numColors > 255) throw new Error('9-patch 분할이 너무 많습니다');
    const w = new ByteWriter(64);
    w.u8(0).u8(xd.length).u8(yd.length).u8(numColors);
    w.u32(32).u32(32 + 4 * xd.length);
    const [l, r, t, b] = p.padding;
    w.u32be(l).u32be(r).u32be(t).u32be(b);
    w.u32(32 + 4 * (xd.length + yd.length));
    for (const v of xd) w.u32be(v);
    for (const v of yd) w.u32be(v);
    for (let i = 0; i < numColors; i++) w.u32be(p.colors ? p.colors[i] >>> 0 : 1); // 1 = NO_COLOR
    return w.toBytes();
  }

  function parseNpTc(data) {
    const nx = data[1], ny = data[2], nc = data[3];
    const xo = rd.u32(data, 4), yo = rd.u32(data, 8), co = rd.u32(data, 28);
    const padding = [rd.u32be(data, 12), rd.u32be(data, 16), rd.u32be(data, 20), rd.u32be(data, 24)];
    const xDivs = [], yDivs = [], colors = [];
    for (let i = 0; i < nx; i++) xDivs.push(rd.u32be(data, xo + 4 * i));
    for (let i = 0; i < ny; i++) yDivs.push(rd.u32be(data, yo + 4 * i));
    for (let i = 0; i < nc; i++) colors.push(rd.u32be(data, co + 4 * i));
    return { xDivs, yDivs, padding, colors };
  }

  /* IHDR 바로 뒤에 청크 삽입 (기존 9-patch 청크는 제거) */
  function withChunks(png, extra) {
    const cs = chunks(png);
    const parts = [png.subarray(0, 8)];
    for (const c of cs) {
      if (c.type === 'npTc' || c.type === 'npOl' || c.type === 'npLb') continue;
      parts.push(png.subarray(c.start, c.end));
      if (c.type === 'IHDR') for (const e of extra) parts.push(makeChunk(e.type, e.data));
    }
    return concat(parts);
  }

  function ninePatch(png, params) { return withChunks(png, [{ type: 'npTc', data: npTc(params) }]); }
  function readNinePatch(png) {
    const c = chunks(png).find((x) => x.type === 'npTc');
    return c ? parseNpTc(c.data) : null;
  }

  KTM.png9 = { chunks, makeChunk, size, npTc, parseNpTc, ninePatch, readNinePatch, withChunks };
})(typeof window !== 'undefined' ? window : globalThis);
