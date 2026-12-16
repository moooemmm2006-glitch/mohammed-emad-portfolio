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

-- Newer Supabase projects don't give the API access to new tables automatically.
-- RLS above still limits every row to its own coach.
grant select, insert, update, delete on public.clients  to authenticated;
grant select, insert, update, delete on public.checkins to authenticated;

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

-- ---------- public "clients" section on the home page ----------
-- The coach chooses who appears (show_public) and the name shown (public_name, e.g. "Ahmed M.").
-- The public sees only: shown name, goal, start date, plan length and the weight CHANGE.
-- Never the full name, phone, weights, plans or notes. Each client page stays behind its password (code).
-- Safe to run again.
alter table public.clients add column if not exists show_public boolean not null default false;
alter table public.clients add column if not exists public_name text;
alter table public.clients drop constraint if exists clients_public_name_len;
alter table public.clients add constraint clients_public_name_len check (public_name is null or char_length(public_name) <= 40);

create or replace function public.public_clients()
returns json language sql stable security definer set search_path = public as $$
  select json_build_object(
    'total', (select count(*) from public.clients where status <> 'paused'),
    'list', coalesce((
      select json_agg(x order by x.created_at)
      from (
        select c.id,
               coalesce(nullif(trim(c.public_name), ''), split_part(trim(c.name), ' ', 1)) as name,
               c.goal, c.start_date, c.months, c.created_at,
               round(((select k.weight from public.checkins k
                       where k.client_id = c.id and k.weight is not null
                       order by k.week_no desc limit 1) - c.start_weight)::numeric, 1) as change
        from public.clients c
        where c.show_public
      ) x), '[]'::json)
  );
$$;
revoke all on function public.public_clients() from public;
grant execute on function public.public_clients() to anon, authenticated;

-- ---------- PDF plans: diet + workout files per client ----------
-- Safe to run again. Adds 4 columns and a "plans" storage bucket for PDF files.
alter table public.clients add column if not exists diet_pdf         text;
alter table public.clients add column if not exists diet_pdf_name    text;
alter table public.clients add column if not exists workout_pdf      text;
alter table public.clients add column if not exists workout_pdf_name text;

-- Files get long random names, so only someone who has the client's page (password) sees the link.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('plans', 'plans', true, 20971520, array['application/pdf'])
on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- The signed-in coach can upload / replace / delete files only inside their own folder.
drop policy if exists "plans: coach read"   on storage.objects;
drop policy if exists "plans: coach upload" on storage.objects;
drop policy if exists "plans: coach update" on storage.objects;
drop policy if exists "plans: coach delete" on storage.objects;
create policy "plans: coach read"   on storage.objects for select to authenticated
  using (bucket_id = 'plans' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "plans: coach upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'plans' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "plans: coach update" on storage.objects for update to authenticated
  using (bucket_id = 'plans' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "plans: coach delete" on storage.objects for delete to authenticated
  using (bucket_id = 'plans' and (storage.foldername(name))[1] = auth.uid()::text);

-- ---------- Daily follow-up: what the client ate, drank and trained each day ----------
-- Safe to run again. One row per client per day; the client can edit today's (or a recent) day.
create table if not exists public.daily_logs (
  id          uuid primary key default gen_random_uuid(),
  coach_id    uuid not null references auth.users(id) on delete cascade,
  client_id   uuid not null references public.clients(id) on delete cascade,
  date        date not null default current_date,
  breakfast   text check (char_length(breakfast) <= 600),
  lunch       text check (char_length(lunch)     <= 600),
  dinner      text check (char_length(dinner)    <= 600),
  snacks      text check (char_length(snacks)    <= 600),
  water       numeric check (water between 0 and 15),
  workout     text check (char_length(workout)   <= 600),
  sets        text check (char_length(sets)      <= 1000),
  note        text check (char_length(note)      <= 1000),
  photos      boolean not null default false,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (client_id, date)
);
create index if not exists daily_logs_client_idx on public.daily_logs(client_id, date desc);
alter table public.daily_logs enable row level security;
drop policy if exists "coach owns daily logs" on public.daily_logs;
create policy "coach owns daily logs" on public.daily_logs
  for all to authenticated using (coach_id = auth.uid()) with check (coach_id = auth.uid());
grant select, insert, update, delete on public.daily_logs to authenticated;

-- client page: read own last 30 days
create or replace function public.portal_daily_get(p_code text)
returns json language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(to_jsonb(d) - 'coach_id' order by d.date desc), '[]'::json)
  from (select d.* from public.daily_logs d join public.clients c on c.id = d.client_id
        where c.code = upper(p_code) order by d.date desc limit 30) d;
$$;

-- client page: save one day (today or up to 7 days back)
create or replace function public.portal_daily_save(p_code text, p_data json)
returns void language plpgsql security definer set search_path = public as $$
declare
  c  public.clients%rowtype;
  dt date;
begin
  select * into c from public.clients where code = upper(p_code);
  if not found then raise exception 'كود غير صحيح'; end if;
  if c.status = 'paused' then raise exception 'الاشتراك متوقف — كلّم الكوتش'; end if;
  dt := coalesce(nullif(p_data->>'date','')::date, current_date);
  if dt > current_date + 1 or dt < current_date - 7 then raise exception 'التاريخ لازم يكون خلال آخر أسبوع'; end if;

  insert into public.daily_logs (coach_id, client_id, date, breakfast, lunch, dinner, snacks, water, workout, sets, note, photos)
  values (c.coach_id, c.id, dt,
          left(p_data->>'breakfast', 600), left(p_data->>'lunch', 600), left(p_data->>'dinner', 600),
          left(p_data->>'snacks', 600), nullif(p_data->>'water','')::numeric,
          left(p_data->>'workout', 600), left(p_data->>'sets', 1000), left(p_data->>'note', 1000),
          coalesce((p_data->>'photos')::boolean, false))
  on conflict (client_id, date) do update set
    breakfast = excluded.breakfast, lunch = excluded.lunch, dinner = excluded.dinner, snacks = excluded.snacks,
    water = excluded.water, workout = excluded.workout, sets = excluded.sets, note = excluded.note,
    photos = excluded.photos, updated_at = now();
end;
$$;

revoke all on function public.portal_daily_get(text) from public;
revoke all on function public.portal_daily_save(text, json) from public;
grant execute on function public.portal_daily_get(text) to anon, authenticated;
grant execute on function public.portal_daily_save(text, json) to anon, authenticated;
