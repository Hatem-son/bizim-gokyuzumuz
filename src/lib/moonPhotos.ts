// AY fotoğrafları — Supabase Storage'da GİZLİ (private) "ay-fotolari" klasörü.
// Uygulamanın içine/public klasörüne KONMAZ: sadece giriş yapmış ikiniz, 10 dakikalık imzalı adresle görebilir.
import { getSupabase } from './supabase';
import type { MoonPhotosApi } from '../ui/moonPop';

const BUCKET = 'ay-fotolari';
let names: string[] | null = null;

export const moonPhotosApi: MoonPhotosApi = {
  async list() {
    if (names) return names;
    const sb = getSupabase();
    if (!sb) return [];
    const { data, error } = await sb.storage.from(BUCKET).list('', { limit: 200, sortBy: { column: 'name', order: 'asc' } });
    if (error || !data) return [];
    names = data.map((f) => f.name).filter((n) => /\.(jpe?g|png|webp|heic)$/i.test(n));
    return names;
  },
  async url(name: string) {
    const sb = getSupabase();
    if (!sb) return null;
    const { data, error } = await sb.storage.from(BUCKET).createSignedUrl(name, 600);
    return error || !data ? null : data.signedUrl;
  },
};
