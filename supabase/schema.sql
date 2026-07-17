-- ============================================================
-- Chronovlog Supabase schema
-- Run this in Supabase SQL Editor (Project > SQL Editor > New query)
-- ============================================================

-- 1. PROFILES ---------------------------------------------------
create table if not exists profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text unique not null,
  avatar_url text,
  created_at timestamptz not null default now()
);

alter table profiles enable row level security;

create policy "Profiles are viewable by authenticated users"
  on profiles for select
  to authenticated
  using (true);

create policy "Users can insert their own profile"
  on profiles for insert
  to authenticated
  with check (auth.uid() = id);

create policy "Users can update their own profile"
  on profiles for update
  to authenticated
  using (auth.uid() = id);

-- Auto-create a profile row when a new auth user signs up
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, username)
  values (new.id, 'user_' || substr(new.id::text, 1, 8));
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 2. CIRCLES ------------------------------------------------------
create table if not exists circles (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  join_code text unique not null,
  created_by uuid not null references profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists circle_members (
  circle_id uuid not null references circles (id) on delete cascade,
  user_id uuid not null references profiles (id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (circle_id, user_id)
);

alter table circles enable row level security;
alter table circle_members enable row level security;

-- You can see a circle only if you're a member of it
create policy "Members can view their circles"
  on circles for select
  to authenticated
  using (
    exists (
      select 1 from circle_members
      where circle_members.circle_id = circles.id
        and circle_members.user_id = auth.uid()
    )
  );

create policy "Authenticated users can create circles"
  on circles for insert
  to authenticated
  with check (auth.uid() = created_by);

create policy "Members can view membership rows for their circles"
  on circle_members for select
  to authenticated
  using (
    user_id = auth.uid()
    or circle_id in (
      select circle_id from circle_members where user_id = auth.uid()
    )
  );

create policy "Users can join a circle for themselves"
  on circle_members for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "Users can leave a circle"
  on circle_members for delete
  to authenticated
  using (auth.uid() = user_id);

-- 3. LOGS (daily short clips) --------------------------------------
create table if not exists logs (
  id uuid primary key default gen_random_uuid(),
  circle_id uuid not null references circles (id) on delete cascade,
  user_id uuid not null references profiles (id) on delete cascade,
  video_url text not null,
  duration_seconds numeric not null default 0,
  created_at timestamptz not null default now()
);

alter table logs enable row level security;

create policy "Circle members can view logs"
  on logs for select
  to authenticated
  using (
    exists (
      select 1 from circle_members
      where circle_members.circle_id = logs.circle_id
        and circle_members.user_id = auth.uid()
    )
  );

create policy "Circle members can post logs"
  on logs for insert
  to authenticated
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from circle_members
      where circle_members.circle_id = logs.circle_id
        and circle_members.user_id = auth.uid()
    )
  );

create policy "Authors can delete their own logs"
  on logs for delete
  to authenticated
  using (auth.uid() = user_id);

-- 4. ZIPS (right-now photo moments) --------------------------------
create table if not exists zips (
  id uuid primary key default gen_random_uuid(),
  circle_id uuid not null references circles (id) on delete cascade,
  user_id uuid not null references profiles (id) on delete cascade,
  image_url text not null,
  created_at timestamptz not null default now()
);

alter table zips enable row level security;

create policy "Circle members can view zips"
  on zips for select
  to authenticated
  using (
    exists (
      select 1 from circle_members
      where circle_members.circle_id = zips.circle_id
        and circle_members.user_id = auth.uid()
    )
  );

create policy "Circle members can post zips"
  on zips for insert
  to authenticated
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from circle_members
      where circle_members.circle_id = zips.circle_id
        and circle_members.user_id = auth.uid()
    )
  );

-- 5. COMMENTS ---------------------------------------------------
create table if not exists comments (
  id uuid primary key default gen_random_uuid(),
  log_id uuid not null references logs (id) on delete cascade,
  user_id uuid not null references profiles (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 500),
  created_at timestamptz not null default now()
);

alter table comments enable row level security;

create policy "Circle members can view comments on visible logs"
  on comments for select
  to authenticated
  using (
    exists (
      select 1 from logs
      join circle_members on circle_members.circle_id = logs.circle_id
      where logs.id = comments.log_id
        and circle_members.user_id = auth.uid()
    )
  );

create policy "Circle members can comment on visible logs"
  on comments for insert
  to authenticated
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from logs
      join circle_members on circle_members.circle_id = logs.circle_id
      where logs.id = comments.log_id
        and circle_members.user_id = auth.uid()
    )
  );

-- 6. STORAGE BUCKETS -------------------------------------------------
-- Run these once, or create the buckets from Storage UI:
--   "logs" (private) and "zips" (private)
insert into storage.buckets (id, name, public)
values ('logs', 'logs', false)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('zips', 'zips', false)
on conflict (id) do nothing;

-- Storage policies: any authenticated user can upload to their own folder
-- (folder path convention: {user_id}/{filename})
create policy "Users can upload their own log videos"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'logs' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "Circle members can read log videos"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'logs');

create policy "Users can upload their own zip images"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'zips' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "Circle members can read zip images"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'zips');

-- 7. HELPER: generate a short unique join code -----------------------
create or replace function public.generate_join_code()
returns text as $$
declare
  chars text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; -- no ambiguous chars
  result text := '';
  i int;
begin
  for i in 1..6 loop
    result := result || substr(chars, floor(random() * length(chars) + 1)::int, 1);
  end loop;
  return result;
end;
$$ language plpgsql;
