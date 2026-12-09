// Punkt wejścia: POST {fn, args} -> wynik funkcji z Kod.gs. Zastępuje google.script.run.
import postgres from "npm:postgres@3.4.5";
import { wywolaj } from "./silnik.js";

const sql = postgres(Deno.env.get("SUPABASE_DB_URL")!, { prepare: false, max: 5, idle_timeout: 20 });
const q = (tx: any) => tx || sql;

const db = {
  async wczytajArkusze(keys: string[], tx?: any) {
    const o: Record<string, string[][]> = {}; keys.forEach(k => { o[k] = []; });
    if (!keys.length) return o;
    const rows = await q(tx)`select arkusz, nr, w from arkusze_wiersze where arkusz = any(${keys}) order by arkusz, nr`;
    for (const r of rows) o[r.arkusz][r.nr] = r.w;
    for (const k of keys) o[k] = o[k].filter(Boolean);
    return o;
  },
  async wczytajArkusz(k: string, tx?: any) { return (await db.wczytajArkusze([k], tx))[k]; },
  async wczytajKv(tx?: any) {
    const rows = await q(tx)`select klucz, wartosc, wygasa from kv where wygasa is null or wygasa > now()`;
    return rows.map((r: any) => [r.klucz, { v: r.wartosc, exp: r.wygasa ? new Date(r.wygasa).getTime() : null }]);
  },
  async wczytajPlik(id: string, tx?: any) {
    const [r] = await q(tx)`select nazwa, mime, dane from pliki where id = ${id}`;
    if (!r) throw new Error("Nie ma takiego pliku.");
    return { name: r.nazwa, mime: r.mime, bytes: Array.from(r.dane as Uint8Array, (b: number) => (b > 127 ? b - 256 : b)) };
  },
  async wTransakcji(fn: (tx: any) => Promise<any>) {
    return sql.begin(async tx => { await tx`select pg_advisory_xact_lock(4242)`; return fn(tx); });
  },
  async zapiszArkusz(k: string, s: any, tx: any) {
    if (s.full) {
      await tx`delete from arkusze_wiersze where arkusz = ${k}`;
      const rows = s.rows.map((w: string[], nr: number) => ({ arkusz: k, nr, w }));
      for (let i = 0; i < rows.length; i += 500) await tx`insert into arkusze_wiersze ${tx(rows.slice(i, i + 500), "arkusz", "nr", "w")}`;
      return;
    }
    const rows = [...s.dirty].map((nr: number) => ({ arkusz: k, nr, w: s.rows[nr] || [] }));
    if (rows.length) await tx`insert into arkusze_wiersze ${tx(rows, "arkusz", "nr", "w")} on conflict (arkusz, nr) do update set w = excluded.w, zmieniono = now()`;
  },
  async zapiszPlik(id: string, f: any, tx: any) {
    const bytes = new Uint8Array(f.bytes.map((b: number) => (b < 0 ? b + 256 : b)));
    await tx`insert into pliki (id, nazwa, mime, dane) values (${id}, ${f.name}, ${f.mime}, ${bytes})`;
  },
  async zapiszKv(d: Map<string, any>, tx?: any) {
    for (const [k, e] of d) {
      if (e) await q(tx)`insert into kv (klucz, wartosc, wygasa) values (${k}, ${e.v}, ${e.exp ? new Date(e.exp) : null})
        on conflict (klucz) do update set wartosc = excluded.wartosc, wygasa = excluded.wygasa`;
      else await q(tx)`delete from kv where klucz = ${k}`;
    }
  },
  async dodajMaile(m: any[], tx?: any) {
    for (const x of m) await q(tx)`insert into maile (do_kogo, temat, tresc) values (${x.to}, ${x.subject}, ${x.body})`;
  },
};

const CORS = { "access-control-allow-origin": "*", "access-control-allow-headers": "content-type, authorization, apikey, x-client-info", "access-control-allow-methods": "POST, OPTIONS" };

Deno.serve(async req => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  let body: any; try { body = await req.json(); } catch { return Response.json({ blad: "Złe zapytanie." }, { status: 400, headers: CORS }); }
  const t0 = Date.now();
  try {
    const wynik = await wywolaj(db, String(body.fn || ""), Array.isArray(body.args) ? body.args : []);
    return Response.json({ wynik, ms: Date.now() - t0 }, { headers: CORS });
  } catch (e) {
    const m = String((e as Error)?.message || e);
    if (!/^(SESJA|Zły PIN|Za dużo|Nie|Tylko|Wpisz|Wybierz|Brak|To |Ten |Plik|Złóż|Podpis|Możesz|Nieznan)/.test(m)) console.error(body.fn, e);
    return Response.json({ blad: m, ms: Date.now() - t0 }, { headers: CORS });
  }
});
