-- HalolQadam · Supabase sxemasi
-- Supabase loyihasida SQL Editor'da bir marta ishga tushiring.
-- Bu fayl "episodes" Storage bucket'ini ham yaratadi.

-- 1) Storage bucket: "episodes"
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'episodes',
  'episodes',
  true,
  524288000,
  array['video/mp4', 'video/webm', 'video/quicktime', 'video/ogg', 'audio/mpeg', 'audio/wav', 'audio/mp4', 'audio/ogg']
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Faqat admin "episodes" bucket'iga fayl yuklay oladi (service_role kaliti bilan serverdan yuklashda RLS chetlab o'tiladi).
create policy "episodes_public_read"
  on storage.objects for select
  using (bucket_id = 'episodes');

create policy "episodes_admin_write"
  on storage.objects for insert
  with check (
    bucket_id = 'episodes'
    and exists (
      select 1 from public.user_roles r
      where r.user_id = auth.uid() and r.role = 'ADMIN'
    )
  );

-- 2) Jadvallar
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null,
  email text unique,
  phone text unique,
  created_at timestamptz not null default now()
);

create table if not exists public.user_roles (
  user_id uuid not null references public.profiles (id) on delete cascade,
  role text not null check (role in ('CHILD', 'PARENT', 'TEACHER', 'ADMIN')),
  primary key (user_id, role)
);

create table if not exists public.kindergartens (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  district text not null,
  type text not null check (type in ('PRIVATE', 'PUBLIC')),
  invite_code text unique not null,
  created_at timestamptz not null default now()
);

create table if not exists public.groups (
  id uuid primary key default gen_random_uuid(),
  kindergarten_id uuid not null references public.kindergartens (id) on delete cascade,
  name text not null,
  teacher_id uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.child_profiles (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid references public.profiles (id) on delete cascade,
  user_id uuid references public.profiles (id) on delete set null,
  group_id uuid references public.groups (id) on delete set null,
  nickname text not null,
  age int not null check (age between 3 and 7),
  avatar_id text not null default 'star',
  stars_count int not null default 0,
  screen_limit_min int not null default 20 check (screen_limit_min between 5 and 120),
  created_at timestamptz not null default now()
);

create table if not exists public.episodes (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  topic text not null check (topic in ('HONESTY', 'FAIRNESS', 'QUEUE', 'PROPERTY')),
  age_min int not null default 3,
  age_max int not null default 7,
  base_video_url text,
  choice_a_label text not null,
  choice_a_video_url text,
  choice_b_label text not null,
  choice_b_video_url text,
  pause_at_sec int not null default 12,
  fair_option text not null default 'A' check (fair_option in ('A', 'B')),
  parent_questions_json jsonb not null default '[]'::jsonb,
  home_task_text text not null default '',
  cover_image text,
  is_published boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.attempts (
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references public.child_profiles (id) on delete cascade,
  episode_id uuid not null references public.episodes (id) on delete cascade,
  chosen_option text not null check (chosen_option in ('A', 'B')),
  is_fair boolean not null,
  stars_earned int not null default 1,
  created_at timestamptz not null default now()
);

create table if not exists public.game_scores (
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references public.child_profiles (id) on delete cascade,
  game_key text not null,
  score int not null,
  max_score int not null,
  created_at timestamptz not null default now()
);

create table if not exists public.share_links (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  episode_id uuid references public.episodes (id) on delete set null,
  token text unique not null,
  expires_at timestamptz not null,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.partner_requests (
  id uuid primary key default gen_random_uuid(),
  org_name text not null,
  contact_name text not null,
  email text not null,
  phone text,
  org_type text not null,
  message text,
  status text not null default 'NEW',
  created_at timestamptz not null default now()
);

create table if not exists public.audit_log (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles (id) on delete set null,
  actor_name text,
  action text not null,
  entity text not null,
  entity_id text,
  details text,
  created_at timestamptz not null default now()
);

-- 3) Row Level Security
alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.kindergartens enable row level security;
alter table public.groups enable row level security;
alter table public.child_profiles enable row level security;
alter table public.episodes enable row level security;
alter table public.attempts enable row level security;
alter table public.game_scores enable row level security;
alter table public.share_links enable row level security;
alter table public.partner_requests enable row level security;
alter table public.audit_log enable row level security;

create or replace function public.has_role(required_role text)
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.user_roles r
    where r.user_id = auth.uid() and r.role = required_role
  );
$$;

-- Profillar: har kim o'zini ko'radi, admin hammasini
create policy "profiles_self_read" on public.profiles for select using (id = auth.uid() or public.has_role('ADMIN'));
create policy "profiles_self_update" on public.profiles for update using (id = auth.uid());

-- Rollar: o'z roli ko'rinadi, faqat admin boshqaradi
create policy "roles_self_read" on public.user_roles for select using (user_id = auth.uid() or public.has_role('ADMIN'));
create policy "roles_admin_write" on public.user_roles for all using (public.has_role('ADMIN')) with check (public.has_role('ADMIN'));

-- Bog'chalar va guruhlar: tizimga kirgan foydalanuvchilar o'qiydi, admin boshqaradi
create policy "kindergartens_read" on public.kindergartens for select using (auth.uid() is not null);
create policy "kindergartens_admin_write" on public.kindergartens for all using (public.has_role('ADMIN')) with check (public.has_role('ADMIN'));
create policy "groups_read" on public.groups for select using (auth.uid() is not null);
create policy "groups_admin_write" on public.groups for all using (public.has_role('ADMIN')) with check (public.has_role('ADMIN'));

-- Bolalar: faqat ota-ona, tarbiyachi (o'z guruhi) va admin ko'radi
create policy "children_read" on public.child_profiles for select using (
  parent_id = auth.uid()
  or user_id = auth.uid()
  or public.has_role('ADMIN')
  or (public.has_role('TEACHER') and group_id in (select id from public.groups where teacher_id = auth.uid()))
);
create policy "children_parent_write" on public.child_profiles for all using (parent_id = auth.uid()) with check (parent_id = auth.uid());
create policy "children_admin_write" on public.child_profiles for all using (public.has_role('ADMIN')) with check (public.has_role('ADMIN'));

-- Epizodlar: nashr qilinganlari hammaga ochiq, admin boshqaradi
create policy "episodes_public_read" on public.episodes for select using (is_published = true or public.has_role('ADMIN'));
create policy "episodes_admin_write" on public.episodes for all using (public.has_role('ADMIN')) with check (public.has_role('ADMIN'));

-- Urinishlar va o'yin natijalari: o'z farzandi / o'z guruhi / admin
create policy "attempts_read" on public.attempts for select using (
  public.has_role('ADMIN')
  or child_id in (
    select c.id from public.child_profiles c
    where c.parent_id = auth.uid() or c.user_id = auth.uid()
       or (public.has_role('TEACHER') and c.group_id in (select id from public.groups where teacher_id = auth.uid()))
  )
);
create policy "attempts_insert" on public.attempts for insert with check (auth.uid() is not null);

create policy "game_scores_read" on public.game_scores for select using (
  public.has_role('ADMIN')
  or child_id in (
    select c.id from public.child_profiles c
    where c.parent_id = auth.uid() or c.user_id = auth.uid()
       or (public.has_role('TEACHER') and c.group_id in (select id from public.groups where teacher_id = auth.uid()))
  )
);
create policy "game_scores_insert" on public.game_scores for insert with check (auth.uid() is not null);

-- Ulashish havolalari: tarbiyachi o'z guruhi uchun yaratadi, havola tokeni orqali o'qiladi
create policy "share_links_read" on public.share_links for select using (true);
create policy "share_links_teacher_write" on public.share_links for insert with check (
  public.has_role('TEACHER') and group_id in (select id from public.groups where teacher_id = auth.uid())
);

-- Hamkorlik arizalari: hamma yuboradi, faqat admin o'qiydi
create policy "partner_requests_insert" on public.partner_requests for insert with check (true);
create policy "partner_requests_admin_read" on public.partner_requests for select using (public.has_role('ADMIN'));

-- Audit jurnali: faqat admin o'qiydi, yozuvlar serverdan qo'shiladi
create policy "audit_admin_read" on public.audit_log for select using (public.has_role('ADMIN'));
create policy "audit_admin_insert" on public.audit_log for insert with check (public.has_role('ADMIN'));
