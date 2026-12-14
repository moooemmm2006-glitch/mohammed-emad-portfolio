-- =====================================================================
-- Coach Fathy Khaled — Supabase schema
-- Paste this whole file in Supabase → SQL Editor → Run (once).
-- Security model:
--   * The coach signs in (Supabase Auth). RLS lets a coach see only rows they own.
--   * Clients never sign in. They open client.html?code=XXXX and the two
--     SECURITY DEFINER functions below return / accept data for that code only.
-- =====================================================================

create table if not exists public.clients (
  id             uuid primary key default gen_random_uuid(),
  coach_id       uuid not null default auth.uid() references auth.users(id) on delete cascade,
  code           text not null unique check (char_length(code) >= 6),
  name           text not null,
  phone          text,
  gender         text default 'm',
  age            int,
  height_cm      numeric,
  activity       text default 'med',
  status         text default 'active',
  goal           text default 'cut',
  start_date     date not null default current_date,
  months         int default 5,
  start_weight   numeric,
  target_weight  numeric,
  start_waist    numeric,
  start_chest    numeric,
  start_arm      numeric,
  start_hips     numeric,
  start_fat      numeric,
  calories       int,
  protein        int,
  carbs          int,
  fats           int,
  training_plan  text,
  meals_plan     text,
  tips           text,
  private_notes  text,
  created_at     timestamptz not null default now()
);

create table if not exists public.checkins (
  id           uuid primary key default gen_random_uuid(),
  coach_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  client_id    uuid not null references public.clients(id) on delete cascade,
  week_no      int not null check (week_no between 1 and 520),
  date         date not null default current_date,
  weight       numeric,
  waist        numeric,
  chest        numeric,
  arm          numeric,
  hips         numeric,
  body_fat     numeric,
  workouts     int,
  adherence    int,
  energy       int,
  sleep        numeric,
  client_note  text check (char_length(client_note) <= 1000),
  coach_note   text,
  source       text default 'coach',
  created_at   timestamptz not null default now(),
  unique (client_id, week_no)
);
create index if not exists checkins_client_idx on public.checkins(client_id);

alter table public.clients  enable row level security;
alter table public.checkins enable row level security;

drop policy if exists "coach owns clients" on public.clients;
create policy "coach owns clients" on public.clients
  for all to authenticated using (coach_id = auth.uid()) with check (coach_id = auth.uid());

drop policy if exists "coach owns checkins" on public.checkins;
create policy "coach owns checkins" on public.checkins
  for all to authenticated
  using (coach_id = auth.uid())
  with check (coach_id = auth.uid()
              and exists (select 1 from public.clients c where c.id = client_id and c.coach_id = auth.uid()));

-- ---------- client portal: read ----------
create or replace function public.portal_get(p_code text)
returns json language sql stable security definer set search_path = public as $$
  select json_build_object(
    'client', (to_jsonb(c) - 'private_notes' - 'coach_id' - 'phone'),
    'checkins', coalesce((select json_agg(to_jsonb(k) - 'coach_id' order by k.week_no)
                          from public.checkins k where k.client_id = c.id), '[]'::json)
  )
  from public.clients c
  where c.code = upper(p_code);
$$;

-- ---------- client portal: weekly check-in (one per week, client can edit it) ----------
create or replace function public.portal_checkin(p_code text, p_data json)
returns void language plpgsql security definer set search_path = public as $$
declare
  c  public.clients%rowtype;
  wk int;
begin
  select * into c from public.clients where code = upper(p_code);
  if not found then raise exception 'كود غير صحيح'; end if;
  if c.status = 'paused' then raise exception 'الاشتراك متوقف — كلّم الكوتش'; end if;
  wk := greatest(1, ((current_date - c.start_date) / 7) + 1);

  insert into public.checkins (coach_id, client_id, week_no, date, weight, waist, chest, arm, hips, body_fat,
                               workouts, adherence, energy, sleep, client_note, source)
  values (c.coach_id, c.id, wk, current_date,
          nullif(p_data->>'weight','')::numeric, nullif(p_data->>'waist','')::numeric,
          nullif(p_data->>'chest','')::numeric, nullif(p_data->>'arm','')::numeric,
          nullif(p_data->>'hips','')::numeric, nullif(p_data->>'body_fat','')::numeric,
          nullif(p_data->>'workouts','')::int, nullif(p_data->>'adherence','')::int,
          nullif(p_data->>'energy','')::int, nullif(p_data->>'sleep','')::numeric,
          left(p_data->>'client_note', 1000), 'client')
  on conflict (client_id, week_no) do update set
    date = excluded.date, weight = excluded.weight, waist = excluded.waist, chest = excluded.chest,
    arm = excluded.arm, hips = excluded.hips, body_fat = excluded.body_fat, workouts = excluded.workouts,
    adherence = excluded.adherence, energy = excluded.energy, sleep = excluded.sleep,
    client_note = excluded.client_note, source = 'client';
    -- coach_note is kept as is
end;
$$;

revoke all on function public.portal_get(text) from public;
revoke all on function public.portal_checkin(text, json) from public;
grant execute on function public.portal_get(text) to anon, authenticated;
grant execute on function public.portal_checkin(text, json) to anon, authenticated;

-- ---------- site content (admin.html): texts, prices, photo ----------
-- Everyone can read it (the home page shows it); only the signed-in coach can change it.
-- Safe to run again if you already ran the file before.
create table if not exists public.site_content (
  id          int primary key default 1 check (id = 1),
  data        jsonb not null default '{}'::jsonb,
  updated_at  timestamptz not null default now()
);
alter table public.site_content enable row level security;

drop policy if exists "anyone reads site" on public.site_content;
create policy "anyone reads site" on public.site_content
  for select to anon, authenticated using (true);

drop policy if exists "coach edits site" on public.site_content;
create policy "coach edits site" on public.site_content
  for all to authenticated using (true) with check (true);

grant select on public.site_content to anon;
grant select, insert, update on public.site_content to authenticated;
