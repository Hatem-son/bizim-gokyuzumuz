-- ============================================================================
-- 11-reels.sql — Reels Kutumuz (sadece reels linki; SINIR YOK, hiçbir şey otomatik silinmez)
-- Supabase Dashboard -> SQL Editor -> New query -> yapıştır -> Run. Tekrar çalıştırılabilir.
-- payload: { code } istemcide sealJSON ile şifrelenmiş hâli. Sunucu linki göremez.
-- ============================================================================
create table if not exists public.reels (
  id uuid primary key default gen_random_uuid(),
  from_user uuid not null references auth.users(id) on delete cascade,
  from_who text not null check (from_who in ('hamham', 'beto')),
  payload text not null check (length(payload) < 4000),
  seen_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists reels_created_at_idx on public.reels(created_at desc);

alter table public.reels enable row level security;
revoke all on public.reels from anon;
grant select, insert, delete on public.reels to authenticated;
grant update (seen_at) on public.reels to authenticated;

drop policy if exists "reels_select_allowed" on public.reels;
create policy "reels_select_allowed" on public.reels for select to authenticated
  using (public.is_allowed_user());

drop policy if exists "reels_insert_own" on public.reels;
create policy "reels_insert_own" on public.reels for insert to authenticated
  with check (auth.uid() = from_user and public.is_allowed_user() and seen_at is null);

-- "izlendi" işaretini yalnızca ALICI koyabilir (sadece seen_at kolonu güncellenebilir, yukarıdaki grant)
drop policy if exists "reels_mark_seen_recipient" on public.reels;
create policy "reels_mark_seen_recipient" on public.reels for update to authenticated
  using (auth.uid() <> from_user and public.is_allowed_user())
  with check (auth.uid() <> from_user and public.is_allowed_user());

drop policy if exists "reels_delete_own" on public.reels;
create policy "reels_delete_own" on public.reels for delete to authenticated
  using (auth.uid() = from_user and public.is_allowed_user());

-- canlı güncelleme (yeni reels gelince kutu kendini yeniler)
do $$ begin
  alter publication supabase_realtime add table public.reels;
exception when duplicate_object then null; end $$;
