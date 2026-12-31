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
