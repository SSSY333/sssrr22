// 빌드: 여러 파일을 HTML 한 파일로 합친다 (글꼴은 base64로 포함)
//   node tools/build.js  →  dist/gudal.html (오프라인 한 파일) + dist/gudal-artifact.html (claude.ai 아티팩트용)
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const read = p => fs.readFileSync(path.join(ROOT, p), 'utf8');
let html = read('index.html');
let css = read('css/style.css');
const font = fs.readFileSync(path.join(ROOT, 'fonts/Jua-sub.woff2')).toString('base64');
css = css.replace("url('../fonts/Jua-sub.woff2')", `url(data:font/woff2;base64,${font})`);
html = html.replace(/<link rel="stylesheet" href="css\/style\.css" \/>/, () => `<style>\n${css}\n</style>`);
html = html.replace(/<script src="([^"]+)"><\/script>/g, (_, src) => `<script>\n/* ${src} */\n${read(src).replace(/<\/script/gi, '<\\/script')}\n</script>`);
fs.mkdirSync(path.join(ROOT, 'dist'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'dist/gudal.html'), html);
// 아티팩트: 문서 껍데기(doctype/html/head/body)는 게시할 때 붙으므로 뺀다
const art = html
  .replace(/<!doctype html>\s*/i, '').replace(/<html[^>]*>\s*/i, '').replace(/<\/html>\s*$/i, '')
  .replace(/<head>\s*/i, '').replace(/<\/head>\s*/i, '').replace(/<body>\s*/i, '').replace(/<\/body>\s*/i, '')
  .replace(/\s*<meta charset="utf-8" \/>/i, '').replace(/\s*<meta name="viewport"[^>]*>/i, '').replace(/\s*<meta name="theme-color"[^>]*>/i, '')
  .replace('<style>', '<style>\n:root { color-scheme: dark; }');
fs.writeFileSync(path.join(ROOT, 'dist/gudal-artifact.html'), art.trimStart());
console.log('dist/gudal.html', (fs.statSync(path.join(ROOT, 'dist/gudal.html')).size / 1024).toFixed(0) + ' KB');
