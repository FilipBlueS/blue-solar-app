// Buduje web/index.html z zrodlo/Index.html: zamienia google.script.run na zapytania do Supabase.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
const API = "https://areohtxoejjvwedbjioz.supabase.co/functions/v1/api";
let h = readFileSync(new URL("../zrodlo/Index.html", import.meta.url), "utf8");
const zamien = (stare, nowe) => { if (!h.includes(stare)) throw new Error("Nie znaleziono: " + stare.slice(0, 60)); h = h.replace(stare, nowe); };
const a = h.indexOf("const apiRaw1="), b = h.indexOf("\n", a);
h = h.slice(0, a) + `const API_URL=${JSON.stringify(API)};
const apiRaw1=async(fn,...a)=>{let r;try{r=await fetch(API_URL,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({fn,args:a})}).then(x=>x.json())}catch(e){throw new Error("Brak połączenia z internetem. Spróbuj ponownie.")}
if(r.blad!==undefined){const m=String(r.blad);if(m.startsWith("SESJA")){wyloguj();throw new Error("Sesja wygasła. Zaloguj się ponownie.")}throw new Error(m)}return r.wynik};` + h.slice(b);
zamien(`await new Promise(r=>google.script.url.getLocation(l=>{szef=l&&l.parameter&&"szef" in l.parameter;r()}))`, `szef=new URLSearchParams(location.search).has("szef")`);
zamien(`<base target="_top">`, `<base target="_top"><link rel="manifest" href="/manifest.json"><meta name="theme-color" content="#1e5aa8"><link rel="icon" href="/ikona.png"><link rel="apple-touch-icon" href="/ikona.png">`);
if (/google\.script/.test(h)) throw new Error("Zostało odwołanie do google.script");
mkdirSync(new URL("../web/", import.meta.url), { recursive: true });
writeFileSync(new URL("../web/index.html", import.meta.url), h);
console.log("web/index.html gotowe");
