-- Run once in the Supabase SQL editor. Safe to run again.

create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  is_admin boolean not null default false
);

create table if not exists public.cvs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  title text not null default 'Untitled CV' check (char_length(title) <= 120),
  template_id text not null default 'minimalist',
  data jsonb not null check (pg_column_size(data) < 300000),
  updated_at timestamptz not null default now()
);
create index if not exists cvs_user_idx on public.cvs (user_id, updated_at desc);

-- A catalogue entry points at a renderer in code (src/templates) and adds presentation settings.
create table if not exists public.templates (
  id text primary key check (id ~ '^[a-z0-9-]{2,40}$'),
  renderer text not null,
  name text not null,
  category text not null,
  description text not null default '',
  accent text not null check (accent ~ '^#[0-9a-fA-F]{6}$'),
  thumbnail text check (thumbnail is null or (thumbnail like 'data:image/%' and char_length(thumbnail) < 200000)),
  is_active boolean not null default true,
  is_default boolean not null default false,
  sort_order int not null default 0
);
create unique index if not exists templates_one_default on public.templates (is_default) where is_default;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.profiles where id = auth.uid() and is_admin) $$;

-- Switches the default in one transaction.
create or replace function public.set_default_template(target text) returns void
language plpgsql security invoker set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  update public.templates set is_default = false where is_default;
  update public.templates set is_default = true, is_active = true where id = target;
end $$;

alter table public.profiles enable row level security;
alter table public.cvs enable row level security;
alter table public.templates enable row level security;

drop policy if exists "read own profile" on public.profiles;
create policy "read own profile" on public.profiles for select using (id = auth.uid());

drop policy if exists "own cvs" on public.cvs;
create policy "own cvs" on public.cvs for all using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "read active templates" on public.templates;
create policy "read active templates" on public.templates for select using (is_active or public.is_admin());
drop policy if exists "admin writes templates" on public.templates;
create policy "admin writes templates" on public.templates for all using (public.is_admin()) with check (public.is_admin());

grant usage on schema public to anon, authenticated;
grant select on public.templates to anon;
grant select, insert, update, delete on public.cvs, public.templates to authenticated;
grant select on public.profiles to authenticated;

insert into public.templates (id, renderer, name, category, description, accent, is_default, sort_order) values
  ('minimalist','minimalist','Minimalist','Minimal','Section names hang in a quiet left column. Lots of air.','#1f3bd6',true,1),
  ('corporate','corporate','Corporate','Professional','Centred masthead and ruled headings for banks and large firms.','#14365c',false,2),
  ('modern','modern','Modern','Professional','Two columns: contacts and skills on a tinted rail, the story beside it.','#0f6b5c',false,3),
  ('creative','creative','Creative','Creative','A poster-size name and a heavy spine. For design and brand roles.','#d9361e',false,4),
  ('academic','academic','Academic','Academic','Serif throughout, education first. For research and graduate study.','#6b1f2a',false,5),
  ('ats','ats','ATS-friendly','ATS','One column, standard headings, no decoration. Easy for screening software to read.','#000000',false,6)
on conflict (id) do nothing;

-- After you sign up in the app, make yourself the administrator:
-- insert into public.profiles (id, is_admin) select id, true from auth.users where email = 'you@example.com'
--   on conflict (id) do update set is_admin = true;
