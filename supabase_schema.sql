-- ─── Invoice App — Supabase Schema ─────────────────────────────────────────
-- Ausführen in: Supabase Dashboard > SQL Editor > New Query
-- Danach: Authentication > Policies prüfen (RLS muss aktiviert sein)

-- ── Extensions ──────────────────────────────────────────────────────────────
create extension if not exists "uuid-ossp";

-- ── Profiles ────────────────────────────────────────────────────────────────
-- Wird automatisch beim ersten Login angelegt (via Clerk user_id als string)
create table if not exists profiles (
  id          text primary key,           -- Clerk user_id (user_xxxx...)
  lang        text not null default 'de',
  invoice_count integer not null default 0,
  plan        text not null default 'free', -- free | solo | pro
  name        text,
  street      text,
  city        text,
  tax_id      text,
  email       text,
  phone       text,
  iban        text,
  bic         text,
  bank        text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

alter table profiles enable row level security;

create policy "profiles: own row only"
  on profiles for all
  using (id = requesting_user_id())
  with check (id = requesting_user_id());

-- ── Clients ─────────────────────────────────────────────────────────────────
create table if not exists clients (
  id          uuid primary key default uuid_generate_v4(),
  user_id     text not null references profiles(id) on delete cascade,
  name        text not null,
  email       text,
  phone       text,
  street      text,
  city        text,
  created_at  timestamptz not null default now()
);

alter table clients enable row level security;

create policy "clients: own rows only"
  on clients for all
  using (user_id = requesting_user_id())
  with check (user_id = requesting_user_id());

create index clients_user_id_idx on clients(user_id);

-- ── Invoices ─────────────────────────────────────────────────────────────────
create table if not exists invoices (
  id          uuid primary key default uuid_generate_v4(),
  user_id     text not null references profiles(id) on delete cascade,
  lang        text not null default 'de',
  number      text not null,
  invoice_date date,
  service_date date,
  payment_terms text,
  notes       text,
  klein       boolean not null default false,
  paid        boolean not null default false,
  net         numeric(12,2) not null default 0,
  vat         numeric(12,2) not null default 0,
  gross       numeric(12,2) not null default 0,
  -- Sender snapshot (denormalized — Profil kann sich ändern)
  sender_name   text,
  sender_street text,
  sender_city   text,
  sender_tax_id text,
  sender_email  text,
  sender_iban   text,
  sender_bic    text,
  sender_bank   text,
  -- Recipient snapshot
  recipient_name   text,
  recipient_street text,
  recipient_city   text,
  recipient_email  text,
  recipient_phone  text,
  -- Line items as JSONB array: [{id, description, qty, unit, unitPrice, vatRate}]
  items       jsonb not null default '[]',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

alter table invoices enable row level security;

create policy "invoices: own rows only"
  on invoices for all
  using (user_id = requesting_user_id())
  with check (user_id = requesting_user_id());

create index invoices_user_id_idx on invoices(user_id);
create index invoices_created_at_idx on invoices(user_id, created_at desc);

-- ── Receipts ─────────────────────────────────────────────────────────────────
create table if not exists receipts (
  id          uuid primary key default uuid_generate_v4(),
  user_id     text not null references profiles(id) on delete cascade,
  date        date,
  amount      numeric(12,2) not null default 0,
  category    text,
  note        text,
  img_url     text,         -- Supabase Storage URL (Sprint 4+)
  img_text    text,         -- OCR-Ergebnis (Sprint 4)
  created_at  timestamptz not null default now()
);

alter table receipts enable row level security;

create policy "receipts: own rows only"
  on receipts for all
  using (user_id = requesting_user_id())
  with check (user_id = requesting_user_id());

create index receipts_user_id_idx on receipts(user_id);
create index receipts_date_idx on receipts(user_id, date desc);

-- ── Helper function: get current Clerk user_id from JWT ──────────────────────
-- Clerk setzt den user_id als `sub` im JWT. Diese Funktion liest ihn aus.
create or replace function requesting_user_id()
returns text
language sql stable
as $$
  select nullif(
    current_setting('request.jwt.claims', true)::json->>'sub',
    ''
  )::text;
$$;

-- ── Updated_at Trigger ───────────────────────────────────────────────────────
create or replace function set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_updated_at before update on profiles
  for each row execute function set_updated_at();

create trigger invoices_updated_at before update on invoices
  for each row execute function set_updated_at();

-- ── Supabase Storage Bucket für Beleg-Bilder (Sprint 4) ─────────────────────
-- Manuell anlegen: Storage > New Bucket > "receipts" > Private
-- Dann diese Policy:
-- insert into storage.policies (name, bucket_id, operation, definition)
-- values ('receipts: own files', 'receipts', 'SELECT',
--   '(storage.foldername(name))[1] = requesting_user_id()');

-- ── Stripe fields (Sprint 5) ─────────────────────────────────────────────────
-- Run this after the initial schema if upgrading from Sprint 3
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS stripe_customer_id     text;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS stripe_subscription_id text;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS plan_updated_at        timestamptz;
