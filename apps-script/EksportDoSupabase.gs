/**
 * Przeniesienie danych ze starej aplikacji do nowej (Supabase).
 * Dodaj ten plik w edytorze Apps Script obok Kod.gs, wpisz KLUCZ i uruchom funkcję eksportDoSupabase.
 * Niczego nie zmienia w starej bazie – tylko czyta i wysyła kopię.
 */
const SUPA_IMPORT = 'https://areohtxoejjvwedbjioz.supabase.co/functions/v1/import';
const SUPA_KLUCZ = 'WPISZ_KLUCZ';

function eksportDoSupabase() {
  const arkusze = {};
  Object.keys(SH).forEach(k => { _rows = {}; arkusze[k] = rows_(k).filter(r => r.some(v => v !== '')); });
  const pr = PropertiesService.getScriptProperties().getProperties(), wlasciwosci = {};
  ['PIN_SOL'].forEach(k => { if (pr[k]) wlasciwosci[k] = pr[k]; });
  Object.keys(pr).filter(k => k.indexOf('blk_') === 0).forEach(k => { wlasciwosci[k] = pr[k]; });
  wyslij_({klucz: SUPA_KLUCZ, arkusze: arkusze, wlasciwosci: wlasciwosci});
  // pliki dokumentów pracownic i podpisów (kolumny F i K arkusza „Dokumenty pracownic”)
  const ids = {}; (arkusze.dok || []).forEach(r => { if (r[5]) ids[r[5]] = 1; if (r[10]) ids[r[10]] = 1; });
  Object.keys(ids).forEach(id => {
    try { const b = DriveApp.getFileById(id).getBlob();
      wyslij_({klucz: SUPA_KLUCZ, pliki: [{id: id, nazwa: b.getName(), mime: b.getContentType(), b64: Utilities.base64Encode(b.getBytes())}]});
    } catch (e) { Logger.log('Pominięto plik ' + id + ': ' + e.message); }
  });
  Logger.log('Gotowe: ' + Object.keys(arkusze).map(k => k + '=' + arkusze[k].length).join(', ') + ', pliki=' + Object.keys(ids).length);
}
function wyslij_(o) {
  const r = UrlFetchApp.fetch(SUPA_IMPORT, {method: 'post', contentType: 'application/json', payload: JSON.stringify(o), muteHttpExceptions: true});
  if (r.getResponseCode() !== 200) throw new Error('Supabase: ' + r.getResponseCode() + ' ' + r.getContentText().slice(0, 300));
  return JSON.parse(r.getContentText());
}
