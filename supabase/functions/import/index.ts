// Jednorazowe przeniesienie danych ze starej bazy (Apps Script -> tutaj). Chronione kluczem IMPORT_KLUCZ.
import postgres from "npm:postgres@3.4.5";
const sql = postgres(Deno.env.get("SUPABASE_DB_URL")!, { prepare: false, max: 2 });
const KLUCZ = Deno.env.get("IMPORT_KLUCZ") || "";
Deno.serve(async req => {
  if (req.method !== "POST") return new Response("ok");
  const b = await req.json().catch(() => null);
  if (!b || !KLUCZ || b.klucz !== KLUCZ) return Response.json({ blad: "Zły klucz." }, { status: 403 });
  return Response.json(await sql.begin(async tx => {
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
    await tx`delete from kv where klucz like 'c:%'`; // stare sesje i pamięć podręczna
    return { ok: true, wynik };
  }));
});
