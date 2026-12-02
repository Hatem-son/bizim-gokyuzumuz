// 9 Ocak sürprizinin yazıları (20 sebep + mektup). Koda GÖMÜLÜ DEĞİL: gizli "ay-fotolari" klasöründeki
// "dogum-gunu.json" dosyasından, giriş yapmış kullanıcının oturumuyla indirilir.
import { getSupabase } from './supabase';
import type { BirthdayContent } from '../ui/birthday';

export async function birthdayContent(): Promise<BirthdayContent> {
  const sb = getSupabase();
  if (!sb) return { reasons: [], letter: '' };
  const { data, error } = await sb.storage.from('ay-fotolari').download('dogum-gunu.json');
  if (error || !data) return { reasons: [], letter: '' };
  try {
    const j = JSON.parse(await data.text());
    return {
      reasons: Array.isArray(j.reasons) ? j.reasons.map(String) : [],
      letter: typeof j.letter === 'string' ? j.letter : '',
      from: typeof j.from === 'string' ? j.from : undefined,
    };
  } catch { return { reasons: [], letter: '' }; }
}
