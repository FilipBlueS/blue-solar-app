// Buduje supabase/functions/api/kod.js z zrodlo/Kod.gs (logika aplikacji 1:1 z Apps Script).
import { readFileSync, writeFileSync } from "node:fs";
const src = readFileSync(new URL("../zrodlo/Kod.gs", import.meta.url), "utf8");
const html = readFileSync(new URL("../zrodlo/Index.html", import.meta.url), "utf8");
const fns = [...src.matchAll(/^function ([A-Za-z0-9]+)\(/gm)].map(m => m[1]).filter(n => !n.endsWith("_"))
  .filter(n => new RegExp("[\"']" + n + "[\"']").test(html)); // tylko funkcje, które woła strona (bezpieczeństwo)
const head = `// WYGENEROWANE z zrodlo/Kod.gs przez narzedzia/zbuduj-kod.mjs – nie edytuj ręcznie.
import { SpreadsheetApp, CacheService, PropertiesService, LockService, Utilities, DriveApp, MailApp, Session, ScriptApp, HtmlService, Logger } from "./shim.js";
`;
const tail = `
/* Rozpiski na Dysku robi skrypt Google (most Supabase.gs) – tu tylko zlecenie. */
function eksportSupabase_(token, salonN, y) {
  wymagajWlasciciela_(sesja_(token));
  if (salonN !== '*') salon(salonN);
  const pr = PropertiesService.getScriptProperties();
  if (pr.getProperty('SUPA_AKTYWNE') !== '1') throw new Error('W wersji testowej rozpiski na Dysku robi jeszcze stara aplikacja. Po przełączeniu ten przycisk zadziała tutaj.');
  pr.setProperty('EKSPORT_PROSBA', JSON.stringify({salon: salonN, y: +y, kiedy: teraz()}));
  throw new Error('Zlecone. Rozpiska odświeży się na Dysku w ciągu 5 minut, a link przyjdzie do Ciebie mailem.');
}
export const __SH = SH;
export const __cron = { sprawdzZamkniecia };
export function __reset() { _rows = {}; _hdrOk = null; for (const k in _hdr) delete _hdr[k]; _karty = null; _kartyOd = ''; _rozM = null; }
export const __fns = { ${fns.map(f => f === "eksport" ? "eksport: eksportSupabase_" : f).join(", ")} };
`;
writeFileSync(new URL("../supabase/functions/api/kod.js", import.meta.url), head + src + tail);
console.log("funkcje publiczne:", fns.length);
