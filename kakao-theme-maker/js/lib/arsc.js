/* resources.arsc 파서 / 생성기 */
(function (G) {
  'use strict';
  const KTM = G.KTM = G.KTM || {};
  const { ByteWriter, rd, utf8 } = KTM.bytes;

  /* ---------- 문자열 풀 ---------- */
  function readPool(d, o) {
    const hs = rd.u16(d, o + 2), size = rd.u32(d, o + 4);
    const cnt = rd.u32(d, o + 8), flags = rd.u32(d, o + 16), sstart = rd.u32(d, o + 20);
    const isUtf8 = (flags & 0x100) !== 0;
    const strs = [];
    for (let i = 0; i < cnt; i++) {
      let p = o + sstart + rd.u32(d, o + hs + 4 * i);
      if (isUtf8) {
        let n = d[p++]; if (n & 0x80) p++;
        n = d[p++]; if (n & 0x80) n = ((n & 0x7f) << 8) | d[p++];
        strs.push(new TextDecoder().decode(d.subarray(p, p + n)));
      } else {
        let n = rd.u16(d, p); p += 2;
        if (n & 0x8000) { n = ((n & 0x7fff) << 16) | rd.u16(d, p); p += 2; }
        let s = '';
        for (let k = 0; k < n; k++) s += String.fromCharCode(rd.u16(d, p + 2 * k));
        strs.push(s);
      }
    }
    return { strs, size, isUtf8, flags };
  }

  function writePool(strs, isUtf8) {
    const data = new ByteWriter(4096);
    const offs = [];
    for (const s of strs) {
      offs.push(data.len);
      if (isUtf8) {
        const b = utf8(s); const ulen = s.length;
        if (ulen > 0x7fff || b.length > 0x7fff) throw new Error('문자열이 너무 깁니다');
        if (ulen > 0x7f) { data.u8(0x80 | (ulen >> 8)); data.u8(ulen & 0xff); } else data.u8(ulen);
        if (b.length > 0x7f) { data.u8(0x80 | (b.length >> 8)); data.u8(b.length & 0xff); } else data.u8(b.length);
        data.bytes(b).u8(0);
      } else {
        const n = s.length;
        if (n > 0x7fff) { data.u16(0x8000 | (n >>> 16)); data.u16(n & 0xffff); } else data.u16(n);
        for (let k = 0; k < n; k++) data.u16(s.charCodeAt(k));
        data.u16(0);
      }
    }
    data.align(4);
    const w = new ByteWriter(data.len + 64 + strs.length * 4);
    const hs = 28;
    const total = hs + 4 * strs.length + data.len;
    w.u16(0x0001).u16(hs).u32(total).u32(strs.length).u32(0).u32(isUtf8 ? 0x100 : 0)
      .u32(hs + 4 * strs.length).u32(0);
    for (const o of offs) w.u32(o);
    w.bytes(data.toBytes());
    return w.toBytes();
  }

  /* ---------- 파서: resources.arsc → 설명 객체 ---------- */
  function parse(d) {
    if (rd.u16(d, 0) !== 0x0002) throw new Error('resources.arsc 형식이 아닙니다');
    const gp = readPool(d, 12);
    let o = 12 + gp.size;
    const table = { globalStrings: gp.strs, packages: [] };
    while (o < d.length) {
      const t = rd.u16(d, o), hs = rd.u16(d, o + 2), sz = rd.u32(d, o + 4);
      if (t === 0x0200) {
        const id = rd.u32(d, o + 8);
        let name = '';
        for (let k = 0; k < 128; k++) { const c = rd.u16(d, o + 12 + 2 * k); if (!c) break; name += String.fromCharCode(c); }
        const tsOff = rd.u32(d, o + 268), ksOff = rd.u32(d, o + 276);
        const typeNames = readPool(d, o + tsOff).strs;
        const kp = readPool(d, o + ksOff);
        const pkg = { id, name, typeNames, keys: kp.strs, types: [] };
        let p = o + ksOff + kp.size;
        while (p < o + sz) {
          const ct = rd.u16(d, p), chs = rd.u16(d, p + 2), csz = rd.u32(d, p + 4);
          const tid = d[p + 8];
          let ty = pkg.types.find((x) => x.id === tid);
          if (!ty) { ty = { id: tid, name: typeNames[tid - 1], specRes: 0, specFlags: [], configs: [] }; pkg.types.push(ty); }
          if (ct === 0x0202) {
            const ec = rd.u32(d, p + 12);
            ty.specRes = rd.u16(d, p + 10);
            for (let i = 0; i < ec; i++) ty.specFlags.push(rd.u32(d, p + chs + 4 * i));
          } else if (ct === 0x0201) {
            const ec = rd.u32(d, p + 12), es = rd.u32(d, p + 16);
            const cfgSize = rd.u32(d, p + 20);
            const config = Array.from(d.subarray(p + 20, p + 20 + cfgSize));
            const cfg = { typeFlags: d[p + 9], config, entries: {} };
            for (let i = 0; i < ec; i++) {
              const eo = rd.u32(d, p + chs + 4 * i);
              if (eo === 0xffffffff) continue;
              const e = p + es + eo;
              const esz = rd.u16(d, e), ef = rd.u16(d, e + 2), key = rd.u32(d, e + 4);
              if (ef & 1) {
                const parent = rd.u32(d, e + 8), n = rd.u32(d, e + 12);
                const items = [];
                for (let j = 0; j < n; j++) {
                  const q = e + esz + 12 * j;
                  items.push({ name: rd.u32(d, q), type: d[q + 7], data: rd.u32(d, q + 8) });
                }
                cfg.entries[i] = { key: pkg.keys[key], flags: ef, complex: true, parent, items };
              } else {
                const vt = d[e + 8 + 3], vd = rd.u32(d, e + 8 + 4);
                const ent = { key: pkg.keys[key], flags: ef, type: vt };
                if (vt === 0x03) ent.str = gp.strs[vd]; else ent.data = vd;
                cfg.entries[i] = ent;
              }
            }
            ty.configs.push(cfg);
          } else {
            throw new Error('알 수 없는 arsc 청크: ' + ct.toString(16));
          }
          p += csz;
        }
        table.packages.push(pkg);
      } else {
        throw new Error('알 수 없는 arsc 청크: ' + t.toString(16));
      }
      o += sz;
    }
    return table;
  }

  /* ---------- 생성기: 설명 객체 → resources.arsc ---------- */
  function build(table) {
    // 전역 문자열 풀: 지정된 순서 + 등장 순서
    const gStrs = [];
    const gIdx = new Map();
    const addG = (s) => { if (!gIdx.has(s)) { gIdx.set(s, gStrs.length); gStrs.push(s); } return gIdx.get(s); };
    for (const s of (table.globalStrings || [])) addG(s);
    for (const pkg of table.packages) for (const ty of pkg.types) for (const cfg of ty.configs)
      for (const i of Object.keys(cfg.entries)) { const e = cfg.entries[i]; if (!e.complex && e.type === 0x03) addG(e.str); }
    // 사용하지 않는 문자열은 제거하지 않고 지정 순서를 유지 (globalStrings 에 넣은 것만)
    const w = new ByteWriter(1 << 16);
    w.u16(0x0002).u16(12).u32(0).u32(table.packages.length);
    w.bytes(writePool(gStrs, true));
    for (const pkg of table.packages) {
      const start = w.len;
      const keyIdx = new Map(pkg.keys.map((k, i) => [k, i]));
      const typePool = writePool(pkg.typeNames, false);
      const keyPool = writePool(pkg.keys, true);
      w.u16(0x0200).u16(288).u32(0).u32(pkg.id);
      const nm = pkg.name;
      if (nm.length > 127) throw new Error('패키지 이름이 너무 깁니다');
      for (let k = 0; k < 128; k++) w.u16(k < nm.length ? nm.charCodeAt(k) : 0);
      w.u32(288).u32(0).u32(288 + typePool.length).u32(0).u32(0);
      w.bytes(typePool).bytes(keyPool);
      for (const ty of pkg.types) {
        const n = ty.specFlags.length;
        w.u16(0x0202).u16(16).u32(16 + 4 * n).u8(ty.id).u8(0).u16(ty.specRes || 0).u32(n);
        for (const f of ty.specFlags) w.u32(f);
        for (const cfg of ty.configs) {
          const tstart = w.len;
          const hs = 20 + cfg.config.length;
          const es = hs + 4 * n;
          w.u16(0x0201).u16(hs).u32(0).u8(ty.id).u8(cfg.typeFlags || 0).u16(0).u32(n).u32(es);
          w.bytes(Uint8Array.from(cfg.config));
          const offTable = w.len; w.zeros(4 * n);
          const body = new ByteWriter(1024);
          for (let i = 0; i < n; i++) {
            const e = cfg.entries[i];
            if (!e) { w.setU32(offTable + 4 * i, 0xffffffff); continue; }
            w.setU32(offTable + 4 * i, body.len);
            const ki = keyIdx.get(e.key);
            if (ki === undefined) throw new Error('키 없음: ' + e.key);
            if (e.complex) {
              body.u16(16).u16(e.flags | 1).u32(ki).u32(e.parent).u32(e.items.length);
              for (const it of e.items) body.u32(it.name).u16(8).u8(0).u8(it.type).u32(it.data >>> 0);
            } else {
              const data = e.type === 0x03 ? gIdx.get(e.str) : e.data;
              body.u16(8).u16(e.flags & ~1).u32(ki).u16(8).u8(0).u8(e.type).u32(data >>> 0);
            }
          }
          w.bytes(body.toBytes());
          w.setU32(tstart + 4, w.len - tstart);
        }
      }
      w.setU32(start + 4, w.len - start);
    }
    w.setU32(4, w.len);
    return w.toBytes();
  }

  KTM.arsc = { parse, build, readPool, writePool };
})(typeof window !== 'undefined' ? window : globalThis);
