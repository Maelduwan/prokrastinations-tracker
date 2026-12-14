-- =====================================================================
-- Prokrastinations-Tracker: Datenbank für Supabase
-- Ausführen in Supabase → SQL Editor → «New query» → alles einfügen → «Run».
-- Das Skript kann gefahrlos mehrmals ausgeführt werden.
-- =====================================================================

-- 1) Zugangscode -------------------------------------------------------
-- Liegt in einem eigenen Schema, das über die API NICHT erreichbar ist.
-- >>> HIER euren gemeinsamen Zugangscode eintragen (Zeile mit 'HIER-…') <<<
create schema if not exists privat;
revoke all on schema privat from public, anon, authenticated;

create table if not exists privat.einstellungen (
  schluessel text primary key,
  wert       text not null
);
insert into privat.einstellungen (schluessel, wert)
values ('zugangscode', 'HIER-EUREN-CODE-EINTRAGEN')
on conflict (schluessel) do update set wert = excluded.wert;

-- Prüft den Code, den die App bei jeder Anfrage im Header «x-zugangscode» mitschickt
create or replace function public.zugang_ok() returns boolean
language sql stable security definer
set search_path = ''
as $$
  select coalesce(
    (current_setting('request.headers', true)::json ->> 'x-zugangscode')
      = (select wert from privat.einstellungen where schluessel = 'zugangscode'),
    false
  );
$$;
revoke all on function public.zugang_ok() from public;
grant execute on function public.zugang_ok() to anon, authenticated;

-- 2) Tabellen ----------------------------------------------------------
create table if not exists public.tageseintraege (
  person                text        not null check (person in ('ben', 'joscha', 'mael')),
  datum                 date        not null,
  geplant               smallint    check (geplant between 0 and 10),
  erledigt              smallint    check (erledigt >= 0),
  startverzoegerung_min integer     check (startverzoegerung_min >= 0),
  aufgeschoben_min      integer     check (aufgeschoben_min >= 0),
  handy_min             integer     check (handy_min >= 0),
  stress                smallint    check (stress between 1 and 10),
  fokus                 smallint    check (fokus between 1 and 10),
  codes                 text[]      not null default '{}',   -- Auslöser, die erst im Tageseintrag (ohne Uhrzeit) ergänzt wurden
  notiz                 text        not null default '',
  strategie_angewendet  text        check (strategie_angewendet in ('ja', 'teilweise', 'nein')),
  strategie_werte       jsonb       not null default '{}',   -- von Hand angepasste Strategie-Werte
  tagesziele            jsonb       not null default '[]',   -- Accountability: [{id, text, erledigt}]
  nachgetragen          boolean     not null default false,
  nachgetragen_am       timestamptz,
  erstellt_am           timestamptz not null default now(),
  geaendert_am          timestamptz not null default now(),
  test                  boolean     not null default false,  -- Beispieldaten aus dem Testmodus
  geloescht             boolean     not null default false,
  primary key (person, datum)                                 -- genau ein Eintrag pro Person und Tag
);

create table if not exists public.ausloeser (
  id            uuid        primary key,
  person        text        not null check (person in ('ben', 'joscha', 'mael')),
  zeitpunkt     timestamptz not null,
  code          text        not null check (code in ('A', 'B', 'C', 'D', 'E', 'F', 'G')),
  anderes_text  text        not null default '',
  sollte_tun    text        not null default '',
  stattdessen   text        not null default '',
  gefuehl       text        not null default '',
  nachgetragen  boolean     not null default false,
  erstellt_am   timestamptz not null default now(),
  geaendert_am  timestamptz not null default now(),
  test          boolean     not null default false,
  geloescht     boolean     not null default false
);

create table if not exists public.strategie_ereignisse (
  id            uuid        primary key,
  person        text        not null check (person in ('ben', 'joscha', 'mael')),
  zeitpunkt     timestamptz not null,
  typ           text        not null check (typ in ('pomodoro_fertig', 'pomodoro_manuell', 'handyfrei_block', 'handy_griff')),
  dauer_min     integer,    -- handyfrei_block: Dauer (leer = Block läuft noch)
  nachgetragen  boolean     not null default false,
  erstellt_am   timestamptz not null default now(),
  geaendert_am  timestamptz not null default now(),
  test          boolean     not null default false,
  geloescht     boolean     not null default false
);

create table if not exists public.wochenreflexionen (
  person                text        not null check (person in ('ben', 'joscha', 'mael')),
  woche                 smallint    not null check (woche between 1 and 10),
  antwort_gut           text        not null default '',  -- 1. Was hat gut funktioniert?
  antwort_aufgeschoben  text        not null default '',  -- 2. Wann und warum trotzdem aufgeschoben?
  strategie_einhaltung  smallint    check (strategie_einhaltung between 1 and 10), -- 3. (ab Woche 2)
  antwort_schwierig     text        not null default '',  -- 3. Was hat es schwierig gemacht?
  antwort_aufgefallen   text        not null default '',  -- 4. Was ist mir aufgefallen?
  antwort_aendern       text        not null default '',  -- 5. Was ändere ich nächste Woche?
  kernaussage           text        not null default '',
  sprachmemo_datei      text        not null default '',
  zitat_idee            text        not null default '',
  nachgetragen          boolean     not null default false,
  erstellt_am           timestamptz not null default now(),
  geaendert_am          timestamptz not null default now(),
  test                  boolean     not null default false,
  geloescht             boolean     not null default false,
  primary key (person, woche)
);

-- 3) Zugriff nur mit Zugangscode -------------------------------------
do $$
declare t text;
begin
  foreach t in array array['tageseintraege', 'ausloeser', 'strategie_ereignisse', 'wochenreflexionen'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "nur mit Zugangscode" on public.%I', t);
    execute format('create policy "nur mit Zugangscode" on public.%I for all to anon, authenticated using (public.zugang_ok()) with check (public.zugang_ok())', t);
    execute format('grant select, insert, update, delete on public.%I to anon, authenticated', t);
  end loop;
end $$;

-- Zugangscode später ändern:
--   update privat.einstellungen set wert = 'NEUER-CODE' where schluessel = 'zugangscode';
