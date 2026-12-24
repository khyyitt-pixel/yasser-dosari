-- تلاوات ياسر الدوسري — المفضلة وقوائم التشغيل وآخر ما سمع (Supabase / Postgres)
-- شغّله من SQL Editor في مشروع Supabase.

create table if not exists public.dosari_favorites (
  user_id uuid not null references auth.users(id) on delete cascade,
  track_id text not null,
  created_at timestamptz default now(),
  primary key (user_id, track_id)
);
create table if not exists public.dosari_playlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  created_at timestamptz default now()
);
create table if not exists public.dosari_playlist_items (
  playlist_id uuid not null references public.dosari_playlists(id) on delete cascade,
  track_id text not null,
  position int default 0,
  primary key (playlist_id, track_id)
);
create table if not exists public.dosari_recent (
  user_id uuid not null references auth.users(id) on delete cascade,
  track_id text not null,
  at timestamptz default now(),
  primary key (user_id, track_id)
);

alter table public.dosari_favorites enable row level security;
alter table public.dosari_playlists enable row level security;
alter table public.dosari_playlist_items enable row level security;
alter table public.dosari_recent enable row level security;

drop policy if exists dosari_fav_own on public.dosari_favorites;
create policy dosari_fav_own on public.dosari_favorites for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists dosari_pl_own on public.dosari_playlists;
create policy dosari_pl_own on public.dosari_playlists for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists dosari_pli_own on public.dosari_playlist_items;
create policy dosari_pli_own on public.dosari_playlist_items for all
  using (exists (select 1 from public.dosari_playlists p where p.id = playlist_id and p.user_id = auth.uid()))
  with check (exists (select 1 from public.dosari_playlists p where p.id = playlist_id and p.user_id = auth.uid()));

drop policy if exists dosari_recent_own on public.dosari_recent;
create policy dosari_recent_own on public.dosari_recent for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

grant usage on schema public to authenticated;
grant select, insert, update, delete on public.dosari_favorites to authenticated;
grant select, insert, update, delete on public.dosari_playlists to authenticated;
grant select, insert, update, delete on public.dosari_playlist_items to authenticated;
grant select, insert, update, delete on public.dosari_recent to authenticated;
