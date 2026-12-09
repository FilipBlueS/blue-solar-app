import { wywolaj } from "../supabase/functions/api/silnik.js";
import { bazaWPamieci } from "./pamiec.js";
const db = bazaWPamieci();
const call = async (fn, ...a) => { try { return await wywolaj(db, fn, a); } catch (e) { return { BLAD: e.message }; } };
await call("start");
const t = (await call("zalogujBiuro", "Szef", "0000")).token;
await call("zapiszPracownice", t, { imie: "Ania", pin: "482915", salon: "Bytom" });
console.log("bez pracownicy:", (await call("zapiszOstrzezenie", t, { imie: "Ola", tresc: "x", dni: 7 })).BLAD);
let l = await call("zapiszOstrzezenie", t, { imie: "Ania", tresc: "Spóźnienie", dni: 30 }); console.log("dodane:", l[0].imie, l[0].wazneDo, l[0].aktywne);
l = await call("zapiszOstrzezenie", t, { id: l[0].id, imie: "Ania", tresc: "Spóźnienie 15 min", dni: 7 }); console.log("edycja:", l.length, l[0].tresc, l[0].wazneDo, l[0].zmieniono);
const a = (await call("zalogujPanel", "Ania", "482915")).token;
const p = await call("mojPanel", a); console.log("panel Ani:", JSON.stringify(p.ostrzezenia));
console.log("pracownica nie może dodać:", (await call("zapiszOstrzezenie", a, { imie: "Ania", tresc: "x", dni: 7 })).BLAD);
console.log("usuń:", (await call("usunOstrzezenie", t, l[0].id)).length, JSON.stringify((await call("mojPanel", a)).ostrzezenia));
for (let i = 1; i <= 4; i++) { const r = await call("zapiszOstrzezenie", t, { imie: "Ania", tresc: "nr " + i, dni: 30 }); console.log("dodaj", i, r.BLAD || r[0].nr + "/" + r[0].ile); }
console.log("panel:", JSON.stringify((await call("mojPanel", a)).ostrzezenia.map(w => w.nr + ":" + w.tresc)));
