// Odpowiedniki usług Google Apps Script (SpreadsheetApp, CacheService, ...) działające na danych w pamięci.
// Dane ładuje i zapisuje index.ts (Postgres). Kod.gs działa na nich bez zmian.
import { createHash, randomUUID } from "node:crypto";
import { Buffer } from "node:buffer";

export class Need extends Error { constructor(kind, key) { super("NEED " + kind + ":" + key); this.need = { kind, key }; } }

// ctx: { sheets: {key: {rows: string[][], dirty:Set, full:bool, orig:number}}, names: {sheetName:key}, cols:{key:[...]},
//        kv: Map(klucz -> {v, exp}), kvDirty: Map, mails: [], files: Map(id->{bytes,mime,name}), newFiles: [], missing: [] }
export let ctx = null;
export function setCtx(c) { ctx = c; }

const str = v => {
  if (v === null || v === undefined) return "";
  if (typeof v === "number") return String(v).replace(".", ",");
  if (typeof v === "boolean") return v ? "TRUE" : "FALSE";
  if (v instanceof Date) return fmt(v, "yyyy-MM-dd HH:mm:ss");
  return String(v);
};
const chain = target => new Proxy(target, { get: (t, p) => (p in t ? t[p] : () => chain(t)) });

function sheetData(key) {
  const s = ctx.sheets[key];
  if (!s) { ctx.missing.push(["sheet", key]); throw new Need("sheet", key); }
  return s;
}
function colNum(letters) { let n = 0; for (const ch of letters) n = n * 26 + (ch.charCodeAt(0) - 64); return n; }
function parseA1(a1) {
  const m = String(a1).match(/^([A-Z]+)(\d*)(?::([A-Z]+)(\d*))?$/);
  if (!m) return null;
  const c1 = colNum(m[1]), r1 = m[2] ? +m[2] : 1, c2 = m[3] ? colNum(m[3]) : c1, r2 = m[4] ? +m[4] : (m[2] && !m[3] ? r1 : 100000);
  return [r1, c1, r2 - r1 + 1, c2 - c1 + 1];
}

function makeRange(key, row, col, nr, nc) {
  const api = {
    getDisplayValues() { return readVals(key, row, col, nr, nc); },
    getValues() { return readVals(key, row, col, nr, nc); },
    getDisplayValue() { return readVals(key, row, col, 1, 1)[0][0]; },
    getValue() { return readVals(key, row, col, 1, 1)[0][0]; },
    setValues(v) { writeVals(key, row, col, v); return chain(api); },
    setValue(v) { writeVals(key, row, col, [[v]]); return chain(api); },
    getRow() { return row; }, getNumRows() { return nr; },
  };
  return chain(api);
}
function readVals(key, row, col, nr, nc) {
  const s = sheetData(key), out = [];
  for (let r = row; r < row + nr; r++) {
    const src = r === 1 ? s.header : s.rows[r - 2];
    if (r !== 1 && !src) { if (nr >= 100000) break; }
    const line = [];
    for (let c = col; c < col + nc; c++) line.push(src && src[c - 1] !== undefined ? src[c - 1] : "");
    out.push(line);
  }
  return out;
}
function writeVals(key, row, col, vals) {
  const s = sheetData(key);
  vals.forEach((line, i) => {
    const r = row + i;
    if (r === 1) { line.forEach((v, j) => { s.header[col - 1 + j] = str(v); }); return; }
    const ix = r - 2;
    while (s.rows.length <= ix) { s.rows.push([]); s.dirty.add(s.rows.length - 1); }
    const target = s.rows[ix];
    line.forEach((v, j) => { while (target.length < col - 1 + j) target.push(""); target[col - 1 + j] = str(v); });
    s.dirty.add(ix);
  });
}
function makeSheet(key) {
  const api = {
    getName() { return ctx.cols[key].name; },
    getLastRow() { const s = sheetData(key); return 1 + s.rows.length; },
    getMaxRows() { const s = sheetData(key); return Math.max(1000, 1 + s.rows.length); },
    getMaxColumns() { return 26; },
    getRange(a, b, c, d) {
      if (typeof a === "string") { const p = parseA1(a); return makeRange(key, ...(p || [1, 1, 1, 1])); }
      return makeRange(key, a, b, c || 1, d || 1);
    },
    appendRow(v) { const s = sheetData(key); s.rows.push(v.map(str)); s.dirty.add(s.rows.length - 1); return chain(api); },
    deleteRow(r) { const s = sheetData(key); s.rows.splice(r - 2, 1); s.full = true; return chain(api); },
    getDataRange() { const s = sheetData(key); return makeRange(key, 1, 1, 1 + s.rows.length, ctx.cols[key].cols.length); },
  };
  return chain(api);
}
const spreadsheet = chain({
  getSheetByName(name) { const key = ctx.names[name]; return key ? makeSheet(key) : null; },
  insertSheet(name) { const key = ctx.names[name]; if (!key) throw new Error("Nieznany arkusz: " + name); return makeSheet(key); },
  getSheets() { return Object.keys(ctx.cols).map(makeSheet); },
  getId() { return "supabase"; }, deleteSheet() {},
});
export const SpreadsheetApp = {
  getActiveSpreadsheet: () => spreadsheet, openById: () => spreadsheet, create: () => spreadsheet,
  getUi: () => { throw new Error("Brak interfejsu arkusza."); },
};

// ---- pamięć podręczna i właściwości (tabela kv) ----
function kvGet(k) { const e = ctx.kv.get(k); if (!e) return null; if (e.exp && e.exp < Date.now()) return null; return e.v; }
function kvSet(k, v, ttlSec) { const e = { v: String(v), exp: ttlSec ? Date.now() + ttlSec * 1000 : null }; ctx.kv.set(k, e); ctx.kvDirty.set(k, e); }
function kvDel(k) { ctx.kv.delete(k); ctx.kvDirty.set(k, null); }
const cache = {
  get: k => kvGet("c:" + k), put: (k, v, ttl) => kvSet("c:" + k, v, Math.min(ttl || 600, 21600)), remove: k => kvDel("c:" + k),
  getAll: keys => { const o = {}; keys.forEach(k => { const v = kvGet("c:" + k); if (v !== null) o[k] = v; }); return o; },
  putAll: (o, ttl) => Object.keys(o).forEach(k => cache.put(k, o[k], ttl)),
};
export const CacheService = { getScriptCache: () => cache };
const props = {
  getProperty: k => kvGet("p:" + k), setProperty: (k, v) => { kvSet("p:" + k, v, 0); return props; }, deleteProperty: k => { kvDel("p:" + k); return props; },
  getProperties: () => { const o = {}; for (const [k, e] of ctx.kv) if (k.startsWith("p:")) o[k.slice(2)] = e.v; return o; },
};
export const PropertiesService = { getScriptProperties: () => props };
export const LockService = { getScriptLock: () => ({ waitLock() {}, tryLock: () => true, releaseLock() {} }) };

// ---- daty, skróty, uuid ----
const TZ_PARTS = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Warsaw", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", weekday: "short", hourCycle: "h23" });
export function fmt(d, pattern) {
  const p = {}; TZ_PARTS.formatToParts(d).forEach(x => { p[x.type] = x.value; });
  const m = { yyyy: p.year, MM: p.month, dd: p.day, HH: p.hour, mm: p.minute, ss: p.second, H: String(+p.hour), d: String(+p.day), M: String(+p.month) };
  return pattern.replace(/yyyy|MM|dd|HH|mm|ss|H|d|M/g, t => m[t]);
}
const signed = buf => Array.from(buf, b => (b > 127 ? b - 256 : b));
const unsigned = arr => Buffer.from(arr.map(b => (b < 0 ? b + 256 : b)));
function blob(bytes, mime, name) {
  return { getBytes: () => bytes, getContentType: () => mime, getName: () => name, setName(n) { name = n; return this; } };
}
export const Utilities = {
  getUuid: () => randomUUID(),
  formatDate: (d, _tz, pattern) => fmt(d, pattern),
  DigestAlgorithm: { SHA_256: "sha256", MD5: "md5", SHA_1: "sha1" },
  Charset: { UTF_8: "utf8" },
  computeDigest: (alg, data) => signed(createHash(alg).update(typeof data === "string" ? Buffer.from(data, "utf8") : unsigned(data)).digest()),
  base64Encode: b => (typeof b === "string" ? Buffer.from(b, "utf8") : unsigned(b)).toString("base64"),
  base64Decode: s => signed(Buffer.from(s, "base64")),
  newBlob: (bytes, mime, name) => blob(bytes, mime, name),
  sleep: () => {},
};

// ---- pliki (dokumenty pracownic) w tabeli „pliki” ----
function fileObj(id) {
  const f = ctx.files.get(id);
  if (!f) { ctx.missing.push(["file", id]); throw new Need("file", id); }
  return { getId: () => id, getName: () => f.name, getBlob: () => blob(f.bytes, f.mime, f.name), setTrashed() {} };
}
const folder = id => ({
  getId: () => id,
  createFile(b) { const fid = "f_" + randomUUID(); const f = { bytes: b.getBytes(), mime: b.getContentType(), name: b.getName() }; ctx.files.set(fid, f); ctx.newFiles.push([fid, f]); return fileObj(fid); },
});
export const DriveApp = { getFolderById: id => folder(id), createFolder: () => folder("supabase"), getFileById: fileObj };

// ---- maile (kolejka, wysyła Resend) ----
export const MailApp = {
  sendEmail(a, b, c) { const m = typeof a === "object" ? { to: a.to, subject: a.subject, body: a.body || a.htmlBody } : { to: a, subject: b, body: c }; ctx.mails.push(m); },
  getRemainingDailyQuota: () => 100,
};
export const Session = {
  getActiveUser: () => ({ getEmail: () => "" }),
  getEffectiveUser: () => ({ getEmail: () => (globalThis.Deno ? Deno.env.get("WLASCICIEL_EMAIL") : process.env.WLASCICIEL_EMAIL) || "" }),
  getScriptTimeZone: () => "Europe/Warsaw",
};
export const ScriptApp = { getProjectTriggers: () => [], deleteTrigger() {}, newTrigger: () => chain({}) };
export const HtmlService = chain({ XFrameOptionsMode: {} });
export const Logger = { log: (...a) => console.log(...a) };
