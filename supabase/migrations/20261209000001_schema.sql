-- Blue Solar – projekt bazy Supabase (szkic v1, 2026-12-09)
-- 1:1 z arkuszami bazy "Blue Solar – baza" (Kod.gs, stała SH), żeby migracja danych była prosta.
-- Zasady: PIN-y tylko jako skrót (bcrypt), dostęp do tabel wyłącznie przez Edge Functions (RLS włączone, brak polityk dla anon).

create extension if not exists pgcrypto;

create table salony (
  id smallserial primary key,
  nazwa text unique not null,        -- np. "Bytom"
  dawna_nazwa text,                  -- "dawny Stroszek"
  plik text, arkusz text, tytul text,-- powiązanie z rozpiskami Filipa na Dysku
  kabiny smallint, cena_min numeric(5,2),
  aktywny boolean default true
);

create table pracownice (
  id uuid primary key default gen_random_uuid(),
  imie text not null,
  pin_hash text not null,
  salon_id smallint references salony,          -- null = wszystkie
  telefon text, email text,
  zastepstwa smallint[] default '{}',           -- studia na zastępstwa
  aktywna boolean default true
);

create table biuro (
  id uuid primary key default gen_random_uuid(),
  imie text not null, rola text check (rola in ('szef','menager')),
  pin_hash text not null, telefon text, email text
);

create table karty_dzienne (
  id text primary key,                          -- zachowujemy id z arkusza
  salon_id smallint not null references salony,
  data date not null,
  status text, pracownica text,
  osoby int, kasa_sterowniki numeric, napoje numeric, kosmetyki numeric, perfumy numeric,
  zakup_karty numeric, doladowania numeric, kasa_razem numeric, serwisy numeric,
  roznica_otwarcia numeric, roznica_zamkniecia numeric, sejfy_razem numeric,
  uwagi text, dane jsonb not null default '{}', -- pełna karta (kosmetyki, kasy 1/2/kasetka, liczenia)
  zapisano timestamptz default now(),
  unique (salon_id, data)
);

create table karty_promocyjne_ruchy (
  id text primary key, salon_id smallint references salony, karta text, data date, typ text,
  kwota numeric, kabina smallint, minuty numeric, cena_min numeric, przyczyna text, komentarz text,
  pracownica text, ts timestamptz default now()
);

create table ogloszenia (id text primary key, dodano timestamptz default now(), autor text,
  salon_id smallint references salony, tresc text, wazne_do date, przeczytaly text[] default '{}');
create table dodatkowe_zadania (id text primary key, data date, salon_id smallint references salony,
  pracownica text, co_zrobila text, zapisano timestamptz default now(), zdjecia_sm int, filmiki_sm int);
create table powiadomienia (id text primary key, kiedy timestamptz default now(), tresc text, przeczytane boolean default false);
create table poprawki_szefa (id text primary key, salon_id smallint references salony, data date, pole text, wartosc text, zmieniono timestamptz default now());
create table ustawienia (klucz text primary key, wartosc text, opis text);
create table logowania (kiedy timestamptz default now(), salon text, kto text, wynik text);
create table usterki (id text primary key, salon_id smallint references salony, data_zgloszenia date, stanowisko text,
  opis text, kategoria text, priorytet text, status text, planowany_termin date, data_rozwiazania date,
  kto_rozwiazal text, uwagi text, zglosila text, zmieniono timestamptz default now());
create table dyspozycyjnosc (id text primary key, pracownica text, miesiac text, godz_min numeric, godz_max numeric, dni jsonb, zapisano timestamptz default now());
create table grafik (id text primary key, salon_id smallint references salony, data date, pracownica text, od time, "do" time, godziny numeric, zmieniono timestamptz default now());
create table czystosc_zadania (id text primary key, salon_id smallint references salony, nr int, kiedy text, zadania text);
create table czystosc_wykonane (id text primary key, salon_id smallint references salony, data date, nr int, pracownica text, godzina time);
create table karty_pracy (id text primary key, pracownica text, miesiac text, status_ucznia text, stawka numeric, zaliczki numeric, poprawki jsonb, zapisano timestamptz default now());
create table roznice (id text primary key, salon_id smallint references salony, data date, rodzaj text, kasa text,
  powinno numeric, policzone numeric, roznica numeric, zglosila text, dotyczy_zmiany text, pracownica_zmiany text,
  przyczyna text, status text, przypisano_do text, rozstrzygnal text, kiedy timestamptz, dane jsonb, historia jsonb);
create table dokumenty (id text primary key, dodano timestamptz default now(), pracownica text, tytul text, opis text,
  plik_path text, nazwa_pliku text, wymaga_podpisu boolean, otwarto timestamptz, podpisano timestamptz,
  podpis_path text, sha256 text);

-- Kolejka do Arkuszy Google: każdy zapis dokłada wiersz, cron co minutę wysyła do rozpisek Filipa.
create table kolejka_arkusze (id bigserial primary key, tabela text, rekord_id text, utworzono timestamptz default now(),
  wyslano timestamptz, blad text);

-- Indeksy pod najczęstsze odczyty
create index on karty_dzienne (data);
create index on grafik (salon_id, data);
create index on usterki (status);
create index on roznice (status);
create index on kolejka_arkusze (wyslano) where wyslano is null;

-- Bezpieczeństwo: RLS na wszystkim, przeglądarka nie czyta tabel bezpośrednio.
do $$ declare t text; begin
  for t in select tablename from pg_tables where schemaname='public' loop
    execute format('alter table %I enable row level security', t);
  end loop; end $$;
