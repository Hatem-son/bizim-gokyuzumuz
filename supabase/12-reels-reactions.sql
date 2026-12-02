-- ============================================================================
-- 12-reels-reactions.sql — Reels üzerine basılı tutunca emoji/ifade bırakma
-- Supabase Dashboard -> SQL Editor -> New query -> yapıştır -> Run.
-- ============================================================================
alter table public.reels
  add column if not exists reactions jsonb not null default '{}'::jsonb;

grant update (reactions) on public.reels to authenticated;

drop policy if exists "reels_react_allowed" on public.reels;
create policy "reels_react_allowed" on public.reels for update to authenticated
  using (public.is_allowed_user())
  with check (public.is_allowed_user());
