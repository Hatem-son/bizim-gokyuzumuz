// Reels Kutumuz — arka uç. Link uçtan uca şifreli (sealJSON), sınır yok.
import { getSupabase } from './supabase';
import { openJSON, sealJSON } from './crypto';
import { state, toDbWho } from '../ui/state';
import type { ReelsApi, ReelItem } from '../ui/reelsBox';

const cache = new Map<string, string>(); // id -> code (çözülmüş)

async function rowToItem(r: any, uid: string): Promise<ReelItem | null> {
  let code = cache.get(r.id);
  if (!code) {
    try { code = (await openJSON<{ code: string }>(String(r.payload))).code; } catch { return null; }
    if (!code) return null;
    cache.set(r.id, code);
  }
  return { id: r.id, from: r.from_who, code, createdAt: Date.parse(r.created_at), seen: !!r.seen_at, mine: r.from_user === uid };
}

async function uid(): Promise<string> {
  const sb = getSupabase();
  const { data } = await sb!.auth.getUser();
  if (!data.user) throw new Error('Oturum yok');
  return data.user.id;
}

export const reelsApi: ReelsApi = {
  async list() {
    const sb = getSupabase(); if (!sb) return [];
    const me = await uid();
    const { data, error } = await sb.from('reels').select('id, from_user, from_who, payload, seen_at, created_at').order('created_at', { ascending: false }).limit(500);
    if (error) throw error;
    const out = await Promise.all((data ?? []).map((r: any) => rowToItem(r, me)));
    return out.filter(Boolean) as ReelItem[];
  },
  async send(code) {
    const sb = getSupabase(); if (!sb) throw new Error('offline');
    const me = await uid();
    const payload = await sealJSON({ code });
    const id = crypto.randomUUID();
    const created_at = new Date().toISOString();
    const { error } = await sb.from('reels').insert({ id, from_user: me, from_who: toDbWho(state.me), payload, created_at });
    if (error) throw error;
    cache.set(id, code);
    sb.functions.invoke('send-push', { body: { mode: 'reel' } }).catch(() => undefined); // bildirim gönderimi engellemez
    return { id, from: toDbWho(state.me), code, createdAt: Date.parse(created_at), seen: false, mine: true };
  },
  async markSeen(id) {
    const sb = getSupabase(); if (!sb) return;
    await sb.from('reels').update({ seen_at: new Date().toISOString() }).eq('id', id).is('seen_at', null);
  },
  async remove(id) {
    const sb = getSupabase(); if (!sb) return;
    await sb.from('reels').delete().eq('id', id);
  },
  subscribe(onChange) {
    const sb = getSupabase(); if (!sb) return () => {};
    const ch = sb.channel('reels-box')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'reels' }, () => onChange())
      .subscribe();
    const poll = window.setInterval(() => { if (!document.hidden) onChange(); }, 20000); // realtime kaçırırsa
    return () => { clearInterval(poll); sb.removeChannel(ch); };
  },
};

/** Dock rozetindeki sayı: bana gelen, henüz izlenmemiş reels sayısı. */
export async function countUnseenReels(): Promise<number> {
  const sb = getSupabase(); if (!sb) return 0;
  try {
    const me = await uid();
    const { count } = await sb.from('reels').select('id', { count: 'exact', head: true }).is('seen_at', null).neq('from_user', me);
    return count ?? 0;
  } catch { return 0; }
}
