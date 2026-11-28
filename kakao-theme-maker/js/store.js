/* IndexedDB 저장소 (사용할 수 없으면 메모리에만 보관) */
(function (G) {
  'use strict';
  const KTM = G.KTM = G.KTM || {};
  const mem = new Map();
  let dbp = null;
  function db() {
    if (dbp) return dbp;
    dbp = new Promise((res) => {
      try {
        const r = indexedDB.open('kakao-theme-maker', 1);
        r.onupgradeneeded = () => r.result.createObjectStore('kv');
        r.onsuccess = () => res(r.result);
        r.onerror = () => res(null);
        r.onblocked = () => res(null);
      } catch (e) { res(null); }
    });
    return dbp;
  }
  async function get(k) {
    const d = await db();
    if (!d) return mem.get(k);
    return new Promise((res) => {
      try {
        const q = d.transaction('kv', 'readonly').objectStore('kv').get(k);
        q.onsuccess = () => res(q.result); q.onerror = () => res(mem.get(k));
      } catch (e) { res(mem.get(k)); }
    });
  }
  async function set(k, v) {
    mem.set(k, v);
    const d = await db();
    if (!d) return false;
    return new Promise((res) => {
      try {
        const tx = d.transaction('kv', 'readwrite'); tx.objectStore('kv').put(v, k);
        tx.oncomplete = () => res(true); tx.onerror = () => res(false); tx.onabort = () => res(false);
      } catch (e) { res(false); }
    });
  }
  KTM.store = { get, set };
})(typeof window !== 'undefined' ? window : globalThis);
