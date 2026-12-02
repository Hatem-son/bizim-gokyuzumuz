// REELS KUTUMUZ — sadece reels göndermek için. Sınır yok.
// Reels uygulamanın İÇİNDE oynar; Instagram asla açılmaz (iframe sandbox: popup/top-navigation izni yok).
// Arka uç bir "api" nesnesiyle verilir (production: src/lib/reels.ts, prototip: app/reelsApi.ts).
import { lilyBloom } from './lily';
import { raspberry } from './art';
import { whiteHeart, crown, bow, HEART_ICON } from './lovePop';

export interface ReelItem { id: string; from: string; code: string; createdAt: number; seen: boolean; mine: boolean }
export interface ReelsApi {
  list(): Promise<ReelItem[]>;
  send(code: string): Promise<ReelItem>;
  markSeen(id: string): Promise<void>;
  remove(id: string): Promise<void>;
  subscribe?(onChange: () => void): () => void;
}
export interface ReelsOpts { me: string; partnerName: string; myName?: string; host?: HTMLElement; onUnseenChange?: (n: number) => void }

/** instagram.com/reel/CODE, /reels/CODE, /p/CODE, /tv/CODE — takip parametreleri atılır. Değilse null. */
export function parseReel(text: string): string | null {
  const m = String(text || '').match(/(?:https?:\/\/)?(?:www\.|m\.)?instagram\.com\/(?:[\w.]+\/)?(?:reels?|p|tv)\/([A-Za-z0-9_-]{5,40})/i);
  return m ? m[1] : null;
}
// Instagram'ın gömülü oynatıcısı. "/embed/" = altyazısız sade görünüm.
export const embedUrl = (code: string) => `https://www.instagram.com/reel/${encodeURIComponent(code)}/embed/`;
// Gömülü sayfanın üst şeridini (profil adı, "Profili gör") kırpmak için. Gerçek telefonda deneyip ayarlanmalı.
const CROP_TOP = 56, CROP_BOTTOM = 0;

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const rnd = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
function ago(t: number) {
  const s = Math.max(0, (Date.now() - t) / 1000);
  if (s < 60) return 'az önce';
  if (s < 3600) return `${Math.floor(s / 60)} dk önce`;
  if (s < 86400) return `${Math.floor(s / 3600)} saat önce`;
  const d = Math.floor(s / 86400);
  return d === 1 ? 'dün' : `${d} gün önce`;
}
export const REEL_ICON = (s = 22) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><path d="M3 8.5h18M8 3l2.6 5.5M13.4 3l2.6 5.5"/><path d="M10.2 12v5l4.3-2.5z" fill="currentColor" stroke="none"/></svg>`;

export function openReelsBox(api: ReelsApi, o: ReelsOpts): () => void {
  const host = o.host || document.getElementById('app') || document.body;
  const rm = reduced();
  const isBeto = o.me === 'beto';
  let items: ReelItem[] = [];

  const root = document.createElement('div');
  root.className = 'rb-page';
  root.innerHTML = `
    <div class="rb-bg" aria-hidden="true"></div>
    <div class="rb-deco" aria-hidden="true">
      <span class="rb-l1">${lilyBloom(92, -20, 'sway')}</span><span class="rb-l2">${lilyBloom(70, 30, 'sway')}</span>
      <span class="rb-r1">${raspberry(22)}</span><span class="rb-r2">${raspberry(16)}</span>
    </div>
    <header class="rb-head">
      <button type="button" class="rb-x" aria-label="Kapat">✕</button>
      <div class="rb-title"><span class="rb-crown">${crown(30)}</span><h2>Reels Kutumuz</h2><p>sadece ikimizin ✦ sınırsız</p></div>
      <span class="rb-x ghost" aria-hidden="true"></span>
    </header>
    <div class="rb-scroll">
      <section class="rb-sendcard">
        <div class="rb-lace" aria-hidden="true"></div>
        <div class="rb-sendin">
          <div class="rb-steps"><span>Instagram'da <b>Paylaş</b></span><i>›</i><span><b>Bağlantıyı kopyala</b></span><i>›</i><span>buraya gel</span></div>
          <button type="button" class="lp-b yes rb-paste"><span class="lp-bi">${HEART_ICON}</span><span>Reels yapıştır 🎬</span><span class="lp-sp">✦</span></button>
          <div class="rb-manual hide"><input type="url" inputmode="url" placeholder="instagram.com/reel/… linkini yapıştır" autocomplete="off"/><button type="button" class="rb-go">Gönder</button></div>
          <div class="rb-msg" aria-live="polite"></div>
        </div>
      </section>
      <div class="rb-list"></div>
    </div>`;
  host.appendChild(root);
  if (!rm) root.animate([{ opacity: 0, transform: 'translateY(30px)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,.9,.3,1)' });

  const list = root.querySelector('.rb-list') as HTMLElement;
  const msg = root.querySelector('.rb-msg') as HTMLElement;
  const manual = root.querySelector('.rb-manual') as HTMLElement;
  const input = manual.querySelector('input') as HTMLInputElement;

  const say = (t: string, bad = false) => {
    msg.textContent = t; msg.classList.toggle('bad', bad);
    if (!rm) msg.animate([{ opacity: 0, transform: 'translateY(4px)' }, { opacity: 1, transform: 'none' }], { duration: 260 });
  };

  const render = () => {
    const unseen = items.filter((i) => !i.mine && !i.seen).length;
    o.onUnseenChange?.(unseen);
    if (!items.length) {
      list.innerHTML = `<div class="rb-empty">${lilyBloom(70, 0, 'sway')}<p>Henüz reels yok.<br/>İlk komik videoyu sen at 💗</p></div>`;
      return;
    }
    list.innerHTML = items.map((it, i) => `
      <button type="button" class="rb-tile ${it.mine ? 'mine' : 'theirs'} ${!it.mine && !it.seen ? 'new' : ''}" data-i="${i}">
        <span class="rb-tile-bg"></span>
        <span class="rb-tile-deco">${it.mine ? raspberry(14) : lilyBloom(30, i * 37)}</span>
        <span class="rb-play"><svg viewBox="0 0 24 24" width="22" height="22"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg></span>
        <span class="rb-who">${it.mine ? 'Senden' : o.partnerName + (isBeto ? "'dan" : "'dan")}</span>
        <span class="rb-when">${ago(it.createdAt)}${it.mine ? (it.seen ? ' · izlendi ♡' : ' · gönderildi') : ''}</span>
        ${!it.mine && !it.seen ? `<span class="rb-new">${whiteHeart(14)} yeni</span>` : ''}
      </button>`).join('');
    if (!rm) [...list.children].forEach((c, i) => (c as HTMLElement).animate([{ opacity: 0, transform: 'translateY(10px) scale(.96)' }, { opacity: 1, transform: 'none' }], { duration: 320, delay: Math.min(i, 10) * 35, fill: 'backwards' }));
  };

  const load = async () => { try { items = (await api.list()).sort((a, b) => b.createdAt - a.createdAt); } catch { /* sessiz */ } render(); };

  const sendCode = async (code: string) => {
    if (items.some((i) => i.mine && i.code === code && Date.now() - i.createdAt < 6 * 3600e3)) { say('Bunu az önce göndermiştin zaten 🙈', true); return; }
    say('Gönderiliyor…');
    try {
      const it = await api.send(code);
      items = [it, ...items]; render();
      say(rnd(isBeto ? ['Gitti! Huu huu şimdi gülecek 😂', 'Gönderildi prensesim 💌', 'Uçtu gitti 🎬✨'] : ['Gitti! Beto şimdi gülecek 😂', 'Gönderildi 💌', 'Uçtu gitti 🎬✨']));
      input.value = ''; manual.classList.add('hide');
    } catch { say('Gönderilemedi, internete bak bir 🥺', true); }
  };

  (root.querySelector('.rb-paste') as HTMLElement).addEventListener('click', async () => {
    let text = '';
    try { text = await navigator.clipboard.readText(); } catch { /* izin yok / desteklenmiyor */ }
    const code = parseReel(text);
    if (code) { sendCode(code); return; }
    manual.classList.remove('hide');
    say(text ? 'Panodaki şey reels linki değil gibi. Buraya yapıştırabilirsin 👇' : 'Linki buraya yapıştırıver 👇', !!text);
    setTimeout(() => input.focus(), 50);
  });
  const goManual = () => { const c = parseReel(input.value); if (c) sendCode(c); else say('Bu bir Instagram reels linki değil 🥺', true); };
  (root.querySelector('.rb-go') as HTMLElement).addEventListener('click', goManual);
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') goManual(); });
  input.addEventListener('paste', () => setTimeout(() => { if (parseReel(input.value)) goManual(); }, 30));

  list.addEventListener('click', (e) => {
    const t = (e.target as HTMLElement).closest('.rb-tile') as HTMLElement | null;
    if (!t) return;
    openViewer(+t.dataset.i!);
  });

  // ---------------- OYNATICI ----------------
  const openViewer = (start: number) => {
    let idx = start;
    const v = document.createElement('div');
    v.className = 'rv';
    v.innerHTML = `
      <div class="rv-bg"></div>
      <div class="rv-top">
        <button type="button" class="rv-x" aria-label="Kapat">✕</button>
        <div class="rv-meta"></div>
        <span class="rv-count"></span>
      </div>
      <div class="rv-stage">
        <div class="rv-frame">
          <div class="rv-load">${lilyBloom(64, 0, 'sway')}<span>yükleniyor…</span></div>
          <div class="rv-clip"></div>
          <span class="rv-crown">${crown(40)}</span>
          <span class="rv-bow">${bow(50)}</span>
        </div>
      </div>
      <div class="rv-nav"><button type="button" class="rv-prev" aria-label="Önceki">︿</button><button type="button" class="rv-next" aria-label="Sonraki">﹀</button></div>`;
    root.appendChild(v);
    const clip = v.querySelector('.rv-clip') as HTMLElement;
    const load = v.querySelector('.rv-load') as HTMLElement;
    const meta = v.querySelector('.rv-meta') as HTMLElement;
    const count = v.querySelector('.rv-count') as HTMLElement;

    const show = (dir = 0) => {
      const it = items[idx];
      meta.innerHTML = `<b>${it.mine ? 'Senden' : o.partnerName + "'dan"}</b><span>${ago(it.createdAt)}</span>`;
      count.textContent = `${items.length - idx} / ${items.length}`;
      load.style.display = '';
      const f = document.createElement('iframe');
      // Instagram'ın asla açılmaması için: popup yok, üst sayfayı değiştirme yok, uygulama açma yok
      f.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-presentation');
      f.setAttribute('allow', 'autoplay; encrypted-media; picture-in-picture');
      f.setAttribute('referrerpolicy', 'strict-origin');
      f.setAttribute('scrolling', 'no');
      f.setAttribute('title', 'Reels');
      f.style.cssText = `top:-${CROP_TOP}px;height:calc(100% + ${CROP_TOP + CROP_BOTTOM}px)`;
      f.src = embedUrl(it.code);
      f.addEventListener('load', () => { load.style.display = 'none'; });
      const old = clip.firstElementChild as HTMLElement | null;
      clip.appendChild(f);
      if (old) {
        if (!rm && dir) {
          old.animate([{ transform: 'none', opacity: 1 }, { transform: `translateY(${dir * -40}%)`, opacity: 0 }], { duration: 300, easing: 'ease-in' }).onfinish = () => old.remove();
          f.animate([{ transform: `translateY(${dir * 40}%)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 360, easing: 'cubic-bezier(.2,.9,.3,1)' });
        } else old.remove();
      }
      if (!it.mine && !it.seen) { it.seen = true; api.markSeen(it.id).catch(() => {}); render(); }
      (v.querySelector('.rv-prev') as HTMLElement).classList.toggle('off', idx >= items.length - 1);
      (v.querySelector('.rv-next') as HTMLElement).classList.toggle('off', idx <= 0);
    };
    const next = () => { if (idx > 0) { idx--; show(1); } };     // daha yeni
    const prev = () => { if (idx < items.length - 1) { idx++; show(-1); } };
    (v.querySelector('.rv-next') as HTMLElement).addEventListener('click', prev); // aşağı ok = daha eski
    (v.querySelector('.rv-prev') as HTMLElement).addEventListener('click', next);
    // kenarlardan dikey kaydırma (iframe kendi dokunuşlarını yutar; bu yüzden üst/alt şeritlerde)
    let y0 = 0;
    v.addEventListener('touchstart', (e) => { y0 = e.touches[0].clientY; }, { passive: true });
    v.addEventListener('touchend', (e) => { const dy = e.changedTouches[0].clientY - y0; if (dy < -60) prev(); else if (dy > 60) next(); }, { passive: true });
    const close = () => {
      const done = () => v.remove();
      if (!rm) v.animate([{ opacity: 1 }, { opacity: 0, transform: 'scale(.98)' }], { duration: 220 }).onfinish = done; else done();
    };
    (v.querySelector('.rv-x') as HTMLElement).addEventListener('click', close);
    if (!rm) v.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260 });
    show(0);
  };

  let unsub: (() => void) | undefined;
  const closeAll = () => {
    unsub?.();
    if (!rm) root.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(30px)' }], { duration: 260, easing: 'ease-in' }).onfinish = () => root.remove();
    else root.remove();
  };
  (root.querySelector('.rb-x') as HTMLElement).addEventListener('click', closeAll);
  unsub = api.subscribe?.(() => load());
  load();
  return closeAll;
}
