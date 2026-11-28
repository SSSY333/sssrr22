#!/usr/bin/env node
/*
 * 카카오톡 테마 APK 에서 "구조"만 뽑아 js/template-data.js 를 만듭니다.
 * 이미지·테마 이름·색상 같은 테마 내용은 넣지 않습니다.
 *   사용법: node tools/make-template.cjs <원본테마.apk>
 */
const fs = require('fs'), vm = require('vm'), path = require('path');
const JS = path.join(__dirname, '..', 'js');
for (const f of ['lib/bytes.js', 'lib/zip.js', 'lib/arsc.js', 'lib/axml.js'])
  vm.runInThisContext(fs.readFileSync(path.join(JS, f), 'utf8'), { filename: f });
const K = globalThis.KTM;

(async () => {
  const src = process.argv[2];
  if (!src) { console.error('사용법: node tools/make-template.cjs <theme.apk>'); process.exit(1); }
  const z = await K.zip.readZip(new Uint8Array(fs.readFileSync(src)));
  const files = {};
  for (const n of z.names) {
    if (n.startsWith('META-INF/') || n === 'AndroidManifest.xml' || n === 'resources.arsc') continue;
    if (n.endsWith('.png')) continue;           // 이미지는 도구가 새로 만듦
    if (n.startsWith('assets/')) continue;      // 테마별 부가 파일 제외
    files[n] = K.bytes.b64encode(await z.get(n));
  }
  // 매니페스트: 패키지·버전 이름을 중립 값으로
  const ax = K.axml.parse(await z.get('AndroidManifest.xml'));
  const pkgOld = K.axml.readAttr(ax, 'manifest', 'package');
  const verOld = K.axml.readAttr(ax, 'manifest', 'versionName');
  ax.strings = ax.strings.map((s) => s === pkgOld ? 'com.kakao.talk.theme.template' : s === verOld ? '1.0' : s);
  const manifest = K.bytes.b64encode(K.axml.build(ax));
  // 리소스 테이블: 구조만, 값은 비움
  const t = K.arsc.parse(await z.get('resources.arsc'));
  const pkg = t.packages[0];
  pkg.name = 'com.kakao.talk.theme.template';
  const userStrings = new Set();
  for (const ty of pkg.types) for (const cfg of ty.configs) for (const i in cfg.entries) {
    const e = cfg.entries[i];
    if (ty.name === 'string') { userStrings.add(e.str); e.str = ''; }
    if (ty.name === 'color' && e.type !== 0x03) { e.data = 0xff000000; e.type = 0x1c; }
  }
  t.globalStrings = t.globalStrings.filter((s) => s.startsWith('res/'));
  const pngs = [];
  for (const ty of pkg.types) for (const cfg of ty.configs) for (const i in cfg.entries) {
    const e = cfg.entries[i];
    if (e.type === 0x03 && /\.png$/.test(e.str)) pngs.push(e.str);
  }
  const out = '/* 자동 생성 파일 (tools/make-template.cjs) — 카카오톡 테마 APK 의 구조 템플릿 */\n' +
    '(function(G){(G.KTM=G.KTM||{}).TEMPLATE=' + JSON.stringify({ files, manifest, arsc: t, pngs }) + ';})(typeof window!=="undefined"?window:globalThis);\n';
  fs.writeFileSync(path.join(JS, 'template-data.js'), out);
  console.log('완료: 파일', Object.keys(files).length, '개, PNG 슬롯', pngs.length, '개, 크기', (out.length / 1024 / 1024).toFixed(2), 'MB');
})().catch((e) => { console.error(e); process.exit(1); });
