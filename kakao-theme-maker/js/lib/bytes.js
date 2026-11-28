/* 바이트 처리 공용 도구 */
(function (G) {
  'use strict';
  const KTM = G.KTM = G.KTM || {};

  class ByteWriter {
    constructor(size) { this.buf = new Uint8Array(size || 1024); this.len = 0; }
    ensure(n) {
      if (this.len + n <= this.buf.length) return;
      let cap = this.buf.length * 2;
      while (cap < this.len + n) cap *= 2;
      const nb = new Uint8Array(cap); nb.set(this.buf.subarray(0, this.len)); this.buf = nb;
    }
    u8(v) { this.ensure(1); this.buf[this.len++] = v & 0xff; return this; }
    u16(v) { this.ensure(2); this.buf[this.len++] = v & 0xff; this.buf[this.len++] = (v >>> 8) & 0xff; return this; }
    u32(v) { this.ensure(4); for (let i = 0; i < 4; i++) this.buf[this.len++] = (v >>> (8 * i)) & 0xff; return this; }
    u64(v) { this.u32(v % 4294967296); this.u32(Math.floor(v / 4294967296)); return this; }
    u32be(v) { this.ensure(4); for (let i = 3; i >= 0; i--) this.buf[this.len++] = (v >>> (8 * i)) & 0xff; return this; }
    bytes(b) { this.ensure(b.length); this.buf.set(b, this.len); this.len += b.length; return this; }
    zeros(n) { this.ensure(n); this.buf.fill(0, this.len, this.len + n); this.len += n; return this; }
    align(n) { while (this.len % n) this.u8(0); return this; }
    setU32(off, v) { for (let i = 0; i < 4; i++) this.buf[off + i] = (v >>> (8 * i)) & 0xff; }
    setU16(off, v) { this.buf[off] = v & 0xff; this.buf[off + 1] = (v >>> 8) & 0xff; }
    toBytes() { return this.buf.slice(0, this.len); }
  }

  const rd = {
    u16: (d, o) => d[o] | (d[o + 1] << 8),
    u32: (d, o) => (d[o] | (d[o + 1] << 8) | (d[o + 2] << 16) | (d[o + 3] << 24)) >>> 0,
    u32be: (d, o) => ((d[o] << 24) | (d[o + 1] << 16) | (d[o + 2] << 8) | d[o + 3]) >>> 0,
  };

  let CRC_TABLE = null;
  function crc32(data, crc) {
    if (!CRC_TABLE) {
      CRC_TABLE = new Uint32Array(256);
      for (let n = 0; n < 256; n++) {
        let c = n;
        for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
        CRC_TABLE[n] = c >>> 0;
      }
    }
    let c = (crc === undefined ? 0 : crc) ^ 0xffffffff;
    for (let i = 0; i < data.length; i++) c = CRC_TABLE[(c ^ data[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  }

  function concat(arrs) {
    let n = 0; for (const a of arrs) n += a.length;
    const out = new Uint8Array(n); let o = 0;
    for (const a of arrs) { out.set(a, o); o += a.length; }
    return out;
  }

  function b64decode(s) {
    const bin = atob(s); const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  function b64encode(bytes) {
    let s = ''; const CH = 0x8000;
    for (let i = 0; i < bytes.length; i += CH) s += String.fromCharCode.apply(null, bytes.subarray(i, i + CH));
    return btoa(s);
  }

  const enc = new TextEncoder();
  const utf8 = (s) => enc.encode(s);
  const utf8dec = (b) => new TextDecoder().decode(b);

  async function sha256(data) { return new Uint8Array(await crypto.subtle.digest('SHA-256', data)); }

  function equalBytes(a, b) {
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
    return true;
  }

  KTM.bytes = { ByteWriter, rd, crc32, concat, b64decode, b64encode, utf8, utf8dec, sha256, equalBytes };
})(typeof window !== 'undefined' ? window : globalThis);
