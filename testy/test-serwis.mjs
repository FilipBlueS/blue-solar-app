import { wywolaj } from "../supabase/functions/api/silnik.js";
import { bazaWPamieci } from "./pamiec.js";
const db = bazaWPamieci();
const call = async (fn, ...a) => { try { return await wywolaj(db, fn, a); } catch (e) { return { BLAD: e.message }; } };
const ok = (n, w) => console.log((w ? "OK  " : "BŁĄD") + " " + n);
const n = v => parseFloat(String(v).replace(",", "."));
await call("start");
const t = (await call("zalogujBiuro", "Szef", "0000")).token;
await call("zapiszPracownice", t, { imie: "Ania", pin: "482915", salon: "Bytom" });
let l = await call("zapiszSerwisanta", t, { imie: "Marek", pin: "1234" }); ok("słaby PIN odrzucony", !!l.BLAD);
l = await call("zapiszSerwisanta", t, { imie: "Marek", pin: "583920", tel: "600" }); ok("dodany serwisant", l.length === 1 && l[0].imie === "Marek");
ok("start zna serwisanta", (await call("start")).serwisanci[0] === "Marek");
ok("zły PIN", !!(await call("zalogujSerwis", "Marek", "111111")).BLAD);
const sv = await call("zalogujSerwis", "Marek", "583920"); ok("logowanie serwisanta", sv.serwis && sv.token);
const s = sv.token;
// izolacja: serwisant nie ma dostępu do innych funkcji
ok("nie ma karty dziennej", /serwisanta/.test((await call("dzien", s, "Bytom", "2026-12-10")).BLAD || ""));
ok("nie ma pracownic", !!(await call("pracownice", s)).BLAD);
ok("nie ma usterek salonu", !!(await call("usterki", s, "Bytom")).BLAD);
ok("nie dodaje serwisanta", !!(await call("zapiszSerwisanta", s, { imie: "X", pin: "583921" })).BLAD);
// pracownica nie ma panelu serwisu
const a = (await call("zaloguj", "Bytom", "Ania", "482915")).token;
ok("pracownica bez serwisu", !!(await call("serwisAwarie", a)).BLAD && !!(await call("dodajPomiar", a, { salon: "Bytom", kabina: 1, godziny: 5 })).BLAD);
ok("bez tokenu", !!(await call("pomiary", "")).BLAD);
// awarie
await call("zglosUsterke", a, "Bytom", { opis: "Nie świeci lampa", kategoria: "Lampy", stanowisko: "3" });
let aw = await call("serwisAwarie", s); ok("serwis widzi awarię", aw.length === 1 && aw[0].salon === "Bytom");
aw = await call("serwisZglos", s, "Chorzów", { opis: "Pęknięta szyba", kategoria: "Łóżko" }); ok("serwis zgłasza", aw.length === 2 && aw.some(x => x.zglosila === "Marek (serwis)"));
const id = aw.find(x => x.salon === "Bytom").id;
aw = await call("serwisZmienAwarie", s, id, { status: "Rozwiązany", uwagi: "wymiana lampy" });
const u = aw.find(x => x.id === id); ok("naprawione", u.status === "Rozwiązany" && u.kto === "Marek" && u.rozwiazano && /serwis/.test(u.zmieniono));
ok("pracownica widzi status", (await call("usterki", a, "Bytom"))[0].status === "Rozwiązany");
// pomiary
ok("zła kabina", /kabiny 1–8/.test((await call("dodajPomiar", s, { salon: "Bytom", kabina: 9, godziny: 1 })).BLAD || ""));
ok("pusty pomiar", !!(await call("dodajPomiar", s, { salon: "Bytom", kabina: 1 })).BLAD);
let p = await call("dodajPomiar", s, { salon: "Bytom", kabina: 2, data: "2026-12-01", godziny: "1200", dlUVA: "0,25", dlUVB: "0.1" });
p = await call("dodajPomiar", s, { salon: "Bytom", kabina: 2, godziny: "1250,5", haUVA: "0.3", raUVB: "0.05", uwagi: "ok" });
ok("pomiary zapisane", p.length === 2 && n(p[0].godziny) === 1250.5 && n(p[0].haUVA) === 0.3 && n(p[1].dlUVA) === 0.25);
// łóżka
let lz = await call("zapiszLozko", s, "Bytom", { kabina: 2, lozko: "Ergoline 600" });
ok("łóżka 8 kabin", lz.length === 8);
const k2 = lz[1]; ok("kabina 2", k2.lozko === "Ergoline 600" && n(k2.godziny) === 1250.5 && k2.pomiar && n(k2.pomiar.haUVA) === 0.3);
console.log(JSON.stringify(k2));
// szef widzi
ok("szef widzi pomiary", (await call("pomiary", t, "")).length === 2);
ok("szef widzi łóżka", (await call("lozka", t, "Bytom"))[1].lozko === "Ergoline 600");
// usuwanie
const s2 = (await call("zapiszSerwisanta", t, { imie: "Jan", pin: "772914" }), (await call("zalogujSerwis", "Jan", "772914")).token);
ok("cudzy pomiar nie", !!(await call("usunPomiar", s2, p[0].id)).BLAD);
ok("swój pomiar tak", (await call("usunPomiar", s, p[0].id)).length === 1);
ok("usuń serwisanta", (await call("usunSerwisanta", t, "Jan")).length === 1);
