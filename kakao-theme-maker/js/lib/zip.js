/* ZIP 작성기 (무압축/deflate, 4바이트 정렬 지원) */
(function (G) {
  'use strict';
  const KTM = G.KTM = G.KTM || {};
  const { ByteWriter, crc32, utf8 } = KTM.bytes;

  async function deflateRaw(data) {
    const cs = new CompressionStream('deflate-raw');
    const stream = new Blob([data]).stream().pipeThrough(cs);
    return new Uint8Array(await new Response(stream).arrayBuffer());
  }

  function dosDateTime(date) {
    const d = date || new Date();
    const y = Math.max(1980, d.getFullYear());
    return {
      time: (d.getHours() << 11) | (d.getMinutes() << 5) | (Math.floor(d.getSeconds() / 2)),
      date: ((y - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate(),
    };
  }

  /**
   * entries: [{name, data(Uint8Array), compress:bool, align:number(0=none), dir:bool}]
   * 반환: { bytes, cdOffset, cdSize } — APK 서명에 필요한 위치 정보 포함
   */
  async function writeZip(entries, opts) {
    opts = opts || {};
    const dt = dosDateTime(opts.date);
    const w = new ByteWriter(1 << 20);
    const cdRecs = [];
    const names = new Set();
    for (const e of entries) {
      if (names.has(e.name)) throw new Error('ZIP 항목 이름 중복: ' + e.name);
      names.add(e.name);
      const nameBytes = utf8(e.name);
      const data = e.dir ? new Uint8Array(0) : e.data;
      if (!(data instanceof Uint8Array)) throw new Error('ZIP 항목 데이터 오류: ' + e.name);
      const crc = crc32(data);
      let method = 0, payload = data;
      if (e.compress && data.length > 0) {
        const z = await deflateRaw(data);
        if (z.length < data.length) { method = 8; payload = z; }
      }
      const offset = w.len;
      let extra = new Uint8Array(0);
      if (method === 0 && e.align && !e.dir) {
        const base = offset + 30 + nameBytes.length;
        let pad = (e.align - ((base + 6) % e.align)) % e.align;
        extra = new Uint8Array(6 + pad);
        extra[0] = 0x35; extra[1] = 0xd9; // 0xd935: Android 정렬 extra 필드
        extra[2] = (2 + pad) & 0xff; extra[3] = ((2 + pad) >> 8) & 0xff;
        extra[4] = e.align & 0xff; extra[5] = (e.align >> 8) & 0xff;
      }
      const ver = method === 8 ? 20 : (e.dir ? 20 : 10);
      const flags = /[^\x00-\x7f]/.test(e.name) ? 0x800 : 0;
      w.u32(0x04034b50).u16(ver).u16(flags).u16(method).u16(dt.time).u16(dt.date)
        .u32(crc).u32(payload.length).u32(data.length).u16(nameBytes.length).u16(extra.length)
        .bytes(nameBytes).bytes(extra).bytes(payload);
      if (method === 0 && e.align && !e.dir && (offset + 30 + nameBytes.length + extra.length) % e.align !== 0)
        throw new Error('정렬 실패: ' + e.name);
      cdRecs.push({ nameBytes, ver, flags, method, crc, csize: payload.length, usize: data.length, offset, dir: !!e.dir });
    }
    const cdOffset = w.len;
    for (const r of cdRecs) {
      w.u32(0x02014b50).u16(ver16(r)).u16(r.ver).u16(r.flags).u16(r.method).u16(dt.time).u16(dt.date)
        .u32(r.crc).u32(r.csize).u32(r.usize).u16(r.nameBytes.length).u16(0).u16(0).u16(0).u16(0)
        .u32(r.dir ? 0x10 : 0).u32(r.offset).bytes(r.nameBytes);
    }
    const cdSize = w.len - cdOffset;
    w.u32(0x06054b50).u16(0).u16(0).u16(cdRecs.length).u16(cdRecs.length).u32(cdSize).u32(cdOffset).u16(0);
    return { bytes: w.toBytes(), cdOffset, cdSize };
    function ver16(r) { return r.ver; }
  }

  KTM.zip = { writeZip, deflateRaw };
})(typeof window !== 'undefined' ? window : globalThis);
/* ZIP 읽기 (테마 불러오기용) */
(function (G) {
  'use strict';
  const KTM = G.KTM;
  const { rd } = KTM.bytes;
  async function inflateRaw(data) {
    const ds = new DecompressionStream('deflate-raw');
    const stream = new Blob([data]).stream().pipeThrough(ds);
    return new Uint8Array(await new Response(stream).arrayBuffer());
  }
  async function readZip(bytes) {
    let eocd = -1;
    for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65557); i--) {
      if (rd.u32(bytes, i) === 0x06054b50) { eocd = i; break; }
    }
    if (eocd < 0) throw new Error('ZIP 파일이 아닙니다');
    const count = rd.u16(bytes, eocd + 10);
    let p = rd.u32(bytes, eocd + 16);
    const out = new Map();
    for (let i = 0; i < count; i++) {
      if (rd.u32(bytes, p) !== 0x02014b50) throw new Error('ZIP 중앙 디렉터리 손상');
      const method = rd.u16(bytes, p + 10), csize = rd.u32(bytes, p + 20);
      const nlen = rd.u16(bytes, p + 28), xlen = rd.u16(bytes, p + 30), clen = rd.u16(bytes, p + 32);
      const lho = rd.u32(bytes, p + 42);
      const name = new TextDecoder().decode(bytes.subarray(p + 46, p + 46 + nlen));
      p += 46 + nlen + xlen + clen;
      if (name.endsWith('/')) continue;
      const lnl = rd.u16(bytes, lho + 26), lxl = rd.u16(bytes, lho + 28);
      const start = lho + 30 + lnl + lxl;
      const raw = bytes.subarray(start, start + csize);
      out.set(name, { method, raw, offset: lho, dataOffset: start });
    }
    return {
      names: [...out.keys()],
      has: (n) => out.has(n),
      info: (n) => out.get(n),
      async get(n) {
        const e = out.get(n); if (!e) return null;
        if (e.method === 0) return e.raw.slice();
        if (e.method === 8) return inflateRaw(e.raw);
        throw new Error('지원하지 않는 압축 방식: ' + n);
      },
    };
  }
  KTM.zip.readZip = readZip;
  KTM.zip.inflateRaw = inflateRaw;
})(typeof window !== 'undefined' ? window : globalThis);
