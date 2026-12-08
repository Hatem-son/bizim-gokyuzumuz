import type { StarKind, Who } from '../types';
import { getSupabase } from './supabase';

// Bildirimler kullanıcı isteğiyle tamamen kapatıldı.

export function isPushSupported(): boolean {
  return false;
}

export function isVapidConfigured(): boolean {
  return false;
}

export function getNotificationPermission(): NotificationPermission | 'unsupported' {
  return 'denied';
}

export async function subscribePushNotifications(): Promise<
  { ok: true } | { ok: false; error: string }
> {
  return { ok: false, error: 'Bildirimler kapalı.' };
}

/** Cihazdaki mevcut push aboneliğini ve sunucudaki kaydı sessizce temizler. */
export async function unsubscribeAllPush(): Promise<void> {
  try {
    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      const sub = await reg?.pushManager?.getSubscription();
      if (sub) await sub.unsubscribe().catch(() => undefined);
    }
  } catch {
    // sessiz
  }
  try {
    const sb = getSupabase();
    if (!sb) return;
    const { data } = await sb.auth.getUser();
    if (data.user) {
      await sb
        .from('profiles')
        .update({ push_subscription: null, updated_at: new Date().toISOString() })
        .eq('id', data.user.id);
    }
  } catch {
    // sessiz
  }
}

export async function triggerPushNotification(_params: {
  sender: Who;
  kind: StarKind;
  once: boolean;
  unlockAt?: string | null;
}): Promise<void> {
  // Bildirimler kapalı
}

export async function triggerStarLikePush(_kind: string): Promise<void> {
  // Bildirimler kapalı
}
