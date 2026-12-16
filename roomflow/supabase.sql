-- RoomFlow: جدول واحد بيشيل الغرف والحجوزات وبيانات الشيفت، مع تحديث لحظي.
-- شغّله مرة واحدة في Supabase ← SQL Editor ← New query ← Run.

create table if not exists public.rf_docs (
  col  text not null check (col in ('rooms', 'stays', 'meta')),
  id   text not null,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (col, id)
);

-- لو الجدول كان معمول قبل كده، ضيف نوع 'meta' (بيانات بداية الشيفت)
alter table public.rf_docs drop constraint if exists rf_docs_col_check;
alter table public.rf_docs add constraint rf_docs_col_check check (col in ('rooms', 'stays', 'meta'));

alter table public.rf_docs enable row level security;

-- ⚠️ وضع الديمو: أي حد معاه اللينك يقدر يقرا ويعدّل.
-- مينفعش يتحط فيه بيانات نزلاء حقيقية (تليفونات وباسبورات) بالشكل ده.
-- قبل أي فندق حقيقي لازم تسجيل دخول للموظفين وتغيير السياسة دي.
drop policy if exists "demo full access" on public.rf_docs;
create policy "demo full access" on public.rf_docs
  for all to anon, authenticated
  using (true) with check (true);

-- تشغيل التحديث اللحظي على الجدول
do $$ begin
  alter publication supabase_realtime add table public.rf_docs;
exception when duplicate_object then null;
end $$;
