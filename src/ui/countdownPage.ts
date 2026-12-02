// 9 Ocak geri sayımı — özel sürüm.
// Arka plan: gizli "ay-fotolari" klasöründeki fotoğraflar bulanık, yavaş kayan (Ken Burns) bir perde.
// Ortada polaroid destesi: 5 sn'de bir (ya da dokununca) üstteki uçup alta gider, yenisi gelir.
// Her şey sadece o telefonun hafızasında (blob:) — sayfa kapanınca adresler silinir.
import { lilyBloom } from './lily';

export interface CountdownOpts {
  target: number;                 // ms
  start?: number;                 // yolculuğun başlangıcı (ilerleme çubuğu için)
  now?: () => number;
  me?: string;
  partnerName?: string;
  host: HTMLElement;
  /** fotoğraf adresleri (blob:/data:/https) — boş dönerse sayfa fotoğrafsız da güzel görünür */
  photos?: () => Promise<string[]>;
  onClose?: () => void;
}

const rnd = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const pad = (n: number) => String(n).padStart(2, '0');
const X = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const CROWN = '<svg width="34" height="24" viewBox="0 0 34 24" aria-hidden="true"><path d="M3 20L1 6l8 6 8-11 8 11 8-6-2 14z" fill="#ffd98a" stroke="#c9963b" stroke-width="1.2" stroke-linejoin="round"/><circle cx="17" cy="4" r="2" fill="#ff8fbe"/><circle cx="2" cy="6" r="1.6" fill="#ff8fbe"/><circle cx="32" cy="6" r="1.6" fill="#ff8fbe"/><rect x="3" y="19" width="28" height="3" rx="1.5" fill="#e8b85a"/></svg>';

function parts(ms: number) {
  const t = Math.max(0, ms);
  return { d: Math.floor(t / 864e5), h: Math.floor(t / 36e5) % 24, m: Math.floor(t / 6e4) % 60, s: Math.floor(t / 1e3) % 60 };
}

export function openCountdownSpecial(o: CountdownOpts) {
  const now = o.now ?? (() => Date.now());
  const isBeto = (o.me || 'beto') === 'beto';
  const rm = reduced();
  const start = o.start ?? o.target - 120 * 864e5;
  const dt = new Date(o.target);
  const dateStr = dt.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
  const wd = dt.toLocaleDateString('tr-TR', { weekday: 'long' });

  const EYEBROW = isBeto ? 'Doğum gününe' : `${o.partnerName || 'Beto'}'nun doğum gününe`;
  const CAPS = isBeto
    ? ['Aşkım bak bir güzelliklere bak 🥹', 'Şu tatlılığa bir baaak 💗', 'Bak bak bak… ne kadar tatlı 🥹', 'Şu gözlere bir baaak ✨', 'Bu güzellik kimin? Benim prensesimin 👑',
       'Ben bu yüze her gün yeniden aşık oluyorum', 'Bu kadar tatlı olmak yasak olmalı prensesim', 'Dünyanın en güzel yüzüne {d} gün sonra bir yaş daha', 'Şu gülüşe bir bak, kalbim eriyor 🫶', 'Aynaya her baktığında bunu gör aşkım 💗']
    : ['Şu tatlılığa bir baaak 💙', 'Bu gülüşe {d} gün kaldı', '{d} gün sonra yanında olacağım', 'Bak bak bak… ne kadar tatlı 🥹', 'Dünyanın en güzel doğum günü geliyor', 'Takvim bile onu bekliyor'];

  const el = document.createElement('div');
  el.className = `cdpage cdx${isBeto ? ' cdx-beto' : ''}`;
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', '9 Ocak geri sayımı');
  el.innerHTML = `
    <div class="cdx-bg" aria-hidden="true"><div class="cdx-bg-a"></div><div class="cdx-bg-b"></div><div class="cdx-veil"></div></div>
    <div class="cdx-motes" aria-hidden="true">${Array.from({ length: 18 }, (_, i) => `<i style="left:${(i * 41) % 100}%;--d:${(i % 9) * 0.9}s;--t:${9 + (i % 5) * 2}s;--s:${3 + (i % 3) * 2}px">${isBeto && i % 3 === 0 ? '♡' : ''}</i>`).join('')}</div>
    <button type="button" class="icon-btn cdx-x" data-x aria-label="Kapat">${X}</button>
    <div class="cdx-top">
      <div class="cdx-crown">${CROWN}</div>
      <div class="cdx-eyebrow">${EYEBROW}</div>
      <div class="cdx-days"><b data-d>0</b><span data-dl>gün</span></div>
      <div class="cdx-hms" data-hms></div>
    </div>
    <div class="cdx-stack" data-stack aria-label="Fotoğraflar"></div>
    <div class="cdx-cap" data-cap></div>
    <div class="cdx-trip">
      <div class="cdx-bar"><span data-fill></span><i data-heart>${isBeto ? '♡' : '♥'}</i></div>
      <div class="cdx-trip-tx"><span data-pct></span><span>${dateStr} · ${wd}</span></div>
    </div>
    <div class="cdx-lily l">${lilyBloom(70, -18, 'sway')}</div>
    <div class="cdx-lily r">${lilyBloom(58, 22, 'sway')}</div>`;
  o.host.appendChild(el);

  const $ = (s: string) => el.querySelector(s) as HTMLElement;
  const stack = $('[data-stack]');
  const bgA = $('.cdx-bg-a'), bgB = $('.cdx-bg-b');
  el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 420, easing: 'ease-out' });
  if (!rm) {
    $('.cdx-top').animate([{ opacity: 0, transform: 'translateY(-14px)' }, { opacity: 1, transform: 'none' }], { duration: 700, delay: 120, easing: 'cubic-bezier(.2,.9,.3,1)', fill: 'both' });
    $('.cdx-trip').animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 700, delay: 300, easing: 'cubic-bezier(.2,.9,.3,1)', fill: 'both' });
  }

  // ---- sayaç
  let lastD = -1;
  const celebrate = () => {
    el.classList.add('cdx-day');
    $('.cdx-eyebrow').textContent = isBeto ? 'Bugün senin günün' : 'Bugün onun günü';
    $('[data-dl]').textContent = '';
    $('[data-d]').textContent = 'İyi ki doğdun';
    $('[data-hms]').innerHTML = '';
    confetti();
  };
  const tick = () => {
    if (!el.isConnected) return;
    const ms = o.target - now();
    if (ms <= 0) { if (!el.classList.contains('cdx-day')) celebrate(); return; }
    const t = parts(ms);
    if (t.d !== lastD) {
      lastD = t.d;
      $('[data-d]').textContent = String(t.d);
      $('[data-dl]').textContent = t.d === 1 ? 'gün kaldı' : 'gün';
    }
    $('[data-hms]').innerHTML = ([['saat', t.h], ['dakika', t.m], ['saniye', t.s]] as const)
      .map(([l, v]) => `<div><b>${pad(v)}</b><span>${l}</span></div>`).join('<em>:</em>');
    const frac = Math.min(1, Math.max(0, (now() - start) / (o.target - start)));
    $('[data-fill]').style.width = `${(frac * 100).toFixed(2)}%`;
    $('[data-heart]').style.left = `${(frac * 100).toFixed(2)}%`;
    $('[data-pct]').textContent = `Yolun %${Math.floor(frac * 100)}'i bitti`;
  };
  tick();
  const iv = window.setInterval(tick, 1000);

  // ---- fotoğraflar
  let urls: string[] = [];
  let order: number[] = [];
  let cur = 0;
  let timer = 0;
  let bgFlip = false;

  let capTimer = 0;
  const caption = () => {
    const c = $('[data-cap]');
    const d = Math.max(0, lastD);
    const text = rnd(CAPS).replace('{d}', String(d));
    clearTimeout(capTimer);
    if (rm) { c.textContent = text; return; }
    // kelimeler bölünmesin; her harf ayrı span; "baaak / çoook" gibi uzatılan kelimeler dalgalansın
    let k = 0;
    c.innerHTML = text.split(' ').map((w) => {
      const wavy = /(\p{L})\1{2,}/u.test(w);
      const chars = Array.from(w).map((ch) => `<span class="cdx-ch" style="--k:${k++}">${ch}</span>`).join('');
      k++;
      return `<span class="cdx-w${wavy ? ' wavy' : ''}">${chars}</span>`;
    }).join(' ');
    c.classList.remove('in'); void c.offsetWidth; c.classList.add('in');
    // yazı bitince kalp parıltısı
    capTimer = window.setTimeout(() => {
      const hrt = document.createElement('i');
      hrt.className = 'cdx-capheart'; hrt.textContent = isBeto ? '♡' : '✦';
      c.appendChild(hrt);
      hrt.animate([{ opacity: 0, transform: 'translateY(4px) scale(.5)' }, { opacity: 1, transform: 'translateY(-10px) scale(1.1)', offset: .4 }, { opacity: 0, transform: 'translateY(-26px) scale(.9)' }], { duration: 1400, easing: 'ease-out' }).finished.then(() => hrt.remove(), () => hrt.remove());
    }, k * 38 + 500);
  };
  const setBg = (u: string) => {
    const [show, hide] = bgFlip ? [bgA, bgB] : [bgB, bgA];
    bgFlip = !bgFlip;
    show.style.backgroundImage = `url("${u}")`;
    show.classList.add('on'); hide.classList.remove('on');
    if (!rm) show.animate([{ transform: 'scale(1.15) translate(-2%,1%)' }, { transform: 'scale(1.3) translate(2%,-2%)' }], { duration: 14000, easing: 'linear', fill: 'both' });
  };
  const card = (u: string, k: number) => {
    const c = document.createElement('div');
    c.className = 'cdx-pol';
    c.style.setProperty('--r', `${[-5, 4, -2, 6, -7, 3][k % 6]}deg`);
    c.innerHTML = `<div class="cdx-pol-img" style="background-image:url('${u}')"></div><span class="cdx-tape"></span>`;
    return c;
  };
  const render = () => {
    stack.innerHTML = '';
    const n = Math.min(3, urls.length);
    for (let i = n - 1; i >= 0; i--) {
      const idx = order[(cur + i) % order.length];
      const c = card(urls[idx], cur + i);
      c.style.setProperty('--z', String(i));
      c.classList.toggle('top', i === 0);
      stack.appendChild(c);
    }
  };
  const next = async () => {
    if (urls.length < 2) return;
    const top = stack.querySelector('.cdx-pol.top') as HTMLElement | null;
    if (top && !rm) {
      const dir = Math.random() < 0.5 ? -1 : 1;
      await top.animate([{ transform: 'rotate(var(--r))' }, { transform: `translate(${dir * 140}%, -12%) rotate(${dir * 24}deg)`, opacity: 0 }],
        { duration: 520, easing: 'cubic-bezier(.5,0,.7,.4)', fill: 'forwards' }).finished.catch(() => {});
    }
    cur = (cur + 1) % order.length;
    render();
    const nt = stack.querySelector('.cdx-pol.top') as HTMLElement | null;
    if (nt && !rm) nt.animate([{ transform: 'rotate(var(--r)) scale(.94)' }, { transform: 'rotate(var(--r)) scale(1)' }], { duration: 380, easing: 'cubic-bezier(.3,1.5,.5,1)' });
    setBg(urls[order[cur]]);
    caption();
  };
  const restartTimer = () => { clearInterval(timer); timer = window.setInterval(() => void next(), 5200); };
  stack.addEventListener('click', () => { void next(); restartTimer(); });

  void (async () => {
    try { urls = (await o.photos?.()) ?? []; } catch { urls = []; }
    if (!el.isConnected) return;
    if (!urls.length) { el.classList.add('cdx-nophoto'); caption(); return; }
    order = urls.map((_, i) => i).sort(() => Math.random() - 0.5);
    render();
    setBg(urls[order[0]]);
    caption();
    if (!rm) stack.animate([{ opacity: 0, transform: 'translateY(30px) scale(.9)' }, { opacity: 1, transform: 'none' }], { duration: 800, easing: 'cubic-bezier(.2,1.1,.3,1)', fill: 'both' });
    restartTimer();
  })();

  function confetti() {
    if (rm) return;
    const cols = isBeto ? ['#ff8fbe', '#ffd0e3', '#ffd98a', '#fff'] : ['#ffd98a', '#9ec2ff', '#fff', '#ff9ec0'];
    for (let i = 0; i < 60; i++) {
      const c = document.createElement('i');
      c.className = 'cdx-conf';
      c.style.background = rnd(cols);
      c.style.left = `${Math.random() * 100}%`;
      el.appendChild(c);
      c.animate([{ transform: 'translateY(-10vh) rotate(0)' }, { transform: `translateY(110vh) rotate(${720 * (Math.random() - 0.5)}deg)` }],
        { duration: 2600 + Math.random() * 2200, delay: Math.random() * 1200, easing: 'cubic-bezier(.3,.6,.6,1)', fill: 'both' }).finished.then(() => c.remove(), () => c.remove());
    }
  }

  const close = async () => {
    clearInterval(iv); clearInterval(timer);
    await el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 280, fill: 'forwards' }).finished.catch(() => {});
    el.remove();
    o.onClose?.();
  };
  $('[data-x]').addEventListener('click', () => void close());
  return { close };
}
