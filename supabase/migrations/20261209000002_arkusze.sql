-- Zmiana podejścia (2026-12-09): logika aplikacji przenoszona 1:1 z Kod.gs,
-- więc dane trzymamy w tym samym układzie co arkusze bazy (wiersz = tablica tekstów).
-- Dzięki temu: te same funkcje, ten sam format, łatwa synchronizacja z Arkuszami Google.
drop table if exists salony, pracownice, biuro, karty_dzienne, karty_promocyjne_ruchy, ogloszenia, dodatkowe_zadania,
  powiadomienia, poprawki_szefa, ustawienia, logowania, usterki, dyspozycyjnosc, grafik, czystosc_zadania,
  czystosc_wykonane, karty_pracy, roznice, dokumenty, kolejka_arkusze cascade;

create table arkusze_wiersze (
  arkusz text not null,          -- klucz arkusza z Kod.gs (karty, prac, biuro, ust, ...)
  nr int not null,               -- numer wiersza danych (0 = pierwszy wiersz pod nagłówkiem)
  w jsonb not null,              -- wartości komórek jako teksty
  zmieniono timestamptz not null default now(),
  primary key (arkusz, nr)
);
create index on arkusze_wiersze (arkusz, zmieniono);

create table kv (               -- odpowiednik CacheService + PropertiesService
  klucz text primary key,
  wartosc text not null,
  wygasa timestamptz            -- null = na stałe (właściwości)
);

create table maile (            -- kolejka maili (wysyła Resend)
  id bigserial primary key, utworzono timestamptz default now(), do_kogo text, temat text, tresc text,
  wyslano timestamptz, blad text
);

alter table arkusze_wiersze enable row level security;
alter table kv enable row level security;
alter table maile enable row level security;
