/* 갤럭시(안드로이드) 테마 APK 조립 */
(function (G) {
  'use strict';
  const KTM = G.KTM = G.KTM || {};
  const B = () => KTM.bytes;

  const PKG_RE = /^[a-zA-Z][a-zA-Z0-9_]*(\.[a-zA-Z][a-zA-Z0-9_]*)+$/;

  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  /**
   * opt: { packageName, versionCode, versionName,
   *        strings: { app_name:{def,ko,ja}, theme_title:{...}, apply:{...}, install_kakaotalk:{...} },
   *        colors: { 리소스이름: 0xAARRGGBB }, pngs: Map(경로 → PNG 바이트), key:{pkcs8,cert} }
   */
  async function buildApk(opt, progress) {
    const T = KTM.TEMPLATE;
    if (!T) throw new Error('템플릿 데이터(template-data.js)를 불러오지 못했습니다');
    const say = progress || (() => {});
    if (!PKG_RE.test(opt.packageName) || opt.packageName.length > 120) throw new Error('패키지 이름 형식이 올바르지 않습니다: ' + opt.packageName);
    const vc = Number(opt.versionCode);
    if (!Number.isInteger(vc) || vc < 1 || vc > 2100000000) throw new Error('버전 코드는 1 이상의 정수여야 합니다');
    if (!opt.versionName || !String(opt.versionName).trim()) throw new Error('버전 이름이 비어 있습니다');

    say('리소스 테이블 만드는 중');
    const table = clone(T.arsc);
    const pkg = table.packages[0];
    pkg.name = opt.packageName;
    const cfgLocale = (cfg) => {
      const a = cfg.config[8], b = cfg.config[9];
      return a ? String.fromCharCode(a, b) : 'def';
    };
    const missing = [];
    for (const ty of pkg.types) {
      for (const cfg of ty.configs) {
        for (const i in cfg.entries) {
          const e = cfg.entries[i];
          if (ty.name === 'color' && e.type !== 0x03) {
            const v = opt.colors[e.key];
            if (v === undefined || v === null || isNaN(v)) { missing.push('색상 ' + e.key); continue; }
            e.data = v >>> 0;
            e.type = ((v >>> 24) === 0xff) ? 0x1d : 0x1c;
          } else if (ty.name === 'string') {
            const s = opt.strings[e.key];
            const loc = cfgLocale(cfg);
            const val = s && (s[loc] || s.def);
            if (!val || !String(val).trim()) { missing.push('문자열 ' + e.key + '(' + loc + ')'); continue; }
            e.str = String(val);
          }
        }
      }
    }
    if (missing.length) throw new Error('빠진 값이 있습니다: ' + missing.join(', '));
    const arsc = KTM.arsc.build(table);

    say('매니페스트 만드는 중');
    const ax = KTM.axml.parse(B().b64decode(T.manifest));
    KTM.axml.setAttr(ax, 'manifest', 'package', opt.packageName);
    KTM.axml.setAttr(ax, 'manifest', 'versionName', String(opt.versionName));
    KTM.axml.setAttr(ax, 'manifest', 'versionCode', vc);
    const manifest = KTM.axml.build(ax);

    const entries = [{ name: 'AndroidManifest.xml', data: manifest, compress: true }];
    const names = Object.keys(T.files);
    const resXml = names.filter((n) => n.startsWith('res/')).sort();
    for (const n of resXml) entries.push({ name: n, data: B().b64decode(T.files[n]), compress: true });
    const pngMissing = [];
    for (const p of T.pngs) {
      const data = opt.pngs.get(p);
      if (!data) { pngMissing.push(p); continue; }
      KTM.png9.size(data); // PNG 유효성 확인
      if (p.endsWith('.9.png') && !KTM.png9.readNinePatch(data)) throw new Error('9-patch 정보가 없습니다: ' + p);
      entries.push({ name: p, data, compress: false, align: 4 });
    }
    if (pngMissing.length) throw new Error('이미지가 빠졌습니다: ' + pngMissing.join(', '));
    entries.push({ name: 'resources.arsc', data: arsc, compress: false, align: 4 });
    for (const n of names.filter((n) => !n.startsWith('res/')).sort()) entries.push({ name: n, data: B().b64decode(T.files[n]), compress: true });

    say('서명하는 중 (v1)');
    const v1 = await KTM.sign.v1Files(entries, opt.key);
    const all = v1.concat(entries); // MANIFEST.MF 를 맨 앞에 (JarInputStream 호환)
    say('압축하는 중');
    const zip = await KTM.zip.writeZip(all, { date: new Date(2026, 0, 1) });
    say('서명하는 중 (v2)');
    return KTM.sign.v2Sign(zip, opt.key);
  }

  KTM.buildApk = buildApk;
  KTM.PKG_RE = PKG_RE;
})(typeof window !== 'undefined' ? window : globalThis);
