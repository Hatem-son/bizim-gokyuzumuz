// Reels Kutumuz — arka uç. Link uçtan uca şifreli (sealJSON), sınır yok.
import { getSupabase } from './supabase';
import { openJSON, sealJSON } from './crypto';
import { state, toDbWho } from '../ui/state';
import type { ReelsApi, ReelItem } from '../ui/reelsBox';

const cache = new Map<string, string>(); // id -> code (çözülmüş)
const LOCAL_REACT_KEY = 'gk.reelReactions.v1';

function readLocalReactions(): Record<string, Record<string, string>> {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_REACT_KEY) || '{}') || {};
  } catch {
    return {};
  }
}

function writeLocalReaction(id: string, who: string, emoji: string | null): Record<string, string> {
  const all = readLocalReactions();
  const cur = { ...(all[id] || {}) };
  if (emoji) cur[who] = emoji;
  else delete cur[who];
  if (Object.keys(cur).length) all[id] = cur;
  else delete all[id];
  try { localStorage.setItem(LOCAL_REACT_KEY, JSON.stringify(all)); } catch { /* sessiz */ }
  return cur;
}

function mergeReactions(id: string, dbReactions: unknown, hasDbCol: boolean): Record<string, string> {
  if (hasDbCol) {
    return dbReactions && typeof dbReactions === 'object' ? { ...(dbReactions as Record<string, string>) } : {};
  }
  const local = readLocalReactions()[id] || {};
  return { ...local };
}

let hasReactionsCol: boolean | null = null;

async function rowToItem(r: any, uid: string, hasDbCol: boolean): Promise<ReelItem | null> {
  let code = cache.get(r.id);
  if (!code) {
    try { code = (await openJSON<{ code: string }>(String(r.payload))).code; } catch { return null; }
    if (!code) return null;
    cache.set(r.id, code);
  }
  return {
    id: r.id,
    from: r.from_who,
    code,
    createdAt: Date.parse(r.created_at),
    seen: !!r.seen_at,
    mine: r.from_user === uid,
    reactions: mergeReactions(r.id, r.reactions, hasDbCol),
  };
}

async function uid(): Promise<string> {
  const sb = getSupabase();
  const { data } = await sb!.auth.getUser();
  if (!data.user) throw new Error('Oturum yok');
  return data.user.id;
}

let activeChannel: ReturnType<NonNullable<ReturnType<typeof getSupabase>>['channel']> | null = null;

export const reelsApi: ReelsApi = {
  async list() {
    const sb = getSupabase(); if (!sb) return [];
    const me = await uid();
    let data: any[] | null = null;
    if (hasReactionsCol !== false) {
      const res = await sb
        .from('reels')
        .select('id, from_user, from_who, payload, seen_at, created_at, reactions')
        .order('created_at', { ascending: false })
        .limit(500);
      if (res.error) {
        if (/reactions|column/i.test(res.error.message || '')) {
          hasReactionsCol = false;
        } else {
          throw res.error;
        }
      } else {
        hasReactionsCol = true;
        data = res.data;
      }
    }
    if (hasReactionsCol === false) {
      const res = await sb
        .from('reels')
        .select('id, from_user, from_who, payload, seen_at, created_at')
        .order('created_at', { ascending: false })
        .limit(500);
      if (res.error) throw res.error;
      data = res.data;
    }
    const out = await Promise.all((data ?? []).map((r: any) => rowToItem(r, me, hasReactionsCol === true)));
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
    return { id, from: toDbWho(state.me), code, createdAt: Date.parse(created_at), seen: false, mine: true, reactions: {} };
  },
  async markSeen(id) {
    const sb = getSupabase(); if (!sb) return;
    await sb.from('reels').update({ seen_at: new Date().toISOString() }).eq('id', id).is('seen_at', null);
  },
  async remove(id) {
    const sb = getSupabase(); if (!sb) return;
    await sb.from('reels').delete().eq('id', id);
  },
  async react(id, emoji) {
    const sb = getSupabase();
    const who = toDbWho(state.me);
    let next = writeLocalReaction(id, who, emoji);
    if (activeChannel) {
      void activeChannel.send({ type: 'broadcast', event: 'react', payload: { id, who, emoji } });
    }
    if (sb && hasReactionsCol !== false) {
      const cur = await sb.from('reels').select('reactions').eq('id', id).maybeSingle();
      if (!cur.error) {
        hasReactionsCol = true;
        const merged = { ...(cur.data?.reactions && typeof cur.data.reactions === 'object' ? (cur.data.reactions as Record<string, string>) : {}) };
        if (emoji) merged[who] = emoji;
        else delete merged[who];
        const upd = await sb.from('reels').update({ reactions: merged }).eq('id', id);
        if (!upd.error) next = merged;
      } else if (/reactions|column/i.test(cur.error.message || '')) {
        hasReactionsCol = false;
      }
    }
    return next;
  },
  subscribe(onChange) {
    const sb = getSupabase(); if (!sb) return () => {};
    const ch = sb.channel('reels-box')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'reels' }, () => onChange())
      .on('broadcast', { event: 'react' }, (msg) => {
        const p = msg.payload as { id?: string; who?: string; emoji?: string | null } | undefined;
        if (p?.id && p?.who) {
          writeLocalReaction(p.id, p.who, p.emoji ?? null);
          onChange();
        }
      })
      .subscribe();
    activeChannel = ch;
    const poll = window.setInterval(() => { if (!document.hidden) onChange(); }, 20000); // realtime kaçırırsa
    return () => {
      clearInterval(poll);
      if (activeChannel === ch) activeChannel = null;
      sb.removeChannel(ch);
    };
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
