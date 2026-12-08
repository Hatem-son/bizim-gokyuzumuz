// "Kalp kalbe" — ikiniz de uygulamadayken ~12 sn içinde ikiniz de kalp atarsanız açılır.
// Ortak, canlı bir defter sayfası: karşı tarafın yazdığı HARF HARF anında görünür; gönderilen satırlar sayfada kalır.
// Kalıcı değildir: hiçbir şey kaydedilmez, sayfa kapanınca biter. Paketler mevcut şifreli canlı kanaldan (sealJSON) gider.

export type KKPacket =
  | { t: 'kk_hi' }
  | { t: 'kk_type'; text: string }
  | { t: 'kk_send'; id: string; text: string }
  | { t: 'kk_bye' };

export interface KKApi {
  send(p: KKPacket): void;
  on(cb: (p: KKPacket) => void): () => void;
}
export interface KKOpts {
  host: HTMLElement;
  me: string;              // 'beto' | 'hamham' | 'ham'
  myName: string;
  partnerName: string;
  api: KKApi;
  onClose?: () => void;
}

export const KK_WINDOW_MS = 12_000;
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));
const HEART = (c: string, s = 40) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7.5-4.6-9.6-9.3C.9 8.2 3 4.5 6.6 4.5c2.1 0 3.9 1.2 5.4 3.1 1.5-1.9 3.3-3.1 5.4-3.1 3.6 0 5.7 3.7 4.2 7.2C19.5 16.4 12 21 12 21z" fill="${c}"/></svg>`;

/** iki kalbin aynı anda atıldığını yakalar (spam korumalı + en az 1 saat arayla tetiklenir) */
const SPAM_WINDOW_MS = 25_000;
const SPAM_MAX_TAPS = 3; // 25 sn içinde 3+ kez basılıyorsa spam say, senkronu tetikleme
const SYNC_COOLDOWN_MS = 60 * 60 * 1000; // en az 1 saat
const SYNC_KEY = 'gk.lastHeartSyncAt';

export class HeartSync {
  private mine = 0;
  private theirs = 0;
  private lastOpen = 0;
  private myTaps: number[] = [];
  private theirTaps: number[] = [];
  constructor(private onBoth: () => void) {
    try {
      const saved = Number(localStorage.getItem(SYNC_KEY) || '0');
      if (Number.isFinite(saved)) this.lastOpen = saved;
    } catch { /* yok */ }
  }
  private recordTap(list: number[], now: number): boolean {
    while (list.length && now - list[0] > SPAM_WINDOW_MS) list.shift();
    list.push(now);
    return list.length >= SPAM_MAX_TAPS;
  }
  myHeart(now = Date.now()) {
    if (this.recordTap(this.myTaps, now)) { this.mine = 0; return; }
    this.mine = now;
    this.check(now);
  }
  partnerHeart(now = Date.now()) {
    if (this.recordTap(this.theirTaps, now)) { this.theirs = 0; return; }
    this.theirs = now;
    this.check(now);
  }
  private check(now: number) {
    if (
      this.mine &&
      this.theirs &&
      Math.abs(this.mine - this.theirs) <= KK_WINDOW_MS &&
      now - this.lastOpen >= SYNC_COOLDOWN_MS
    ) {
      this.lastOpen = now;
      this.mine = 0;
      this.theirs = 0;
      try { localStorage.setItem(SYNC_KEY, String(now)); } catch { /* yok */ }
      this.onBoth();
    }
  }
}

let isOpen = false;
export function kalpKalbeOpen() { return isOpen; }

export function openKalpKalbe(o: KKOpts): { close: () => void } {
  if (isOpen) return { close: () => {} };
  isOpen = true;
  const rm = reduced();
  const isBeto = o.me === 'beto';
  const myCol = isBeto ? '#e0568f' : '#4f7fe0';
  const paCol = isBeto ? '#4f7fe0' : '#e0568f';

  const el = document.createElement('div');
  el.className = `kk${isBeto ? ' kk-beto' : ''}`;
  el.innerHTML = `
    <div class="kk-scrim"></div>
    <div class="kk-intro" aria-hidden="true">
      <div class="kk-h a">${HEART(paCol, 64)}</div><div class="kk-h b">${HEART(myCol, 64)}</div>
      <div class="kk-merge">${HEART('url(#kkg)', 96)}</div>
      <div class="kk-intro-tx">Kalplerimiz aynı anda attı</div>
    </div>
    <div class="kk-book" role="dialog" aria-label="Kalp kalbe">
      <div class="kk-head">
        <span class="kk-beat">${HEART('url(#kkg)', 28)}</span>
        <div class="kk-ht"><b>Kalp kalbe</b><span data-st>İkimiz de buradayız</span></div>
        <button type="button" class="kk-x" data-x aria-label="Kapat">✕</button>
      </div>
      <div class="kk-paper" data-paper>
        <div class="kk-hint">Ne yazarsan ${esc(o.partnerName)} aynı anda görüyor.<br>Bu sayfa kaydedilmez, kapanınca biter.</div>
        <div class="kk-lines" data-lines></div>
        <div class="kk-live" data-live hidden><span class="kk-live-tx" data-lt></span><i class="kk-caret"></i></div>
      </div>
      <div class="kk-bar">
        <textarea class="kk-in" data-in rows="1" maxlength="400" placeholder="Bir şey yaz…" enterkeyhint="send"></textarea>
        <button type="button" class="kk-send" data-send aria-label="Gönder">${HEART('#fff', 22)}</button>
      </div>
    </div>
    <svg width="0" height="0" style="position:absolute"><defs><linearGradient id="kkg" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#6f9bff"/><stop offset="1" stop-color="#ff6fa8"/></linearGradient></defs></svg>`;
  el.style.setProperty('--my', myCol);
  el.style.setProperty('--pa', paCol);
  o.host.appendChild(el);

  const $ = (s: string) => el.querySelector(s) as HTMLElement;
  const book = $('.kk-book'), intro = $('.kk-intro'), paper = $('[data-paper]'), lines = $('[data-lines]');
  const live = $('[data-live]'), lt = $('[data-lt]'), input = $('[data-in]') as HTMLTextAreaElement, st = $('[data-st]');

  // ---- açılış: iki kalp iki yandan gelir, birleşir, atar; sonra defter açılır
  void (async () => {
    el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, fill: 'both' });
    if (!rm) {
      const a = $('.kk-h.a'), b = $('.kk-h.b'), m = $('.kk-merge'), tx = $('.kk-intro-tx');
      a.animate([{ transform: 'translate(-48vw, 10vh) rotate(-30deg)', opacity: 0 }, { opacity: 1, offset: .2 }, { transform: 'translate(-18px,0) rotate(-8deg)' }], { duration: 1000, easing: 'cubic-bezier(.3,.9,.4,1)', fill: 'both' });
      await b.animate([{ transform: 'translate(48vw, -10vh) rotate(30deg)', opacity: 0 }, { opacity: 1, offset: .2 }, { transform: 'translate(18px,0) rotate(8deg)' }], { duration: 1000, easing: 'cubic-bezier(.3,.9,.4,1)', fill: 'both' }).finished;
      a.animate([{ opacity: 1 }, { opacity: 0, transform: 'translate(0,0) scale(.6)' }], { duration: 300, fill: 'forwards' });
      b.animate([{ opacity: 1 }, { opacity: 0, transform: 'translate(0,0) scale(.6)' }], { duration: 300, fill: 'forwards' });
      m.animate([{ opacity: 0, transform: 'scale(.4)' }, { opacity: 1, transform: 'scale(1.25)', offset: .45 }, { transform: 'scale(.95)', offset: .7 }, { opacity: 1, transform: 'scale(1)' }], { duration: 700, easing: 'ease-out', fill: 'both' });
      ring(intro);
      await tx.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 600, delay: 300, fill: 'both' }).finished;
      await new Promise((r) => setTimeout(r, 900));
      await intro.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(-20px) scale(.9)' }], { duration: 400, fill: 'forwards' }).finished;
    }
    intro.remove();
    book.classList.add('on');
    book.animate([{ opacity: 0, transform: 'translateY(40px) scale(.96)' }, { opacity: 1, transform: 'none' }], { duration: rm ? 100 : 600, easing: 'cubic-bezier(.2,1.1,.3,1)', fill: 'both' });
  })();

  function ring(host: HTMLElement) {
    for (let i = 0; i < 2; i++) {
      const r = document.createElement('i'); r.className = 'kk-ring'; host.appendChild(r);
      r.animate([{ transform: 'translate(-50%,-50%) scale(.4)', opacity: .9 }, { transform: 'translate(-50%,-50%) scale(2.4)', opacity: 0 }], { duration: 1400, delay: i * 350, easing: 'ease-out', fill: 'both' }).finished.then(() => r.remove(), () => r.remove());
    }
  }

  // ---- satırlar
  const addLine = (text: string, mine: boolean) => {
    const d = document.createElement('div');
    d.className = `kk-line ${mine ? 'me' : 'pa'}`;
    d.innerHTML = `<span class="kk-who">${esc(mine ? o.myName : o.partnerName)}</span><span class="kk-tx">${esc(text)}</span>`;
    lines.appendChild(d);
    if (!rm) d.animate([{ opacity: 0, transform: `translateX(${mine ? 14 : -14}px)` }, { opacity: 1, transform: 'none' }], { duration: 380, easing: 'ease-out' });
    paper.scrollTo({ top: paper.scrollHeight, behavior: rm ? 'auto' : 'smooth' });
  };
  const setLive = (text: string) => {
    live.hidden = !text;
    lt.textContent = text;
    if (text) paper.scrollTo({ top: paper.scrollHeight });
  };

  // ---- gönderme / canlı yazma
  let lastType = 0, typeTimer = 0;
  const pushType = () => {
    const now = Date.now();
    clearTimeout(typeTimer);
    if (now - lastType > 90) { lastType = now; o.api.send({ t: 'kk_type', text: input.value.slice(0, 400) }); }
    else typeTimer = window.setTimeout(pushType, 90);
  };
  input.addEventListener('input', () => {
    input.style.height = 'auto'; input.style.height = `${Math.min(110, input.scrollHeight)}px`;
    pushType();
  });
  const send = () => {
    const text = input.value.trim();
    if (!text) return;
    const id = Math.random().toString(36).slice(2, 10);
    o.api.send({ t: 'kk_send', id, text });
    o.api.send({ t: 'kk_type', text: '' });
    addLine(text, true);
    input.value = ''; input.style.height = 'auto';
    input.focus();
  };
  $('[data-send]').addEventListener('click', send);
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } });

  let partnerGone = false;
  const seenIds = new Set<string>();
  const unsub = o.api.on((p) => {
    if (p.t === 'kk_type') { if (!partnerGone) setLive(p.text); }
    else if (p.t === 'kk_send') { if (seenIds.has(p.id)) return; seenIds.add(p.id); setLive(''); addLine(p.text, false); pulse(); }
    else if (p.t === 'kk_bye') { partnerGone = true; setLive(''); st.textContent = `${o.partnerName} sayfadan ayrıldı`; el.classList.add('alone'); }
    else if (p.t === 'kk_hi') { partnerGone = false; st.textContent = 'İkimiz de buradayız'; el.classList.remove('alone'); }
  });
  o.api.send({ t: 'kk_hi' });
  // uygulama arka plana atılınca karşı taraf "ayrıldı" görsün; geri gelince tekrar "buradayız"
  const vis = () => o.api.send(document.hidden ? { t: 'kk_bye' } : { t: 'kk_hi' });
  document.addEventListener('visibilitychange', vis);

  function pulse() {
    if (rm) return;
    $('.kk-beat').animate([{ transform: 'scale(1)' }, { transform: 'scale(1.35)' }, { transform: 'scale(1)' }], { duration: 420, easing: 'ease-out' });
  }

  let closed = false;
  const close = () => {
    if (closed) return; closed = true;
    o.api.send({ t: 'kk_bye' });
    unsub();
    document.removeEventListener('visibilitychange', vis);
    clearTimeout(typeTimer);
    void el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: 'forwards' }).finished.catch(() => {}).then(() => { el.remove(); isOpen = false; o.onClose?.(); });
  };
  $('[data-x]').addEventListener('click', close);
  return { close };
}
