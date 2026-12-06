// 공용 유틸리티 — 전역 네임스페이스 MG (메이드 구달)
'use strict';
window.MG = window.MG || {};

MG.U = (() => {
  // 결정적 난수 (시드 고정): 날씨, 맵 장식 배치 등
  function hash(str) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function rng(seed) {
    let s = (typeof seed === 'string' ? hash(seed) : seed >>> 0) || 1;
    return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  }
  const rand = Math.random;
  const pick = (arr, r = rand) => arr[Math.floor(r() * arr.length)];
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;

  // 색 보정
  function hexToRgb(h) {
    h = h.replace('#', '');
    if (h.length === 3) h = h.split('').map(c => c + c).join('');
    const n = parseInt(h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function rgbToHex(r, g, b) {
    return '#' + [r, g, b].map(v => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('');
  }
  function shade(hex, f) { // f>0 밝게, f<0 어둡게 (-1..1)
    const [r, g, b] = hexToRgb(hex);
    if (f >= 0) return rgbToHex(r + (255 - r) * f, g + (255 - g) * f, b + (255 - b) * f);
    return rgbToHex(r * (1 + f), g * (1 + f), b * (1 + f));
  }
  function mix(a, b, t) {
    const A = hexToRgb(a), B = hexToRgb(b);
    return rgbToHex(lerp(A[0], B[0], t), lerp(A[1], B[1], t), lerp(A[2], B[2], t));
  }

  // 한국어 조사 처리
  function hasBatchim(word) {
    if (!word) return false;
    const ch = word.charCodeAt(word.length - 1);
    if (ch < 0xac00 || ch > 0xd7a3) return /[013678lmnr]$/i.test(word); // 숫자·영문 근사
    return (ch - 0xac00) % 28 !== 0;
  }
  function isRieul(word) {
    const ch = word.charCodeAt(word.length - 1);
    return ch >= 0xac00 && ch <= 0xd7a3 && (ch - 0xac00) % 28 === 8;
  }
  // 이름 뒤 조사 자동 교정: '서무진가' → '서무진이', '지우이' → '지우가' (받침에 맞게)
  const JOSA_PAIRS = [['이랑', '랑'], ['으로', '로'], ['이', '가'], ['은', '는'], ['을', '를'], ['과', '와'], ['아', '야']];
  function fixJosa(text, names) {
    if (!text || !names || !names.length) return text;
    let t = String(text);
    const uniq = [...new Set(names.filter(n => n && n.length >= 2))].sort((a, b) => b.length - a.length);
    for (const n of uniq) {
      const esc = n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const re = new RegExp('(^|[^가-힣])(' + esc + ')(이랑|랑|으로|로|이|가|은|는|을|를|과|와|아|야)(?=[\\s.,!?…~\'"」)』]|$)', 'g');
      t = t.replace(re, (m, pre, w, j) => {
        const pair = JOSA_PAIRS.find(p => p.includes(j)); if (!pair) return m;
        const b = hasBatchim(w);
        let right = pair[0] === '으로' ? (b && !isRieul(w) ? '으로' : '로') : b ? pair[0] : pair[1];
        return pre + w + right;
      });
    }
    return t;
  }
  const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
  return { fixJosa, hash, rng, pick, clamp, lerp, shade, mix, hexToRgb, rgbToHex, hasBatchim, dist };
})();
