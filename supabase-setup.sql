-- Kjør denne SQL-en i Supabase SQL Editor (Database > SQL Editor)
-- Dette oppretter alle tabeller og aktiverer sanntidssynkronisering

-- 1. Brukere
create table if not exists users (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  color text not null default '#2E6B4F',
  created_at timestamptz default now()
);

-- 2. Sponsorer
create table if not exists sponsors (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  orgnr text default '',
  contact text default '',
  email text default '',
  phone text default '',
  region text default 'Namdalen',
  amount text default '',
  status text default 'ny',
  notes text default '',
  address text default '',
  industry text default '',
  added_by uuid references users(id),
  created_at timestamptz default now()
);

-- 3. Aktivitetslogg
create table if not exists activity_log (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references users(id),
  action text not null,
  created_at timestamptz default now()
);

-- 4. Aktiver Row Level Security (kreves av Supabase)
alter table users enable row level security;
alter table sponsors enable row level security;
alter table activity_log enable row level security;

-- 5. Tillat alle operasjoner (enkel app uten autentisering)
create policy "Alle kan lese users" on users for select using (true);
create policy "Alle kan opprette users" on users for insert with check (true);

create policy "Alle kan lese sponsors" on sponsors for select using (true);
create policy "Alle kan opprette sponsors" on sponsors for insert with check (true);
create policy "Alle kan oppdatere sponsors" on sponsors for update using (true);
create policy "Alle kan slette sponsors" on sponsors for delete using (true);

create policy "Alle kan lese activity_log" on activity_log for select using (true);
create policy "Alle kan opprette activity_log" on activity_log for insert with check (true);

-- 6. Aktiver Realtime for alle tabeller
alter publication supabase_realtime add table users;
alter publication supabase_realtime add table sponsors;
alter publication supabase_realtime add table activity_log;
