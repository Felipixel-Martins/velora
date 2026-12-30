-- VELORA — PostgreSQL (Supabase ou local)
create extension if not exists pgcrypto;

create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  username text unique not null,
  email text unique not null,
  password_hash text,
  google_sub text unique,
  avatar_url text,
  cover_url text,
  bio text,
  city text,
  state text,
  profile_type text not null default 'entusiasta'
    check (profile_type in ('proprietario','entusiasta','organizador','clube','oficina')),
  email_verified_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists vehicles (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references users(id) on delete cascade,
  name text not null, brand text, model text, version text,
  year_made int, year_model int, category text, color text, fuel text,
  transmission text, km int, engine text, power_hp int, torque_nm int,
  visibility text not null default 'publico' check (visibility in ('publico','seguidores','privado')),
  for_sale boolean not null default false, price_cents bigint,
  description text, cover_url text,
  qr_token text unique not null default encode(gen_random_bytes(16), 'hex'),
  created_at timestamptz not null default now()
);

create table if not exists vehicle_photos (
  id uuid primary key default gen_random_uuid(),
  vehicle_id uuid not null references vehicles(id) on delete cascade,
  url text not null, is_cover boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists events (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references users(id) on delete set null,
  title text not null, description text, category text, cover_url text,
  city text, state text, address text, latitude double precision, longitude double precision,
  starts_at timestamptz, ends_at timestamptz,
  is_free boolean not null default true, price_cents bigint, ticket_url text, rules text,
  status text not null default 'publicado'
    check (status in ('encontrado','aguardando_validacao','publicado','atualizado','cancelado','adiado','encerrado')),
  source_name text, source_url text, last_checked_at timestamptz, confidence numeric,
  created_at timestamptz not null default now()
);

create table if not exists event_rsvps (
  event_id uuid not null references events(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  status text not null check (status in ('interesse','vou','nao_vou')),
  created_at timestamptz not null default now(),
  primary key (event_id, user_id)
);

create table if not exists posts (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references users(id) on delete cascade,
  text text, image_url text, vehicle_id uuid references vehicles(id) on delete set null,
  city text, state text, created_at timestamptz not null default now()
);

create table if not exists listings (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references users(id) on delete cascade,
  title text not null, description text, category text, price_cents bigint,
  city text, state text, cover_url text,
  status text not null default 'disponivel' check (status in ('disponivel','reservado','vendido')),
  created_at timestamptz not null default now()
);

create table if not exists moments (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references users(id) on delete cascade,
  image_url text not null, caption text,
  expires_at timestamptz not null default (now() + interval '24 hours'),
  created_at timestamptz not null default now()
);

create table if not exists event_lives (
  id uuid primary key default gen_random_uuid(),
  title text not null, category text, country text check (country in ('BR','US')),
  city text, stream_url text not null, source_name text,
  starts_at timestamptz, status text not null default 'agendada',
  created_at timestamptz not null default now()
);

create table if not exists notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  type text not null, title text not null, body text, read_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_vehicles_owner on vehicles(owner_id);
create index if not exists idx_events_starts on events(starts_at);
create index if not exists idx_events_city on events(state, city);
create index if not exists idx_posts_created on posts(created_at desc);
