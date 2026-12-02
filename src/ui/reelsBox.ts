// REELS KUTUMUZ — sadece reels göndermek için. Sınır yok.
// Kutu reels'in KAPAĞINI uygulama içinde gösterir (Instagram'ın gömülü kartı, dokunuşa kapalı).
// iPhone'da gömülü oynatıcı videoyu içeride oynatmaz; bu yüzden kapağa / "Instagram'da izle" butonuna basınca Instagram açılır (kullanıcı seçimi).
// Instagram yalnızca bu açık dokunuşla açılır; iframe'in kendisi sandbox'lı ve tıklanamaz.
// Arka uç bir "api" nesnesiyle verilir (production: src/lib/reels.ts, prototip: app/reelsApi.ts).
import { lilyBloom } from './lily';
import { raspberry } from './art';
import { whiteHeart, crown, bow, HEART_ICON } from './lovePop';

export interface ReelItem { id: string; from: string; code: string; createdAt: number; seen: boolean; mine: boolean; reactions?: Record<string, string> }
export interface ReelsApi {
  list(): Promise<ReelItem[]>;
  send(code: string): Promise<ReelItem>;
  markSeen(id: string): Promise<void>;
  remove(id: string): Promise<void>;
  react?(id: string, emoji: string | null): Promise<Record<string, string>>;
  subscribe?(onChange: () => void): () => void;
}
const REEL_EMOJIS = ['😂', '🥹', '🔥', '😍', '😭', '💀'];
export interface ReelsOpts { me: string; partnerName: string; myName?: string; host?: HTMLElement; onUnseenChange?: (n: number) => void }

/** instagram.com/reel/CODE, /reels/CODE, /p/CODE, /tv/CODE — takip parametreleri atılır. Değilse null. */
export function parseReel(text: string): string | null {
  const m = String(text || '').match(/(?:https?:\/\/)?(?:www\.|m\.)?instagram\.com\/(?:[\w.]+\/)?(?:reels?|p|tv)\/([A-Za-z0-9_-]{5,40})/i);
  return m ? m[1] : null;
}
// Instagram'ın gömülü oynatıcısı. "/embed/" = altyazısız sade görünüm.
export const permalink = (code: string) => `https://www.instagram.com/reel/${encodeURIComponent(code)}/`;
export const embedUrl = (code: string) => `https://www.instagram.com/reel/${encodeURIComponent(code)}/embed/`;
// Gömülü sayfanın üst şeridini (profil adı, "Profili gör") kırpmak için. Gerçek telefonda deneyip ayarlanmalı.
const CROP_TOP = 56, CROP_BOTTOM = 0;

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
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

  const meKey = isBeto ? 'beto' : 'hamham';
  let initialized = false;
  let lastIds = '';

  const reactBadgesHtml = (r?: Record<string, string>) => {
    const entries = Object.entries(r || {}).filter(([, em]) => Boolean(em));
    if (!entries.length) return '';
    return entries
      .map(([who, em]) => `<span class="rb-react-pill who-${who === 'beto' ? 'beto' : 'ham'}">${em}</span>`)
      .join('');
  };

  const patchTilesInPlace = () => {
    const unseen = items.filter((i) => !i.mine && !i.seen).length;
    o.onUnseenChange?.(unseen);
    items.forEach((it, i) => {
      const tile = list.querySelector<HTMLElement>(`.rb-tile[data-i="${i}"]`);
      if (!tile) return;
      tile.classList.toggle('new', !it.mine && !it.seen);
      const whenEl = tile.querySelector('.rb-when');
      if (whenEl) whenEl.textContent = `${ago(it.createdAt)}${it.mine ? (it.seen ? ' · izlendi ♡' : ' · gönderildi') : ''}`;
      const newBadge = tile.querySelector('.rb-new');
      if (!it.mine && !it.seen) {
        if (!newBadge) tile.insertAdjacentHTML('beforeend', `<span class="rb-new">${whiteHeart(14)} yeni</span>`);
      } else {
        newBadge?.remove();
      }
      const reactEl = tile.querySelector('.rb-reacts');
      if (reactEl) reactEl.innerHTML = reactBadgesHtml(it.reactions);
    });
  };

  const render = (animate = false) => {
    const unseen = items.filter((i) => !i.mine && !i.seen).length;
    o.onUnseenChange?.(unseen);
    lastIds = items.map((x) => x.id).join(',');
    if (!items.length) {
      io?.disconnect(); live.forEach((_, t) => unmountThumb(t)); visible.clear();
      list.innerHTML = `<div class="rb-empty">${lilyBloom(70, 0, 'sway')}<p>Henüz reels yok.<br/>İlk komik videoyu sen at 💗</p></div>`;
      return;
    }
    list.innerHTML = items.map((it, i) => `
      <div role="button" tabindex="0" class="rb-tile ${it.mine ? 'mine' : 'theirs'} ${!it.mine && !it.seen ? 'new' : ''}" data-i="${i}">
        <span class="rb-tile-bg"></span>
        ${it.mine ? `<button type="button" class="rb-del" data-del="${it.id}" aria-label="Sil">✕</button>` : ''}
        <span class="rb-tile-deco">${it.mine ? raspberry(14) : lilyBloom(30, i * 37)}</span>
        <span class="rb-play"><svg viewBox="0 0 24 24" width="22" height="22"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg></span>
        <span class="rb-who">${it.mine ? 'Senden' : o.partnerName + "'dan"}</span>
        <span class="rb-when">${ago(it.createdAt)}${it.mine ? (it.seen ? ' · izlendi ♡' : ' · gönderildi') : ''}</span>
        <span class="rb-reacts">${reactBadgesHtml(it.reactions)}</span>
        ${!it.mine && !it.seen ? `<span class="rb-new">${whiteHeart(14)} yeni</span>` : ''}
      </div>`).join('');
    observeTiles();
    if (animate && !rm) [...list.children].forEach((c, i) => (c as HTMLElement).animate([{ opacity: 0, transform: 'translateY(10px) scale(.96)' }, { opacity: 1, transform: 'none' }], { duration: 320, delay: Math.min(i, 10) * 35, fill: 'backwards' }));
  };

  // ---- karo önizlemeleri: reels'in KENDİ kapağı (Instagram'ın gömülü kartı, küçültülmüş ve tıklanamaz) ----
  // Yük: sadece ekrandaki karolar yüklenir (en fazla MAX_LIVE iframe aynı anda), uzaklaşınca kaldırılır; yüklemeler aralıklı.
  const MAX_LIVE = 6, EMBED_W = 360, EMBED_VIDEO_H = 450; // gömülü kartın video alanı 4:5
  const live = new Map<HTMLElement, HTMLIFrameElement>();
  const visible = new Set<HTMLElement>();
  let io: IntersectionObserver | null = null;
  let pumpT = 0;
  const mountThumb = (tile: HTMLElement) => {
    const it = items[+tile.dataset.i!]; if (!it || live.has(tile)) return;
    const sc = tile.clientWidth / EMBED_W || 0.47;
    const f = document.createElement('iframe');
    f.className = 'rb-thumb';
    f.setAttribute('sandbox', 'allow-scripts allow-same-origin'); // tıklanamaz + popup/yönlendirme yok
    f.setAttribute('aria-hidden', 'true'); f.tabIndex = -1;
    f.setAttribute('scrolling', 'no'); f.setAttribute('referrerpolicy', 'strict-origin');
    f.style.cssText = `width:${EMBED_W}px;height:${EMBED_VIDEO_H + CROP_TOP + 120}px;transform:translateY(${-CROP_TOP * sc}px) scale(${sc})`;
    f.addEventListener('load', () => tile.classList.add('has-cover'));
    f.src = embedUrl(it.code);
    tile.querySelector('.rb-tile-bg')!.after(f);
    live.set(tile, f);
  };
  const unmountThumb = (tile: HTMLElement) => {
    const f = live.get(tile); if (!f) return;
    f.remove(); live.delete(tile); tile.classList.remove('has-cover');
  };
  const pump = () => {
    clearTimeout(pumpT);
    const next = [...visible].find((t) => !live.has(t) && t.isConnected);
    if (next && live.size < MAX_LIVE) { mountThumb(next); pumpT = window.setTimeout(pump, 280); }
  };
  const observeTiles = () => {
    io?.disconnect(); live.forEach((_, t) => unmountThumb(t)); visible.clear();
    io = new IntersectionObserver((es) => {
      es.forEach((e) => { const t = e.target as HTMLElement; if (e.isIntersecting) visible.add(t); else { visible.delete(t); unmountThumb(t); } });
      pump();
    }, { root: root.querySelector('.rb-scroll'), rootMargin: '160px 0px' });
    list.querySelectorAll<HTMLElement>('.rb-tile').forEach((t) => io!.observe(t));
  };

  const load = async () => {
    try {
      const next = (await api.list()).sort((a, b) => b.createdAt - a.createdAt);
      const nextIds = next.map((x) => x.id).join(',');
      if (initialized && nextIds === lastIds) {
        items = next;
        patchTilesInPlace();
        return;
      }
      const isFirst = !initialized;
      initialized = true;
      items = next;
      render(isFirst);
    } catch {
      if (!initialized) { initialized = true; render(true); }
    }
  };

  const sendCode = async (code: string) => {
    if (items.some((i) => i.mine && i.code === code && Date.now() - i.createdAt < 6 * 3600e3)) { say('Bunu az önce göndermiştin zaten 🙈', true); return; }
    say('Gönderiliyor…');
    try {
      const it = await api.send(code);
      items = [it, ...items]; render();
      say('');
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

  const myHeart = isBeto ? '🤍' : '💜';
  const applyReaction = (idx: number, emoji: string | null) => {
    const it = items[idx];
    if (!it) return;
    const nextMap = { ...(it.reactions || {}) };
    if (emoji) nextMap[meKey] = emoji;
    else delete nextMap[meKey];
    it.reactions = nextMap;
    patchTilesInPlace();
    api.react?.(it.id, emoji).then((saved) => {
      it.reactions = saved;
      patchTilesInPlace();
    }).catch(() => {});
  };
  const popTileHeart = (tile: HTMLElement, emoji: string) => {
    const b = document.createElement('span');
    b.className = 'rb-heart-pop';
    b.textContent = emoji;
    tile.appendChild(b);
    if (!rm) {
      b.animate(
        [
          { opacity: 0, transform: 'translate(-50%,-50%) scale(.35)' },
          { opacity: 1, transform: 'translate(-50%,-50%) scale(1.22)', offset: 0.35 },
          { opacity: 1, transform: 'translate(-50%,-54%) scale(1)', offset: 0.65 },
          { opacity: 0, transform: 'translate(-50%,-72%) scale(1.12)' },
        ],
        { duration: 720, easing: 'cubic-bezier(.2,.9,.3,1)', fill: 'forwards' },
      ).onfinish = () => b.remove();
    } else {
      setTimeout(() => b.remove(), 450);
    }
  };

  let activeReactPop: HTMLElement | null = null;
  const closeReactPop = () => { activeReactPop?.remove(); activeReactPop = null; };
  const openReactPop = (tile: HTMLElement, idx: number) => {
    closeReactPop();
    const it = items[idx];
    if (!it) return;
    const myCur = it.reactions?.[meKey] || '';
    const r = tile.getBoundingClientRect();
    const pr = root.getBoundingClientRect();
    const palette = [myHeart, ...REEL_EMOJIS];
    const wrap = document.createElement('div');
    wrap.className = 'rb-rpop-wrap';
    wrap.innerHTML = `<div class="rb-rpop" role="menu">${palette.map(
      (em) => `<button type="button" class="rb-re ${em === myCur ? 'on' : ''}" data-em="${em}">${em}</button>`,
    ).join('')}</div>`;
    root.appendChild(wrap);
    activeReactPop = wrap;

    const bar = wrap.querySelector('.rb-rpop') as HTMLElement;
    const cx = Math.min(pr.width - 148, Math.max(148, r.left - pr.left + r.width / 2));
    const topY = Math.max(66, r.top - pr.top - 56);
    bar.style.left = `${cx}px`;
    bar.style.top = `${topY}px`;
    if (!rm) bar.animate([{ opacity: 0, transform: 'translate(-50%, 10px) scale(.86)' }, { opacity: 1, transform: 'translate(-50%, 0) scale(1)' }], { duration: 220, easing: 'cubic-bezier(.2,.9,.3,1.2)', fill: 'forwards' });

    wrap.addEventListener('click', (ev) => {
      const btn = (ev.target as HTMLElement).closest<HTMLButtonElement>('[data-em]');
      if (!btn) { closeReactPop(); return; }
      const picked = btn.dataset.em!;
      const nextEmoji = picked === myCur ? null : picked;
      applyReaction(idx, nextEmoji);
      if (nextEmoji) popTileHeart(tile, nextEmoji);
      closeReactPop();
    });
  };

  let tapTimer = 0;
  let lastTapIdx = -1;
  let lastTapAt = 0;

  // Basılı tutunca emoji/ifade çubuğu açılır (kaydırma hareketinde iptal olur)
  let holdTimer = 0;
  let holdX = 0, holdY = 0;
  let suppressClick = false;
  list.addEventListener('pointerdown', (e) => {
    const tgt = e.target as HTMLElement;
    if (tgt.closest('[data-del]')) return;
    const tile = tgt.closest('.rb-tile') as HTMLElement | null;
    if (!tile) return;
    const idx = +tile.dataset.i!;
    // İkinci dokunuş başladığı AN tek-tık açma zamanlayıcısını iptal et → çift tıkta oynatıcı asla açılmaz
    if (lastTapIdx === idx && performance.now() - lastTapAt < 380) {
      clearTimeout(tapTimer);
    }
    holdX = e.clientX; holdY = e.clientY;
    clearTimeout(holdTimer);
    holdTimer = window.setTimeout(() => {
      suppressClick = true;
      clearTimeout(tapTimer);
      try { navigator.vibrate?.(12); } catch { /* sessiz */ }
      openReactPop(tile, idx);
    }, 380);
  });
  list.addEventListener('pointermove', (e) => {
    if (!holdTimer) return;
    if (Math.hypot(e.clientX - holdX, e.clientY - holdY) > 10) { clearTimeout(holdTimer); holdTimer = 0; }
  }, { passive: true });
  const clearHold = () => { clearTimeout(holdTimer); holdTimer = 0; };
  list.addEventListener('pointerup', clearHold);
  list.addEventListener('pointercancel', clearHold);
  list.addEventListener('contextmenu', (e) => { if ((e.target as HTMLElement).closest('.rb-tile')) e.preventDefault(); });

  list.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { const t = (e.target as HTMLElement).closest('.rb-tile') as HTMLElement | null; if (t) { e.preventDefault(); openViewer(+t.dataset.i!); } } });
  list.addEventListener('click', async (e) => {
    if (suppressClick) { suppressClick = false; return; }
    const delBtn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-del]');
    if (delBtn) {
      e.stopPropagation();
      clearTimeout(tapTimer);
      const id = delBtn.dataset.del!;
      delBtn.disabled = true;
      try {
        await api.remove(id);
        items = items.filter((x) => x.id !== id);
        render(false);
      } catch {
        delBtn.disabled = false;
        say('Silinemedi, tekrar dene 🥺', true);
      }
      return;
    }
    const t = (e.target as HTMLElement).closest('.rb-tile') as HTMLElement | null;
    if (!t) return;
    const idx = +t.dataset.i!;
    const now = performance.now();
    if (lastTapIdx === idx && now - lastTapAt < 400) {
      clearTimeout(tapTimer);
      lastTapIdx = -1;
      lastTapAt = 0;
      const cur = items[idx]?.reactions?.[meKey] || '';
      const nextEmoji = cur === myHeart ? null : myHeart;
      applyReaction(idx, nextEmoji);
      if (nextEmoji) {
        try { navigator.vibrate?.(10); } catch { /* sessiz */ }
        popTileHeart(t, myHeart);
      }
      return;
    }
    lastTapIdx = idx;
    lastTapAt = now;
    clearTimeout(tapTimer);
    tapTimer = window.setTimeout(() => {
      lastTapIdx = -1;
      openViewer(idx);
    }, 340);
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
          <button type="button" class="rv-tap" aria-label="Instagram'da izle"></button>
          <span class="rv-crown">${crown(40)}</span>
          <span class="rv-bow">${bow(50)}</span>
        </div>
        <div class="rv-reacts" data-rv-reacts></div>
        <p class="rv-hint">izleyince buraya dönebilirsin 💗</p>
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
      const rvReacts = v.querySelector('[data-rv-reacts]');
      if (rvReacts) rvReacts.innerHTML = reactBadgesHtml(it.reactions);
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
      if (!it.mine && !it.seen) { it.seen = true; api.markSeen(it.id).catch(() => {}); patchTilesInPlace(); }
      (v.querySelector('.rv-prev') as HTMLElement).classList.toggle('off', idx >= items.length - 1);
      (v.querySelector('.rv-next') as HTMLElement).classList.toggle('off', idx <= 0);
    };
    // Instagram'ı yalnızca bu dokunuş açar (iPhone'da kurulu uygulamaya geçer). Yeni sekme + noopener: uygulamanın sayfası değişmez.
    const openIG = () => {
      const a = document.createElement('a');
      a.href = permalink(items[idx].code); a.target = '_blank'; a.rel = 'noopener noreferrer';
      document.body.appendChild(a); a.click(); a.remove();
    };
    (v.querySelector('.rv-tap') as HTMLElement).addEventListener('click', openIG);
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
    closeReactPop(); clearHold(); clearTimeout(tapTimer);
    unsub?.(); io?.disconnect(); live.forEach((_, t) => unmountThumb(t));
    if (!rm) root.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(30px)' }], { duration: 260, easing: 'ease-in' }).onfinish = () => root.remove();
    else root.remove();
  };
  (root.querySelector('.rb-x') as HTMLElement).addEventListener('click', closeAll);
  unsub = api.subscribe?.(() => load());
  load();
  return closeAll;
}
