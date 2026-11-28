/* 바이너리 AndroidManifest.xml 수정기 */
(function (G) {
  'use strict';
  const KTM = G.KTM = G.KTM || {};
  const { ByteWriter, rd } = KTM.bytes;
  const { readPool, writePool } = KTM.arsc;

  function parse(d) {
    if (rd.u16(d, 0) !== 0x0003) throw new Error('바이너리 XML 형식이 아닙니다');
    const p = readPool(d, 8);
    return { strings: p.strs.slice(), isUtf8: p.isUtf8, rest: d.slice(8 + p.size) };
  }

  function build(ax) {
    const pool = writePool(ax.strings, ax.isUtf8);
    const w = new ByteWriter(8 + pool.length + ax.rest.length);
    w.u16(0x0003).u16(8).u32(8 + pool.length + ax.rest.length).bytes(pool).bytes(ax.rest);
    return w.toBytes();
  }

  /* 요소 순회: cb(elementName, attrs[]) — attrs 에 rest 내부 오프셋 포함 */
  function walk(ax, cb) {
    const d = ax.rest; let o = 0;
    while (o < d.length) {
      const t = rd.u16(d, o), sz = rd.u32(d, o + 4);
      if (sz < 8) throw new Error('바이너리 XML 손상');
      if (t === 0x0102) {
        const name = rd.u32(d, o + 20);
        const ast = rd.u16(d, o + 24), asz = rd.u16(d, o + 26), ac = rd.u16(d, o + 28);
        const attrs = [];
        for (let j = 0; j < ac; j++) {
          const a = o + 16 + ast + j * asz;
          attrs.push({ off: a, name: ax.strings[rd.u32(d, a + 4)], raw: rd.u32(d, a + 8) | 0, type: d[a + 15], data: rd.u32(d, a + 16) });
        }
        cb(ax.strings[name], attrs);
      }
      o += sz;
    }
  }

  function setAttr(ax, elementName, attrName, value) {
    let done = false;
    walk(ax, (el, attrs) => {
      if (el !== elementName || done) return;
      for (const a of attrs) {
        if (a.name !== attrName) continue;
        const d = ax.rest;
        const setU32 = (off, v) => { for (let i = 0; i < 4; i++) d[off + i] = (v >>> (8 * i)) & 0xff; };
        if (typeof value === 'string') {
          if (a.type !== 0x03) throw new Error(attrName + ' 속성이 문자열이 아닙니다');
          const idx = ax.strings.length; ax.strings.push(value);
          setU32(a.off + 8, idx); setU32(a.off + 16, idx);
        } else {
          if (a.type !== 0x10) throw new Error(attrName + ' 속성이 정수가 아닙니다');
          setU32(a.off + 16, value >>> 0);
        }
        done = true;
      }
    });
    if (!done) throw new Error('매니페스트에서 ' + attrName + ' 속성을 찾지 못했습니다');
  }

  function readAttr(ax, elementName, attrName) {
    let v;
    walk(ax, (el, attrs) => {
      if (el !== elementName || v !== undefined) return;
      for (const a of attrs) if (a.name === attrName) v = a.type === 0x03 ? ax.strings[a.raw] : a.data;
    });
    return v;
  }

  KTM.axml = { parse, build, walk, setAttr, readAttr };
})(typeof window !== 'undefined' ? window : globalThis);
