-- =============================================================================
-- ROOMSTORED / NOIR STAY - SUPABASE DATABASE SCHEMA
-- Run this entire script in Supabase Dashboard -> SQL Editor -> New Query
-- =============================================================================

-- Enable pgcrypto for gen_random_uuid()
create extension if not exists "pgcrypto";

-- =============================================================================
-- 1. TABLES
-- =============================================================================

-- 1.1 Profiles table (linked 1:1 with auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  phone text not null default '',
  email text not null default '',
  avatar_url text,
  role text not null default 'user' check (role in ('user', 'admin')),
  created_at timestamptz not null default timezone('utc'::text, now()),
  updated_at timestamptz not null default timezone('utc'::text, now())
);

-- 1.2 Rooms table
create table if not exists public.rooms (
  id uuid primary key default gen_random_uuid(),
  room_code text not null,
  title text not null,
  price integer not null check (price >= 0),
  deposit integer not null default 0 check (deposit >= 0),
  address text not null,
  district text not null,
  ward text not null default '',
  room_type text not null default 'Phòng',
  area numeric(6, 1) not null default 20 check (area > 0),
  status text not null default 'available' check (status in ('available', 'deposited')),
  description text not null default '',
  amenities text[] not null default '{}',
  images text[] not null default '{}',
  service_fees jsonb not null default '{
    "electricity": "3.800 đ/kWh",
    "water": "100.000 đ/người/tháng",
    "parking": "120.000 đ/xe/tháng",
    "trash": "30.000 đ/phòng/tháng",
    "wifi": "Miễn phí"
  }'::jsonb,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default timezone('utc'::text, now()),
  updated_at timestamptz not null default timezone('utc'::text, now())
);

-- 1.3 Bookings table (viewing appointments)
create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms (id) on delete cascade,
  user_id uuid references public.profiles (id) on delete set null,
  customer_name text not null,
  customer_phone text not null,
  customer_email text not null default '',
  viewing_date date not null,
  time_slot text not null check (time_slot in ('09:00', '11:00', '14:00', '16:00', '18:30', '20:00')),
  note text not null default '',
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'cancelled')),
  created_at timestamptz not null default timezone('utc'::text, now()),
  updated_at timestamptz not null default timezone('utc'::text, now())
);

-- =============================================================================
-- 2. INDEXES
-- =============================================================================

create index if not exists idx_rooms_status on public.rooms (status);
create index if not exists idx_rooms_district on public.rooms (district);
create index if not exists idx_rooms_price on public.rooms (price);
create index if not exists idx_rooms_created_at on public.rooms (created_at desc);

create index if not exists idx_bookings_user_id on public.bookings (user_id);
create index if not exists idx_bookings_room_id on public.bookings (room_id);
create index if not exists idx_bookings_viewing_date on public.bookings (viewing_date);
create index if not exists idx_bookings_status on public.bookings (status);

-- =============================================================================
-- 3. HELPER FUNCTIONS & TRIGGERS
-- =============================================================================

-- 3.1 Auto-update updated_at timestamp
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc'::text, now());
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.handle_updated_at();

drop trigger if exists trg_rooms_updated_at on public.rooms;
create trigger trg_rooms_updated_at
  before update on public.rooms
  for each row execute function public.handle_updated_at();

drop trigger if exists trg_bookings_updated_at on public.bookings;
create trigger trg_bookings_updated_at
  before update on public.bookings
  for each row execute function public.handle_updated_at();

-- 3.2 Security-definer helper to check admin role without RLS recursion
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
  );
$$;

-- 3.3 Auto-create profile row when a new user registers via Supabase Auth
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, phone, email, avatar_url, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', ''),
    coalesce(new.raw_user_meta_data ->> 'phone', ''),
    coalesce(new.email, ''),
    new.raw_user_meta_data ->> 'avatar_url',
    'user'
  )
  on conflict (id) do update set
    full_name = case
      when public.profiles.full_name = '' then excluded.full_name
      else public.profiles.full_name
    end,
    phone = case
      when public.profiles.phone = '' then excluded.phone
      else public.profiles.phone
    end,
    email = coalesce(nullif(excluded.email, ''), public.profiles.email),
    avatar_url = coalesce(excluded.avatar_url, public.profiles.avatar_url);

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- =============================================================================
-- 4. GRANTS & ROW LEVEL SECURITY (RLS)
-- =============================================================================

grant usage on schema public to anon, authenticated, service_role;
grant all on public.profiles, public.rooms, public.bookings to service_role;
grant select on public.rooms to anon, authenticated;
grant insert, update, delete on public.rooms to authenticated;
grant select, insert, update on public.profiles to authenticated;
grant select, insert, update, delete on public.bookings to authenticated;
grant insert on public.bookings to anon;

alter table public.profiles enable row level security;
alter table public.rooms enable row level security;
alter table public.bookings enable row level security;

-- 4.1 PROFILES policies
drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id or public.is_admin());

drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id and role = 'user');

drop policy if exists "Users can update own profile without escalating role" on public.profiles;
create policy "Users can update own profile without escalating role"
  on public.profiles for update
  using (auth.uid() = id)
  with check (
    auth.uid() = id
    and role = (select p.role from public.profiles p where p.id = auth.uid())
  );

drop policy if exists "Admins can update any profile" on public.profiles;
create policy "Admins can update any profile"
  on public.profiles for update
  using (public.is_admin())
  with check (public.is_admin());

-- 4.2 ROOMS policies
drop policy if exists "Anyone can view rooms" on public.rooms;
create policy "Anyone can view rooms"
  on public.rooms for select
  to anon, authenticated
  using (true);

drop policy if exists "Admins can insert rooms" on public.rooms;
create policy "Admins can insert rooms"
  on public.rooms for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "Admins can update rooms" on public.rooms;
create policy "Admins can update rooms"
  on public.rooms for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins can delete rooms" on public.rooms;
create policy "Admins can delete rooms"
  on public.rooms for delete
  to authenticated
  using (public.is_admin());

-- 4.3 BOOKINGS policies
drop policy if exists "Users view own bookings and admins view all" on public.bookings;
create policy "Users view own bookings and admins view all"
  on public.bookings for select
  to authenticated
  using (auth.uid() = user_id or public.is_admin());

drop policy if exists "Authenticated users and guests can create bookings" on public.bookings;
create policy "Authenticated users and guests can create bookings"
  on public.bookings for insert
  to anon, authenticated
  with check (
    (auth.uid() is not null and user_id = auth.uid())
    or (auth.uid() is null and user_id is null)
  );

drop policy if exists "Users can cancel own pending bookings" on public.bookings;
create policy "Users can cancel own pending bookings"
  on public.bookings for update
  to authenticated
  using (auth.uid() = user_id and status = 'pending')
  with check (auth.uid() = user_id and status = 'cancelled');

drop policy if exists "Admins can update all bookings" on public.bookings;
create policy "Admins can update all bookings"
  on public.bookings for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins can delete bookings" on public.bookings;
create policy "Admins can delete bookings"
  on public.bookings for delete
  to authenticated
  using (public.is_admin());

-- =============================================================================
-- 5. STORAGE BUCKET & POLICIES (room-images)
-- =============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'room-images',
  'room-images',
  true,
  5242880, -- 5MB per image
  array['image/jpeg', 'image/png', 'image/webp', 'image/avif']
)
on conflict (id) do update set
  public = true,
  file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/avif'];

drop policy if exists "Public can view room images" on storage.objects;
create policy "Public can view room images"
  on storage.objects for select
  using (bucket_id = 'room-images');

drop policy if exists "Admins can upload room images" on storage.objects;
create policy "Admins can upload room images"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'room-images' and public.is_admin());

drop policy if exists "Admins can update room images" on storage.objects;
create policy "Admins can update room images"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'room-images' and public.is_admin())
  with check (bucket_id = 'room-images' and public.is_admin());

drop policy if exists "Admins can delete room images" on storage.objects;
create policy "Admins can delete room images"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'room-images' and public.is_admin());

-- =============================================================================
-- 6. PROMOTE AN ACCOUNT TO ADMIN (run manually after signing up)
-- =============================================================================
-- update public.profiles
-- set role = 'admin'
-- where email = 'admin@yourdomain.com';
