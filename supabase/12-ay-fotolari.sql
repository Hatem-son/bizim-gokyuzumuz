-- ============================================================================
-- 12-ay-fotolari.sql — Gece aya dokununca çıkan fotoğraflar için GİZLİ depolama
-- Supabase Dashboard -> SQL Editor -> yapıştır -> Run. Tekrar çalıştırılabilir.
-- Klasör public DEĞİL: dışarıdan link ile açılamaz; sadece is_allowed_user() olan ikiniz okuyabilir.
-- Uygulama sadece OKUR (yükleme/silme dashboard'dan yapılır).
-- ============================================================================
insert into storage.buckets (id, name, public)
values ('ay-fotolari', 'ay-fotolari', false)
on conflict (id) do update set public = false;

drop policy if exists "ay_fotolari_select_allowed" on storage.objects;
create policy "ay_fotolari_select_allowed" on storage.objects
  for select to authenticated
  using (bucket_id = 'ay-fotolari' and public.is_allowed_user());
