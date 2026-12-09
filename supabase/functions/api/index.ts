// Punkt wejścia: POST {fn, args} -> wynik funkcji z Kod.gs. Zastępuje google.script.run.
import postgres from "npm:postgres@3.4.5";
import { wywolaj } from "./silnik.js";

/* Test 100 osób (2026-12-09): baza ma ok. 60 połączeń. Każda kopia funkcji trzyma najwyżej 1 połączenie,
   a gdy wszystkie są zajęte, wywołanie czeka chwilę i próbuje ponownie (zamiast od razu pokazać błąd).
   (Pula Supavisor w trybie transakcji zawieszała zapytania przy 100 naraz – dlatego połączenie bezpośrednie.) */
const sql = postgres(Deno.env.get("SUPABASE_DB_URL")!, { prepare: false, max: 1, idle_timeout: 5, connect_timeout: 10 });
const PELNO = /remaining connection slots|too many clients|53300|CONNECT_TIMEOUT/i;
async function zPonowieniem<T>(f: () => Promise<T>): Promise<T> {
  for (let i = 0; ; i++) {
    try { return await f(); }
    catch (e) { if (i >= 25 || !PELNO.test(String((e as any)?.code || "") + " " + String((e as any)?.message || e))) throw e;
      await new Promise(r => setTimeout(r, 150 + Math.random() * 350 + i * 50)); }
  }
}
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

// ---- zadania w tle dla skryptu Google (import danych, maile, kopia, 21:00). Chronione kluczem. ----
// Klucz zna tylko skrypt Google szefa: skrypt sam go losuje i rejestruje (raz, w krótkim oknie otwartym przez administratora).
// W bazie trzymamy tylko skrót SHA-256 klucza.
async function sha(t: string) { return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t))), b => b.toString(16).padStart(2, "0")).join(""); }
async function admin(b: any): Promise<Response> {
  const k = String(b.klucz || "");
  if (k.length < 32) return Response.json({ blad: "Zły klucz." }, { status: 403 });
  const [zap] = await sql`select wartosc from kv where klucz = 'p:SUPA_KLUCZ_H'`;
  if (b.akcja === "rejestracja") {
    const [okno] = await sql`select wartosc from kv where klucz = 'p:SUPA_REJ_DO' and wartosc::timestamptz > now()`;
    if (zap || !okno) return Response.json({ blad: "Rejestracja zamknięta." }, { status: 403 });
    await sql`insert into kv (klucz, wartosc) values ('p:SUPA_KLUCZ_H', ${await sha(k)})`;
    await sql`delete from kv where klucz = 'p:SUPA_REJ_DO'`;
    return Response.json({ ok: true });
  }
  if (!zap || zap.wartosc !== await sha(k)) return Response.json({ blad: "Zły klucz." }, { status: 403 });
  try {
    switch (b.akcja) {
      case "import": return Response.json(await sql.begin(async tx => {
        await tx`select pg_advisory_xact_lock(4242)`;
        const wynik: Record<string, number> = {};
        for (const [k, rows] of Object.entries(b.arkusze || {}) as [string, string[][]][]) {
          await tx`delete from arkusze_wiersze where arkusz = ${k}`;
          const r = rows.map((w, nr) => ({ arkusz: k, nr, w }));
          for (let i = 0; i < r.length; i += 500) await tx`insert into arkusze_wiersze ${tx(r.slice(i, i + 500), "arkusz", "nr", "w")}`;
          wynik[k] = r.length;
        }
        for (const [k, v] of Object.entries(b.wlasciwosci || {})) await tx`insert into kv (klucz, wartosc) values (${"p:" + k}, ${String(v)}) on conflict (klucz) do update set wartosc = excluded.wartosc, wygasa = null`;
        for (const f of b.pliki || []) await tx`insert into pliki (id, nazwa, mime, dane) values (${f.id}, ${f.nazwa}, ${f.mime}, ${Uint8Array.from(atob(f.b64), c => c.charCodeAt(0))}) on conflict (id) do nothing`;
        if (b.arkusze) await tx`delete from kv where klucz like 'c:%'`;
        return { ok: true, wynik };
      }));
      case "maile": return Response.json({ maile: await sql`select id, do_kogo, temat, tresc from maile where wyslano is null and coalesce(blad,'') = '' order by id limit 50` });
      case "maileWyslane":
        for (const m of b.wyniki || []) await sql`update maile set wyslano = ${m.blad ? null : new Date()}, blad = ${m.blad || null} where id = ${m.id}`;
        return Response.json({ ok: true });
      case "zrzut": {
        const rows = await sql`select arkusz, nr, w from arkusze_wiersze order by arkusz, nr`;
        const arkusze: Record<string, string[][]> = {};
        for (const r of rows) (arkusze[r.arkusz] ||= []).push(r.w);
        return Response.json({ arkusze, czas: new Date().toISOString() });
      }
      case "przelacz": await sql`insert into kv (klucz, wartosc) values ('p:SUPA_AKTYWNE', '1') on conflict (klucz) do update set wartosc = '1'`; return Response.json({ ok: true });
      case "eksportProsba": {
        const [r] = await sql`delete from kv where klucz = 'p:EKSPORT_PROSBA' returning wartosc`;
        return Response.json({ prosba: r ? JSON.parse(r.wartosc) : null });
      }
      case "cron": return Response.json({ wynik: await zPonowieniem(() => wywolaj(db, String(b.fn), [], true)) });
      default: return Response.json({ blad: "Nieznana akcja." }, { status: 400 });
    }
  } catch (e) { console.error("admin", b.akcja, e); return Response.json({ blad: String((e as Error)?.message || e) }, { status: 500 }); }
}

const CORS = { "access-control-allow-origin": "*", "access-control-allow-headers": "content-type, authorization, apikey, x-client-info", "access-control-allow-methods": "POST, OPTIONS" };

Deno.serve(async req => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  let body: any; try { body = await req.json(); } catch { return Response.json({ blad: "Złe zapytanie." }, { status: 400, headers: CORS }); }
  if (body.klucz !== undefined) return admin(body);
  const t0 = Date.now();
  try {
    const wynik = await zPonowieniem(() => wywolaj(db, String(body.fn || ""), Array.isArray(body.args) ? body.args : []));
    return Response.json({ wynik, ms: Date.now() - t0 }, { headers: CORS });
  } catch (e) {
    const m = String((e as Error)?.message || e);
    if (!/^(SESJA|Zły PIN|Za dużo|Nie|Tylko|Wpisz|Wybierz|Brak|To |Ten |Plik|Złóż|Podpis|Możesz|Nieznan)/.test(m)) console.error(body.fn, e);
    return Response.json({ blad: m, ms: Date.now() - t0 }, { headers: CORS });
  }
});
