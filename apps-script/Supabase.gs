/**
 * Blue Solar – most między starą aplikacją Google a nową (Supabase).
 * Ten plik dodaje się do projektu Apps Script obok Kod.gs. Niczego nie zmienia w starej aplikacji, dopóki nie uruchomisz supaPrzelacz.
 *  - supaEksport      – kopiuje całą bazę (arkusze, PIN-y jako skróty, dokumenty) do nowej aplikacji
 *  - supaUstaw        – włącza zadania w tle: maile co 5 min, kopia bazy na Dysk co noc
 *  - supaPrzelacz     – DZIEŃ PRZEŁĄCZENIA: nowa aplikacja staje się główną, arkusze i rozpiski wypełniają się z niej
 */
const SUPA_URL = 'https://areohtxoejjvwedbjioz.supabase.co/functions/v1/api';

/* Klucz losuje ten skrypt przy pierwszym uruchomieniu i zapisuje we Właściwościach skryptu. Nikt go nie przepisuje ręcznie. */
function supaKlucz_() {
  const pr = PropertiesService.getScriptProperties(); let k = pr.getProperty('SUPA_KLUCZ');
  if (k) return k;
  k = Utilities.getUuid() + Utilities.getUuid();
  supaWyslij_({akcja: 'rejestracja', klucz: k});
  pr.setProperty('SUPA_KLUCZ', k); return k;
}
function supa_(o) { o.klucz = supaKlucz_(); return supaWyslij_(o); }
function supaWyslij_(o) {
  const r = UrlFetchApp.fetch(SUPA_URL, {method: 'post', contentType: 'application/json', payload: JSON.stringify(o), muteHttpExceptions: true});
  const t = r.getContentText(); let j = {}; try { j = JSON.parse(t); } catch (e) {}
  if (r.getResponseCode() !== 200 || j.blad) throw new Error('Supabase: ' + r.getResponseCode() + ' ' + (j.blad || t.slice(0, 300)));
  return j;
}
const supaAktywne_ = () => PropertiesService.getScriptProperties().getProperty('SUPA_AKTYWNE') === '1';

/* 1. Kopia całej bazy do nowej aplikacji (można powtarzać – za każdym razem nadpisuje nową bazę). */
function supaEksport() {
  if (supaAktywne_()) throw new Error('Nowa aplikacja jest już główna – eksport nadpisałby jej dane.');
  const arkusze = {};
  Object.keys(SH).forEach(k => { _rows = {}; arkusze[k] = rows_(k).filter(r => r.some(v => v !== '')); });
  const pr = PropertiesService.getScriptProperties().getProperties(), wl = {};
  Object.keys(pr).filter(k => k === 'PIN_SOL' || k.indexOf('blk_') === 0).forEach(k => { wl[k] = pr[k]; });
  const w = supa_({akcja: 'import', arkusze: arkusze, wlasciwosci: wl});
  const ids = {}; (arkusze.dok || []).forEach(r => { if (r[5]) ids[r[5]] = 1; if (r[10]) ids[r[10]] = 1; });
  let pliki = 0;
  Object.keys(ids).forEach(id => {
    try { const b = DriveApp.getFileById(id).getBlob();
      supa_({akcja: 'import', pliki: [{id: id, nazwa: b.getName(), mime: b.getContentType(), b64: Utilities.base64Encode(b.getBytes())}]}); pliki++;
    } catch (e) { Logger.log('Pominięto plik ' + id + ': ' + e.message); }
  });
  Logger.log('Skopiowano: ' + JSON.stringify(w.wynik) + ', pliki: ' + pliki);
  return w.wynik;
}

/* 2. Zadania w tle. */
function supaUstaw() {
  ScriptApp.getProjectTriggers().filter(t => ['supaCo5min', 'supaNoc'].indexOf(t.getHandlerFunction()) >= 0).forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('supaCo5min').timeBased().everyMinutes(5).create();
  ScriptApp.newTrigger('supaNoc').timeBased().atHour(23).nearMinute(5).everyDays(1).inTimezone(TZ).create();
  Logger.log('Zadania w tle włączone.');
}
/* co 5 minut: maile z nowej aplikacji wychodzą z tego konta Gmail; po przełączeniu także przypomnienie o 21:00 */
function supaCo5min() {
  if (supaAktywne_()) { const h = +Utilities.formatDate(new Date(), TZ, 'H'); if (h >= 21 && h < 23) supa_({akcja: 'cron', fn: 'sprawdzZamkniecia'}); }
  if (supaAktywne_()) supaRozpiski_();
  const m = supa_({akcja: 'maile'}).maile || [];
  if (!m.length) return;
  const wyniki = m.map(x => { try { MailApp.sendEmail(x.do_kogo, x.temat, x.tresc); return {id: x.id}; } catch (e) { return {id: x.id, blad: String(e.message || e).slice(0, 300)}; } });
  supa_({akcja: 'maileWyslane', wyniki: wyniki});
}
/* co noc: kopia całej nowej bazy na Dysk (30 ostatnich), a po przełączeniu – arkusze bazy dostają dane z nowej aplikacji (rozpiski robią się z nich o 23:30) */
function supaNoc() {
  const z = supa_({akcja: 'zrzut'});
  const nazwa = 'Blue Solar – kopie bazy';
  const it = DriveApp.getFoldersByName(nazwa), f = it.hasNext() ? it.next() : DriveApp.createFolder(nazwa);
  f.createFile('kopia-' + Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd') + '.json', JSON.stringify(z), 'application/json');
  const pliki = []; const fi = f.getFiles(); while (fi.hasNext()) pliki.push(fi.next());
  pliki.sort((a, b) => b.getDateCreated() - a.getDateCreated()).slice(30).forEach(p => p.setTrashed(true));
  if (supaAktywne_()) supaLustro_(z.arkusze || {});
}
/* przycisk „Odśwież rozpiskę” w nowej aplikacji: dane z nowej bazy -> arkusze -> rozpiska na Dysku -> mail z linkami do szefa */
function supaRozpiski_() {
  const p = supa_({akcja: 'eksportProsba'}).prosba; if (!p) return;
  supaLustro_(supa_({akcja: 'zrzut'}).arkusze || {});
  _rows = {}; const karty = wszystkieKarty_(), popr = poprawki_();
  const list = p.salon === '*' ? SALONY : SALONY.filter(S0 => S0.n === p.salon);
  const linki = list.map(S0 => { const ss = zbudujRozpiske_(S0, p.y, karty, popr); return S0.n + ': ' + ss.getUrl(); });
  const to = biuroLista_().filter(r => rola(r[1]) === 'szef' && String(r[4] || '').indexOf('@') > 0).map(r => String(r[4]).trim());
  if (!to.length) to.push(Session.getEffectiveUser().getEmail());
  MailApp.sendEmail(to.join(','), 'Blue Solar: rozpiski ' + p.y + ' odświeżone', 'Rozpiski są gotowe na Dysku:\n\n' + linki.join('\n'));
}
function supaLustro_(arkusze) {
  withLock_(() => {
    Object.keys(SH).forEach(k => {
      const rows = (arkusze[k] || []).map(r => SH[k].cols.map((_, i) => r[i] === undefined ? '' : r[i]));
      const s = sheet_(k), n = s.getLastRow();
      if (n > 1) s.getRange(2, 1, n - 1, s.getMaxColumns()).clearContent();
      if (rows.length) s.getRange(2, 1, rows.length, SH[k].cols.length).setValues(rows);
    });
  });
}

/* 3. DZIEŃ PRZEŁĄCZENIA – uruchamia szef dopiero, gdy wszystkie pracownice przejdą na nowy adres. */
function supaPrzelacz() {
  supaEksport(); // ostatnia, świeża kopia danych
  PropertiesService.getScriptProperties().setProperty('SUPA_AKTYWNE', '1');
  supa_({akcja: 'przelacz'});
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'sprawdzZamkniecia').forEach(t => ScriptApp.deleteTrigger(t));
  supaUstaw();
  Logger.log('Przełączone: nowa aplikacja jest główna.');
}
