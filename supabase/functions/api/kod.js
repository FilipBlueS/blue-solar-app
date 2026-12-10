// WYGENEROWANE z zrodlo/Kod.gs przez narzedzia/zbuduj-kod.mjs – nie edytuj ręcznie.
import { SpreadsheetApp, CacheService, PropertiesService, LockService, Utilities, DriveApp, MailApp, Session, ScriptApp, HtmlService, Logger } from "./shim.js";
/**
 * Blue Solar – aplikacja dla salonów (Google Apps Script)
 * Wklej ten plik jako "Kod.gs" w edytorze Apps Script arkusza "Blue Solar – baza".
 * Drugi plik: "Index" (HTML).
 * Pierwsze uruchomienie: wybierz funkcję "instaluj" i kliknij "Uruchom".
 */

/* ================= USTAWIENIA STAŁE ================= */
const TZ = 'Europe/Warsaw';
const SALONY = [
  {n:"Bełchatów (VIVA)",o:"Solarium VIVA",plik:"Solarium_VIVA_Bełchatów",ark:"m-czne Viva Bełchatów",tyt:"Solarium VIVA - Bełchatów ViVA",kab:5,cena:3.0},
  {n:"Bielsko-Biała",o:"",plik:"Bielsko-Biała",ark:"m-czne Bielsko",tyt:"Blue Solar Studio - Bielsko-Biała",kab:4,cena:3.4},
  {n:"Bytom",o:"dawny Stroszek",plik:"STROSZEK",ark:"m-czne Stroszek",tyt:"Blue Solar Studio - Stroszek",kab:8,cena:3.0},
  {n:"Chorzów",o:"dawna Oaza",plik:"OAZA",ark:"miesięczne OAZA",tyt:"Blue Solar Studio - Oaza Chorzów",kab:6,cena:3.0},
  {n:"Gliwice Dworcowa",o:"dawny Ikar",plik:"Ikar",ark:"IKAR miesięczne",tyt:"Blue Solar Studio - Nowy IKAR",kab:6,cena:3.0},
  {n:"Gliwice Sośnica",o:"",plik:"Sośnica",ark:"miesięczne SOŚNICA",tyt:"Blue Solar Studio - Sośnica",kab:6,cena:2.8},
  {n:"Knurów",o:"",plik:"KNURÓW",ark:"m-czne KNURÓW",tyt:"Blue Solar Studio - Knurów",kab:4,cena:2.8},
  {n:"Łaziska",o:"",plik:"ŁAZISKA",ark:"miesięczne Łaziska",tyt:"Blue Solar Studio - Łaziska",kab:5,cena:3.0},
  {n:"Mysłowice",o:"",plik:"Mysłowice",ark:"m-czne Mysłowice",tyt:"Blue Solar Studio - Mysłowice",kab:6,cena:3.0},
  {n:"Ruda Śląska",o:"",plik:"Ruda_Śląska_nowa",ark:"m-czne Ruda Śląska",tyt:"Blue Solar Ruda Śląska",kab:6,cena:3.0},
  {n:"Zabrze De Gaulle'a",o:"",plik:"de_Gaullea",ark:"m-czne de Gaulle'a",tyt:"Słoneczne Studio II sc - de Gaulle'a",kab:5,cena:3.0},
  {n:"Zabrze Dworcowa",o:"",plik:"Dworcowa",ark:"m-czne Dworcowa",tyt:"Blue Solar Studio - Zabrze Dworcowa",kab:7,cena:2.8}];
const KOSMETYKI = ["Celebrity Legs 175ml","Celebrity Legs 2x7ml","Choco Dream 12ml","Choco Dream 175ml","Coco Brown 12ml","Coco Brown 175ml","Dark Zone 12ml","Dark Zone 175ml","Exotic Dark 12ml","Exotic Dark 175ml","Extreme Black 15ml","Extreme Black 175ml","Face Delicate 175ml","Face Delicate 2x4ml","Glamour Effect 12ml","Glamour Effect 175ml","Gold Carrot KORZENNY 15ml","Gold Carrot KORZENNY 175ml","Gold Carrot MELON 15ml","Gold Carrot MELON 175ml","Gold Carrot ORANGE 15ml","Gold Carrot ORANGE 175ml","Green Tea 12ml","Green Tea 175ml","Hot Touch 12ml","Hot Touch 175ml","Lady 12ml","Lady 175ml","Madame 12ml","Madame 175ml","Mademoiselle 12ml","Mademoiselle 175ml","Mega Bronzer 15ml","Mega Bronzer 175ml","Olejek BLUE 30ml","Olejek BLUE 5ml","Olejek ORANGE 30ml","Olejek ORANGE 5ml","Perfect Lady 15ml","Perfect Lady 175ml","Power Bronzer 15ml","Power Bronzer 175ml","Pure Beauty 12ml","Pure Beauty 175ml"];
const KASY = ["kasa 1","kasa 2","kasetka"];
const FISK = ["sterowniki","bar","zakupKarty","doladowania"];
const MIES = ["styczeń","luty","marzec","kwiecień","maj","czerwiec","lipiec","sierpień","wrzesień","październik","listopad","grudzień"];
const DT = ["nd","pn","wt","śr.","czw.","pt.","so"];
const AW_CAB = {"Automat nie przyjmuje":1,"Automat połyka":1};

/* Arkusze bazy i ich kolumny */
const SH = {
  karty: {name:"Karty dzienne", cols:["id","Salon","Data","Status","Pracownica","Osoby","Kasa sterowniki","Napoje","Kosmetyki","Perfumy","Zakup karty","Doładowania kart","Kasa razem","Serwisy/awarie","Różnica otwarcia","Różnica zamknięcia","Sejfy razem","Uwagi","Zapisano","dane (nie edytuj)"]},
  ruchy: {name:"Karty promocyjne", cols:["id","Salon","Karta","Data","Typ","Kwota","Kabina","Minuty","Cena zł/min","Przyczyna","Komentarz","Pracownica","ts","Data i godzina"]},
  prac:  {name:"Pracownice", cols:["Imię","PIN","Salon (puste = wszystkie)","Telefon","E-mail","Zastępstwa (studia)"]},
  biuro: {name:"Biuro", cols:["Imię","Rola (szef / menager)","PIN","Telefon","E-mail"]},
  ogl:   {name:"Ogłoszenia", cols:["id","Dodano","Autor","Salon (puste = wszystkie)","Treść","Ważne do","Przeczytały","Dla osób (puste = wszystkie)"]},
  dod:   {name:"Dodatkowe zadania", cols:["id","Data","Salon","Pracownica","Co zrobiła","Zapisano","Zdjęcia SM","Filmiki SM"]},
  pow:   {name:"Powiadomienia", cols:["id","Kiedy","Treść","Przeczytane"]},
  popr:  {name:"Poprawki szefa", cols:["id","Salon","Data","Pole","Wartość","Zmieniono"]},
  ust:   {name:"Ustawienia", cols:["Klucz","Wartość","Opis"]},
  log:   {name:"Logowania", cols:["Kiedy","Salon","Kto","Wynik"]},
  aw:    {name:"Usterki i awarie", cols:["id","Salon","Data zgłoszenia","Nr stanowiska / łóżka","Opis problemu","Kategoria","Priorytet","Status","Planowany termin","Data rozwiązania","Kto rozwiązał","Uwagi","Zgłosiła","Zmieniono"]},
  dysp:  {name:"Dyspozycyjność", cols:["id","Pracownica","Miesiąc","Godz. min","Godz. max","dni (nie edytuj)","Zapisano"]},
  graf:  {name:"Grafik pracy", cols:["id","Salon","Data","Pracownica","Od","Do","Godziny","Zmieniono"]},
  czz:   {name:"Czystość – zadania", cols:["id","Salon (puste = wszystkie)","Nr","Kiedy (dzień / tydzień / po kliencie)","Zadania"]},
  czw:   {name:"Czystość – wykonane", cols:["id","Salon","Data","Nr","Pracownica","Godzina"]},
  kpr:   {name:"Karty pracy", cols:["id","Pracownica","Miesiąc","Status studentki/ucznia","Stawka","Zaliczki","poprawki godzin (nie edytuj)","Zapisano"]},
  roz:   {name:"Różnice do wyjaśnienia", cols:["id","Salon","Data","Rodzaj","Kasa","Powinno być","Policzone","Różnica","Zgłosiła","Dotyczy zmiany","Pracownica tej zmiany","Przyczyna","Status","Przypisano do","Rozstrzygnął","Kiedy","dane (nie edytuj)","Historia"]},
  ostrz: {name:"Ostrzeżenia", cols:["id","Dodano","Autor","Pracownica","Treść","Ważne do","Zmieniono"]},
  skg: {name:"Skargi i pytania", cols:["id","Dodano","Nadawczyni (szyfr)","Imię (gdy jawnie)","Rodzaj","Treść","Odpowiedź","Odpowiedział(a)","Odpowiedziano","Odpowiedź przeczytana"]},
  serw:  {name:"Serwisanci", cols:["Imię","PIN","Telefon","E-mail"]},
  pom:   {name:"Pomiary lamp", cols:["id","Salon","Kabina","Data","Godziny łóżka","Długie lampy UVA","Długie lampy UVB","Halogeny UVA","Halogeny UVB","Opalacze ramion UVA","Opalacze ramion UVB","Uwagi","Serwisant","Zapisano"]},
  loz:   {name:"Salony – łóżka", cols:["id","Salon","Kabina","Łóżko (model)","Uwagi","Zmieniono"]},
  dok:   {name:"Dokumenty pracownic", cols:["id","Dodano","Pracownica","Tytuł","Opis","Plik (id)","Nazwa pliku","Wymaga podpisu","Otwarto","Podpisano","Podpis (id pliku)","Skrót SHA-256 dokumentu"]}
};

/* ================= INSTALACJA ================= */
/* Arkusz bazy: arkusz, do którego przypięty jest skrypt, albo (gdy projekt jest samodzielny) arkusz utworzony przez instaluj(). */
function baza_(create) {
  let ss = null; try { ss = SpreadsheetApp.getActiveSpreadsheet(); } catch(e) {}
  if (ss) return ss;
  const props = PropertiesService.getScriptProperties(), id = props.getProperty('BAZA_ID');
  if (id) { try { return SpreadsheetApp.openById(id); } catch(e) {} }
  if (!create) throw new Error('Brak arkusza bazy. Uruchom funkcję instaluj.');
  ss = SpreadsheetApp.create('Blue Solar – baza'); props.setProperty('BAZA_ID', ss.getId()); return ss;
}
function instaluj() {
  tylkoEdytor_(); const ss = baza_(true);
  Object.keys(SH).forEach(k => {
    const d = SH[k]; let sh = ss.getSheetByName(d.name);
    if (!sh) sh = ss.insertSheet(d.name);
    if (sh.getLastRow() === 0) {
      sh.getRange(1,1,1,d.cols.length).setValues([d.cols]).setFontWeight('bold').setBackground('#dce6f5');
      sh.setFrozenRows(1);
      sh.getRange('A:Z').setNumberFormat('@'); // wszystko jako tekst, daty jako rrrr-mm-dd
    }
  });
  const ust = ss.getSheetByName(SH.ust.name);
  if (ust.getLastRow() < 2) {
    ust.getRange(2,1,2,3).setValues([
      ["PIN szefa","0000","Zmień na własny. Tym PIN-em wchodzisz do Dokumentów i listy pracownic."],
      ["Folder rozpisek","","Uzupełni się sam przy pierwszym eksporcie (id folderu na Dysku)."]]);
  }
  const first = ss.getSheetByName('Arkusz1') || ss.getSheetByName('Sheet1');
  if (first && first.getLastRow() === 0 && ss.getSheets().length > 1) ss.deleteSheet(first);
  // automatyczne odświeżanie rozpisek co noc
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'odswiezRozpiski').forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('odswiezRozpiski').timeBased().atHour(23).nearMinute(30).everyDays(1).inTimezone(TZ).create();
  Logger.log('Arkusz bazy: ' + ss.getUrl());
  SpreadsheetApp.getUi && safeAlert_('Gotowe. Teraz: Wdróż → Nowe wdrożenie → Aplikacja internetowa. Zmień też PIN szefa w arkuszu „Ustawienia”.');
}
function safeAlert_(t){ try { SpreadsheetApp.getUi().alert(t); } catch(e) { Logger.log(t); } }
function onOpen() {
  try {
    SpreadsheetApp.getUi().createMenu('Blue Solar')
      .addItem('Odśwież rozpiski roczne teraz', 'odswiezRozpiski')
      .addItem('Instaluj / napraw', 'instaluj').addToUi();
  } catch(e) {}
}

/* ================= STRONA ================= */
/* Ikona karty i skrótu: plik „Blue Solar – ikona aplikacji.png” na Dysku szefa (udostępniony: każdy z linkiem) */
const IKONA = 'https://drive.google.com/uc?export=download&id=1QMPIfY0kw_CtVBNRqWQ7kkuBaKQtbBjF&format=png';
function doGet() {
  const out = HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('Blue Solar')
    .addMetaTag('viewport','width=device-width, initial-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
  try { out.setFaviconUrl(IKONA); } catch(e) {}
  return out;
}

/* ================= POMOCNICZE ================= */
const num = v => { const n = parseFloat(String(v === undefined || v === null ? '' : v).replace(',', '.')); return isFinite(n) ? n : 0; };
const has = v => v !== undefined && v !== null && v !== '';
const r2 = n => Math.round(n * 100) / 100;
const today = () => Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd');
const ymd = d => Utilities.formatDate(d, TZ, 'yyyy-MM-dd');
const pad = n => String(n).padStart(2, '0');
const docId = (s, d) => (s + '_' + d).replace(/[łŁ]/g, 'l').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9_-]+/g, '-');
const salon = n => { const s = SALONY.find(x => x.n === n); if (!s) throw new Error('Nieznany salon.'); return s; };
const _hdr = {};
const teraz = () => Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm:ss');
/* płynność (2026-12-08): rows_ pamięta odczyt arkusza do końca wywołania. Każde sheet_(k) poza rows_ (czyli przed zapisem) i każde withLock_ czyści tę pamięć.
   Sprawdzenie nagłówków robi się raz na 6 h (pamięć podręczna skryptu), a nie przy każdym kliknięciu. */
let _rows = {}, _hdrOk = null;
const HDR_V = 'hdr23_';
function sheet_(k, czyt) {
  if (!czyt) delete _rows[k];
  if (_hdrOk === null) { try { _hdrOk = CacheService.getScriptCache().getAll(Object.keys(SH).map(x => HDR_V + x)) || {}; } catch(e) { _hdrOk = {}; } }
  if (!_hdr[k] && _hdrOk[HDR_V + k]) _hdr[k] = true;
  const ss = baza_(); let s = ss.getSheetByName(SH[k].name);
  if (!s) { _hdr[k] = false; // nowe arkusze (np. dokumenty) tworzą się same przy pierwszym użyciu
    s = ss.insertSheet(SH[k].name); const c = SH[k].cols;
    s.getRange(1, 1, 1, c.length).setValues([c]).setFontWeight('bold').setBackground('#dce6f5'); s.setFrozenRows(1); s.getRange('A:Z').setNumberFormat('@');
  } else if (!_hdr[k]) { // nowe kolumny dopisują się same do starych arkuszy
    const c = SH[k].cols, h = s.getRange(1, 1, 1, c.length).getDisplayValues()[0];
    c.forEach((x, i) => { if (!h[i]) s.getRange(1, i + 1).setValue(x).setFontWeight('bold').setBackground('#dce6f5'); });
  }
  if (!_hdr[k] && (k === 'prac' || k === 'biuro')) { try { s.getRange(k === 'prac' ? 'B:B' : 'C:C').setNumberFormat('@'); } catch(e) {} }
  if (!_hdr[k]) { try { CacheService.getScriptCache().put(HDR_V + k, '1', 21600); } catch(e) {} }
  _hdr[k] = true;
  return s;
}
function rows_(k) {
  if (!_rows[k]) { const s = sheet_(k, true), n = s.getLastRow(); _rows[k] = n < 2 ? [] : s.getRange(2, 1, n - 1, SH[k].cols.length).getDisplayValues(); }
  return _rows[k].slice();
}
function setting_(key) { const r = rows_('ust').find(x => x[0] === key); return r ? String(r[1]).trim() : ''; }
function setSetting_(key, val) { const s = sheet_('ust'), all = rows_('ust'), i = all.findIndex(x => x[0] === key); if (i >= 0) s.getRange(i + 2, 2).setValue(val); else s.appendRow([key, val, '']); delete _rows.ust; }
function withLock_(fn) { const l = LockService.getScriptLock(); l.waitLock(25000); _rows = {}; try { return fn(); } finally { _rows = {}; l.releaseLock(); } }
/* wstaw lub zamień wiersz po id w kolumnie A */
function upsert_(k, id, values) {
  const s = sheet_(k), ids = s.getLastRow() < 2 ? [] : s.getRange(2, 1, s.getLastRow() - 1, 1).getDisplayValues().map(r => r[0]);
  const i = ids.indexOf(id), row = values.map(v => v === null || v === undefined ? '' : (typeof v === 'number' ? String(v).replace('.', ',') : v));
  if (i >= 0) s.getRange(i + 2, 1, 1, row.length).setValues([row]); else s.getRange(s.getLastRow() + 1, 1, 1, row.length).setValues([row]);
}
function easter_(y){const a=y%19,b=Math.floor(y/100),c=y%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451),mo=Math.floor((h+l-7*m+114)/31),da=((h+l-7*m+114)%31)+1;return new Date(y,mo-1,da,12)}
function holidays_(y){const E=easter_(y),add=n=>ymd(new Date(E.getFullYear(),E.getMonth(),E.getDate()+n,12));
  const o={};o[y+'-01-01']="NOWY ROK";o[y+'-01-06']="TRZECH KRÓLI";o[add(0)]="WIELKANOC";o[add(1)]="PONIEDZIAŁEK WIELKANOCNY";o[y+'-05-01']="ŚWIĘTO PRACY";o[y+'-05-03']="ŚWIĘTO KONSTYTUCJI";o[add(49)]="ZIELONE ŚWIĄTKI";o[add(60)]="BOŻE CIAŁO";o[y+'-08-15']="WNIEBOWZIĘCIE";o[y+'-11-01']="WSZYSTKICH ŚWIĘTYCH";o[y+'-11-11']="ŚWIĘTO NIEPODLEGŁOŚCI";o[y+'-12-24']="WIGILIA";o[y+'-12-25']="BOŻE NARODZENIE";o[y+'-12-26']="DRUGI DZIEŃ ŚWIĄT";return o}

/* ================= LOGOWANIE ================= */
function sesja_(token, serwisOk) {
  const v = token && CacheService.getScriptCache().get('t_' + token);
  if (!v) throw new Error('SESJA: Zaloguj się ponownie.');
  CacheService.getScriptCache().put('t_' + token, v, 21600);
  const s = JSON.parse(v);
  /* Panel serwisanta (Filip 2026-12-10): sesja serwisanta działa tylko w funkcjach serwisu (sesjaSerwis_), nigdzie indziej. */
  if (s.serwis && !serwisOk) throw new Error('To jest panel serwisanta. Zaloguj się jako pracownica albo biuro.');
  return s;
}
function sesjaSerwis_(token) { const s = sesja_(token, true); if (!s.serwis && !s.szef) throw new Error('Tylko dla serwisanta i biura.'); return s; }
function nowaSesja_(o) { const t = Utilities.getUuid(); CacheService.getScriptCache().put('t_' + t, JSON.stringify(o), 21600); return Object.assign({token: t}, o); }
/* s.szef = profil biura (szef albo menager). Rozpiski, raporty i profile biura tylko dla roli „szef”. */
function wymagajSzefa_(s) { if (!s.szef) throw new Error('Tylko dla biura.'); }
function wymagajWlasciciela_(s) { if (!s.szef || (s.rola || 'szef') !== 'szef') throw new Error('Tylko dla szefa (rozpiski i raporty są na hasło szefa).'); }
/* PIN-y (przegląd bezpieczeństwa 2026-12-08): w arkuszach zapisany jest tylko skrót „h:…” (SHA-256 z tajną solą w Właściwościach skryptu), nie sam PIN.
   Stary, jawny PIN wpisany ręcznie w arkusz dalej działa i przy starcie aplikacji zamienia się na skrót. UWAGA: nie usuwaj właściwości PIN_SOL, bo wszystkie PIN-y przestaną działać. */
function sol_() { const pr = PropertiesService.getScriptProperties(); let s = pr.getProperty('PIN_SOL'); if (!s) { s = Utilities.getUuid() + Utilities.getUuid(); pr.setProperty('PIN_SOL', s); } return s; }
function pinHash_(pin) { return 'h:' + hex(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, sol_() + '|' + String(pin).trim(), Utilities.Charset.UTF_8)); }
function pinOk_(zapisany, pin) { const z = String(zapisany || '').trim(), p = String(pin === undefined || pin === null ? '' : pin).trim(); if (!z || !p) return false; return z.indexOf('h:') === 0 ? z === pinHash_(p) : z === p; }
function pinSlaby_(pin) { const p = String(pin); return /^(\d)\1+$/.test(p) || '01234567890'.indexOf(p) >= 0 || '09876543210'.indexOf(p) >= 0; }
function migrujPiny_() {
  const jawne = (k, col) => rows_(k).some(r => { const z = String(r[col - 1] || '').trim(); return z && z.indexOf('h:') !== 0; });
  const ps = () => { const v = setting_('PIN szefa'); return v && v.indexOf('h:') !== 0; };
  if (!jawne('prac', 2) && !jawne('biuro', 3) && !ps()) return;
  withLock_(() => {
    const zamien = (k, col) => { const sh = sheet_(k), n = sh.getLastRow(); if (n < 2) return; const r = sh.getRange(2, col, n - 1, 1), v = r.getDisplayValues();
      r.setValues(v.map(x => { const z = String(x[0] || '').trim(); return [z && z.indexOf('h:') !== 0 ? pinHash_(z) : z]; })); };
    zamien('prac', 2); zamien('biuro', 3);
    if (ps()) setSetting_('PIN szefa', pinHash_(setting_('PIN szefa')));
  });
}
/* czy funkcję uruchamia właściciel (edytor Apps Script), a nie ktoś z linkiem do aplikacji */
function wEdytorze_() { try { const a = Session.getActiveUser().getEmail(); return !!a && a === Session.getEffectiveUser().getEmail(); } catch(e) { return false; } }
function tylkoEdytor_() { if (!wEdytorze_()) throw new Error('Tę funkcję uruchamia się tylko w edytorze Apps Script.'); }
function wolnoSalon_(s, n) { if (!s.szef && s.salon && s.salon !== n) throw new Error('Nie masz dostępu do tego salonu.'); }

function start() {
  const c = CacheService.getScriptCache(); if (!c.get('piny_ok')) { migrujPiny_(); _rows = {}; c.put('piny_ok', '1', 600); }
  const t = today(), karty = wszystkieKarty_(t);
  return {
    salony: SALONY.map(s => ({n: s.n, o: s.o, kab: s.kab, cena: s.cena})),
    kosmetyki: KOSMETYKI, dzis: t,
    pracownice: rows_('prac').filter(r => r[0]).map(r => ({imie: r[0], salon: r[2]})),
    biuro: biuroLista_().map(r => ({imie: r[0], rola: rola(r[1])})),
    serwisanci: rows_('serw').filter(r => r[0]).map(r => r[0]),
    status: SALONY.map(s => { const c = karty.find(k => k.salon === s.n && k.data === t); return c ? c.status : 'brak'; })
  };
}
/* Blokada (Filip 2026-12-07): 3 złe PIN-y z rzędu = 10 min blokady, każda kolejna zła próba po blokadzie = 2x dłużej (20, 40, 80 min…, najwyżej 24 h).
   Liczone na serwerze, osobno dla każdej pracownicy i dla szefa. Dobry PIN zeruje licznik. Szef może odblokować pracownicę w „Pracownice”. */
const BLK_PROBY = 3, BLK_MIN = 10, BLK_MAX = 1440;
const blkKey = id => 'blk_' + docId(id, '');
function blkGet_(id) { try { return JSON.parse(PropertiesService.getScriptProperties().getProperty(blkKey(id)) || 'null') || {n: 0, until: 0}; } catch(e) { return {n: 0, until: 0}; } }
function blkSet_(id, b) { const pr = PropertiesService.getScriptProperties(); if (b) pr.setProperty(blkKey(id), JSON.stringify(b)); else if (pr.deleteProperty) pr.deleteProperty(blkKey(id)); else pr.setProperty(blkKey(id), ''); }
const godz = ms => Utilities.formatDate(new Date(ms), TZ, 'HH:mm');
function logWpis_(salonN, kto, wynik) { try { sheet_('log').appendRow([Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm:ss'), salonN || '', kto, wynik]); } catch(e) {} }
function sprawdzPin_(id, salonN, kto, dobry) {
  return withLock_(() => {
    const b = blkGet_(id), now = Date.now();
    const biuroId = id.indexOf('b_') === 0;
    if (b.until > now) { logWpis_(salonN, kto, 'zablokowane'); throw new Error('Za dużo błędnych prób. Logowanie zablokowane do ' + godz(b.until) + '.' + (biuroId ? ' Szef może odblokować w edytorze Apps Script funkcją odblokujBiuro.' : ' Szef może odblokować w panelu „Pracownice”.')); }
    if (dobry) { if (b.n) blkSet_(id, null); logWpis_(salonN, kto, 'OK'); return; }
    b.n = (b.n || 0) + 1;
    if (b.n >= BLK_PROBY) {
      const min = Math.min(biuroId ? 60 : BLK_MAX, BLK_MIN * Math.pow(2, b.n - BLK_PROBY)); b.until = now + min * 60000; blkSet_(id, b);
      logWpis_(salonN, kto, 'zły PIN, blokada ' + min + ' min');
      if (biuroId) powiadom_('Ktoś ' + b.n + ' razy wpisał zły PIN do profilu biura: ' + kto + '. Logowanie zablokowane na ' + min + ' min.');
      throw new Error('Zły PIN. Za dużo błędnych prób: logowanie zablokowane na ' + (min >= 60 ? (min / 60) + ' godz.' : min + ' minut') + ', do ' + godz(b.until) + '.');
    }
    blkSet_(id, b); logWpis_(salonN, kto, 'zły PIN');
    const zostalo = BLK_PROBY - b.n;
    throw new Error('Zły PIN. ' + (zostalo === 1 ? 'Została 1 próba' : 'Zostały ' + zostalo + ' próby') + ' przed blokadą na ' + BLK_MIN + ' minut.');
  });
}
function zaloguj(salonN, imie, pin) {
  salon(salonN); imie = String(imie || '');
  const p = rows_('prac').find(r => r[0] === imie && (!r[2] || r[2] === salonN));
  sprawdzPin_('p_' + imie + '_' + (p ? p[2] : salonN), salonN, imie, !!p && pinOk_(p[1], pin));
  /* Filip: gdy loguje się ktoś inny niż w grafiku, powiadomienie szefowej */
  let inna = '';
  try { const g = grafikDzis_(salonN); if (g.length && !g.some(z => z.imie === imie)) { inna = g.map(z => z.imie).join(', '); powiadom_(imie + ' zalogowała się w ' + salonN + ', a w grafiku na dziś jest: ' + inna + '.'); } } catch(e) {}
  return nowaSesja_({imie: imie, salon: p[2] || '', szef: false, pozaGrafikiem: inna});
}
/* Profile biura (Filip 2026-12-07): szef i menager, każdy z własnym PIN-em. Pierwszy profil „Szef” powstaje z PIN-u w Ustawieniach. */
const rola = v => String(v || '').trim().toLowerCase().indexOf('men') === 0 ? 'menager' : 'szef';
function biuroLista_() {
  let r = rows_('biuro').filter(x => x[0]);
  if (!r.length) { sheet_('biuro').appendRow(['Szef', 'szef', setting_('PIN szefa') || '0000', '', '']); r = rows_('biuro').filter(x => x[0]); }
  return r;
}
function zalogujBiuro(imie, pin) {
  imie = String(imie || ''); const p = biuroLista_().find(r => r[0] === imie);
  sprawdzPin_('b_' + imie, '', imie + ' (biuro)', !!p && pinOk_(p[2], pin));
  powiadom_('Logowanie do biura: ' + imie + ' (' + rola(p[1]) + ')' + (pinSlaby_(String(pin).trim()) || String(pin).trim().length < 6 ? '. UWAGA: ten PIN jest za prosty, zmień go w Biuro → Profile biura (6 do 12 cyfr).' : ''));
  return nowaSesja_({imie: imie, salon: '', szef: true, rola: rola(p[1])});
}
/* zgodność ze starszą wersją strony */
/* panel pracownicy bez wybierania salonu */
function zalogujPanel(imie, pin) {
  imie = String(imie || ''); const all = rows_('prac').filter(r => r[0] === imie), p = all.find(r => pinOk_(r[1], pin));
  sprawdzPin_('p_' + imie + '_' + (all[0] ? all[0][2] : ''), '', imie + ' (panel)', !!p);
  return nowaSesja_({imie: imie, salon: p[2] || '', szef: false, panel: true});
}
function powiadom_(tresc) {
  try { const id = Utilities.getUuid().slice(0, 12); sheet_('pow').appendRow([id, teraz(), tresc, '']); } catch(e) {}
  /* e-mail (decyzja Filipa 2026-12-07): na adresy profili z rolą „szef”; gdy żaden nie ma e-maila, na konto właściciela aplikacji */
  try {
    const to = biuroLista_().filter(r => rola(r[1]) === 'szef' && String(r[4] || '').indexOf('@') > 0).map(r => String(r[4]).trim());
    if (!to.length) { const me = Session.getEffectiveUser().getEmail(); if (me) to.push(me); }
    if (to.length) MailApp.sendEmail(to.join(','), 'Blue Solar: ' + tresc, tresc + '\nKiedy: ' + teraz() + '\n\nWiadomość wysłana automatycznie przez aplikację Blue Solar. Jeśli to nie Ty ani nikt z biura, zmień PIN w zakładce Biuro → Profile biura.');
  } catch(e) {}
}
/* Różnice (Filip 2026-12-08): powiadomienie do szefa I menagerów (e-mail na adresy wszystkich profili biura + lista w aplikacji) */
function powiadomBiuro_(tresc) {
  try { const id = Utilities.getUuid().slice(0, 12); sheet_('pow').appendRow([id, teraz(), tresc, '']); } catch(e) {}
  try {
    const to = biuroLista_().filter(r => String(r[4] || '').indexOf('@') > 0).map(r => String(r[4]).trim());
    if (!to.length) { const me = Session.getEffectiveUser().getEmail(); if (me) to.push(me); }
    if (to.length) MailApp.sendEmail(to.join(','), 'Blue Solar: ' + tresc.split('\n')[0].slice(0, 120), tresc + '\nKiedy: ' + teraz() + '\n\nRozstrzygnij w aplikacji: Biuro → Różnice do wyjaśnienia.');
  } catch(e) {}
}
/* uruchom raz w edytorze, żeby Google zapytał o zgodę na wysyłanie e-maili */
function powiadomienia(token) {
  wymagajWlasciciela_(sesja_(token)); const sh = sheet_('pow'), n = sh.getLastRow(); if (n < 2) return [];
  const k = Math.min(50, n - 1); return sh.getRange(n - k + 1, 1, k, 4).getDisplayValues().reverse().map(r => ({id: r[0], kiedy: r[1], tresc: r[2], nowe: !r[3]}));
}
function przeczytajPowiadomienia(token) {
  wymagajWlasciciela_(sesja_(token));
  withLock_(() => { const sh = sheet_('pow'), n = sh.getLastRow(); if (n < 2) return; const r = sh.getRange(2, 4, n - 1, 1), v = r.getDisplayValues(); const t = teraz(); r.setValues(v.map(x => [x[0] || t])); });
  return powiadomienia(token);
}
/* uruchom w edytorze, gdy profil biura zablokował się po złych PIN-ach */
function odblokujBiuro() { tylkoEdytor_(); biuroLista_().forEach(r => blkSet_('b_' + r[0], null)); Logger.log('Odblokowano profile biura.'); }
function biuro(token) { wymagajWlasciciela_(sesja_(token)); return biuroLista_().map(r => ({imie: r[0], rola: rola(r[1]), pin: '', tel: r[3], email: r[4]})); }
function zapiszBiuro(token, o) {
  wymagajWlasciciela_(sesja_(token)); const imie = String(o.imie || '').trim(), pin = String(o.pin || '').trim(), stare = String(o.stare || '');
  if (!imie) throw new Error('Wpisz imię.');
  if (!(stare && !pin)) { if (!/^\d{6,12}$/.test(pin)) throw new Error('PIN biura to 6 do 12 cyfr.'); if (pinSlaby_(pin)) throw new Error('Ten PIN jest za prosty. Wybierz inny.'); }
  withLock_(() => { const all = biuroLista_(), i = all.findIndex(r => r[0] === (stare || imie)), row = [imie, rola(o.rola), pin ? pinHash_(pin) : (i >= 0 ? all[i][2] : ''), String(o.tel || ''), String(o.email || '')];
    if (!stare && i >= 0) throw new Error('Taki profil już jest.');
    if (stare && stare !== imie && all.some(r => r[0] === imie)) throw new Error('Taki profil już jest.');
    if (i >= 0) { if (rola(all[i][1]) === 'szef' && row[1] !== 'szef' && all.filter(r => rola(r[1]) === 'szef').length < 2) throw new Error('Musi zostać przynajmniej jeden profil szefa.');
      sheet_('biuro').getRange(i + 2, 1, 1, 5).setValues([row]); } else sheet_('biuro').appendRow(row); });
  return biuro(token);
}
function usunBiuro(token, imie) {
  const s = sesja_(token); wymagajWlasciciela_(s);
  withLock_(() => { const all = biuroLista_(), i = all.findIndex(r => r[0] === imie); if (i < 0) return;
    if (rola(all[i][1]) === 'szef' && all.filter(r => rola(r[1]) === 'szef').length < 2) throw new Error('Musi zostać przynajmniej jeden profil szefa.');
    sheet_('biuro').deleteRow(i + 2); });
  return biuro(token);
}
function odblokuj(token, imie, salonN) { wymagajSzefa_(sesja_(token)); blkSet_('p_' + imie + '_' + (salonN || ''), null); logWpis_(salonN, imie, 'odblokowana przez szefa'); return pracownice(token); }
function logowania(token) {
  wymagajSzefa_(sesja_(token)); const sh = sheet_('log'), n = sh.getLastRow(); if (n < 2) return [];
  const k = Math.min(60, n - 1); return sh.getRange(n - k + 1, 1, k, 4).getDisplayValues().reverse();
}
function kafelkiSzefa(token) {
  wymagajSzefa_(sesja_(token));
  const karty = wszystkieKarty_(ostatnie_());
  /* ostatnia różnica z 7 ostatnich zamkniętych zmian */
  return SALONY.map(s => { const z = karty.filter(c => c.salon === s.n && c.status === 'zamknieta').sort((a, b) => b.data < a.data ? -1 : 1).slice(0, 7);
    for (const l of z) { const d = roznicaZmiany_(karty, l); if (d !== null && Math.abs(d) >= .005) return {data: l.data, roznica: d}; }
    return null; });
}

/* ================= KARTA DZIENNA ================= */
let _karty = null, _kartyOd = '';
/* od = 'rrrr-mm-dd': wczytuje tylko karty od tej daty (szybko, arkusz rośnie co dzień). Bez od = wszystkie (rozpiski, raporty). */
function wszystkieKarty_(od) {
  od = od || '';
  if (_karty && (_kartyOd === '' || (od && od >= _kartyOd))) return _karty;
  const sh = sheet_('karty', true), n = sh.getLastRow(), col = SH.karty.cols.length; let start = 2;
  if (n < 2) { _karty = []; _kartyOd = od; return _karty; }
  if (od) { const d = sh.getRange(2, 3, n - 1, 1).getDisplayValues(); if (!d.some(r => r[0] && !/^\d{4}-\d{2}-\d{2}$/.test(r[0]))) { const i = d.findIndex(r => r[0] >= od); if (i < 0) { _karty = []; _kartyOd = od; return _karty; } start = i + 2; } }
  _karty = sh.getRange(start, col, n - start + 1, 1).getDisplayValues().map(r => { try { return JSON.parse(r[0]); } catch(e) { return null; } }).filter(c => c && (!od || c.data >= od));
  _kartyOd = od;
  return _karty;
}
const ostatnie_ = () => ymd(new Date(Date.now() - 120 * 864e5));
/* różnica zmiany = różnica przy zamknięciu (liczenie kas) + różnica, którą następna zmiana znalazła przy otwarciu (kasy i sejf) */
/* rank = true (ranking): pomija też różnice przypisane innej osobie (liczą się jej). Rozpiska odejmuje tylko „wyjaśnione” (pieniądze się znalazły). */
function roznicaZmiany_(karty, c, rank) {
  if (!c || !c.sumy) return null;
  const nx = karty.find(x => x.salon === c.salon && x.porownanoZ === c.data && x.sumy);
  const a = c.sumy.roznicaKasowa, b = nx ? nx.sumy.roznicaOtwarcie : null, e = nx ? nx.sumy.roznicaSejf : null, f = c.sumy.roznicaSejfZam;
  if ([a, b, e, f].every(v => v === null || v === undefined)) return null;
  const m = rozMapa_()[c.salon + '|' + c.data];
  return r2(num(a) + num(b) + num(e) + num(f) - (m ? m.wyj + (rank ? m.przyp : 0) : 0));
}
/* ================= RÓŻNICE DO WYJAŚNIENIA (Filip 2026-12-08) =================
   Każdy złoty jest albo w kasie, albo na liście do wyjaśnienia. Liczenie na ślepo; gdy się nie zgadza, drugie liczenie;
   gdy dalej nie: wpis na liście + powiadomienie biura. Następne zmiany startują od policzonej gotówki. */
const PRZYCZYNY = ['zapomniana sprzedaż', 'źle wydana reszta', 'pieniądze w złej kasie', 'nie wiem'];
const TOL_KLUCZ = 'Tolerancja różnic (zł)';
function tol_() { return Math.max(.005, num(setting_(TOL_KLUCZ))); }
let _rozM = null;
function rozMapa_() {
  rows_('roz'); if (_rozM && _rozM.src === _rows.roz) return _rozM.m;
  const m = {};
  _rows.roz.forEach(r => { if (!r[0] || r[3] === 'korekta') return; const k = r[1] + '|' + r[9], x = m[k] || (m[k] = {wyj: 0, przyp: 0});
    if (r[12] === 'wyjaśniona') x.wyj += num(r[7]); else if (r[12] === 'przypisana') x.przyp += num(r[7]); });
  _rozM = {src: _rows.roz, m: m}; return m;
}
const zlTxt_ = v => (v < 0 ? '−' : '') + Math.abs(r2(v)).toFixed(2).replace('.', ',') + ' zł';
const zlRoz_ = v => (v > 0 ? '+' : '') + zlTxt_(v);
const dm_ = d => d ? d.slice(8) + '.' + d.slice(5, 7) : '–';
const kasaId_ = k => String(k).replace(/[^A-Za-z0-9]+/g, '-');
/* które kasy / sejfy / karty się nie zgadzają (z tolerancją z Ustawień, domyślnie 0 = każdy grosz) */
function zleTol_(c, kind) {
  const t = tol_(), out = [];
  KASY.forEach(k => { const x = c.kasy[k], d = kind === 'open' ? x.roznicaOtwarcie : x.roznica; if (d !== null && d !== undefined && Math.abs(d) >= t) out.push(k); });
  if (kind === 'close') KASY.forEach(k => { const x = c.kasy[k].roznicaSejfZam; if (x !== null && x !== undefined && Math.abs(x) >= t) out.push('sejf (' + k + ')'); });
  if (kind === 'open') { KASY.forEach(k => { const x = c.kasy[k].roznicaSejf; if (x !== null && x !== undefined && Math.abs(x) >= t) out.push('sejf (' + k + ')'); });
    (c.kartyOtwarcie || []).forEach(x => { if (Math.abs(x.roznica) >= t) out.push('karta ' + x.karta); }); }
  return out;
}
function rozHist_(r, kto, txt) { return (r && r[17] ? r[17] + '\n' : '') + teraz().slice(0, 16) + ' ' + kto + ': ' + txt; }
/* zapisuje różnice z otwarcia / zamknięcia jako otwarte sprawy; zwraca tekst powiadomienia */
function wpiszRoznice_(c, prev, kind, imie, przyczyna, pierwsze) {
  const t = tol_(), all = rows_('roz'), linie = [];
  const dot = kind === 'open' ? (prev ? prev.data : '') : c.data, kto = kind === 'open' ? (prev ? prev.pracownica || '' : '') : c.pracownica;
  const dodaj = (kasa, powinno, policz, roz) => {
    if (roz === null || roz === undefined || Math.abs(roz) < t) return;
    const id = docId(c.salon, c.data) + '_' + kind + '_' + kasaId_(kasa), st = all.find(r => r[0] === id);
    if (st && st[12] !== 'otwarta') return;
    linie.push(kasa + ': powinno być ' + zlTxt_(powinno) + ', policzone ' + zlTxt_(policz) + ', różnica ' + zlRoz_(roz));
    upsert_('roz', id, [id, c.salon, c.data, kind === 'open' ? 'otwarcie' : 'zamknięcie', kasa, r2(powinno), r2(policz), r2(roz), imie, dot, kto, przyczyna || '', 'otwarta', '', '', '',
      JSON.stringify({pierwszeLiczenie: pierwsze || null}), rozHist_(st, imie, 'policzone ' + (pierwsze ? '2 razy' : '1 raz') + ', różnica ' + zlRoz_(roz) + (przyczyna ? ', przyczyna: ' + przyczyna : ''))]);
  };
  KASY.forEach(k => { const x = c.kasy[k];
    if (kind === 'open') { dodaj(k, x.zPoprzedniejZmiany, x.otwarcie, x.roznicaOtwarcie); dodaj('sejf (' + k + ')', x.sejfPoprzedni, x.sejfOtwarcie, x.roznicaSejf); }
    else { dodaj(k, x.oczekiwane, x.policzone, x.roznica); if (x.roznicaSejfZam !== undefined) dodaj('sejf (' + k + ')', x.sejfOczekiwany, x.sejf, x.roznicaSejfZam); } });
  if (kind === 'open') (c.kartyOtwarcie || []).forEach(x => dodaj('karta ' + x.karta, x.system, x.faktycznie, x.roznica));
  if (!linie.length) return '';
  return kind === 'open'
    ? c.salon + ': różnica przy przekazaniu zmiany ' + dm_(dot) + ' (' + (kto || '–') + ') → ' + dm_(c.data) + ' (' + imie + ')\n' + linie.join('\n') + '\nPoliczone ' + (pierwsze ? 'dwa razy' : 'raz') + '. Następna zmiana startuje od policzonej kwoty.'
    : c.salon + ' ' + dm_(c.data) + ': różnica przy zamknięciu zmiany (' + imie + ')\n' + linie.join('\n') + '\nPoliczone ' + (pierwsze ? 'dwa razy' : 'raz') + '. Przyczyna wg pracownicy: ' + (przyczyna || '–') + '.';
}
/* po korekcie (dopisana zapomniana sprzedaż) różnica zamknięcia tej zmiany liczy się na nowo */
function aktualizujRoznice_(c, imie) {
  const t = tol_(), all = rows_('roz');
  KASY.forEach(k => { const x = c.kasy[k]; if (x.roznica === null || x.roznica === undefined) return;
    const id = docId(c.salon, c.data) + '_close_' + kasaId_(k), i = all.findIndex(r => r[0] === id), st = i >= 0 ? all[i] : null;
    if (!st && Math.abs(x.roznica) < t) return;
    const zero = Math.abs(x.roznica) < t, status = !st ? 'otwarta' : zero ? (st[12] === 'otwarta' ? 'wyjaśniona' : st[12]) : 'otwarta';
    const row = st ? st.slice() : [id, c.salon, c.data, 'zamknięcie', k, '', '', '', imie, c.data, c.pracownica, 'po korekcie', 'otwarta', '', '', '', '{}', ''];
    row[5] = r2(x.oczekiwane); row[6] = r2(x.policzone); row[7] = r2(x.roznica); row[12] = status;
    if (zero && (!st || st[12] === 'otwarta')) { row[14] = imie; row[15] = teraz().slice(0, 16); }
    row[17] = rozHist_(st, imie, 'po zatwierdzonej korekcie: powinno być ' + zlTxt_(x.oczekiwane) + ', różnica ' + zlRoz_(x.roznica) + (zero ? ' (wyrównane)' : ''));
    upsert_('roz', id, row); });
}
function rozObj_(r) {
  let d = {}; try { d = JSON.parse(r[16] || '{}') || {}; } catch(e) {}
  return {id: r[0], salon: r[1], data: r[2], rodzaj: r[3], kasa: r[4], powinno: r[5] === '' ? null : num(r[5]), policzone: r[6] === '' ? null : num(r[6]), roznica: num(r[7]),
    zglosila: r[8], dotyczy: r[9], ktoZmiana: r[10], przyczyna: r[11], status: r[12], przypisano: r[13], rozstrzygnal: r[14], kiedy: r[15], dane: d, historia: r[17]};
}
function roznice(token) {
  const s = sesja_(token); wymagajSzefa_(s);
  if (!rows_('ust').some(r => r[0] === TOL_KLUCZ)) { try { sheet_('ust').appendRow([TOL_KLUCZ, '0', 'Różnice mniejsze niż ta kwota nie wymagają drugiego liczenia i nie trafiają na listę. 0 = każdy grosz.']); } catch(e) {} }
  const all = rows_('roz').filter(r => r[0]).map(rozObj_);
  const ot = all.filter(x => x.status === 'otwarta').sort((a, b) => a.data < b.data ? 1 : -1);
  const zam = all.filter(x => x.status !== 'otwarta').sort((a, b) => a.kiedy < b.kiedy ? 1 : -1).slice(0, 60);
  return {otwarte: ot, zamkniete: zam, imiona: imiona_()};
}
const ROZ_STATUS = {'wyjaśniona': 'znalezione / wyjaśnione', 'przypisana': 'przypisane do', 'strata': 'strata (zostaje niewyjaśnione)', 'zatwierdzona': 'korekta zatwierdzona', 'odrzucona': 'korekta odrzucona', 'otwarta': 'otwarte ponownie'};
/* szef ALBO menager rozstrzyga: o = {status, imie (dla „przypisana”), uwagi} */
function rozstrzygnijRoznice(token, id, o) {
  const s = sesja_(token); wymagajSzefa_(s); o = o || {};
  const st = String(o.status || ''), uw = String(o.uwagi || '').trim().slice(0, 500), kto = s.imie + ' (' + (s.rola || 'szef') + ')';
  if (!ROZ_STATUS[st]) throw new Error('Nieznana decyzja.');
  withLock_(() => {
    const all = rows_('roz'), i = all.findIndex(r => r[0] === id); if (i < 0) throw new Error('Nie ma takiej sprawy. Odśwież listę.');
    const r = all[i].slice(), kor = r[3] === 'korekta';
    if (kor && ['zatwierdzona', 'odrzucona'].indexOf(st) < 0) throw new Error('Korektę można tylko zatwierdzić albo odrzucić.');
    if (!kor && ['zatwierdzona', 'odrzucona'].indexOf(st) >= 0) throw new Error('To nie jest korekta.');
    if (kor && r[12] !== 'otwarta') throw new Error('Ta korekta jest już rozstrzygnięta.');
    if (!kor && st === 'otwarta' && r[12] === 'otwarta') return;
    let im = '';
    if (st === 'przypisana') { im = String(o.imie || ''); if (imiona_().indexOf(im) < 0) throw new Error('Wybierz pracownicę.'); }
    if (kor && st === 'zatwierdzona') zastosujKorekte_(r, s.imie);
    r[12] = st; r[13] = im; r[14] = st === 'otwarta' ? '' : kto; r[15] = st === 'otwarta' ? '' : teraz().slice(0, 16);
    r[17] = rozHist_(r, kto, ROZ_STATUS[st] + (im ? ' ' + im : '') + (uw ? ' – ' + uw : ''));
    const cur = rows_('roz'), j = cur.findIndex(x => x[0] === id);
    sheet_('roz').getRange(j + 2, 13, 1, 6).setValues([[r[12], r[13], r[14], r[15], r[16], r[17]]]);
  });
  return roznice(token);
}
/* dopisana później zapomniana sprzedaż trafia do karty tamtego dnia (oryginalne liczenie zostaje), karta liczy się od nowa */
function zastosujKorekte_(r, imie) {
  let d = {}; try { d = JSON.parse(r[16] || '{}') || {}; } catch(e) {}
  _karty = null; const od = ymd(new Date(new Date(r[9] + 'T12:00:00').getTime() - 120 * 864e5)), karty = wszystkieKarty_(od);
  const c = karty.find(k => k.salon === r[1] && k.data === r[9]); if (!c) throw new Error('Nie ma karty z ' + r[9] + '.');
  const poz = {nazwa: String(d.nazwa || ''), kwota: num(d.kwota), platnosc: d.platnosc === 'Karta' ? 'Karta' : 'Gotówka', kasa: KASY.indexOf(d.kasa) >= 0 ? d.kasa : 'kasa 1',
    korekta: 'dopisane ' + dm_(r[2]) + ' przez ' + r[8] + ', zatwierdził(a) ' + imie + (d.powod ? ': ' + d.powod : '')};
  if (d.typ === 'perfumy') (c.perfumy = c.perfumy || []).push(poz); else (c.kosmetyki = c.kosmetyki || []).push(poz);
  przelicz_(c, ostatniaZamknieta_(karty, c.salon, c.data)); c.zapisano = new Date().toISOString();
  zapiszWierszKarty_(c); _karty = null;
  aktualizujRoznice_(c, imie);
}
/* pracownica dopisuje sprzedaż, której zapomniała wpisać na zamkniętej zmianie (do 7 dni wstecz). Czeka na zatwierdzenie biura. */
function dopiszKorekte(token, salonN, o) {
  const s = sesja_(token); wolnoSalon_(s, salonN); salon(salonN); o = o || {};
  const data = String(o.data || ''), t = today();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data) || data > t) throw new Error('Wybierz dzień.');
  if (!s.szef && data < ymd(new Date(Date.now() - 7 * 864e5))) throw new Error('Pracownica może dopisać sprzedaż najwyżej 7 dni wstecz. Starsze zgłoś do biura.');
  const typ = o.typ === 'perfumy' ? 'perfumy' : 'kosmetyki', nazwa = String(o.nazwa || '').trim().slice(0, 120), kwota = r2(Math.abs(num(o.kwota))), powod = String(o.powod || '').trim().slice(0, 500);
  const platnosc = o.platnosc === 'Karta' ? 'Karta' : 'Gotówka', kasa = KASY.indexOf(o.kasa) >= 0 ? o.kasa : 'kasa 1';
  if (!nazwa) throw new Error('Wpisz, co zostało sprzedane.'); if (!(kwota > 0)) throw new Error('Wpisz kwotę.'); if (!powod) throw new Error('Napisz krótko, dlaczego dopisujesz to później.');
  const c = wszystkieKarty_(ymd(new Date(new Date(data + 'T12:00:00').getTime() - 864e5))).find(k => k.salon === salonN && k.data === data);
  if (!c || c.status !== 'zamknieta') throw new Error('Tego dnia nie ma zamkniętej karty w tym salonie. Na otwartej zmianie dopisz sprzedaż zwyczajnie w karcie dziennej.');
  const id = 'kor_' + Utilities.getUuid().slice(0, 12), opis = (typ === 'perfumy' ? 'perfumy' : 'kosmetyk') + ' „' + nazwa + '” ' + zlTxt_(kwota) + ' ' + (platnosc === 'Karta' ? 'kartą' : 'gotówką (' + kasa + ')');
  withLock_(() => upsert_('roz', id, [id, salonN, t, 'korekta', platnosc === 'Karta' ? 'karta płatnicza' : kasa, '', '', kwota, s.imie, data, c.pracownica, powod, 'otwarta', '', '', '',
    JSON.stringify({typ: typ, nazwa: nazwa, kwota: kwota, platnosc: platnosc, kasa: kasa, powod: powod}), rozHist_(null, s.imie, 'dopisała zapomnianą sprzedaż: ' + opis + '. Powód: ' + powod)]));
  powiadomBiuro_(salonN + ': ' + s.imie + ' dopisała zapomnianą sprzedaż do zmiany ' + dm_(data) + ' (' + (c.pracownica || '–') + ')\n' + opis + '\nPowód: ' + powod + '\nCzeka na zatwierdzenie.');
  return korekty(token, salonN);
}
function korekty(token, salonN) {
  const s = sesja_(token); wolnoSalon_(s, salonN); salon(salonN);
  const od = ymd(new Date(Date.now() - 14 * 864e5));
  return rows_('roz').filter(r => r[0] && r[3] === 'korekta' && r[1] === salonN && r[2] >= od).map(rozObj_).map(x => ({id: x.id, data: x.data, dotyczy: x.dotyczy, zglosila: x.zglosila, opis: x.dane.nazwa, kwota: x.roznica, platnosc: x.dane.platnosc, status: x.status, przyczyna: x.przyczyna})).reverse();
}
function ostatniaZamknieta_(karty, s, before) {
  return karty.filter(c => c.salon === s && c.status === 'zamknieta' && (!before || c.data < before)).sort((a, b) => b.data < a.data ? -1 : 1)[0];
}
/* Karta dzienna wg opisu Filipa (2026-12-07):
   kasa z poprzedniego dnia = stan policzony przy otwarciu (na ślepo, porównany z poprzednią zmianą);
   obrót dzienny = kosmetyki gotówką + perfumy gotówką (gotówka za opalanie NIE trafia do kas);
   kasa dzienna = obrót dzienny + awarie/wrzuty + wpłaty/wypłaty;
   kasa na następny dzień = kasa z poprzedniego dnia + kasa dzienna. Sprawdza ją następna zmiana przy otwarciu.
   Opalanie kartą = terminal − kosmetyki kartą − perfumy kartą. */
/* Filip 2026-12-07: osobny sejf przy każdej kasie. Stare karty miały jedną liczbę: liczy się wtedy jako sejf kasy 1. */
function sejfK_(v, k) { if (v && typeof v === 'object') return has(v[k]) ? num(v[k]) : null; return k === 'kasa 1' && has(v) ? num(v) : null; }
function sejfObj_(v) { const o = {}; KASY.forEach(k => o[k] = sejfK_(v, k)); return o; }
function stanNaNastepny_(prev, k) {
  if (!prev || !prev.kasy || !prev.kasy[k]) return null;
  const x = prev.kasy[k];
  if (has(x.policzone)) return num(x.policzone);
  return has(x.naNastepny) ? num(x.naNastepny) : (has(x.oczekiwane) ? num(x.oczekiwane) : null);
}
function przelicz_(c, prev) {
  const sprz = {}, inne = {}; KASY.forEach(k => { sprz[k] = 0; inne[k] = 0; }); let kG = 0, kK = 0, aw = 0, wp = 0;
  (c.kosmetyki || []).forEach(r => { const a = num(r.kwota); if (r.platnosc === 'Karta') kK += a; else { kG += a; sprz[r.kasa || 'kasa 1'] += a; } });
  let pG = 0, pK = 0;
  (c.perfumy || []).forEach(r => { const a = num(r.kwota); if (r.platnosc === 'Karta') pK += a; else { pG += a; sprz[r.kasa || 'kasa 1'] += a; } });
  (c.awarie || []).forEach(r => { const a = num(r.kwota); aw += a; inne[r.kasa || 'kasa 1'] += a; });
  (c.wplatyWyplaty || []).forEach(r => { const a = Math.abs(num(r.kwota)) * (r.typ === 'Wpłata' ? 1 : -1); wp += a; inne[r.kasa || 'kasa 1'] += a; });
  /* Filip 2026-12-09: przeniesienia sejf ↔ kasa (przy tej samej kasie). Zmieniają to, ile powinno być w kasie i w sejfie; obu nie liczą się do obrotu. */
  const prz = {}; KASY.forEach(k => prz[k] = 0);
  (c.przeniesienia || []).forEach(r => { const a = Math.abs(num(r.kwota)) * (r.kierunek === 'do sejfu' ? -1 : 1); prz[r.kasa || 'kasa 1'] += a; });
  let diff = 0, counted = 0, od = 0, oknown = 0, sd = 0, sknown = 0, szd = 0, szk = 0; const per = {};
  c.obrot = {};
  KASY.forEach(k => {
    const o = c.otwarcie || {}, p = c.policzone || {}, pv = stanNaNastepny_(prev, k);
    c.obrot[k] = r2(sprz[k]);
    const dzienna = r2(sprz[k] + inne[k]), exp = r2(num(o[k]) + dzienna + prz[k]);
    const d = has(p[k]) ? r2(num(p[k]) - exp) : null, odk = has(pv) && has(o[k]) ? r2(num(o[k]) - num(pv)) : null;
    const sPv = prev ? sejfK_(prev.sejf, k) : null, sOt = sejfK_(c.sejfOtwarcie, k), sR = sPv !== null && sOt !== null ? r2(sOt - sPv) : null;
    const sZam = sejfK_(c.sejf, k), sOcz = sOt !== null ? r2(sOt - prz[k]) : null, sRZ = c.status === 'zamknieta' && sZam !== null && sOcz !== null ? r2(sZam - sOcz) : null;
    per[k] = {zPoprzedniejZmiany: pv, otwarcie: num(o[k]), roznicaOtwarcie: odk, obrot: r2(sprz[k]), inne: r2(inne[k]), kasaDzienna: dzienna,
      naNastepny: exp, oczekiwane: exp, policzone: has(p[k]) ? num(p[k]) : null, roznica: d,
      sejfPoprzedni: sPv, sejfOtwarcie: sOt, roznicaSejf: sR, sejf: sZam, przeniesienia: r2(prz[k]), sejfOczekiwany: sOcz, roznicaSejfZam: sRZ};
    if (d !== null) { diff += d; counted++; } if (odk !== null) { od += odk; oknown++; } if (sR !== null) { sd += sR; sknown++; } if (sRZ !== null) { szd += sRZ; szk++; }
  });
  c.kasy = per;
  const rs = sknown ? r2(sd) : null;
  c.porownanoZ = prev ? prev.data : null;
  c.kartaOpalanie = has(c.terminal) ? r2(num(c.terminal) - kK - pK) : null;
  const kartaRazem = has(c.terminal) ? r2(num(c.terminal)) : r2(kK + pK);
  c.sumy = {kosmetykiGotowka: r2(kG), kosmetykiKarta: r2(kK), perfumyGotowka: r2(pG), perfumyKarta: r2(pK), kartaRazem: kartaRazem,
    terminalRoznica: null, kartaOpalanie: c.kartaOpalanie, awarie: r2(aw), wplatyWyplaty: r2(wp), obrot: r2(kG + pG), kasaDzienna: r2(kG + pG + aw + wp),
    roznicaOtwarcie: oknown ? r2(od) : null, roznicaSejf: rs, roznicaKasowa: c.status === 'zamknieta' && counted ? r2(diff) : null, roznicaSejfZam: szk ? r2(szd) : null};
  return c;
}
/* Filip 2026-12-07: przed startem zmiany pracownica wpisuje stan kart promocyjnych używanych na poprzedniej zmianie
   (ostatni dzień przed dzisiejszym z ruchami w tym salonie). Nie widzi stanu z systemu. */
function kartyDoSprawdzenia_(salonN, data) {
  const list = wszystkieRuchy_().filter(r => r.salon === salonN && r.data < data);
  if (!list.length) return [];
  const last = list.reduce((m, r) => r.data > m ? r.data : m, '');
  return Array.from(new Set(list.filter(r => r.data === last).map(r => r.karta))).filter(k => saldo_(list, k, data) !== null).sort((a, b) => a - b);
}
/* werdykt dla pracownicy: tylko tak/nie + która kasa. Kwoty tylko dla szefa. */
function werdykt_(c, kind, szef) {
  const d = KASY.map(k => kind === 'open' ? c.kasy[k].roznicaOtwarcie : c.kasy[k].roznica);
  const out = {porownanie: !d.every(x => x === null), zle: zleTol_(c, kind)};
  if (kind === 'open' && ((c.kartyOtwarcie || []).length || KASY.some(k => c.kasy[k].roznicaSejf !== null && c.kasy[k].roznicaSejf !== undefined))) out.porownanie = true;
  if (szef) { out.kasy = c.kasy; out.suma = kind === 'open' ? c.sumy.roznicaOtwarcie : c.sumy.roznicaKasowa; if (kind === 'open') { out.sejf = c.sumy.roznicaSejf; out.karty = c.kartyOtwarcie || []; } }
  return out;
}
function dzien(token, salonN, data) {
  const s = sesja_(token); wolnoSalon_(s, salonN); salon(salonN);
  if (!s.szef) data = today();
  const karty = wszystkieKarty_(data < ostatnie_() ? ymd(new Date(new Date(data + 'T12:00:00').getTime() - 120 * 864e5)) : ostatnie_()), c = karty.find(k => k.salon === salonN && k.data === data);
  const out = {data: data, szef: s.szef};
  if (!c) return Object.assign(out, {status: 'nowa', kartyDoSprawdzenia: kartyDoSprawdzenia_(salonN, data)});
  Object.assign(out, {status: c.status, klienci: c.klienci, osoby: c.osoby, obrot: c.obrot, perfumy: c.perfumy, napoje: c.napoje || [], kartaOpalanie: c.kartaOpalanie, terminal: c.terminal, kasaFiskalna: c.kasaFiskalna === undefined ? null : c.kasaFiskalna, sumy: {kartaRazem: c.sumy.kartaRazem, terminalRoznica: c.sumy.terminalRoznica}, kosmetyki: c.kosmetyki, awarie: c.awarie, wplatyWyplaty: c.wplatyWyplaty, przeniesienia: c.przeniesienia || [], uwagi: c.uwagi, sejf: sejfObj_(c.sejf), sejfOtwarcie: sejfObj_(c.sejfOtwarcie), fiskalna: c.fiskalna, otwarcieGodzina: c.otwarcieGodzina, otwarcie: c.otwarcie});
  if (c.status !== 'nowa') out.wOtwarcie = werdykt_(c, 'open', s.szef);
  if (c.status === 'zamknieta' && c.policzone && KASY.some(k => has(c.policzone[k]))) { out.policzone = c.policzone; out.wZamkniecie = werdykt_(c, 'close', s.szef); }
  if (s.szef) { const pv = ostatniaZamknieta_(karty, salonN, data); out.porownanoZ = pv ? pv.data : null; }
  return out;
}
/* akcja: 'otworz' | 'zapisz' | 'zamknij' */
function zapiszKarte(token, salonN, data, akcja, p) {
  const s = sesja_(token); wolnoSalon_(s, salonN); salon(salonN);
  if (!s.szef) data = today();
  let podsum = null, tekstRoz = '';
  /* płynność (Filip 2026-12-09, test 50 osób): czytanie kart PRZED blokadą; w blokadzie tylko świeży odczyt tej jednej karty + liczenie + zapis */
  _karty = null;
  const karty = wszystkieKarty_(data < ostatnie_() ? ymd(new Date(new Date(data + 'T12:00:00').getTime() - 120 * 864e5)) : ostatnie_());
  /* zwykły autozapis („zapisz”) otwartej karty idzie BEZ wspólnej blokady: wiersz karty już istnieje, wierszy kart nikt nie usuwa, więc zapis trafia w swój wiersz.
     Otwarcie i zamknięcie (nowy wiersz, różnice, karty promocyjne) dalej w blokadzie. */
  const body = () => {
    kartaSwieza_(karty, salonN, data);
    const stara = karty.find(k => k.salon === salonN && k.data === data);
    if (stara && stara.status === 'zamknieta' && (!s.szef || (s.rola || 'szef') !== 'szef')) throw new Error(s.szef ? 'Zamkniętą zmianę może poprawić tylko szef.' : 'Ta zmiana jest już zamknięta.');
    if (akcja !== 'otworz' && (!stara || stara.status === 'nowa')) throw new Error('Najpierw zatwierdź stan kasy na otwarcie.');
    const c = {
      salon: salonN, data: data, pracownica: stara && stara.pracownica ? stara.pracownica : s.imie,
      osoby: {}, obrot: {}, uwagi: String(p.uwagi || '').slice(0, 2000),
      perfumy: (p.perfumy || []).filter(r => r.nazwa || r.kwota).map(r => ({nazwa: String(r.nazwa || ''), kwota: num(r.kwota), platnosc: r.platnosc === 'Karta' ? 'Karta' : 'Gotówka', kasa: KASY.indexOf(r.kasa) >= 0 ? r.kasa : 'kasa 1', korekta: r.korekta ? String(r.korekta).slice(0, 300) : undefined})),
      terminal: has(p.terminal) ? num(p.terminal) : null,
      kasaFiskalna: has(p.kasaFiskalna) ? num(p.kasaFiskalna) : null,
      kosmetyki: (p.kosmetyki || []).filter(r => r.nazwa || r.kwota).map(r => ({nazwa: String(r.nazwa || ''), kwota: num(r.kwota), platnosc: r.platnosc === 'Karta' ? 'Karta' : 'Gotówka', kasa: KASY.indexOf(r.kasa) >= 0 ? r.kasa : 'kasa 1', korekta: r.korekta ? String(r.korekta).slice(0, 300) : undefined})),
      awarie: (p.awarie || []).filter(r => r.kwota || r.powod).map(r => ({kabina: String(r.kabina || ''), kwota: num(r.kwota), powod: String(r.powod || ''), kasa: KASY.indexOf(r.kasa) >= 0 ? r.kasa : 'kasa 1'})),
      wplatyWyplaty: (p.wplatyWyplaty || []).filter(r => r.kwota).map(r => ({typ: r.typ === 'Wpłata' ? 'Wpłata' : r.typ === 'Zaliczka' ? 'Zaliczka' : 'Wypłata', kwota: num(r.kwota), powod: String(r.powod || ''), kasa: KASY.indexOf(r.kasa) >= 0 ? r.kasa : 'kasa 1'})),
      sejf: sejfObj_(p.sejf && typeof p.sejf === 'object' ? p.sejf : {}),
      przeniesienia: (p.przeniesienia || []).filter(r => num(r.kwota)).map(r => ({kierunek: r.kierunek === 'do sejfu' ? 'do sejfu' : 'do kasy', kwota: Math.abs(num(r.kwota)), kasa: KASY.indexOf(r.kasa) >= 0 ? r.kasa : 'kasa 1'})),
      fiskalna: {}
    };
    /* Filip 2026-12-07: kasę sterowników, zakup karty i doładowania wpisuje tylko szef (pracownica wpisuje napoje) */
    FISK.forEach(k => c.fiskalna[k] = !s.szef && k !== 'bar' ? (stara && stara.fiskalna ? stara.fiskalna[k] : null) : (p.fiskalna && has(p.fiskalna[k]) ? num(p.fiskalna[k]) : null));
    /* Filip 2026-12-10: napoje dodaje się na bieżąco jak kosmetyki; suma trafia do „Napoje” (rozpiska dzienna) */
    if (Array.isArray(p.napoje)) c.napoje = p.napoje.filter(r => r && (r.nazwa || has(r.kwota))).map(r => ({nazwa: String(r.nazwa || '').slice(0, 100), kwota: num(r.kwota)}));
    else if (stara && stara.napoje) c.napoje = stara.napoje;
    if (c.napoje && c.napoje.length) c.fiskalna.bar = r2(c.napoje.reduce((t, r) => t + r.kwota, 0));
    KASY.forEach(k => { c.osoby[k] = p.osoby && has(p.osoby[k]) ? num(p.osoby[k]) : null; });
    c.klienci = KASY.some(k => c.osoby[k] !== null) ? KASY.reduce((t, k) => t + num(c.osoby[k]), 0) : num(p.klienci);
    if (akcja === 'otworz') {
      if (stara && stara.status !== 'nowa' && !s.szef) throw new Error('Stan na otwarcie jest już zatwierdzony.');
      const so = p.sejfOtwarcie || {};
      if (KASY.some(k => !p.otwarcie || !has(p.otwarcie[k]) || !has(so[k]))) throw new Error('Wpisz stan każdej kasy i każdego sejfu. Jeśli pusty, wpisz 0.');
      c.otwarcie = {}; c.sejfOtwarcie = {}; KASY.forEach(k => { c.otwarcie[k] = num(p.otwarcie[k]); c.sejfOtwarcie[k] = num(so[k]); });
      const ks = kartyDoSprawdzenia_(salonN, data), kst = p.kartyStan || {};
      if (ks.some(k => !has(kst[k]))) throw new Error('Wpisz stan każdej karty promocyjnej z listy (' + ks.map(k => 'karta ' + k).join(', ') + ').');
      if (ks.length) { const list = wszystkieRuchy_().filter(r => r.salon === salonN);
        c.kartyOtwarcie = ks.map(k => { const sys = saldo_(list, k, data), f = num(kst[k]); return {karta: k, system: sys, faktycznie: f, roznica: r2(f - sys)}; }); }
      c.otwarcieGodzina = new Date().toISOString(); c.status = 'otwarta';
    } else {
      c.otwarcie = stara.otwarcie; c.sejfOtwarcie = stara.sejfOtwarcie; c.otwarcieGodzina = stara.otwarcieGodzina; c.status = stara.status; c.kartyOtwarcie = stara.kartyOtwarcie;
    }
    c.policzone = stara && stara.policzone ? stara.policzone : {};
    if (akcja === 'zamknij') {
      if (KASY.some(k => !p.policzone || !has(p.policzone[k]))) throw new Error('Policz i wpisz gotówkę w każdej kasie. Jeśli jest pusta, wpisz 0.');
      if (KASY.some(k => c.sejf[k] === null)) throw new Error('Wpisz, ile zostaje w każdym sejfie na następny dzień. Jeśli pusty, wpisz 0.');
      if (c.kasaFiskalna === null) throw new Error('Wpisz kwotę kasy fiskalnej z raportu dobowego.');
      if (c.terminal === null) throw new Error('Wpisz kwotę z terminala (raport dobowy terminala). Jeśli nie było płatności kartą, wpisz 0.');
      c.policzone = {}; KASY.forEach(k => c.policzone[k] = num(p.policzone[k])); c.status = 'zamknieta';
    }
    const prev = ostatniaZamknieta_(karty, salonN, data);
    przelicz_(c, prev); c.zapisano = new Date().toISOString();
    /* Filip 2026-12-08: gdy się nie zgadza, drugie liczenie (dalej bez kwot). Gdy znowu nie: przy zamknięciu przyczyna, potem wpis na liście różnic i powiadomienie biura. */
    let rozn = null;
    const kind = akcja === 'otworz' && !(stara && stara.status !== 'nowa') ? 'open' : akcja === 'zamknij' && !(stara && stara.status === 'zamknieta') ? 'close' : null;
    if (kind) {
      const zle = zleTol_(c, kind), cache = CacheService.getScriptCache(), key = 'licz_' + docId(salonN, data) + '_' + kind, byl = cache.get(key);
      const przy = PRZYCZYNY.indexOf(p.przyczyna) >= 0 ? p.przyczyna : '';
      if (zle.length && !s.szef && !byl && !przy) {
        cache.put(key, JSON.stringify({kiedy: teraz(), wartosci: kind === 'open' ? {kasy: c.otwarcie, sejfy: c.sejfOtwarcie, karty: p.kartyStan || {}} : {kasy: c.policzone}}), 7200);
        return {powtorz: true, kind: kind, zle: zle};
      }
      if (zle.length && !s.szef && kind === 'close' && !przy) return {przyczyna: true, kind: kind, zle: zle};
      let pierwsze = null; try { pierwsze = byl ? JSON.parse(byl) : null; } catch(e) {}
      if (zle.length) rozn = {kind: kind, przyczyna: przy, pierwsze: pierwsze};
      if (byl) cache.remove(key);
    }
    if (kind === 'open' && c.kartyOtwarcie) c.kartyOtwarcie.filter(x => Math.abs(x.roznica) >= .005).forEach(x => { const id = Utilities.getUuid().slice(0, 18);
      upsert_('ruchy', id, [id, salonN, x.karta, data, 'stan', x.faktycznie, '', '', '', 'Sprawdzenie na otwarciu', 'W systemie było ' + String(x.system).replace('.', ',') + ' zł', s.imie, Date.now(), teraz()]); });
    zapiszWierszKarty_(c);
    if (rozn) tekstRoz = wpiszRoznice_(c, prev, rozn.kind, s.imie, rozn.przyczyna, rozn.pierwsze);
    { const ix = karty.indexOf(stara); if (ix >= 0) karty[ix] = JSON.parse(JSON.stringify(c)); else karty.push(JSON.parse(JSON.stringify(c))); }
    if (akcja === 'zamknij' && !(stara && stara.status === 'zamknieta')) podsum = c;
    return null;
  };
  const out = akcja === 'zapisz' ? body() : withLock_(body);
  if (out) return out;
  if (tekstRoz) powiadomBiuro_(tekstRoz);
  if (podsum) wyslijPodsumowanie_(podsum);
  return dzien(token, salonN, data);
}
/* świeży odczyt jednej karty (w blokadzie), podmienia ją w tablicy kart przeczytanej wcześniej */
function kartaSwieza_(karty, salonN, data) {
  const sh = sheet_('karty', true), n = sh.getLastRow(); if (n < 2) return;
  const i = sh.getRange(2, 1, n - 1, 1).getDisplayValues().findIndex(r => r[0] === docId(salonN, data)), ix = karty.findIndex(c => c.salon === salonN && c.data === data);
  if (i < 0) { if (ix >= 0) karty.splice(ix, 1); return; }
  let c = null; try { c = JSON.parse(sh.getRange(i + 2, SH.karty.cols.length).getDisplayValue()); } catch(e) {}
  if (!c) return; if (ix >= 0) karty[ix] = c; else karty.push(c);
}
function zapiszWierszKarty_(c) {
  const kos = r2(c.sumy.kosmetykiGotowka), per = r2(c.sumy.perfumyGotowka), f = c.fiskalna || {}, serw = r2(-c.sumy.awarie);
  const razem = r2(num(f.bar) + kos + per + num(f.zakupKarty) + num(f.doladowania) - serw);
  const sejfy = c.sejf && KASY.some(k => c.sejf[k] !== null && c.sejf[k] !== undefined) ? r2(KASY.reduce((t, k) => t + num(c.sejf[k]), 0)) : null;
  upsert_('karty', docId(c.salon, c.data), [docId(c.salon, c.data), c.salon, c.data, c.status, c.pracownica, c.klienci, f.sterowniki, f.bar, kos, per, f.zakupKarty, f.doladowania, razem, serw, c.sumy.roznicaOtwarcie, c.sumy.roznicaKasowa, sejfy, c.uwagi, c.zapisano, JSON.stringify(c)]);
}
/* podsumowanie zmiany do szefowej po zamknięciu (treść wg Filipa 2026-12-08). Na razie e-mailem; SMS po wyborze bramki. */
function podsumowanieTekst_(c) {
  const sum = (l, pl) => r2((l || []).filter(r => (r.platnosc || 'Gotówka') === pl).reduce((t, r) => t + num(r.kwota), 0));
  const kK = r2(sum(c.kosmetyki, 'Karta') + sum(c.perfumy, 'Karta')), kG = r2(sum(c.kosmetyki, 'Gotówka') + sum(c.perfumy, 'Gotówka'));
  const zl = v => v === null || v === undefined ? '–' : String(r2(v).toFixed(2)).replace('.', ',') + ' zł';
  const prom = c.terminal === null || c.terminal === undefined ? null : r2(num(c.terminal) - kK);
  return [c.salon + ' ' + c.data.slice(8) + '.' + c.data.slice(5, 7),
    'Zmiana: ' + (c.pracownica || '–'),
    'Osoby: ' + (c.klienci || 0),
    'Kosmetyki i perfumy: ' + zl(kK + kG),
    '- karta: ' + zl(kK),
    '- gotówka: ' + zl(kG),
    'Kasa fiskalna: ' + zl(c.kasaFiskalna),
    'Terminal: ' + zl(c.terminal),
    'Karta promocyjna: ' + zl(prom)].join('\n');
}
function wyslijPodsumowanie_(c) {
  const t = podsumowanieTekst_(c);
  try {
    const to = biuroLista_().filter(r => rola(r[1]) === 'szef' && String(r[4] || '').indexOf('@') > 0).map(r => String(r[4]).trim());
    if (!to.length) { const me = Session.getEffectiveUser().getEmail(); if (me) to.push(me); }
    if (to.length) MailApp.sendEmail(to.join(','), 'Blue Solar: zamknięta zmiana ' + c.salon + ' ' + c.data, t + '\n\nWiadomość wysłana automatycznie po zamknięciu zmiany.');
  } catch(e) {}
}

/* ================= OGŁOSZENIA (szef/menager → pracownice) ================= */
const czytelnicy = v => String(v || '').split('; ').filter(Boolean).map(x => x.replace(/ \(.*$/, ''));
const oglDla_ = r => String(r[7] || '').split('; ').filter(Boolean);
function oglWiersz_(r, imie) { return {id: r[0], dodano: r[1], autor: r[2], salon: r[3], tresc: r[4], wazneDo: r[5], dla: oglDla_(r), przeczytaly: String(r[6] || '').split('; ').filter(Boolean), przeczytane: imie ? czytelnicy(r[6]).indexOf(imie) >= 0 : false}; }
/* Filip 2026-12-09: ogłoszenie może iść do wybranych osób – wtedy widzą je tylko one (w każdym salonie i w panelu). */
function ogloszenia(token, salonN) {
  const s = sesja_(token), t = today(), sal = salonN || s.salon || '';
  return rows_('ogl').filter(r => { if (!r[0] || (r[5] && r[5] < t)) return false; const dla = oglDla_(r);
    if (dla.length) return s.szef || dla.indexOf(s.imie) >= 0; return !r[3] || !sal || r[3] === sal; }).map(r => oglWiersz_(r, s.imie)).reverse();
}
function przeczytaj(token, id, salonN) {
  const s = sesja_(token); if (s.szef) return ogloszenia(token, salonN);
  withLock_(() => { const all = rows_('ogl'), i = all.findIndex(r => r[0] === id); if (i < 0) return;
    if (czytelnicy(all[i][6]).indexOf(s.imie) < 0) sheet_('ogl').getRange(i + 2, 7).setValue((all[i][6] ? all[i][6] + '; ' : '') + s.imie + ' (' + teraz().slice(0, 16) + ')'); });
  return ogloszenia(token, salonN);
}
function ogloszeniaBiuro(token) { wymagajSzefa_(sesja_(token)); return rows_('ogl').filter(r => r[0]).map(r => oglWiersz_(r)).reverse().slice(0, 50); }
function dodajOgloszenie(token, o) {
  const s = sesja_(token); wymagajSzefa_(s); const tresc = String(o.tresc || '').trim().slice(0, 2000); if (!tresc) throw new Error('Wpisz treść ogłoszenia.');
  const imiona = rows_('prac').map(r => r[0]), dla = [...new Set((o.dla || []).map(x => String(x).trim()).filter(Boolean))];
  if (dla.some(x => imiona.indexOf(x) < 0)) throw new Error('Nie ma takiej pracownicy: ' + dla.filter(x => imiona.indexOf(x) < 0).join(', '));
  if (o.doOsob && !dla.length) throw new Error('Zaznacz, do kogo wysłać ogłoszenie.');
  if (o.salon && !dla.length) salon(o.salon); const id = Utilities.getUuid().slice(0, 12);
  sheet_('ogl').appendRow([id, teraz().slice(0, 16), s.imie, dla.length ? '' : (o.salon || ''), tresc, /^\d{4}-\d{2}-\d{2}$/.test(o.wazneDo || '') ? o.wazneDo : '', '', dla.join('; ')]);
  return ogloszeniaBiuro(token);
}
function usunOgloszenie(token, id) {
  wymagajSzefa_(sesja_(token)); withLock_(() => { const i = rows_('ogl').findIndex(r => r[0] === id); if (i >= 0) sheet_('ogl').deleteRow(i + 2); });
  return ogloszeniaBiuro(token);
}

/* ================= OSTRZEŻENIA (Filip 2026-12-09) =================
   Biuro (szef i menager) dodaje ostrzeżenie dla pracownicy, może je poprawić i wybrać, po ilu dniach zniknie.
   Pracownica widzi swoje aktywne ostrzeżenia w panelu, bez możliwości edycji.
   Najwyżej 3 aktywne na osobę: po 2. pracownica widzi „ostatnia szansa”, 3. oznacza zwolnienie. */
const OSTRZ_MAX = 3;
const OSTRZ_DNI = [7, 14, 30, 90, 180, 365];
const ostrzAkt_ = r => r[0] && (!r[5] || r[5] >= today());
function ostrzWiersz_(r, all) { const akt = all.filter(x => ostrzAkt_(x) && x[3] === r[3]).sort((x, y) => x[1] < y[1] ? -1 : 1);
  return {id: r[0], dodano: r[1], autor: r[2], imie: r[3], tresc: r[4], wazneDo: r[5], zmieniono: r[6], aktywne: ostrzAkt_(r), nr: akt.indexOf(r) + 1, ile: akt.length}; }
function ostrzezeniaBiuro(token) { wymagajSzefa_(sesja_(token)); const all = rows_('ostrz'); return all.filter(r => r[0]).map(r => ostrzWiersz_(r, all)).reverse(); }
function mojeOstrzezenia_(imie) { return rows_('ostrz').filter(r => ostrzAkt_(r) && r[3] === imie).sort((x, y) => x[1] < y[1] ? -1 : 1).map((r, i) => ({nr: i + 1, dodano: r[1].slice(0, 10), tresc: r[4], wazneDo: r[5]})).reverse(); }
function zapiszOstrzezenie(token, o) {
  const s = sesja_(token); wymagajSzefa_(s); o = o || {};
  const imie = String(o.imie || '').trim(), tresc = String(o.tresc || '').trim().slice(0, 2000);
  if (!imie || !rows_('prac').some(r => r[0] === imie)) throw new Error('Wybierz pracownicę.');
  if (!tresc) throw new Error('Wpisz treść ostrzeżenia.');
  const dni = Math.round(num(o.dni));
  if (dni && OSTRZ_DNI.indexOf(dni) < 0) throw new Error('Wybierz, po jakim czasie ostrzeżenie zniknie.');
  return withLock_(() => {
    const all = rows_('ostrz'), i = o.id ? all.findIndex(r => r[0] === o.id) : -1;
    if (o.id && i < 0) throw new Error('Nie ma już tego ostrzeżenia.');
    if (i < 0 && all.filter(r => ostrzAkt_(r) && r[3] === imie).length >= OSTRZ_MAX) throw new Error(imie + ' ma już ' + OSTRZ_MAX + ' ostrzeżenia. Kolejnego nie da się dodać.');
    const dodano = i >= 0 ? all[i][1] : teraz().slice(0, 16), od = new Date(dodano.slice(0, 10) + 'T12:00:00');
    const wazneDo = dni ? ymd(new Date(od.getTime() + dni * 864e5)) : '';
    const row = [i >= 0 ? all[i][0] : Utilities.getUuid().slice(0, 12), dodano, i >= 0 ? all[i][2] : s.imie, imie, tresc, wazneDo, i >= 0 ? teraz().slice(0, 16) + ' (' + s.imie + ')' : ''];
    if (i >= 0) sheet_('ostrz').getRange(i + 2, 1, 1, row.length).setValues([row]); else sheet_('ostrz').appendRow(row);
    return ostrzezeniaBiuro(token);
  });
}
function usunOstrzezenie(token, id) {
  wymagajSzefa_(sesja_(token)); withLock_(() => { const i = rows_('ostrz').findIndex(r => r[0] === id); if (i >= 0) sheet_('ostrz').deleteRow(i + 2); });
  return ostrzezeniaBiuro(token);
}

/* ================= CO ZROBIŁAM DODATKOWO ================= */
function dodatkowe(token) { const s = sesja_(token); return rows_('dod').filter(r => r[0] && r[3] === s.imie).map(r => ({id: r[0], data: r[1], salon: r[2], opis: r[4], zdjecia: num(r[6]), filmiki: num(r[7])})).reverse().slice(0, 30); }
/* licznik social media (Filip 2026-12-08): ile zdjęć i filmików ktoś dodał; liczy się do rankingu */
function dodajDodatkowe(token, salonN, opis, zdjecia, filmiki) {
  const s = sesja_(token); if (s.szef) throw new Error('To wpisują pracownice.'); opis = String(opis || '').trim().slice(0, 1000);
  const z = Math.max(0, Math.round(num(zdjecia))), f = Math.max(0, Math.round(num(filmiki)));
  if (z > 200 || f > 200) throw new Error('Za duża liczba zdjęć lub filmików.');
  if (!opis && !z && !f) throw new Error('Napisz, co zrobiłaś, albo wpisz liczbę zdjęć lub filmików.');
  if (!opis) opis = 'Social media';
  salonN = salonN || s.salon; if (!salonN) throw new Error('Wybierz salon.'); salon(salonN); wolnoSalon_(s, salonN);
  const id = Utilities.getUuid().slice(0, 12); sheet_('dod').appendRow([id, today(), salonN, s.imie, opis, teraz(), z ? String(z) : '', f ? String(f) : '']);
  return dodatkowe(token);
}
function usunDodatkowe(token, id) {
  const s = sesja_(token);
  withLock_(() => { const all = rows_('dod'), i = all.findIndex(r => r[0] === id && r[3] === s.imie); if (i < 0) return;
    if (all[i][1] !== today()) throw new Error('Możesz usuwać tylko dzisiejsze wpisy.'); sheet_('dod').deleteRow(i + 2); });
  return dodatkowe(token);
}
function dodatkoweBiuro(token) { wymagajSzefa_(sesja_(token)); return rows_('dod').filter(r => r[0]).map(r => ({data: r[1], salon: r[2], imie: r[3], opis: r[4], kiedy: r[5], zdjecia: num(r[6]), filmiki: num(r[7])})).reverse().slice(0, 100); }

/* ================= SKARGI I PYTANIA (Filip 2026-12-10) =================
   Pracownica w panelu wysyła skargę albo pytanie do biura. Domyślnie anonimowo; może zaznaczyć „pokaż moje imię”.
   Przy anonimowej wiadomości w arkuszu NIE ma imienia – jest tylko szyfr (SHA-256 z tajną solą), po którym aplikacja
   pokazuje pracownicy jej własne wiadomości i odpowiedzi. Biuro odpowiada, nie wiedząc, kto napisał. */
const SKG_RODZ = ['Skarga', 'Pytanie'];
function skgSzyfr_(imie) { return 'k:' + hex(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, sol_() + '|skarga|' + imie, Utilities.Charset.UTF_8)); }
function mojeSkargi_(imie) { const k = skgSzyfr_(imie);
  return rows_('skg').filter(r => r[0] && r[2] === k).map(r => ({id: r[0], dodano: r[1], jawnie: !!r[3], rodzaj: r[4], tresc: r[5], odpowiedz: r[6], ktoOdp: r[7], kiedyOdp: r[8], przeczytana: !!r[9]})).reverse(); }
function mojeSkargi(token) { const s = sesja_(token); if (s.szef) throw new Error('To panel pracownicy.');
  const l = mojeSkargi_(s.imie), nowe = l.filter(x => x.odpowiedz && !x.przeczytana).map(x => x.id);
  if (nowe.length) withLock_(() => { const all = rows_('skg'); all.forEach((r, i) => { if (nowe.indexOf(r[0]) >= 0 && !r[9]) sheet_('skg').getRange(i + 2, 10).setValue(teraz().slice(0, 16)); }); });
  return l; }
function wyslijSkarge(token, o) {
  const s = sesja_(token); if (s.szef) throw new Error('To wysyłają pracownice.');
  const tresc = String(o && o.tresc || '').trim().slice(0, 3000); if (!tresc) throw new Error('Wpisz treść.');
  const rodz = SKG_RODZ.indexOf(o.rodzaj) >= 0 ? o.rodzaj : 'Pytanie', jawnie = !!o.jawnie;
  const id = Utilities.getUuid().slice(0, 12);
  sheet_('skg').appendRow([id, teraz().slice(0, 16), skgSzyfr_(s.imie), jawnie ? s.imie : '', rodz, tresc, '', '', '', '']);
  powiadom_((rodz === 'Skarga' ? 'Nowa skarga' : 'Nowe pytanie') + ' od ' + (jawnie ? s.imie : 'pracownicy (anonimowo)') + '. Odpowiedz w aplikacji: Biuro → Skargi i pytania.');
  return mojeSkargi_(s.imie);
}
function skargiBiuro(token) { wymagajSzefa_(sesja_(token));
  return rows_('skg').filter(r => r[0]).map(r => ({id: r[0], dodano: r[1], imie: r[3] || '', rodzaj: r[4], tresc: r[5], odpowiedz: r[6], ktoOdp: r[7], kiedyOdp: r[8], przeczytana: !!r[9]})).reverse().slice(0, 200); }
function odpowiedzSkarge(token, id, tekst) {
  const s = sesja_(token); wymagajSzefa_(s); tekst = String(tekst || '').trim().slice(0, 3000); if (!tekst) throw new Error('Wpisz odpowiedź.');
  withLock_(() => { const all = rows_('skg'), i = all.findIndex(r => r[0] === id); if (i < 0) throw new Error('Nie ma takiej wiadomości.');
    sheet_('skg').getRange(i + 2, 7, 1, 4).setValues([[tekst, s.imie, teraz().slice(0, 16), '']]); });
  return skargiBiuro(token);
}

/* ================= PANEL PRACOWNICY ================= */
function mojPanel(token) {
  const s = sesja_(token); if (s.szef) throw new Error('To panel pracownicy.');
  const karty = wszystkieKarty_(ostatnie_()).filter(c => c.pracownica === s.imie).sort((a, b) => a.data < b.data ? 1 : -1).slice(0, 20);
  const ok = w => !w || !w.porownanie ? null : !w.zle.length;
  return {imie: s.imie, salon: s.salon, ogloszenia: ogloszenia(token, ''), ostrzezenia: mojeOstrzezenia_(s.imie), dodatkowe: dodatkowe(token), dokumenty: mojeDok(token).filter(d => d.podpis && !d.podpisano).length, skargiNowe: mojeSkargi_(s.imie).filter(x => x.odpowiedz && !x.przeczytana).length,
    zmiany: karty.map(c => ({data: c.data, salon: c.salon, status: c.status, otwarcie: ok(werdykt_(c, 'open', false)), zamkniecie: c.status === 'zamknieta' ? ok(werdykt_(c, 'close', false)) : null}))};
}

/* ================= KARTY PROMOCYJNE ================= */
function wszystkieRuchy_() {
  return rows_('ruchy').map(r => ({id: r[0], salon: r[1], karta: num(r[2]), data: r[3], typ: r[4], kwota: num(r[5]), kabina: r[6] ? num(r[6]) : null, minuty: r[7] ? num(r[7]) : null, cena: r[8] ? num(r[8]) : null, przyczyna: r[9], komentarz: r[10], autor: r[11], ts: num(r[12]), kiedy: r[13] || (num(r[12]) ? Utilities.formatDate(new Date(num(r[12])), TZ, 'yyyy-MM-dd HH:mm:ss') : '')}))
    .sort((a, b) => a.data < b.data ? -1 : a.data > b.data ? 1 : a.ts - b.ts);
}
function saldo_(list, k, upto) { let s = null; list.forEach(r => { if (r.karta !== k || (upto && r.data > upto)) return; s = r.typ === 'stan' ? r.kwota : (s || 0) + r.kwota; }); return s === null ? null : r2(s); }
/* Liczenie na ślepo (przegląd 2026-12-08): pracownica nie widzi sald kart, dopóki nie otworzy zmiany (na otwarciu wpisuje stan kart bez podpowiedzi). */
function zmianaOtwarta_(salonN) { const c = wszystkieKarty_(today()).find(k => k.salon === salonN && k.data === today()); return !!c && c.status !== 'nowa'; }
function kp(token, salonN, data) {
  const s = sesja_(token); wolnoSalon_(s, salonN); salon(salonN);
  if (!s.szef) data = today();
  if (!s.szef && !zmianaOtwarta_(salonN)) return {data: data, ukryte: true, salda: Array(30).fill(null), dnia: [], awarie: []};
  const list = wszystkieRuchy_().filter(r => r.salon === salonN);
  return {data: data, salda: Array.from({length: 30}, (_, i) => saldo_(list, i + 1, data)),
    dnia: list.filter(r => r.data === data), awarie: list.filter(r => r.typ === 'awaria' && r.data.slice(0, 7) === data.slice(0, 7))};
}
function kpDodaj(token, salonN, m) {
  const s = sesja_(token); wolnoSalon_(s, salonN); const S0 = salon(salonN);
  const data = s.szef && m.data ? m.data : today(), k = num(m.karta), typ = m.typ;
  if (!(k >= 1 && k <= 30)) throw new Error('Wybierz kartę.');
  if (['opalanie', 'awaria', 'doladowanie', 'stan'].indexOf(typ) < 0) throw new Error('Zły typ.');
  if (!s.szef && (typ === 'stan' || typ === 'doladowanie')) throw new Error('Stan karty i doładowanie wpisuje biuro.');
  if (!s.szef && !zmianaOtwarta_(salonN)) throw new Error('Najpierw otwórz zmianę w karcie dziennej.');
  const cab = typ === 'opalanie' || (typ === 'awaria' && AW_CAB[m.przyczyna]);
  let kwota;
  if (cab) { const kab = num(m.kabina), min = num(m.minuty); if (!(kab >= 1 && kab <= S0.kab) || !(min > 0)) throw new Error('Wybierz kabinę i minuty.'); kwota = -r2(min * S0.cena); }
  else { kwota = num(m.kwota); /* awaria: znak taki, jak wpisała pracownica (1 = plus, -1 = minus) */
    if (typ === 'awaria') { if (!kwota) throw new Error('Wpisz kwotę.'); } else if (!(kwota > 0)) throw new Error('Wpisz kwotę.'); }
  return withLock_(() => {
    const list = wszystkieRuchy_().filter(r => r.salon === salonN), sal = saldo_(list, k, data);
    if (typ !== 'stan' && sal === null) throw new Error('Karta nie ma stanu. Najpierw użyj „Ustaw stan”.');
    if (typ !== 'stan' && sal + kwota < 0) throw new Error('Saldo spadłoby poniżej zera. Wybierz inną kartę.');
    const id = Utilities.getUuid().slice(0, 18);
    const przyczyna = typ === 'awaria' ? String(m.przyczyna || 'Inne') : typ === 'opalanie' ? 'PK' : typ === 'doladowanie' ? 'Doładowanie menadżer' : 'Stan karty';
    upsert_('ruchy', id, [id, salonN, k, data, typ, kwota, cab ? num(m.kabina) : '', cab ? num(m.minuty) : '', cab ? S0.cena : '', przyczyna, String(m.komentarz || '').slice(0, 500), s.imie, Date.now(), teraz()]);
    const out = kp(token, salonN, data); out.zapisano = {karta: k, kwota: kwota, saldo: r2((typ === 'stan' ? 0 : sal) + kwota)}; return out;
  });
}
function kpUsun(token, salonN, id) {
  const s = sesja_(token); wolnoSalon_(s, salonN);
  return withLock_(() => {
    const sh = sheet_('ruchy'), ids = sh.getRange(2, 1, Math.max(sh.getLastRow() - 1, 1), 5).getDisplayValues();
    const i = ids.findIndex(r => r[0] === id && r[1] === salonN);
    if (i < 0) throw new Error('Nie znaleziono wpisu.');
    if (!s.szef && ids[i][4] === 'stan') throw new Error('Wpis stanu karty może usunąć tylko biuro.');
    if (!s.szef && ids[i][3] !== today()) throw new Error('Możesz usuwać tylko dzisiejsze wpisy.');
    sh.deleteRow(i + 2); return kp(token, salonN, s.szef ? ids[i][3] : today());
  });
}
function kartyMies_(list, pre) {
  const out = [];
  for (let k = 1; k <= 30; k++) {
    let sal = null, a = null, z = 0, d = 0, w = 0, started = false, any = false;
    for (const r of list) {
      if (r.karta !== k) continue; const mm = r.data.slice(0, 7); if (mm > pre) break;
      if (mm < pre) { sal = r.typ === 'stan' ? r.kwota : (sal || 0) + r.kwota; continue; }
      if (!started) { started = true; a = sal; if (sal === null && r.typ === 'stan') { a = r.kwota; sal = r.kwota; any = true; continue; } }
      any = true;
      if (r.typ === 'opalanie') z += r.kwota; else if (r.typ === 'doladowanie') d += r.kwota; else if (r.typ === 'awaria') w += r.kwota; else w += r.kwota - (sal || 0);
      sal = r.typ === 'stan' ? r.kwota : (sal || 0) + r.kwota;
    }
    if (!started) a = sal; if (sal === null && !any) continue;
    out.push({k: k, a: r2(a || 0), z: r2(z), d: r2(d), w: r2(w), e: r2(sal || 0)});
  }
  return out;
}

/* ================= DOKUMENTY (szef) ================= */
const POLA = ["osoby","sterowniki","bar","kosmetyki","perfumy","zakupKarty","doladowania","serwisy"];
function poprawki_() { const o = {}; rows_('popr').forEach(r => { (o[r[0]] = o[r[0]] || {})[r[3]] = r[4] === '' ? null : num(r[4]); }); return o; }
function miesiac_(karty, popr, salonN, y, m) {
  const H = holidays_(y), dim = new Date(y, m + 1, 0).getDate(), out = [];
  for (let d = 1; d <= dim; d++) {
    const dt = new Date(y, m, d, 12), date = y + '-' + pad(m + 1) + '-' + pad(d), c = karty.find(x => x.salon === salonN && x.data === date), o = popr[docId(salonN, date)] || {};
    const f = c && c.fiskalna || {};
    const auto = {osoby: c ? num(c.klienci) : null, sterowniki: has(f.sterowniki) ? f.sterowniki : null, bar: has(f.bar) ? f.bar : null,
      kosmetyki: c ? r2(num(c.sumy.kosmetykiGotowka)) : null, perfumy: c ? r2(num(c.sumy.perfumyGotowka)) : null, zakupKarty: has(f.zakupKarty) ? f.zakupKarty : null,
      doladowania: has(f.doladowania) ? f.doladowania : null, serwisy: c ? r2(-num(c.sumy.awarie)) : null};
    const v = {}, man = {}; POLA.forEach(k => { if (has(o[k])) { v[k] = o[k]; man[k] = true; } else v[k] = auto[k]; });
    /* jak w rozpiskach Filipa (Bielsko 2026): KASA RAZEM = SUM(napoje..doładowania) − SERWISY/AWARIE; sterowniki osobno.
       Serwisy/awarie mają odwrócony znak względem karty: pracownica −2 (wydane z kasy) = +2 w rozpisce, odejmowane od kasy razem. */
    v.razem = r2(['bar','kosmetyki','perfumy','zakupKarty','doladowania'].reduce((t, k) => t + num(v[k]), 0) - num(v.serwisy));
    const any = !!c || Object.keys(o).length > 0, wd = dt.getDay();
    out.push({d: d, date: date, wd: wd, off: any ? '' : (H[date] || (wd === 0 ? 'NIECZYNNE' : '')), any: any, v: v, man: man, auto: auto,
      status: c ? c.status : 'brak', roznica: c ? roznicaZmiany_(karty, c) : null});
  }
  return out;
}
function rozpiska(token, salonN, y, m) {
  wymagajWlasciciela_(sesja_(token)); const karty = wszystkieKarty_(), popr = poprawki_();
  if (salonN === '*') return {wszystkie: SALONY.map(S0 => { const r = miesiac_(karty, popr, S0.n, y, m), T = {};
    POLA.concat(['razem']).forEach(k => T[k] = r2(r.reduce((t, x) => t + num(x.v[k]), 0)));
    const z = r.filter(x => x.roznica !== null && Math.abs(x.roznica) >= .005);
    return {n: S0.n, T: T, dniRoznic: z.length, sumaRoznic: r2(z.reduce((t, x) => t + x.roznica, 0))}; })};
  return {dni: miesiac_(karty, popr, salonN, y, m)};
}
function poprawka(token, salonN, data, pole, wartosc) {
  wymagajWlasciciela_(sesja_(token)); salon(salonN); if (POLA.indexOf(pole) < 0) throw new Error('Złe pole.');
  withLock_(() => {
    const id = docId(salonN, data), sh = sheet_('popr'), all = rows_('popr'), i = all.findIndex(r => r[0] === id && r[3] === pole);
    if (wartosc === '' || wartosc === null) { if (i >= 0) sh.deleteRow(i + 2); }
    else { const row = [id, salonN, data, pole, String(num(wartosc)).replace('.', ','), new Date().toISOString()];
      if (i >= 0) sh.getRange(i + 2, 1, 1, 6).setValues([row]); else sh.appendRow(row); }
  });
  const d = data.split('-'); return rozpiska(token, salonN, +d[0], +d[1] - 1);
}
function kartyDok(token, salonN, y, m) {
  wymagajWlasciciela_(sesja_(token)); const pre = y + '-' + pad(m + 1), all = wszystkieRuchy_();
  if (salonN === '*') return {wszystkie: SALONY.map(S0 => { const r = kartyMies_(all.filter(x => x.salon === S0.n), pre); return {n: S0.n, T: sumK(r)}; })};
  const r = kartyMies_(all.filter(x => x.salon === salonN), pre); return {wiersze: r, T: sumK(r)};
}
const sumK = rows => rows.reduce((t, r) => ({a: r2(t.a + r.a), z: r2(t.z + r.z), d: r2(t.d + r.d), w: r2(t.w + r.w), e: r2(t.e + r.e)}), {a: 0, z: 0, d: 0, w: 0, e: 0});

/* ---------- pracownice ---------- */
function pracownice(token) { const s = sesja_(token); wymagajSzefa_(s); const now = Date.now(), wl = (s.rola || 'szef') === 'szef';
  return rows_('prac').filter(r => r[0]).map(r => { const b = blkGet_('p_' + r[0] + '_' + r[2]); return {imie: r[0], pin: '', salon: r[2], tel: r[3], email: r[4], zastepstwa: r[5] || '', blokadaDo: b.until > now ? godz(b.until) : ''}; }); }
/* dodaj albo popraw pracownicę (o.stare = {imie, salon} przy edycji); pusty PIN przy edycji = bez zmiany */
function zapiszPracownice(token, o) {
  wymagajWlasciciela_(sesja_(token)); const imie = String(o.imie || '').trim(), pin = String(o.pin || '').trim(), salonN = String(o.salon || ''), st = o.stare;
  if (!imie) throw new Error('Wpisz imię.'); if (salonN) salon(salonN);
  if (!(st && !pin) && !/^\d{4,8}$/.test(pin)) throw new Error('PIN to 4 do 8 cyfr.'); if (pin && pinSlaby_(pin)) throw new Error('Ten PIN jest za prosty (np. 1234, 0000). Wybierz inny.');
  withLock_(() => { const all = rows_('prac'), i = st ? all.findIndex(r => r[0] === st.imie && r[2] === (st.salon || '')) : -1;
    if (all.some((r, j) => j !== i && r[0].toLowerCase() === imie.toLowerCase() && r[2] === salonN)) throw new Error('Ta osoba już jest na liście.');
    const row = [imie, pin ? pinHash_(pin) : (i >= 0 ? all[i][1] : ''), salonN, String(o.tel || '').trim(), String(o.email || '').trim()];
    if (i >= 0) sheet_('prac').getRange(i + 2, 1, 1, 5).setValues([row]); else sheet_('prac').appendRow(row); });
  return pracownice(token);
}
function usunPracownice(token, imie, salonN) {
  wymagajWlasciciela_(sesja_(token));
  withLock_(() => { const i = rows_('prac').findIndex(r => r[0] === imie && r[2] === (salonN || '')); if (i >= 0) sheet_('prac').deleteRow(i + 2); });
  return pracownice(token);
}

/* ================= ROZPISKI ROCZNE NA DYSKU ================= */
/* Tworzy / aktualizuje arkusz Google w układzie "…_2027_F.xls": 12 miesięcy obok siebie, RAZEM w w.38, podsumowanie roku w w.45–60. */
function folderRozpisek_() {
  const id = setting_('Folder rozpisek');
  if (id) { try { return DriveApp.getFolderById(id); } catch(e) {} }
  const f = DriveApp.createFolder('Blue Solar – rozpiski roczne'); setSetting_('Folder rozpisek', f.getId()); return f;
}
function plikRozpiski_(S0, y) {
  const key = 'plik_' + docId(S0.n, String(y)), props = PropertiesService.getScriptProperties(), id = props.getProperty(key);
  if (id) { try { return SpreadsheetApp.openById(id); } catch(e) {} }
  const ss = SpreadsheetApp.create(S0.plik + '_' + y + '_F');
  DriveApp.getFileById(ss.getId()).moveTo(folderRozpisek_());
  props.setProperty(key, ss.getId()); return ss;
}
function colL_(c) { let s = ''; while (c > 0) { const m = (c - 1) % 26; s = String.fromCharCode(65 + m) + s; c = Math.floor((c - 1) / 26); } return s; }
function zbudujRozpiske_(S0, y, karty, popr) {
  const ss = plikRozpiski_(S0, y);
  let ws = ss.getSheetByName(S0.ark);
  if (!ws) { ws = ss.getSheets()[0]; ws.setName(S0.ark); }
  ws.clear(); ws.getRange(1, 1, ws.getMaxRows(), ws.getMaxColumns()).breakApart();
  const need = 2 + 12 * 12; if (ws.getMaxColumns() < need) ws.insertColumnsAfter(ws.getMaxColumns(), need - ws.getMaxColumns());
  if (ws.getMaxRows() < 62) ws.insertRowsAfter(ws.getMaxRows(), 62 - ws.getMaxRows());
  const HEAD = '#dce6f5', OFF = '#efefef', MAN = '#fff2cc';
  const heads = ["Data","DZIEŃ TYG","OSOBY","KASA STEROWNIKI","NAPOJE","KOSMETYKI","PERFUMY","ZAKUP KARTY","doładowania KART","KASA RAZEM","SERWISY/ AWARIE"], W = heads.length, ST = W + 1;
  for (let m = 0; m < 12; m++) {
    const c0 = 2 + ST * m, L = c => colL_(c0 + c);
    [45,50,60,85,65,80,80,80,80,85,85].forEach((w, i) => ws.setColumnWidth(c0 + i, w)); ws.setColumnWidth(c0 + W, 14);
    ws.getRange(1, c0, 1, W).merge().setValue(S0.tyt).setFontWeight('bold').setFontSize(12);
    ws.getRange(2, c0, 1, W).merge().setValue('miesiąc ' + MIES[m] + ' ' + y).setFontWeight('bold');
    ws.getRange(4, c0 + 4, 1, 5).merge().setValue('DANE Z KASY FISKALNEJ').setFontWeight('bold').setFontSize(9).setHorizontalAlignment('center');
    heads.forEach((h, i) => ws.getRange(5, c0 + i, 2, 1).merge());
    ws.getRange(5, c0, 1, W).setValues([heads]);
    ws.getRange(5, c0, 2, W).setFontWeight('bold').setFontSize(9).setBackground(HEAD).setWrap(true).setHorizontalAlignment('center').setVerticalAlignment('middle').setBorder(true, true, true, true, true, true);
    const dni = miesiac_(karty, popr, S0.n, y, m), block = [], bg = [];
    for (let d = 1; d <= 31; d++) {
      const r = dni[d - 1], R = 6 + d;
      if (!r) { block.push(Array(W).fill('')); bg.push(Array(W).fill(null)); continue; }
      if (r.off) { block.push([r.off].concat(Array(W - 1).fill(''))); bg.push(Array(W).fill(OFF)); continue; }
      const val = k => r.v[k] === null || r.v[k] === undefined ? '' : r.v[k];
      block.push([d, DT[r.wd], val('osoby'), val('sterowniki'), val('bar'), val('kosmetyki'), val('perfumy'), val('zakupKarty'), val('doladowania'), '=SUM(' + L(4) + R + ':' + L(8) + R + ')-' + L(10) + R, val('serwisy')]);
      bg.push([null, null].concat(['osoby','sterowniki','bar','kosmetyki','perfumy','zakupKarty','doladowania'].map(k => r.man[k] ? MAN : null), [null, r.man.serwisy ? MAN : null]));
    }
    const rng = ws.getRange(7, c0, 31, W); rng.setValues(block); rng.setBackgrounds(bg);
    ws.getRange(7, c0 + 3, 32, W - 3).setNumberFormat('#,##0.00');
    dni.forEach(r => { if (r.off) ws.getRange(6 + r.d, c0, 1, W).merge().setHorizontalAlignment('center'); });
    ws.getRange(7, c0, dni.length, W).setBorder(true, true, true, true, true, true);
    ws.getRange(38, c0, 1, 2).merge().setValue('RAZEM');
    ws.getRange(38, c0 + 2, 1, W - 2).setFormulas([[2,3,4,5,6,7,8,9,10].map(i => '=SUM(' + L(i) + '7:' + L(i) + '37)')]);
    ws.getRange(38, c0, 1, W).setFontWeight('bold').setBackground(HEAD).setBorder(true, true, true, true, true, true);
  }
  // podsumowanie roku
  ws.getRange('F45:J45').merge().setValue('DANE Z KASY FISKALNEJ').setFontWeight('bold').setFontSize(9).setHorizontalAlignment('center');
  ws.getRange('B46:C47').merge().setValue('MIESIĄC');
  ['D','E','F','G','H','L'].forEach(c => ws.getRange(c + '46:' + c + '47').merge());
  ws.getRange('I46:J46').merge().setValue('KARTY STAŁEGO KLIENTA');
  [['D46','OSOBY'],['E46','OPALANIE'],['F46','NAPOJE'],['G46','KOSMETYKI'],['H46','PERFUMY'],['K46','KASA'],['L46','SERWISY/ AWARIE'],['I47','ZAKUP'],['J47','ŁADOWANIE'],['K47','RAZEM']].forEach(a => ws.getRange(a[0]).setValue(a[1]));
  ws.getRange('B46:L47').setFontWeight('bold').setFontSize(9).setBackground(HEAD).setWrap(true).setHorizontalAlignment('center').setVerticalAlignment('middle').setBorder(true, true, true, true, true, true);
  const sumy = [];
  for (let m = 0; m < 12; m++) { const c0 = 2 + ST * m; ws.getRange(48 + m, 2, 1, 2).merge();
    sumy.push([MIES[m].toUpperCase(), ''].concat([2,3,4,5,6,7,8,9,10].map(i => '=' + colL_(c0 + i) + '38'))); }
  ws.getRange(48, 2, 12, 11).setValues(sumy);
  ws.getRange(60, 4, 1, 9).setFormulas([['D','E','F','G','H','I','J','K','L'].map(c => '=SUM(' + c + '48:' + c + '59)')]);
  ws.getRange(48, 5, 13, 8).setNumberFormat('#,##0.00');
  ws.getRange('B48:L60').setBorder(true, true, true, true, true, true); ws.getRange('B60:L60').setFontWeight('bold');
  ws.setFrozenRows(6);
  return ss;
}
function eksport(token, salonN, y) {
  wymagajWlasciciela_(sesja_(token)); y = +y; const karty = wszystkieKarty_(), popr = poprawki_();
  const list = salonN === '*' ? SALONY : [salon(salonN)];
  return list.map(S0 => { const ss = zbudujRozpiske_(S0, y, karty, popr); return {n: S0.n, nazwa: ss.getName(), url: ss.getUrl(), xlsx: 'https://docs.google.com/spreadsheets/d/' + ss.getId() + '/export?format=xlsx'}; });
}
/* uruchamiane co noc (instaluj) i z menu Blue Solar */
function odswiezRozpiski() {
  const y = +today().slice(0, 4), karty = wszystkieKarty_(), popr = poprawki_();
  SALONY.forEach(S0 => zbudujRozpiske_(S0, y, karty, popr));
}


/* ================= DOKUMENTY PRACOWNIC =================
   Szef wgrywa plik (PDF/obraz), wybiera pracownice. Plik leży w folderze „Blue Solar – dokumenty pracownic” na Dysku szefa,
   pracownica go nie dostaje jako link, tylko przez aplikację (po zalogowaniu PIN-em). Podpis = podpis odręczny na ekranie
   + data i godzina + skrót SHA-256 pliku (dowód, którą wersję podpisała). To podpis elektroniczny zwykły, nie kwalifikowany. */
const DOK_MAX = 10 * 1024 * 1024;
function folderDok_() {
  const id = setting_('Folder dokumentów');
  if (id) { try { return DriveApp.getFolderById(id); } catch(e) {} }
  const f = DriveApp.createFolder('Blue Solar – dokumenty pracownic'); setSetting_('Folder dokumentów', f.getId()); return f;
}
const hex = bytes => bytes.map(b => ((b < 0 ? b + 256 : b).toString(16)).padStart(2, '0')).join('');
function dokWiersz_(r) { return {id: r[0], dodano: r[1], imie: r[2], tytul: r[3], opis: r[4], plik: r[6], podpis: r[7] === 'tak', otwarto: r[8], podpisano: r[9]}; }
function mojeDok(token) {
  const s = sesja_(token); if (s.szef) return [];
  return rows_('dok').filter(r => r[0] && r[2] === s.imie).map(dokWiersz_).reverse();
}
function dokSzef(token) { wymagajSzefa_(sesja_(token)); return rows_('dok').filter(r => r[0]).map(dokWiersz_).reverse(); }
function dokDodaj(token, o) {
  wymagajSzefa_(sesja_(token));
  const tytul = String(o && o.tytul || '').trim().slice(0, 200); if (!tytul) throw new Error('Wpisz tytuł dokumentu.');
  const dla = (o.dla || []).map(String).filter(Boolean); if (!dla.length) throw new Error('Wybierz przynajmniej jedną pracownicę.');
  if (!o.plik || !o.plik.b64) throw new Error('Wybierz plik.');
  const bytes = Utilities.base64Decode(o.plik.b64); if (bytes.length > DOK_MAX) throw new Error('Plik jest za duży (najwięcej 10 MB).');
  const nazwa = String(o.plik.name || 'dokument').slice(0, 150), mime = String(o.plik.mime || 'application/pdf');
  const f = folderDok_().createFile(Utilities.newBlob(bytes, mime, nazwa)), sha = hex(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, bytes));
  return withLock_(() => {
    dla.forEach(imie => { const id = Utilities.getUuid(); upsert_('dok', id, [id, teraz(), imie, tytul, String(o.opis || '').slice(0, 1000), f.getId(), nazwa, o.podpis === false ? 'nie' : 'tak', '', '', '', sha]); });
    return dokSzef(token);
  });
}
function dokUsun(token, id) {
  wymagajSzefa_(sesja_(token));
  return withLock_(() => { const s = sheet_('dok'), all = rows_('dok'), i = all.findIndex(r => r[0] === id); if (i >= 0) s.deleteRow(i + 2); return dokSzef(token); });
}
function dokZnajdz_(s, id) {
  const all = rows_('dok'), i = all.findIndex(r => r[0] === id); if (i < 0) throw new Error('Nie ma takiego dokumentu.');
  if (!s.szef && all[i][2] !== s.imie) throw new Error('To nie jest Twój dokument.');
  return {i: i, r: all[i]};
}
function dokPlik(token, id) {
  const s = sesja_(token), d = dokZnajdz_(s, id), f = DriveApp.getFileById(d.r[5]), blob = f.getBlob();
  if (!s.szef && !d.r[8]) sheet_('dok').getRange(d.i + 2, 9).setValue(teraz());
  return {name: d.r[6], mime: blob.getContentType(), b64: Utilities.base64Encode(blob.getBytes())};
}
function dokPodpisz(token, id, png) {
  const s = sesja_(token); if (s.szef) throw new Error('Podpisuje pracownica na swoim koncie.');
  return withLock_(() => {
    const d = dokZnajdz_(s, id); if (d.r[9]) throw new Error('Ten dokument jest już podpisany.');
    if (d.r[7] !== 'tak') throw new Error('Ten dokument nie wymaga podpisu.');
    const m = String(png || '').match(/^data:image\/png;base64,(.+)$/); if (!m) throw new Error('Złóż podpis w ramce.');
    const bytes = Utilities.base64Decode(m[1]); if (bytes.length < 300) throw new Error('Podpis jest pusty. Podpisz się palcem w ramce.');
    const plik = DriveApp.getFileById(d.r[5]).getBlob().getBytes(), sha = hex(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, plik));
    if (d.r[11] && sha !== d.r[11]) throw new Error('Plik zmienił się od wysłania. Poproś szefa o ponowne wysłanie.');
    const t = teraz(), pf = folderDok_().createFile(Utilities.newBlob(bytes, 'image/png', 'Podpis ' + s.imie + ' – ' + d.r[3] + ' – ' + t + '.png'));
    sheet_('dok').getRange(d.i + 2, 9, 1, 4).setValues([[d.r[8] || t, t, pf.getId(), sha]]);
    return mojeDok(token);
  });
}
function dokPodpis(token, id) {
  const s = sesja_(token); wymagajSzefa_(s); const d = dokZnajdz_(s, id); if (!d.r[10]) throw new Error('Brak podpisu.');
  return {png: 'data:image/png;base64,' + Utilities.base64Encode(DriveApp.getFileById(d.r[10]).getBlob().getBytes()), podpisano: d.r[9], imie: d.r[2], tytul: d.r[3], sha: d.r[11]};
}

/* ================= ETAP 2 (Filip 2026-12-08): usterki, grafiki, czystość, karta pracy ================= */
const AW_KAT = ['Elektryka', 'Lampy', 'Łóżko', 'Klimatyzacja', 'Kasa/Terminal', 'Budynek', 'Automat', 'Inne'];
const AW_PRIO = ['Niski', 'Średni', 'Wysoki', 'Krytyczny'];
const AW_STAT = ['Zgłoszony', 'W trakcie', 'Wstrzymany', 'Rozwiązany'];
const DYSP_ST = ['Dostępna', 'Niedostępna', 'Urlop'];
function mOk_(m) { m = String(m || '').slice(0, 7); if (!/^\d{4}-\d{2}$/.test(m)) m = today().slice(0, 7); return m; }
function dniMiesiaca_(m) { const y = +m.slice(0, 4), mo = +m.slice(5, 7), n = new Date(y, mo, 0).getDate(), out = []; for (let d = 1; d <= n; d++) out.push(m + '-' + pad(d)); return out; }
function godzinyMiedzy_(od, d) { const t = x => { const p = String(x || '').replace(',', '.').replace('.', ':').split(':'); return num(p[0]) + num(p[1] || 0) / 60; }; if (!has(od) || !has(d)) return 0; const h = t(d) - t(od); return h > 0 ? r2(h) : 0; }
function imiona_() { return Array.from(new Set(rows_('prac').filter(r => r[0]).map(r => r[0]))); }
/* studia, w których pracownica deklaruje zastępstwa (Filip 2026-12-08); zapis w kolumnie F arkusza Pracownice, rozdzielone „; ” */
function zastepstwa_(imie) { const r = rows_('prac').find(x => x[0] === imie && x[5]); return r ? String(r[5]).split(';').map(x => x.trim()).filter(x => SALONY.some(z => z.n === x)) : []; }
function zapiszZastepstwa_(imie, lista) {
  const ok = Array.from(new Set((lista || []).map(String).filter(x => SALONY.some(z => z.n === x)))).join('; ');
  withLock_(() => { const all = rows_('prac'), sh = sheet_('prac'); all.forEach((r, i) => { if (r[0] === imie) sh.getRange(i + 2, 6).setValue(ok); }); });
}
/* czy pracownica może stanąć w salonie: jej stały salon albo zadeklarowane studia na zastępstwa */
function mozeSalon_(imie, salonN) { return stalySalon_(imie) === salonN || zastepstwa_(imie).indexOf(salonN) >= 0; }
function stalySalon_(imie) { const r = rows_('prac').find(x => x[0] === imie && x[2]); return r ? r[2] : ''; }
function poniedzialek_(data) { const d = new Date(data + 'T12:00:00'), w = (d.getDay() + 6) % 7; d.setDate(d.getDate() - w); return ymd(d); }

/* ---------- usterki i awarie sprzętu (wzór: „Awarie solarium.xlsx”) ---------- */
function usterkaWiersz_(r) { return {id: r[0], salon: r[1], data: r[2], stanowisko: r[3], opis: r[4], kategoria: r[5], priorytet: r[6], status: r[7] || 'Zgłoszony', termin: r[8], rozwiazano: r[9], kto: r[10], uwagi: r[11], zglosila: r[12], zmieniono: r[13]}; }
function usterki(token, salonN) {
  const s = sesja_(token);
  if (!s.szef) { salonN = salonN || s.salon; wolnoSalon_(s, salonN); }
  const all = rows_('aw').filter(r => r[0]).map(usterkaWiersz_).filter(u => !salonN || u.salon === salonN);
  return all.sort((a, b) => (a.status === 'Rozwiązany') - (b.status === 'Rozwiązany') || (a.data < b.data ? 1 : -1));
}
function zglosUsterke(token, salonN, o) {
  const s = sesja_(token); wolnoSalon_(s, salonN); zglosUsterke_(s, salonN, o || {});
  return usterki(token, salonN);
}
function zmienUsterke(token, id, o) {
  const s = sesja_(token); wymagajSzefa_(s); zmienUsterke_(s, id, o);
  return usterki(token, '');
}
function zmienUsterke_(s, id, o) {
  withLock_(() => {
    const all = rows_('aw'), i = all.findIndex(r => r[0] === id); if (i < 0) throw new Error('Nie ma takiego zgłoszenia.');
    const r = all[i].slice(); while (r.length < SH.aw.cols.length) r.push('');
    if (o.status !== undefined) { if (AW_STAT.indexOf(o.status) < 0) throw new Error('Zły status.'); r[7] = o.status; if (o.status === 'Rozwiązany' && !r[9]) r[9] = today(); }
    if (o.priorytet !== undefined && AW_PRIO.indexOf(o.priorytet) >= 0) r[6] = o.priorytet;
    if (o.kategoria !== undefined && AW_KAT.indexOf(o.kategoria) >= 0) r[5] = o.kategoria;
    ['termin', 'rozwiazano', 'kto', 'uwagi', 'stanowisko'].forEach(k => { if (o[k] !== undefined) r[{termin: 8, rozwiazano: 9, kto: 10, uwagi: 11, stanowisko: 3}[k]] = String(o[k]).slice(0, 500); });
    if (s.serwis && r[7] === 'Rozwiązany' && !r[10]) r[10] = s.imie;
    r[13] = teraz() + ' (' + s.imie + (s.serwis ? ', serwis' : '') + ')';
    sheet_('aw').getRange(i + 2, 1, 1, r.length).setValues([r]);
  });
}
function zglosUsterke_(s, salonN, o) {
  salon(salonN);
  const opis = String(o && o.opis || '').trim().slice(0, 1000); if (!opis) throw new Error('Opisz, czego dotyczy problem.');
  const kat = AW_KAT.indexOf(o.kategoria) >= 0 ? o.kategoria : 'Inne', pr = AW_PRIO.indexOf(o.priorytet) >= 0 ? o.priorytet : 'Średni';
  const id = Utilities.getUuid().slice(0, 12);
  withLock_(() => upsert_('aw', id, [id, salonN, today(), String(o.stanowisko || '').slice(0, 40), opis, kat, pr, 'Zgłoszony', '', '', '', '', s.imie + (s.serwis ? ' (serwis)' : ''), teraz()]));
  if (pr === 'Krytyczny') powiadom_('Krytyczna awaria w ' + salonN + ': ' + opis.slice(0, 120) + ' (zgłosił(a) ' + s.imie + ')');
}

/* ================= PANEL SERWISANTA (Filip 2026-12-10) =================
   Serwisant loguje się imieniem i PIN-em (osobne wejście na stronie głównej). Zakładki: Awarie, Pomiary lamp, Salony – łóżka.
   Profile serwisantów dodaje szef w Biurze. Biuro widzi wszystkie wpisy serwisu. */
const serwLista_ = () => rows_('serw').filter(r => r[0]);
function zalogujSerwis(imie, pin) {
  imie = String(imie || ''); const p = serwLista_().find(r => r[0] === imie);
  sprawdzPin_('s_' + imie, '', imie + ' (serwis)', !!p && pinOk_(p[1], pin));
  return nowaSesja_({imie: imie, salon: '', szef: false, serwis: true});
}
function serwisanci(token) { wymagajWlasciciela_(sesja_(token)); const now = Date.now();
  return serwLista_().map(r => { const b = blkGet_('s_' + r[0]); return {imie: r[0], tel: r[2], email: r[3], blokadaDo: b.until > now ? godz(b.until) : ''}; }); }
function zapiszSerwisanta(token, o) {
  wymagajWlasciciela_(sesja_(token)); const imie = String(o.imie || '').trim(), pin = String(o.pin || '').trim(), stare = String(o.stare || '');
  if (!imie) throw new Error('Wpisz imię.');
  if (!(stare && !pin)) { if (!/^\d{4,8}$/.test(pin)) throw new Error('PIN to 4 do 8 cyfr.'); if (pinSlaby_(pin)) throw new Error('Ten PIN jest za prosty (np. 1234, 0000). Wybierz inny.'); }
  withLock_(() => { const all = serwLista_(), i = all.findIndex(r => r[0] === (stare || imie));
    if (!stare && i >= 0) throw new Error('Taki serwisant już jest.');
    if (stare && stare !== imie && all.some(r => r[0] === imie)) throw new Error('Taki serwisant już jest.');
    const row = [imie, pin ? pinHash_(pin) : (i >= 0 ? all[i][1] : ''), String(o.tel || '').trim(), String(o.email || '').trim()];
    if (i >= 0) sheet_('serw').getRange(i + 2, 1, 1, 4).setValues([row]); else sheet_('serw').appendRow(row); });
  blkSet_('s_' + imie, null);
  return serwisanci(token);
}
function usunSerwisanta(token, imie) {
  wymagajWlasciciela_(sesja_(token));
  withLock_(() => { const i = serwLista_().findIndex(r => r[0] === imie); if (i >= 0) sheet_('serw').deleteRow(i + 2); });
  return serwisanci(token);
}
/* awarie: serwisant widzi wszystkie salony, zmienia status, zgłasza nowe */
function serwisAwarie(token) { sesjaSerwis_(token);
  return rows_('aw').filter(r => r[0]).map(usterkaWiersz_).sort((a, b) => (a.status === 'Rozwiązany') - (b.status === 'Rozwiązany') || (a.data < b.data ? 1 : -1)); }
function serwisZmienAwarie(token, id, o) { const s = sesjaSerwis_(token); zmienUsterke_(s, id, o || {}); return serwisAwarie(token); }
function serwisZglos(token, salonN, o) { const s = sesjaSerwis_(token); zglosUsterke_(s, salonN, o || {}); return serwisAwarie(token); }
/* pomiary lamp (Filip 2026-12-10): data, godziny łóżka, UVA i UVB dla długich lamp, halogenów i opalaczy na ramiona */
const POM_POLA = ['dlUVA', 'dlUVB', 'haUVA', 'haUVB', 'raUVA', 'raUVB'];
function kabOk_(salonN, k) { const S = salon(salonN), n = parseInt(k, 10); if (!(n >= 1 && n <= S.kab)) throw new Error('W ' + salonN + ' są kabiny 1–' + S.kab + '.'); return n; }
function pomiarWiersz_(r) { const o = {id: r[0], salon: r[1], kabina: +r[2] || r[2], data: r[3], godziny: r[4], uwagi: r[11], kto: r[12], zapisano: r[13]}; POM_POLA.forEach((k, i) => o[k] = r[5 + i]); return o; }
const pomSort_ = (a, b) => a.data < b.data ? 1 : a.data > b.data ? -1 : (a.zapisano < b.zapisano ? 1 : -1);
function pomiary(token, salonN) { sesjaSerwis_(token);
  return rows_('pom').filter(r => r[0] && (!salonN || r[1] === salonN)).map(pomiarWiersz_).sort(pomSort_).slice(0, 300); }
function dodajPomiar(token, o) {
  const s = sesjaSerwis_(token); o = o || {}; const salonN = String(o.salon || ''), kab = kabOk_(salonN, o.kabina);
  const data = /^\d{4}-\d{2}-\d{2}$/.test(String(o.data || '')) ? o.data : today(); if (data > today()) throw new Error('Data pomiaru nie może być z przyszłości.');
  const w = ['godziny'].concat(POM_POLA).map(k => has(o[k]) && String(o[k]).trim() !== '' ? num(o[k]) : '');
  if (w.every(x => x === '')) throw new Error('Wpisz godziny łóżka albo choć jeden pomiar.');
  if (w.some(x => x !== '' && x < 0)) throw new Error('Wartości nie mogą być ujemne.');
  const id = Utilities.getUuid().slice(0, 12);
  withLock_(() => upsert_('pom', id, [id, salonN, kab, data].concat(w, [String(o.uwagi || '').trim().slice(0, 500), s.imie, teraz()])));
  return pomiary(token, salonN);
}
function usunPomiar(token, id) {
  const s = sesjaSerwis_(token); let sal = '';
  withLock_(() => { const all = rows_('pom'), i = all.findIndex(r => r[0] === id); if (i < 0) return; sal = all[i][1];
    if (!s.szef && (all[i][12] !== s.imie || all[i][3] < ymd(new Date(Date.now() - 7 * 864e5)))) throw new Error('Możesz usunąć tylko swój pomiar z ostatnich 7 dni.');
    sheet_('pom').deleteRow(i + 2); });
  return pomiary(token, s.szef ? '' : sal);
}
/* salony – łóżka: dla każdej kabiny model łóżka, ostatni pomiar i ostatni licznik godzin */
function lozka(token, salonN) {
  sesjaSerwis_(token); const S = salon(salonN), lz = rows_('loz').filter(r => r[0] && r[1] === salonN), pm = rows_('pom').filter(r => r[0] && r[1] === salonN).map(pomiarWiersz_);
  const out = [];
  for (let k = 1; k <= S.kab; k++) {
    const r = lz.find(x => +x[2] === k), p = pm.filter(x => +x.kabina === k).sort(pomSort_);
    const ost = p.find(x => POM_POLA.some(f => has(x[f]))), h = p.find(x => has(x.godziny));
    /* poziom lamp (Filip 2026-12-10): ostatnia zmierzona wartość każdej grupy lamp, z datą */
    const poziom = {}; POM_POLA.forEach(f => { const x = p.find(y => has(y[f])); poziom[f] = x ? {v: x[f], data: x.data} : null; });
    out.push({kabina: k, lozko: r ? r[3] : '', uwagi: r ? r[4] : '', zmieniono: r ? r[5] : '', pomiar: ost || null, poziom: poziom, godziny: h ? h.godziny : '', godzinyData: h ? h.data : ''});
  }
  return out;
}
function zapiszLozko(token, salonN, o) {
  const s = sesjaSerwis_(token); o = o || {}; const kab = kabOk_(salonN, o.kabina);
  withLock_(() => { const all = rows_('loz'), i = all.findIndex(r => r[0] && r[1] === salonN && +r[2] === kab), id = i >= 0 ? all[i][0] : Utilities.getUuid().slice(0, 12);
    upsert_('loz', id, [id, salonN, kab, String(o.lozko || '').trim().slice(0, 120), String(o.uwagi || '').trim().slice(0, 300), teraz() + ' (' + s.imie + ')']); });
  return lozka(token, salonN);
}

/* ---------- dyspozycyjność pracownic (wzór: „Grafik dyspozycyjności”) ---------- */
function dyspWiersz_(imie, m) {
  const r = rows_('dysp').find(x => x[1] === imie && x[2] === m);
  let dni = {}; try { dni = JSON.parse(r ? r[5] : '{}') || {}; } catch(e) {}
  return {imie: imie, miesiac: m, min: r ? r[3] : '', max: r ? r[4] : '', dni: dni, zapisano: r ? r[6] : ''};
}
/* rok pracownicy (Filip 2026-12-09: grudzień 2026 + cały 2027): 13 miesięcy od "od" – zmiany i godziny z grafiku + czy dyspozycyjność wpisana */
function rokPracy(token, od) {
  const s = sesja_(token); od = mOk_(od); let y = +od.slice(0, 4), mo = +od.slice(5, 7);
  const g = rows_('graf'), d = rows_('dysp'), out = {};
  for (let i = 0; i < 13; i++) {
    const m = y + '-' + pad(mo), z = g.filter(r => r[0] && r[3] === s.imie && String(r[2]).slice(0, 7) === m);
    const dr = d.find(x => x[1] === s.imie && x[2] === m); let dn = 0; try { dn = Object.keys(JSON.parse(dr ? dr[5] : '{}') || {}).length; } catch(e) {}
    out[m] = {zmiany: z.length, godziny: r2(z.reduce((a, r) => a + num(r[6]), 0)), dysp: dn};
    if (++mo > 12) { mo = 1; y++; }
  }
  return {od: od, mies: out};
}
function dyspozycyjnosc(token, m, imie) {
  const s = sesja_(token); m = mOk_(m);
  if (!s.szef) imie = s.imie; else if (!imie) return imiona_().map(n => dyspWiersz_(n, m));
  return Object.assign(dyspWiersz_(imie, m), {staly: stalySalon_(imie), zastepstwa: zastepstwa_(imie)});
}
function zapiszDyspozycyjnosc(token, m, o, imie) {
  const s = sesja_(token); m = mOk_(m); if (!s.szef) imie = s.imie; if (imiona_().indexOf(imie) < 0) throw new Error('Nie ma takiej pracownicy.');
  const dni = {}, ok = dniMiesiaca_(m);
  Object.keys(o && o.dni || {}).forEach(d => { if (ok.indexOf(d) < 0) return; const x = o.dni[d] || {}; if (DYSP_ST.indexOf(x.st) < 0) return;
    dni[d] = {st: x.st, od: String(x.od || '').slice(0, 5), do: String(x.do || '').slice(0, 5), salon: SALONY.some(z => z.n === x.salon) ? x.salon : ''}; });
  const min = has(o.min) ? String(num(o.min)) : '', max = has(o.max) ? String(num(o.max)) : '';
  withLock_(() => upsert_('dysp', docId(imie, m), [docId(imie, m), imie, m, min, max, JSON.stringify(dni), teraz()]));
  if (Array.isArray(o.zastepstwa)) zapiszZastepstwa_(imie, o.zastepstwa);
  return Object.assign(dyspWiersz_(imie, m), {staly: stalySalon_(imie), zastepstwa: zastepstwa_(imie)});
}

/* ---------- grafik pracy salonu (wzór: „Grafik Pracy – salon – miesiąc”) ---------- */
function zmianyGrafiku_(m) { return rows_('graf').filter(r => r[0] && r[2].slice(0, 7) === m).map(r => ({id: r[0], salon: r[1], data: r[2], imie: r[3], od: r[4], do: r[5], godziny: num(r[6])})); }
function grafikDzis_(salonN) { const t = today(); return rows_('graf').filter(r => r[1] === salonN && r[2] === t).map(r => ({imie: r[3], od: r[4], do: r[5]})); }
function dzienOtwarty_(d) { return new Date(d + 'T12:00:00').getDay() !== 0 && !holidays_(+d.slice(0, 4))[d]; }
/* luki: dni otwarte bez nikogo w grafiku + podpowiedź, kto może przyjść.
   Filip 2026-12-10: tylko osoby, które zaznaczyły „Dostępna” na ten dzień i tego dnia nigdzie nie stoją (i nie przekroczyły max godzin).
   Kolejność: najpierw dostępność wskazana w TYM studiu, potem dostępne ogólnie (bez studia), na końcu dostępne wskazane w innym studiu. */
function luki_(salonN, m, zm, od, doD) {
  const dysp = imiona_().map(n => dyspWiersz_(n, m)), godz = {};
  zm.forEach(z => { godz[z.imie] = (godz[z.imie] || 0) + z.godziny; });
  const ranga = k => k.salon === salonN ? 0 : !k.salon ? 1 : 2;
  return dniMiesiaca_(m).filter(d => (!od || d >= od) && (!doD || d <= doD) && dzienOtwarty_(d) && !zm.some(z => z.salon === salonN && z.data === d)).map(d => ({
    data: d,
    kto: dysp.filter(x => { const v = x.dni[d]; return v && v.st === 'Dostępna' && !zm.some(z => z.data === d && z.imie === x.imie) && (!has(x.max) || (godz[x.imie] || 0) < num(x.max)); })
      .map(x => ({imie: x.imie, od: x.dni[d].od, do: x.dni[d].do, salon: x.dni[d].salon, tuDostepna: x.dni[d].salon === salonN, staly: stalySalon_(x.imie) === salonN, zast: stalySalon_(x.imie) !== salonN, godziny: r2(godz[x.imie] || 0)}))
      .sort((a, b) => ranga(a) - ranga(b) || b.staly - a.staly || a.godziny - b.godziny)
  }));
}
function grafik(token, salonN, m) {
  const s = sesja_(token); m = mOk_(m);
  if (!s.szef) { if (!s.panel) salonN = salonN || s.salon; if (salonN) wolnoSalon_(s, salonN); }
  /* panel pracownicy (Filip 2026-12-08): pełne grafiki wszystkich salonów, w których pracownica ma choć jedną zmianę w tym miesiącu */
  const all = zmianyGrafiku_(m), mojeS = all.filter(z => z.imie === s.imie).map(z => z.salon);
  const zm = salonN ? all.filter(z => z.salon === salonN) : s.panel ? all.filter(z => mojeS.indexOf(z.salon) >= 0) : all.filter(z => z.imie === s.imie);
  const suma = {}; zm.forEach(z => { suma[z.imie] = r2((suma[z.imie] || 0) + z.godziny); });
  const out = {salon: salonN || '', miesiac: m, zmiany: zm, suma: suma, swieta: holidays_(+m.slice(0, 4))};
  out.edycja = !!salonN && (s.szef || (!s.panel && s.salon === salonN));
  if (out.edycja) { out.luki = luki_(salonN, m, all, '', ''); out.pracownice = imiona_(); out.dysp = imiona_().map(n => dyspWiersz_(n, m)); out.godzinyWszedzie = {}; all.forEach(z => { out.godzinyWszedzie[z.imie] = r2((out.godzinyWszedzie[z.imie] || 0) + z.godziny); }); }
  return out;
}
function zapiszZmiane(token, salonN, o) {
  const s = sesja_(token); salon(salonN); grafikEdycja_(s, salonN);
  const d = String(o.data || ''); if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) throw new Error('Zła data.');
  if (imiona_().indexOf(o.imie) < 0) throw new Error('Wybierz pracownicę.');
  const h = godzinyMiedzy_(o.od, o.do); if (!h) throw new Error('Wpisz godziny od i do, np. 10 i 20.');
  const id = o.id || Utilities.getUuid().slice(0, 12);
  if (o.id && !rows_('graf').some(r => r[0] === o.id && r[1] === salonN)) throw new Error('Nie ma takiej zmiany w tym salonie.');
  withLock_(() => upsert_('graf', id, [id, salonN, d, o.imie, String(o.od), String(o.do), h, teraz() + ' · ' + (s.imie || 'biuro')]));
  return grafik(token, salonN, d.slice(0, 7));
}
function usunZmiane(token, salonN, id) {
  const s = sesja_(token); grafikEdycja_(s, salonN); let m = '';
  withLock_(() => { const all = rows_('graf'), i = all.findIndex(r => r[0] === id && r[1] === salonN); if (i >= 0) { m = all[i][2].slice(0, 7); sheet_('graf').deleteRow(i + 2); } });
  return grafik(token, salonN, m);
}
/* grafik układają pracownice zalogowane w danym salonie (decyzja Filipa 2026-12-08) albo biuro */
function grafikEdycja_(s, n) { if (s.szef) return; if (s.panel || !n || s.salon !== n) throw new Error('Grafik układa się po zalogowaniu w tym salonie.'); }
/* kopiuje zmiany z poprzedniego miesiąca na ten sam dzień tygodnia (4 albo 5 tygodni wcześniej); tylko w dni otwarte, w których salon nie ma jeszcze nikogo */
function kopiujGrafik(token, salonN, m) {
  const s = sesja_(token); salon(salonN); grafikEdycja_(s, salonN); m = mOk_(m);
  let n = 0;
  withLock_(() => {
    const all = rows_('graf').filter(r => r[0] && r[1] === salonN), zajete = {}, zr = {};
    all.forEach(r => { if (r[2].slice(0, 7) === m) zajete[r[2]] = 1; (zr[r[2]] = zr[r[2]] || []).push(r); });
    const nowe = [];
    dniMiesiaca_(m).forEach(d => {
      if (zajete[d] || !dzienOtwarty_(d)) return;
      const t = new Date(d + 'T12:00:00'); let src = ymd(new Date(t.getTime() - 28 * 864e5)); if (src.slice(0, 7) >= m) src = ymd(new Date(t.getTime() - 35 * 864e5));
      (zr[src] || []).forEach(r => { const id = Utilities.getUuid().slice(0, 12); nowe.push([id, salonN, d, r[3], r[4], r[5], r[6], teraz() + ' · kopia (' + (s.imie || 'biuro') + ')']); });
    });
    if (nowe.length) { const sh = sheet_('graf'); sh.getRange(sh.getLastRow() + 1, 1, nowe.length, 8).setValues(nowe); }
    n = nowe.length;
  });
  const out = grafik(token, salonN, m); out.skopiowano = n; return out;
}
/* luki w najbliższych 7 dniach we wszystkich salonach (panel Biuro; Filip: „powiadomienie szefa tydzień wcześniej”) */
function lukiTydzien(token) {
  wymagajSzefa_(sesja_(token)); const t = today(), k = ymd(new Date(Date.now() + 7 * 864e5)), ms = Array.from(new Set([t.slice(0, 7), k.slice(0, 7)]));
  const out = []; ms.forEach(m => { const all = zmianyGrafiku_(m); if (!all.length) return; SALONY.forEach(s => { if (!all.some(z => z.salon === s.n)) return; luki_(s.n, m, all, t, k).forEach(l => out.push(Object.assign({salon: s.n}, l))); }); });
  return out.sort((a, b) => a.data < b.data ? -1 : 1);
}

/* ---------- grafik czystości i zadania na dziś (wzór: „Grafik czystości”) ---------- */
const CZ_DOM = [
  [1, 'dzień', 'Umycie koszy na śmieci, krzeseł w kabinach\nUmycie podajników na papier, wieszaka na folię, automatów\nUmycie luster\nUmycie CAŁEGO łóżka i wszystkich elementów, np. wiatrak, podest\nUmycie drzwi i ścianek kabinowych (przetarcie nagłych zabrudzeń)'],
  [2, 'dzień', 'Umycie lady i całego biurka\nUmycie CAŁEJ wystawy z kosmetykami i witryn\nUmycie akcesoriów w solarium, antyram (wszystkich elementów dodatkowych)'],
  [3, 'dzień', 'Umycie foteli, sofy i stolika w poczekalni (+ kącik dla dzieci)'],
  [4, 'dzień', 'Umycie umywalek, kafelek i całej toalety + dezynfekcja miski WC'],
  [5, 'dzień', 'Odkurzenie i umycie trudniej dostępnych miejsc\nOdkurzenie podłóg\nUmycie podłóg + umycie mat podłogowych i podestów mopem\nPosprzątanie, umycie, odświeżenie przed lokalem'],
  [6, 'tydzień – wybierz jedno', 'Odkurzenie filtrów w urządzeniach'],
  [7, 'tydzień – wybierz jedno', 'Posprzątanie pomieszczenia gospodarczego / kuchni'],
  [8, 'tydzień – wybierz jedno', 'Uporządkowanie i umycie szafek w lokalu (frontów też)'],
  [9, 'tydzień', 'Umycie lodówek wewnątrz i z zewnątrz oraz dystrybutora na wodę\nUmycie dokładne mleczkiem drzwi i ścianek kabinowych'],
  [10, 'tydzień', 'Umycie okien oraz parapetów wewnątrz i na zewnątrz lokalu\nZadbanie o roślinność przed lokalem i w lokalu (sztuczną też)'],
  [11, 'tydzień', 'Umycie mat podłogowych dokładnie mleczkiem\nUmycie mleczkiem podestów, na których stoją urządzenia opalające'],
  [12, 'po kliencie', 'Dezynfekcja okularków i pudełek\nDezynfekcja górnej, dolnej oraz bocznej wewnętrznej pleksy\nDezynfekcja uchwytów metalowych i paneli dotykowych, tabliczki\nUmycie krzeseł w kabinach, jeżeli powstanie nagłe zabrudzenie\nUmycie miejscowe nagłych, widocznych zabrudzeń\nPrzetarcie podłogi w sytuacji zabrudzenia (zwłaszcza zimą)']];
function zadaniaCzystosci_(salonN) {
  let all = rows_('czz').filter(r => r[0]);
  if (!all.length) { withLock_(() => { if (rows_('czz').some(r => r[0])) return; const sh = sheet_('czz'); sh.getRange(2, 1, CZ_DOM.length, 5).setValues(CZ_DOM.map(x => ['d' + x[0], '', String(x[0]), x[1], x[2]])); }); all = rows_('czz').filter(r => r[0]); }
  const wl = all.filter(r => r[1] === salonN), uz = wl.length ? wl : all.filter(r => !r[1]);
  return uz.map(r => ({nr: num(r[2]), grupa: r[3], tresc: r[4]})).sort((a, b) => a.nr - b.nr);
}
function zadaniaDzis(token, salonN, data) {
  const s = sesja_(token); wolnoSalon_(s, salonN); salon(salonN); if (!s.szef || !data) data = today();
  const zad = zadaniaCzystosci_(salonN), pn = poniedzialek_(data), nd = ymd(new Date(new Date(pn + 'T12:00:00').getTime() + 6 * 864e5));
  const wyk = rows_('czw').filter(r => r[1] === salonN && r[2] >= pn && r[2] <= nd).map(r => ({data: r[2], nr: num(r[3]), imie: r[4], kiedy: r[5]}));
  const karta = wszystkieKarty_(data).find(k => k.salon === salonN && k.data === data);
  const out = {data: data, zadania: zad.map(z => {
      const dzis = wyk.find(w => w.nr === z.nr && w.data === data), tyg = wyk.find(w => w.nr === z.nr);
      return Object.assign(z, {zrobione: z.grupa === 'dzień' ? dzis || null : z.grupa.indexOf('tydzień') === 0 ? tyg || null : null}); }),
    grafik: rows_('graf').filter(r => r[1] === salonN && r[2] === data).map(r => ({imie: r[3], od: r[4], do: r[5]})),
    karta: karta ? karta.status : 'nowa'};
  out.wybraneTyg = out.zadania.some(z => z.grupa === 'tydzień – wybierz jedno' && z.zrobione);
  if (!s.szef) { const p = procentSprzedazy_(s.imie, data.slice(0, 7)); if (p.komunikat) out.sprzedaz = p; }
  return out;
}
function odhaczZadanie(token, salonN, nr, cofnij) {
  const s = sesja_(token); wolnoSalon_(s, salonN); salon(salonN); const t = today(), id = docId(salonN, t + '_' + nr);
  withLock_(() => { const all = rows_('czw'), i = all.findIndex(r => r[0] === id);
    if (cofnij) { if (i >= 0 && (s.szef || all[i][4] === s.imie)) sheet_('czw').deleteRow(i + 2); }
    else if (i < 0) upsert_('czw', id, [id, salonN, t, String(nr), s.imie, Utilities.formatDate(new Date(), TZ, 'HH:mm')]); });
  return zadaniaDzis(token, salonN, t);
}
/* podgląd miesiąca dla biura: kto podpisał które zadanie którego dnia */
function czystoscMiesiac(token, salonN, m) {
  wymagajSzefa_(sesja_(token)); salon(salonN); m = mOk_(m);
  return {zadania: zadaniaCzystosci_(salonN), wykonane: rows_('czw').filter(r => r[1] === salonN && r[2].slice(0, 7) === m).map(r => ({data: r[2], nr: num(r[3]), imie: r[4], kiedy: r[5]})), wlasne: rows_('czz').some(r => r[1] === salonN)};
}
/* szef dopasowuje listę do studia; pusta lista = wróć do wspólnej */
function zapiszZadaniaCzystosci(token, salonN, lista) {
  wymagajSzefa_(sesja_(token)); if (salonN) salon(salonN);
  const rowsNew = (lista || []).filter(z => String(z.tresc || '').trim()).map((z, i) => ['c' + Utilities.getUuid().slice(0, 8), salonN || '', String(num(z.nr) || i + 1), ['dzień', 'tydzień – wybierz jedno', 'tydzień', 'po kliencie'].indexOf(z.grupa) >= 0 ? z.grupa : 'dzień', String(z.tresc).trim().slice(0, 1000)]);
  if (!salonN && !rowsNew.length) throw new Error('Wspólna lista nie może być pusta.');
  withLock_(() => { zadaniaCzystosci_(''); const sh = sheet_('czz'), all = rows_('czz');
    for (let i = all.length - 1; i >= 0; i--) if (all[i][1] === (salonN || '')) sh.deleteRow(i + 2);
    if (rowsNew.length) sh.getRange(sh.getLastRow() + 1, 1, rowsNew.length, 5).setValues(rowsNew); });
  return czystoscMiesiac(token, salonN || SALONY[0].n, today().slice(0, 7));
}

/* ---------- karta pracy (wzór: „KARTA PRACY za miesiąc”) ---------- */
function kartaPracyWiersz_(imie, m) {
  const r = rows_('kpr').find(x => x[1] === imie && x[2] === m); let kor = {}; try { kor = JSON.parse(r ? r[6] : '{}') || {}; } catch(e) {}
  return {status: r ? r[3] : '', stawka: r ? num(r[4]) : 0, zaliczki: r ? num(r[5]) : 0, korekty: kor};
}
function procentSprzedazy_(imie, m) {
  const k = wszystkieKarty_(m + '-01').filter(c => c.pracownica === imie && c.data.slice(0, 7) === m);
  const kl = k.reduce((t, c) => t + num(c.klienci), 0), ko = k.reduce((t, c) => t + (c.kosmetyki || []).length, 0), pe = k.reduce((t, c) => t + (c.perfumy || []).length, 0);
  const prog = num(setting_('Próg sprzedaży kosmetyków (%)') || 30), pk = kl ? r2(ko / kl * 100) : null;
  return {klienci: kl, kosmetyki: ko, perfumy: pe, procKosm: pk, procPerf: kl ? r2(pe / kl * 100) : null, prog: prog, komunikat: pk !== null && kl >= 10 && pk < prog};
}
function kartaPracy(token, m, imie) {
  const s = sesja_(token); m = mOk_(m); if (!s.szef) imie = s.imie; if (imiona_().indexOf(imie) < 0) throw new Error('Nie ma takiej pracownicy.');
  const zm = zmianyGrafiku_(m).filter(z => z.imie === imie), karty = wszystkieKarty_(m + '-01').filter(c => c.pracownica === imie && c.data.slice(0, 7) === m);
  const w = kartaPracyWiersz_(imie, m), staly = stalySalon_(imie);
  const dni = dniMiesiaca_(m).map(d => {
    const g = zm.filter(z => z.data === d), kor = w.korekty[d], c = karty.filter(x => x.data === d);
    const od = kor ? kor.od : g.length ? g.map(z => z.od).sort()[0] : '', doo = kor ? kor.do : g.length ? g.map(z => z.do).sort().slice(-1)[0] : '';
    const sal = Array.from(new Set(g.map(z => z.salon).concat(c.map(x => x.salon))));
    return {data: d, od: od, do: doo, godziny: kor ? godzinyMiedzy_(kor.od, kor.do) : r2(g.reduce((t, z) => t + z.godziny, 0)), poprawione: !!kor,
      klienci: c.reduce((t, x) => t + num(x.klienci), 0), kosmetyki: c.reduce((t, x) => t + (x.kosmetyki || []).length, 0), perfumy: c.reduce((t, x) => t + (x.perfumy || []).length, 0),
      zastepstwo: sal.filter(x => x && x !== staly).join(', ')};
  });
  const godz = r2(dni.reduce((t, d) => t + d.godziny, 0)), p = procentSprzedazy_(imie, m);
  /* Filip: zaliczki wpisują się same, gdy pracownica w karcie dziennej da „Zaliczka” w wpłatach/wypłatach */
  const auto = []; karty.forEach(c => (c.wplatyWyplaty || []).forEach(x => { if (x.typ === 'Zaliczka') auto.push({data: c.data, salon: c.salon, kwota: Math.abs(num(x.kwota)), powod: x.powod}); }));
  const zal = r2(w.zaliczki + auto.reduce((t, x) => t + x.kwota, 0));
  return {imie: imie, miesiac: m, staly: staly, status: w.status, stawka: w.stawka, zaliczkiInne: w.zaliczki, zaliczkiZKart: auto, zaliczki: zal, dni: dni, godziny: godz, razem: r2(godz * w.stawka), wyplata: r2(godz * w.stawka - zal), sprzedaz: p, szef: !!s.szef};
}
/* pracownica albo biuro: status studentki, poprawki godzin, stawka, inne zaliczki */
function zapiszKartePracy(token, m, o, imie) {
  const s = sesja_(token); m = mOk_(m); if (!s.szef) imie = s.imie; if (imiona_().indexOf(imie) < 0) throw new Error('Nie ma takiej pracownicy.');
  withLock_(() => {
    const w = kartaPracyWiersz_(imie, m), ok = dniMiesiaca_(m);
    if (o.korekty) Object.keys(o.korekty).forEach(d => { if (ok.indexOf(d) < 0) return; const x = o.korekty[d]; if (!x || (!has(x.od) && !has(x.do))) delete w.korekty[d]; else w.korekty[d] = {od: String(x.od || '').slice(0, 5), do: String(x.do || '').slice(0, 5)}; });
    if (o.status !== undefined) w.status = String(o.status).slice(0, 40);
    /* Filip: stawkę i zaliczki wpisują pracownice (szef może poprawić) */
    if (o.stawka !== undefined) w.stawka = num(o.stawka); if (o.zaliczki !== undefined) w.zaliczki = num(o.zaliczki);
    upsert_('kpr', docId(imie, m), [docId(imie, m), imie, m, w.status, w.stawka, w.zaliczki, JSON.stringify(w.korekty), teraz()]);
  });
  return kartaPracy(token, m, imie);
}

/* ================= RANKING PRACOWNIC (Filip 2026-12-08) =================
   Kryteria: czy przychodzi na swoje zmiany (czy ktoś ją zastępuje), czy dobrze liczy kasę, aktywność (co zrobiła dodatkowo + grafik czystości),
   social media (zdjęcia i filmiki). Punkty 0–100: frekwencja 30, liczenie 30, aktywność 20, social media 20. Tylko dla szefa. */
function ranking(token, m) {
  wymagajWlasciciela_(sesja_(token)); m = mOk_(m);
  const t = today(), od = m + '-01', karty = wszystkieKarty_(ymd(new Date(new Date(od + 'T12:00:00').getTime() - 7 * 864e5)));
  const wMies = karty.filter(c => c.data.slice(0, 7) === m), zm = zmianyGrafiku_(m).filter(z => z.data <= t);
  const dod = rows_('dod').filter(r => r[0] && r[1].slice(0, 7) === m), czw = rows_('czw').filter(r => r[0] && r[2].slice(0, 7) === m);
  const out = imiona_().map(n => {
    const moje = zm.filter(z => z.imie === n);
    let obecna = 0, zastapiona = 0; const zast = [];
    moje.forEach(z => { const c = wMies.find(k => k.salon === z.salon && k.data === z.data); if (!c) return; if (c.pracownica === n) obecna++; else { zastapiona++; zast.push(z.data.slice(8) + '.' + z.data.slice(5, 7) + ' ' + c.pracownica); } });
    const zaInne = wMies.filter(c => c.pracownica === n && !zm.some(z => z.salon === c.salon && z.data === c.data && z.imie === n) && zm.some(z => z.salon === c.salon && z.data === c.data)).length;
    const zamk = wMies.filter(c => c.pracownica === n && c.status === 'zamknieta'), roz = zamk.map(c => roznicaZmiany_(karty, c, true)).filter(v => v !== null);
    /* różnice przypisane przez biuro do tej osoby (Biuro → Różnice do wyjaśnienia) */
    const przyp = rows_('roz').filter(r => r[0] && r[12] === 'przypisana' && r[13] === n && String(r[9]).slice(0, 7) === m).map(r => num(r[7]));
    const bledne = roz.filter(v => Math.abs(v) >= .005).concat(przyp);
    const d = dod.filter(r => r[3] === n), zdj = d.reduce((a, r) => a + num(r[6]), 0), film = d.reduce((a, r) => a + num(r[7]), 0);
    const ps = procentSprzedazy_(n, m);
    return {imie: n, salon: stalySalon_(n), zmiany: moje.length, obecna: obecna, zastapiona: zastapiona, zastapionaDni: zast, zaInne: zaInne,
      zamkniete: zamk.length, bledne: bledne.length, sumaBledow: r2(bledne.reduce((a, v) => a + Math.abs(v), 0)),
      dodatkowe: d.filter(r => r[4] && r[4] !== 'Social media').length, czystosc: czw.filter(r => r[4] === n).length, zdjecia: zdj, filmiki: film,
      klienci: ps.klienci, procKosm: ps.procKosm};
  });
  const mxA = Math.max(1, ...out.map(x => x.dodatkowe + x.czystosc)), mxS = Math.max(1, ...out.map(x => x.zdjecia + x.filmiki));
  out.forEach(x => {
    const fr = x.obecna + x.zastapiona ? x.obecna / (x.obecna + x.zastapiona) : null, li = x.zamkniete ? Math.max(0, 1 - x.bledne / x.zamkniete) : (x.bledne ? 0 : null);
    x.pkt = {frekwencja: fr === null ? null : Math.round(fr * 30), liczenie: li === null ? null : Math.round(li * 30), aktywnosc: Math.round((x.dodatkowe + x.czystosc) / mxA * 20), sm: Math.round((x.zdjecia + x.filmiki) / mxS * 20)};
    /* brak danych (np. nie miała zmian) = średnio, żeby nie zaniżać nowej osoby */
    x.wynik = (x.pkt.frekwencja === null ? 15 : x.pkt.frekwencja) + (x.pkt.liczenie === null ? 15 : x.pkt.liczenie) + x.pkt.aktywnosc + x.pkt.sm;
    x.danych = x.zmiany + x.zamkniete + x.dodatkowe + x.czystosc + x.zdjecia + x.filmiki;
  });
  out.sort((a, b) => b.wynik - a.wynik || a.imie.localeCompare(b.imie));
  return {miesiac: m, lista: out};
}

/* ================= PRZYPOMNIENIE: karta dzienna niezamknięta o 21:00 (Filip 2026-12-08) =================
   Uruchamiane wyzwalaczem czasowym co 15 minut (Apps Script → Reguły). Działa tylko po 21:00 i najwyżej raz dziennie.
   Salon liczy się, gdy dziś ma otwartą, niezamkniętą kartę albo ktoś jest dziś w grafiku, a karty nie ma. */
function sprawdzZamkniecia() {
  const t = today(), h = +Utilities.formatDate(new Date(), TZ, 'H');
  if (h < 21 || !dzienOtwarty_(t)) return 'nie teraz';
  const pr = PropertiesService.getScriptProperties(), klucz = 'zamk_' + t;
  if (pr.getProperty(klucz)) return 'już sprawdzone';
  pr.setProperty(klucz, teraz());
  try { const y = 'zamk_' + ymd(new Date(Date.now() - 864e5)); if (pr.getProperty(y)) pr.deleteProperty(y); } catch(e) {}
  const karty = wszystkieKarty_(t), graf = rows_('graf').filter(r => r[0] && r[2] === t);
  const lista = SALONY.map(S0 => S0.n).filter(n => { const c = karty.find(k => k.salon === n && k.data === t); return c ? c.status !== 'zamknieta' : graf.some(r => r[1] === n); });
  if (lista.length) powiadom_('O 21:00 karta dzienna nie jest zamknięta: ' + lista.map(n => { const c = karty.find(k => k.salon === n && k.data === t); return n + (c ? ' (otwarta, ' + (c.pracownica || '?') + ')' : ' (nikt jej nie otworzył)'); }).join(', '));
  return lista.length ? lista.join(', ') : 'wszystko zamknięte';
}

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
export const __fns = { start, zaloguj, zalogujBiuro, zalogujPanel, powiadomienia, przeczytajPowiadomienia, biuro, zapiszBiuro, usunBiuro, odblokuj, logowania, kafelkiSzefa, roznice, rozstrzygnijRoznice, dopiszKorekte, korekty, dzien, zapiszKarte, ogloszenia, przeczytaj, ogloszeniaBiuro, dodajOgloszenie, usunOgloszenie, ostrzezeniaBiuro, zapiszOstrzezenie, usunOstrzezenie, dodatkowe, dodajDodatkowe, usunDodatkowe, dodatkoweBiuro, mojeSkargi, wyslijSkarge, skargiBiuro, odpowiedzSkarge, mojPanel, kp, kpDodaj, kpUsun, rozpiska, poprawka, kartyDok, pracownice, zapiszPracownice, usunPracownice, eksport: eksportSupabase_, mojeDok, dokSzef, dokDodaj, dokUsun, dokPlik, dokPodpisz, dokPodpis, usterki, zglosUsterke, zmienUsterke, zalogujSerwis, serwisanci, zapiszSerwisanta, usunSerwisanta, serwisAwarie, serwisZmienAwarie, serwisZglos, pomiary, dodajPomiar, usunPomiar, lozka, zapiszLozko, rokPracy, dyspozycyjnosc, zapiszDyspozycyjnosc, grafik, zapiszZmiane, usunZmiane, kopiujGrafik, lukiTydzien, zadaniaDzis, odhaczZadanie, czystoscMiesiac, zapiszZadaniaCzystosci, kartaPracy, zapiszKartePracy, ranking };
