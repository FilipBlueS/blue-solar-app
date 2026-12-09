// Baza w pamięci do testów silnika.
export function bazaWPamieci() {
  const ark = {}, kv = new Map(), pliki = new Map(), maile = [];
  let blok = Promise.resolve();
  return {
    ark, kv, maile,
    async wczytajArkusze(keys) { const o = {}; keys.forEach(k => { o[k] = (ark[k] || []).map(r => r.slice()); }); return o; },
    async wczytajArkusz(k) { return (ark[k] || []).map(r => r.slice()); },
    async wczytajKv() { return [...kv].filter(([, e]) => !e.exp || e.exp > Date.now()); },
    async wczytajPlik(id) { return pliki.get(id); },
    async wTransakcji(fn) { const p = blok.then(() => fn(null)); blok = p.catch(() => {}); return p; },
    async zapiszArkusz(k, s) { ark[k] = s.rows.map(r => r.slice()); },
    async zapiszPlik(id, f) { pliki.set(id, f); },
    async zapiszKv(d) { for (const [k, e] of d) { if (e) kv.set(k, e); else kv.delete(k); } },
    async dodajMaile(m) { maile.push(...m); },
  };
}
