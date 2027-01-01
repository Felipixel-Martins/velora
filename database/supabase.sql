-- VELORA no Supabase (gratuito): perfis, momentos e storage
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null,
  name text not null,
  city text, state text, bio text, sponsors text, interests text,
  created_at timestamptz default now()
);
create table if not exists public.moments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  username text not null,
  type text not null check (type in ('image','video')),
  media_url text not null,
  caption text,
  duration numeric,
  created_at timestamptz default now(),
  expires_at timestamptz default (now() + interval '24 hours')
);
alter table public.profiles enable row level security;
alter table public.moments enable row level security;
create policy "perfis publicos" on public.profiles for select using (true);
create policy "criar meu perfil" on public.profiles for insert with check (auth.uid() = id);
create policy "editar meu perfil" on public.profiles for update using (auth.uid() = id);
create policy "momentos ativos publicos" on public.moments for select using (expires_at > now());
create policy "publicar meu momento" on public.moments for insert with check (auth.uid() = user_id);
create policy "apagar meu momento" on public.moments for delete using (auth.uid() = user_id);
insert into storage.buckets (id, name, public) values ('moments','moments',true)
  on conflict (id) do nothing;
create policy "momentos leitura publica" on storage.objects for select using (bucket_id='moments');
create policy "momentos upload logado" on storage.objects for insert
  with check (bucket_id='moments' and auth.role()='authenticated');
create policy "momentos apagar dono" on storage.objects for delete
  using (bucket_id='moments' and auth.uid()::text = (storage.foldername(name))[1]);

-- Visualizações dos Momentos
create table if not exists public.moment_views (
  moment_id uuid not null references public.moments(id) on delete cascade,
  viewer_id uuid not null,
  viewer_username text not null,
  created_at timestamptz default now(),
  primary key (moment_id, viewer_id)
);
alter table public.moment_views enable row level security;
create policy "registrar minha visualizacao" on public.moment_views
  for insert with check (auth.uid() = viewer_id);
create policy "dono ve visualizacoes" on public.moment_views
  for select using (exists (select 1 from public.moments m
    where m.id = moment_id and m.user_id = auth.uid()));

create table if not exists public.vehicles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  username text not null,
  name text not null,
  brand text, year text, photo_url text, mods text, price text,
  qr_target text default 'carro',
  created_at timestamptz default now()
);
alter table public.vehicles enable row level security;
create policy "veiculos publicos" on public.vehicles for select using (true);
create policy "criar proprio veiculo" on public.vehicles for insert with check (auth.uid() = user_id);
create policy "editar proprio veiculo" on public.vehicles for update using (auth.uid() = user_id);
create policy "excluir proprio veiculo" on public.vehicles for delete using (auth.uid() = user_id);

-- Curtidas e comentários dos veículos
create table if not exists public.vehicle_likes(
  vehicle_name text not null, owner_username text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  username text, created_at timestamptz default now(),
  primary key(vehicle_name,owner_username,user_id));
alter table public.vehicle_likes enable row level security;
create policy "curtidas publicas" on public.vehicle_likes for select using(true);
create policy "curtir proprio" on public.vehicle_likes for insert with check(auth.uid()=user_id);
create policy "descurtir proprio" on public.vehicle_likes for delete using(auth.uid()=user_id);

create table if not exists public.vehicle_comments(
  id uuid primary key default gen_random_uuid(),
  vehicle_name text not null, owner_username text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  username text, text text not null, created_at timestamptz default now());
alter table public.vehicle_comments enable row level security;
create policy "comentarios publicos" on public.vehicle_comments for select using(true);
create policy "comentar proprio" on public.vehicle_comments for insert with check(auth.uid()=user_id);
create policy "apagar comentario proprio" on public.vehicle_comments for delete using(auth.uid()=user_id);
