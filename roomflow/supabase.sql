-- RoomFlow: قاعدة البيانات + حسابات الموظفين + سجل الحركات، مع تحديث لحظي.
-- شغّله في Supabase ← SQL Editor ← New query ← Run.
-- ينفع تشغّله أكتر من مرة من غير مشاكل.
--
-- ⚠️ أول حساب يتعمل من صفحة الدخول بيبقى "مدير" لوحده.
--    فاعمل حسابك إنت الأول، وبعدين باقي الموظفين.

-- ١) البيانات: الغرف والحجوزات وبيانات الشيفت
create table if not exists public.rf_docs (
  col  text not null check (col in ('rooms', 'stays', 'meta')),
  id   text not null,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (col, id)
);
alter table public.rf_docs drop constraint if exists rf_docs_col_check;
alter table public.rf_docs add constraint rf_docs_col_check check (col in ('rooms', 'stays', 'meta'));

-- ٢) الموظفين: كل حساب ليه اسم ودور
create table if not exists public.rf_staff (
  id         uuid primary key references auth.users (id) on delete cascade,
  name       text not null default '',
  login      text not null default '',
  role       text not null default 'pending'
             check (role in ('pending', 'admin', 'rec', 'hk', 'off')),
  last_seen  timestamptz,
  created_at timestamptz not null default now()
);

-- ٣) سجل الحركات: مين عمل إيه وإمتى
create table if not exists public.rf_log (
  id      bigint generated always as identity primary key,
  at      timestamptz not null default now(),
  by_id   uuid default auth.uid(),
  by_name text,
  msg     text not null
);

-- دور المستخدم اللي داخل دلوقتي
create or replace function public.rf_role() returns text
language sql stable security definer set search_path = public as $$
  select role from public.rf_staff where id = auth.uid()
$$;

-- أي حساب جديد بيتسجل كموظف "مستني موافقة"، وأول حساب خالص بيبقى مدير
create or replace function public.rf_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.rf_staff (id, name, login, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'name', ''),
    coalesce(new.email, ''),
    case when exists (select 1 from public.rf_staff where role = 'admin') then 'pending' else 'admin' end
  )
  on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists rf_on_signup on auth.users;
create trigger rf_on_signup after insert on auth.users
  for each row execute function public.rf_new_user();

-- "آخر ظهور": كل موظف بيحدّث وقته هو بس
create or replace function public.rf_touch() returns void
language sql security definer set search_path = public as $$
  update public.rf_staff set last_seen = now() where id = auth.uid()
$$;

-- ٤) الصلاحيات: محدش يشوف أو يعدّل حاجة غير الموظفين اللي المدير وافق عليهم
alter table public.rf_docs  enable row level security;
alter table public.rf_staff enable row level security;
alter table public.rf_log   enable row level security;

drop policy if exists "demo full access" on public.rf_docs;
drop policy if exists "staff read docs"  on public.rf_docs;
drop policy if exists "staff write docs" on public.rf_docs;
create policy "staff read docs" on public.rf_docs for select to authenticated
  using (public.rf_role() in ('admin', 'rec', 'hk'));
create policy "staff write docs" on public.rf_docs for all to authenticated
  using (public.rf_role() in ('admin', 'rec', 'hk'))
  with check (public.rf_role() in ('admin', 'rec', 'hk'));

drop policy if exists "see staff"          on public.rf_staff;
drop policy if exists "admin manages staff" on public.rf_staff;
create policy "see staff" on public.rf_staff for select to authenticated
  using (id = auth.uid() or public.rf_role() in ('admin', 'rec', 'hk'));
create policy "admin manages staff" on public.rf_staff for update to authenticated
  using (public.rf_role() = 'admin') with check (public.rf_role() = 'admin');

drop policy if exists "staff read log"  on public.rf_log;
drop policy if exists "staff write log" on public.rf_log;
create policy "staff read log" on public.rf_log for select to authenticated
  using (public.rf_role() in ('admin', 'rec', 'hk'));
create policy "staff write log" on public.rf_log for insert to authenticated
  with check (public.rf_role() in ('admin', 'rec', 'hk') and by_id = auth.uid());

revoke all on public.rf_docs, public.rf_staff, public.rf_log from anon;

-- ٥) التحديث اللحظي
do $$ begin
  alter publication supabase_realtime add table public.rf_docs;
exception when duplicate_object then null;
end $$;
do $$ begin
  alter publication supabase_realtime add table public.rf_staff;
exception when duplicate_object then null;
end $$;
