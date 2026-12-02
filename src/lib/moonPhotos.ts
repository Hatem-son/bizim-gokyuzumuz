// AY fotoğrafları — Supabase Storage'da GİZLİ (private) "ay-fotolari" klasörü.
// Paylaşılabilir link YOK: fotoğraf giriş yapmış kullanıcının kendi oturumuyla indirilir
// ve sadece o telefonun hafızasında (blob:) gösterilir. Bu adres başka hiçbir cihazda/tarayıcıda açılmaz.
import { getSupabase } from './supabase';
import type { MoonPhotosApi } from '../ui/moonPop';

const BUCKET = 'ay-fotolari';
let names: string[] | null = null;
let lastBlobUrl: string | null = null;

export const moonPhotosApi: MoonPhotosApi = {
  async list() {
    if (names) return names;
    const sb = getSupabase();
    if (!sb) return [];
    const { data, error } = await sb.storage.from(BUCKET).list('', { limit: 200, sortBy: { column: 'name', order: 'asc' } });
    if (error || !data) return [];
    names = data.map((f) => f.name).filter((n) => /\.(jpe?g|png|webp)$/i.test(n));
    return names;
  },
  async url(name: string) {
    // imzalı link yerine oturumla indir → kimseyle paylaşılamayan yerel adres
    const sb = getSupabase();
    if (!sb) return null;
    const { data, error } = await sb.storage.from(BUCKET).download(name);
    if (error || !data) return null;
    if (lastBlobUrl) URL.revokeObjectURL(lastBlobUrl);
    lastBlobUrl = URL.createObjectURL(data);
    return lastBlobUrl;
  },
};

/** Geri sayım sayfası için: klasördeki tüm fotoğraflar, oturumla indirilmiş yerel (blob:) adresler.
 *  Çağıran sayfa kapanınca URL.revokeObjectURL ile silmeli. */
export async function ayPhotoUrls(): Promise<string[]> {
  const client = getSupabase();
  if (!client) return [];
  const list = await moonPhotosApi.list();
  const sb = client.storage.from(BUCKET);
  const got = await Promise.all(list.map(async (n) => {
    const { data, error } = await sb.download(n);
    return error || !data ? null : URL.createObjectURL(data);
  }));
  return got.filter((u): u is string => !!u);
}
