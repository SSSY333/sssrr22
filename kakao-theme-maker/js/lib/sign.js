/* APK 서명: X.509 인증서 생성, JAR(v1) 서명, APK Signature Scheme v2 */
(function (G) {
  'use strict';
  const KTM = G.KTM = G.KTM || {};
  const { ByteWriter, rd, concat, utf8, b64encode, b64decode, sha256 } = KTM.bytes;

  /* ---------- DER ---------- */
  function len(n) {
    if (n < 0x80) return [n];
    const b = []; while (n > 0) { b.unshift(n & 0xff); n = Math.floor(n / 256); }
    return [0x80 | b.length, ...b];
  }
  function tlv(tag, content) {
    content = content instanceof Uint8Array ? content : concat(content);
    return concat([new Uint8Array([tag, ...len(content.length)]), content]);
  }
  const der = {
    seq: (...c) => tlv(0x30, c),
    set: (...c) => tlv(0x31, c),
    int(b) {
      if (typeof b === 'number') { const a = []; do { a.unshift(b & 0xff); b = Math.floor(b / 256); } while (b > 0); b = new Uint8Array(a); }
      let i = 0; while (i < b.length - 1 && b[i] === 0 && !(b[i + 1] & 0x80)) i++;
      b = b.subarray(i);
      if (b[0] & 0x80) b = concat([new Uint8Array([0]), b]);
      return tlv(0x02, b);
    },
    nul: () => new Uint8Array([0x05, 0x00]),
    oid(s) {
      const p = s.split('.').map(Number); const out = [40 * p[0] + p[1]];
      for (let i = 2; i < p.length; i++) {
        let v = p[i]; const t = [v & 0x7f]; v = Math.floor(v / 128);
        while (v > 0) { t.unshift(0x80 | (v & 0x7f)); v = Math.floor(v / 128); }
        out.push(...t);
      }
      return tlv(0x06, new Uint8Array(out));
    },
    octet: (b) => tlv(0x04, b),
    bits: (b) => tlv(0x03, concat([new Uint8Array([0]), b])),
    utf8: (s) => tlv(0x0c, utf8(s)),
    time(d) {
      const p = (n, l) => String(n).padStart(l || 2, '0');
      const y = d.getUTCFullYear();
      const rest = p(d.getUTCMonth() + 1) + p(d.getUTCDate()) + p(d.getUTCHours()) + p(d.getUTCMinutes()) + p(d.getUTCSeconds()) + 'Z';
      if (y >= 1950 && y < 2050) return tlv(0x17, utf8(p(y % 100) + rest));
      return tlv(0x18, utf8(p(y, 4) + rest));
    },
    ctx: (n, c) => tlv(0xa0 + n, c),
  };

  /* 최소 DER 리더 */
  function readTLV(d, o) {
    const tag = d[o]; let l = d[o + 1], h = 2;
    if (l & 0x80) { const n = l & 0x7f; l = 0; for (let i = 0; i < n; i++) l = l * 256 + d[o + 2 + i]; h = 2 + n; }
    return { tag, start: o, hstart: o + h, end: o + h + l };
  }
  function children(d, t) {
    const out = []; let o = t.hstart;
    while (o < t.end) { const c = readTLV(d, o); out.push(c); o = c.end; }
    return out;
  }

  const OID = {
    sha256rsa: '1.2.840.113549.1.1.11', rsa: '1.2.840.113549.1.1.1', sha256: '2.16.840.1.101.3.4.2.1',
    cn: '2.5.4.3', o: '2.5.4.10', c: '2.5.4.6', signedData: '1.2.840.113549.1.7.2', data: '1.2.840.113549.1.7.1',
  };
  const ALG = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' };

  /* 인증서에서 serial / issuer / SPKI 추출 */
  function parseCert(cert) {
    const top = readTLV(cert, 0);
    const [tbs] = children(cert, top);
    const f = children(cert, tbs);
    let i = 0; if (f[0].tag === 0xa0) i = 1;
    const serial = f[i], issuer = f[i + 2], validity = f[i + 3], subject = f[i + 4], spki = f[i + 5];
    if (!spki || spki.tag !== 0x30) throw new Error('인증서 형식 오류');
    return {
      serial: cert.slice(serial.start, serial.end),
      issuer: cert.slice(issuer.start, issuer.end),
      subject: cert.slice(subject.start, subject.end),
      spki: cert.slice(spki.start, spki.end),
      validity: cert.slice(validity.start, validity.end),
    };
  }

  async function signRaw(key, data) { return new Uint8Array(await crypto.subtle.sign(ALG, key, data)); }

  async function generateKeyPair(cn, org) {
    const kp = await crypto.subtle.generateKey({ name: ALG.name, modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
    const spki = new Uint8Array(await crypto.subtle.exportKey('spki', kp.publicKey));
    const pkcs8 = new Uint8Array(await crypto.subtle.exportKey('pkcs8', kp.privateKey));
    const rdn = [der.set(der.seq(der.oid(OID.cn), der.utf8(cn || 'KakaoTalk Theme')))];
    if (org) rdn.push(der.set(der.seq(der.oid(OID.o), der.utf8(org))));
    const name = der.seq(...rdn);
    const serialBytes = crypto.getRandomValues(new Uint8Array(16)); serialBytes[0] &= 0x7f; serialBytes[0] |= 0x01;
    const now = new Date(); const nb = new Date(now.getTime() - 86400000);
    const na = new Date(now.getTime()); na.setUTCFullYear(na.getUTCFullYear() + 50);
    const algId = der.seq(der.oid(OID.sha256rsa), der.nul());
    const tbs = der.seq(der.ctx(0, der.int(2)), der.int(serialBytes), algId, name, der.seq(der.time(nb), der.time(na)), name, spki);
    const sig = await signRaw(kp.privateKey, tbs);
    const cert = der.seq(tbs, algId, der.bits(sig));
    return { pkcs8, cert };
  }

  /* PKCS#1 개인키를 PKCS#8 로 감싸기 */
  function pkcs1to8(pk1) {
    return der.seq(der.int(0), der.seq(der.oid(OID.rsa), der.nul()), der.octet(pk1));
  }
  function pemDecode(text, label) {
    const re = new RegExp('-----BEGIN ' + label + '-----([\\s\\S]*?)-----END ' + label + '-----');
    const m = re.exec(text); if (!m) return null;
    return b64decode(m[1].replace(/[^A-Za-z0-9+/=]/g, ''));
  }

  async function importKey(pkcs8) {
    return crypto.subtle.importKey('pkcs8', pkcs8, ALG, false, ['sign']);
  }

  /* 서명 키가 인증서와 짝이 맞는지 확인 */
  async function checkPair(keyObj) {
    const key = await importKey(keyObj.pkcs8);
    const c = parseCert(keyObj.cert);
    const pub = await crypto.subtle.importKey('spki', c.spki, ALG, false, ['verify']);
    const msg = utf8('pair-check');
    const s = await signRaw(key, msg);
    if (!(await crypto.subtle.verify(ALG, pub, s, msg))) throw new Error('개인키와 인증서가 서로 맞지 않습니다');
    return true;
  }

  /* ---------- v1 (JAR) ---------- */
  function mfAttr(name, value) {
    const line = utf8(name + ': ' + value);
    if (line.length <= 70) return concat([line, utf8('\r\n')]);
    const parts = [line.subarray(0, 70), utf8('\r\n')];
    for (let i = 70; i < line.length; i += 69) parts.push(utf8(' '), line.subarray(i, Math.min(i + 69, line.length)), utf8('\r\n'));
    return concat(parts);
  }

  async function v1Files(entries, keyObj) {
    const CRLF = utf8('\r\n');
    const mainMF = concat([mfAttr('Manifest-Version', '1.0'), mfAttr('Created-By', '1.0 (Android)'), CRLF]);
    const sections = [];
    for (const e of entries) {
      if (e.dir) continue;
      const dig = b64encode(await sha256(e.data));
      sections.push({ name: e.name, bytes: concat([mfAttr('Name', e.name), mfAttr('SHA-256-Digest', dig), CRLF]) });
    }
    const mf = concat([mainMF, ...sections.map((s) => s.bytes)]);
    const sfParts = [
      mfAttr('Signature-Version', '1.0'), mfAttr('Created-By', '1.0 (Android)'),
      mfAttr('SHA-256-Digest-Manifest', b64encode(await sha256(mf))),
      mfAttr('SHA-256-Digest-Manifest-Main-Attributes', b64encode(await sha256(mainMF))),
      mfAttr('X-Android-APK-Signed', '2'), CRLF,
    ];
    for (const s of sections) sfParts.push(mfAttr('Name', s.name), mfAttr('SHA-256-Digest', b64encode(await sha256(s.bytes))), CRLF);
    const sf = concat(sfParts);
    const key = await importKey(keyObj.pkcs8);
    const sig = await signRaw(key, sf);
    const c = parseCert(keyObj.cert);
    const sha256Alg = der.seq(der.oid(OID.sha256), der.nul());
    const signerInfo = der.seq(der.int(1), der.seq(c.issuer, c.serial), sha256Alg, der.seq(der.oid(OID.rsa), der.nul()), der.octet(sig));
    const signedData = der.seq(der.int(1), der.set(sha256Alg), der.seq(der.oid(OID.data)), der.ctx(0, keyObj.cert), der.set(signerInfo));
    const rsa = der.seq(der.oid(OID.signedData), der.ctx(0, signedData));
    return [
      { name: 'META-INF/MANIFEST.MF', data: mf, compress: true },
      { name: 'META-INF/CERT.SF', data: sf, compress: true },
      { name: 'META-INF/CERT.RSA', data: rsa, compress: true },
    ];
  }

  /* ---------- v2 ---------- */
  function lp(b) { const w = new ByteWriter(b.length + 4); w.u32(b.length).bytes(b); return w.toBytes(); }

  async function contentDigest(sections) {
    const CH = 1 << 20; const digests = []; let count = 0;
    for (const s of sections) {
      for (let o = 0; o < s.length; o += CH) {
        const part = s.subarray(o, Math.min(o + CH, s.length));
        const h = new ByteWriter(part.length + 5); h.u8(0xa5).u32(part.length).bytes(part);
        digests.push(await sha256(h.toBytes())); count++;
      }
    }
    const top = new ByteWriter(5 + 32 * count); top.u8(0x5a).u32(count);
    for (const d of digests) top.bytes(d);
    return sha256(top.toBytes());
  }

  async function v2Sign(zip, keyObj) {
    const { bytes, cdOffset, cdSize } = zip;
    const s1 = bytes.subarray(0, cdOffset), s3 = bytes.subarray(cdOffset, cdOffset + cdSize), s4 = bytes.subarray(cdOffset + cdSize);
    const ALGID = 0x0103; // RSASSA-PKCS1-v1_5 + SHA2-256
    const digest = await contentDigest([s1, s3, s4]);
    const c = parseCert(keyObj.cert);
    const dw = new ByteWriter(64); dw.u32(ALGID).bytes(lp(digest));
    const signedData = concat([lp(lp(dw.toBytes())), lp(lp(keyObj.cert)), lp(new Uint8Array(0))]);
    const key = await importKey(keyObj.pkcs8);
    const sig = await signRaw(key, signedData);
    const sw = new ByteWriter(300); sw.u32(ALGID).bytes(lp(sig));
    const signer = concat([lp(signedData), lp(lp(sw.toBytes())), lp(c.spki)]);
    const v2block = lp(lp(signer));
    // APK Signing Block
    const pairW = new ByteWriter(v2block.length + 16);
    pairW.u64(v2block.length + 4).u32(0x7109871a).bytes(v2block);
    const pairs = pairW.toBytes();
    const blockSize = pairs.length + 8 + 16;
    const bw = new ByteWriter(blockSize + 8);
    bw.u64(blockSize).bytes(pairs).u64(blockSize).bytes(utf8('APK Sig Block 42'));
    const block = bw.toBytes();
    const eocd = s4.slice();
    const newCd = cdOffset + block.length;
    for (let i = 0; i < 4; i++) eocd[16 + i] = (newCd >>> (8 * i)) & 0xff;
    return concat([s1, block, s3, eocd]);
  }

  KTM.sign = { der, parseCert, generateKeyPair, pkcs1to8, pemDecode, importKey, checkPair, v1Files, v2Sign, contentDigest };
})(typeof window !== 'undefined' ? window : globalThis);
