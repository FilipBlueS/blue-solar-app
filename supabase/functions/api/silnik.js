// Silnik: uruchamia funkcję z Kod.gs na danych z bazy. Niezależny od platformy (db = adapter).
import { setCtx, Need } from "./shim.js";
import * as kod from "./kod.js";

const SH = kod.__SH;
const names = {}; Object.keys(SH).forEach(k => { names[SH[k].name] = k; });
const potrzebne = new Map(); // funkcja -> arkusze użyte ostatnio (żeby ładować od razu)

function nowyCtx(dane) {
  const sheets = {};
  for (const [k, rows] of Object.entries(dane.sheets)) sheets[k] = { header: SH[k].cols.slice(), rows: rows.map(r => r.slice()), dirty: new Set(), full: false, n0: rows.length };
  return { sheets, names, cols: SH, kv: new Map(dane.kv), kvDirty: new Map(), mails: [], files: new Map(dane.files), newFiles: [], missing: [] };
}

// Jedno przebiegnięcie funkcji. Gdy zabraknie arkusza/pliku – doładowuje i powtarza.
async function przebieg(db, fn, args, dane, tx, tabela) {
  for (let proba = 0; proba < 25; proba++) {
    const c = nowyCtx(dane);
    setCtx(c); kod.__reset();
    let wynik, blad = null;
    try { wynik = tabela[fn](...args); } catch (e) { blad = e; }
    setCtx(null);
    if (c.missing.length) {
      for (const [kind, key] of c.missing) {
        if (kind === "sheet" && !dane.sheets[key]) dane.sheets[key] = await db.wczytajArkusz(key, tx);
        if (kind === "file" && !dane.files.has(key)) dane.files.set(key, await db.wczytajPlik(key, tx));
      }
      continue;
    }
    if (blad && blad instanceof Need) continue;
    const zmiany = Object.entries(c.sheets).filter(([, s]) => s.full || s.dirty.size);
    return { wynik, blad, c, zmiany };
  }
  throw new Error("Za dużo doładowań danych.");
}

export async function wywolaj(db, fn, args, cron) {
  const tabela = cron ? kod.__cron : kod.__fns;
  if (!Object.prototype.hasOwnProperty.call(tabela, fn)) throw new Error("Nieznana funkcja.");
  const start = potrzebne.get(fn) || [];
  const dane = { sheets: await db.wczytajArkusze(start), kv: await db.wczytajKv(), files: new Map() };
  let r = await przebieg(db, fn, args, dane, null, tabela);
  if (r.zmiany.length || r.c.newFiles.length) {
    // zapis: powtórka pod blokadą na świeżych danych, żeby dwie osoby naraz niczego sobie nie nadpisały
    r = await db.wTransakcji(async tx => {
      const klucze = Object.keys(r.c.sheets);
      const swieze = { sheets: await db.wczytajArkusze(klucze, tx), kv: await db.wczytajKv(tx), files: dane.files };
      const r2 = await przebieg(db, fn, args, swieze, tx, tabela);
      for (const [k, s] of r2.zmiany) await db.zapiszArkusz(k, s, tx);
      for (const [id, f] of r2.c.newFiles) await db.zapiszPlik(id, f, tx);
      await db.zapiszKv(r2.c.kvDirty, tx);
      await db.dodajMaile(r2.c.mails, tx);
      return r2;
    });
  } else {
    await db.zapiszKv(r.c.kvDirty, null);
    await db.dodajMaile(r.c.mails, null);
  }
  potrzebne.set(fn, Object.keys(r.c.sheets));
  if (r.blad) throw r.blad;
  return r.wynik === undefined ? null : r.wynik;
}
