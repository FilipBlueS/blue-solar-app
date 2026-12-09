create table if not exists pliki (id text primary key, nazwa text, mime text, dane bytea not null, utworzono timestamptz default now());
alter table pliki enable row level security;
