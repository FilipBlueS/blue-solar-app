// Czy stan kasy przechodzi przez przełom miesiąca i roku.
import { wywolaj } from "../supabase/functions/api/silnik.js";
import { bazaWPamieci } from "./pamiec.js";
const db = bazaWPamieci();
const call = async (fn, ...a) => { try { return await wywolaj(db, fn, a); } catch (e) { return { BLAD: e.message }; } };
await call("start");
const t = (await call("zalogujBiuro", "Szef", "0000")).token;
const K = ["kasa 1", "kasa 2", "kasa 3"].slice(0, 0);
const kasy = o => ({ "kasa 1": o, "kasa 2": o, "kasetka": o });
async function dzienPelny(data, otw, kosm) {
  const o = await call("zapiszKarte", t, "Bytom", data, "otworz", { otwarcie: kasy(otw), sejfOtwarcie: kasy(0), osoby: 0 });
  if (o.BLAD) return console.log(data, "otwórz:", o.BLAD);
  const d = await call("dzien", t, "Bytom", data);
  const roz = d.wOtwarcie && d.wOtwarcie.kasy ? Object.fromEntries(Object.entries(d.wOtwarcie.kasy).map(([k, v]) => [k, v.roznicaOtwarcie])) : null;
  const z = await call("zapiszKarte", t, "Bytom", data, "zamknij", { kosmetyki: [{ nazwa: "Lady 12ml", kwota: kosm, platnosc: "Gotówka", kasa: "kasa 1" }], policzone: kasy(otw).valueOf && { "kasa 1": otw + kosm, "kasa 2": otw, "kasetka": otw }, sejf: kasy(0), terminal: 0, osoby: 1, kasaFiskalna: kosm });
  console.log(data, "porównano z:", d.porownanoZ, "różnica otwarcia:", JSON.stringify(roz), z.BLAD ? "zamknij: " + z.BLAD : "zamknięta");
}
await dzienPelny("2026-11-30", 100, 50);   // na koniec kasa 1 = 150
await dzienPelny("2026-12-01", 150, 20);   // nowy miesiąc: powinno porównać z 30.11, różnica 0
await dzienPelny("2026-12-31", 170, 30);   // (luka w dniach też OK)
await dzienPelny("2027-01-01", 200, 0);    // nowy rok: porównanie z 31.12, różnica 0
await dzienPelny("2027-01-02", 999, 0);    // celowo zła kwota: różnica 799 na kasie 1
for (const m of ["2026-12", "2027-01"]) { const r = await call("rozpiska", t, "Bytom", +m.slice(0,4), +m.slice(5)-1); console.log(m, JSON.stringify(r).slice(0, 700)); }
