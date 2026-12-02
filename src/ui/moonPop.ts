// "Ayı daha detaylı görmek ister misiniz?" — GECE aya dokununca açılır.
// Aşamalı: soru → (hayır derse tatlı ısrar) → teleskop odaklanır → ayın "gerçek yüzü": bir fotoğraf.
// Her seferinde farklı fotoğraf: karışık torba (hepsi gösterilmeden tekrar yok, art arda aynısı asla).
// Fotoğraflar uygulamanın içinde DEĞİL: Supabase'de gizli (private) bir klasörde, sadece ikiniz görebilirsiniz.

export interface MoonPhotosApi {
  /** klasördeki fotoğraf adları */
  list(): Promise<string[]>;
  /** tek fotoğraf için kısa ömürlü imzalı adres */
  url(name: string): Promise<string | null>;
}
export interface MoonOpts { me?: string; partnerName?: string; host?: HTMLElement }

const rnd = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const BAG = 'ay_bag', LAST = 'ay_last';
let open = false;

function shuffle<T>(a: T[]): T[] {
  const b = a.slice();
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
  return b;
}

/** karışık torba: hepsi bir kez gösterilmeden tekrar yok; torba yenilenince ilk foto son gösterilen olamaz */
function pickName(names: string[]): string | null {
  if (!names.length) return null;
  let bag: string[] = [], last = '';
  try { bag = JSON.parse(localStorage.getItem(BAG) || '[]'); last = localStorage.getItem(LAST) || ''; } catch { /* yok */ }
  bag = bag.filter((n) => names.includes(n));
  if (!bag.length) {
    bag = shuffle(names);
    if (bag.length > 1 && bag[0] === last) bag.push(bag.shift()!);
  }
  const name = bag.shift()!;
  try { localStorage.setItem(BAG, JSON.stringify(bag)); localStorage.setItem(LAST, name); } catch { /* yok */ }
  return name;
}

function moonArt(size = 120, id = 'ayg'): string {
  return `<svg class="ay-moon" width="${size}" height="${size}" viewBox="0 0 100 100" aria-hidden="true">
    <defs>
      <radialGradient id="${id}" cx="38%" cy="34%" r="70%"><stop offset="0" stop-color="#fffdf4"/><stop offset=".55" stop-color="#ece6d2"/><stop offset="1" stop-color="#bdb7a6"/></radialGradient>
      <radialGradient id="${id}c" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#d9d2bd"/><stop offset="1" stop-color="#b3ac98"/></radialGradient>
    </defs>
    <circle cx="50" cy="50" r="46" fill="url(#${id})"/>
    <circle cx="34" cy="38" r="9" fill="url(#${id}c)" opacity=".7"/><circle cx="62" cy="30" r="5" fill="url(#${id}c)" opacity=".6"/>
    <circle cx="60" cy="62" r="11" fill="url(#${id}c)" opacity=".55"/><circle cx="36" cy="68" r="4.5" fill="url(#${id}c)" opacity=".6"/>
    <circle cx="74" cy="48" r="3.5" fill="url(#${id}c)" opacity=".55"/>
    <circle cx="50" cy="50" r="46" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="1"/>
  </svg>`;
}

export function openMoon(api: MoonPhotosApi, o: MoonOpts = {}): Promise<void> {
  if (open) return Promise.resolve();
  open = true;
  return new Promise((resolve) => {
    const host = o.host || document.getElementById('app') || document.body;
    const isBeto = (o.me || 'beto') === 'beto';
    const p = o.partnerName || (isBeto ? 'Huu huu' : 'Beto');
    const rm = reduced();

    const Q = isBeto
      ? ['Ayı daha detaylı görmek ister misiniz prensesim?', 'Bu gece ay çok parlak… Yakından bakmak ister misiniz?', 'Teleskobum hazır prensesim. Aya bir bakalım mı?', 'Ayın yüzünü hiç yakından gördünüz mü?']
      : ['Ayını daha yakından görmek ister misin?', 'Bu gece ay çok güzel… Detaylı bakmak ister misin?', 'Teleskop hazır. Ayına bir bakalım mı?'];
    const TEASE = isBeto
      ? ['Emin misiniz? Bu gece ay sadece sizin için doğdu…', 'Ama ay size bakıyor prensesim… Bir kerecik?', 'Ayıp olur ama… ay çok güzel bu gece 🥺']
      : ['Emin misin? Bu gece ay çok güzel…', 'Bir kerecik bak, pişman olmazsın 🌙'];
    const SULK = ['Tamam… ay biraz küstü ama yarın gece yine burada 🌙', 'Peki… ay bulutların arkasına saklandı. Yarın tekrar dene 🌙'];
    const FOCUS = ['Teleskobu ayarlıyorum…', 'Odaklanıyorum…', 'Biraz daha yakın…', 'Neredeyse…'];
    const CAP = isBeto
      ? ['İşte ay. Gökyüzündeki sadece onun yansıması 🌙', 'Ay mı? Ben her gece bu yüze bakıyorum 💗', 'Dünyanın en güzel ayı: sen 👑', 'Gökyüzü kıskanıyor, çünkü asıl ay burada 🌙', `${p}'nun ayı tam karşında 🥹`, 'Ay bu kadar güzel olunca yıldızlar sönük kalıyor ✨']
      : [`İşte senin ayın: ${p} 🌙`, 'Gökyüzündeki ay ona benzemeye çalışıyor', 'Ay bu gece burada parlıyor 💙', 'Bu ayın yörüngesinde dönmek ne güzel 🥹', 'Asıl ay bu, gökyüzündeki kopyası ✨'];
    const CLOSE = isBeto ? ['Ay utandı 🙈', 'Biliyorum 🙈', 'Hihi 🌙', 'Seni seviyorum 💗'] : ['Ayım 💙', 'Ne güzel 🥹', 'Çok özledim', 'İyi geceler ayım 🌙'];
    const EMPTY = 'Ay bu gece bulutların arkasında saklandı… ama ben onu her gün görüyorum 💗';

    // foto adı + imzalı adres arka planda hazırlansın (soru ekranındayken)
    let photoP: Promise<string | null> | null = null;
    const loadPhoto = () => (photoP ??= (async () => {
      try {
        const name = pickName(await api.list());
        if (!name) return null;
        const u = await api.url(name);
        if (!u) return null;
        await new Promise<void>((ok, bad) => { const im = new Image(); im.onload = () => ok(); im.onerror = () => bad(); im.src = u; });
        return u;
      } catch { return null; }
    })());

    const root = document.createElement('div');
    root.className = `ay${isBeto ? ' ay-beto' : ''}`;
    root.innerHTML = `
      <div class="ay-scrim"></div>
      <div class="ay-stars" aria-hidden="true">${Array.from({ length: 26 }, (_, i) => `<i style="left:${(i * 37) % 100}%;top:${(i * 53) % 100}%;--d:${(i % 7) * 0.4}s;--s:${1 + (i % 3)}px"></i>`).join('')}</div>
      <div class="ay-card" role="dialog" aria-modal="true" aria-label="Ay">
        <div class="ay-eyebrow">✦ gece özel ✦</div>
        <div class="ay-lens"><div class="ay-lens-in">${moonArt(150)}</div><img class="ay-photo" alt="" decoding="async"><span class="ay-glare"></span></div>
        <div class="ay-text" data-t></div>
        <div class="ay-btns" data-b></div>
      </div>`;
    host.appendChild(root);
    const card = root.querySelector('.ay-card') as HTMLElement;
    const lens = root.querySelector('.ay-lens') as HTMLElement;
    const lensIn = root.querySelector('.ay-lens-in') as HTMLElement;
    const img = root.querySelector('.ay-photo') as HTMLImageElement;
    const tEl = root.querySelector('[data-t]') as HTMLElement;
    const bEl = root.querySelector('[data-b]') as HTMLElement;

    root.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 380, easing: 'ease-out', fill: 'both' });
    card.animate([{ opacity: 0, transform: 'translateY(30px) scale(.94)' }, { opacity: 1, transform: 'none' }],
      { duration: rm ? 150 : 620, easing: 'cubic-bezier(.2,1.2,.3,1)', fill: 'both' });

    const setText = (s: string) => {
      tEl.textContent = s;
      if (!rm) tEl.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'ease-out' });
    };
    const setBtns = (bs: { t: string; k: 'yes' | 'no'; on: () => void }[]) => {
      bEl.innerHTML = '';
      for (const b of bs) {
        const el = document.createElement('button');
        el.type = 'button'; el.className = `ay-btn ${b.k}`; el.textContent = b.t;
        el.addEventListener('click', b.on, { once: true });
        bEl.appendChild(el);
      }
      if (!rm) bEl.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: 120, fill: 'both' });
    };

    let closed = false;
    const close = async () => {
      if (closed) return; closed = true;
      await root.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 320, easing: 'ease-in', fill: 'forwards' }).finished.catch(() => {});
      root.remove(); open = false; resolve();
    };
    root.querySelector('.ay-scrim')!.addEventListener('click', () => { if (stage !== 'focus') void close(); });

    let stage: 'ask' | 'tease' | 'focus' | 'shown' = 'ask';
    let noCount = 0;

    const ask = () => {
      stage = 'ask';
      setText(rnd(Q));
      setBtns([{ t: 'Evet, göster 🌙', k: 'yes', on: reveal }, { t: 'Hayır', k: 'no', on: no }]);
      void loadPhoto();
    };
    const no = () => {
      noCount++;
      if (noCount === 1) {
        stage = 'tease';
        if (!rm) lens.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(-8deg)' }, { transform: 'rotate(6deg)' }, { transform: 'rotate(0)' }], { duration: 520 });
        setText(rnd(TEASE));
        setBtns([{ t: 'Peki, göster 🌙', k: 'yes', on: reveal }, { t: 'Yine de hayır', k: 'no', on: no }]);
      } else {
        setText(rnd(SULK));
        if (!rm) lensIn.animate([{ filter: 'brightness(1)' }, { filter: 'brightness(.45)' }], { duration: 900, fill: 'forwards' });
        setBtns([{ t: 'İyi geceler 🌙', k: 'yes', on: () => void close() }]);
      }
    };

    async function reveal() {
      stage = 'focus';
      bEl.innerHTML = '';
      root.classList.add('focusing');
      const zoom = rm ? null : lensIn.animate(
        [{ transform: 'scale(1)', filter: 'blur(0)' }, { transform: 'scale(1.8)', filter: 'blur(1.5px)', offset: 0.5 }, { transform: 'scale(3.2)', filter: 'blur(5px)' }],
        { duration: 2300, easing: 'cubic-bezier(.5,0,.6,1)', fill: 'forwards' });
      const steps = (async () => {
        for (const f of FOCUS.slice(0, rm ? 1 : 3)) { setText(f); await sleep(rm ? 300 : 760); }
      })();
      const [url] = await Promise.all([loadPhoto(), steps, zoom?.finished.catch(() => {})]);
      if (closed) return;
      root.classList.remove('focusing');
      stage = 'shown';
      if (url) {
        img.src = url;
        root.classList.add('shown');
        if (!rm) {
          img.animate([{ opacity: 0, transform: 'scale(1.25)', filter: 'blur(8px)' }, { opacity: 1, transform: 'scale(1)', filter: 'blur(0)' }], { duration: 900, easing: 'cubic-bezier(.2,.9,.3,1)', fill: 'both' });
          lens.animate([{ borderRadius: '50%' }, { borderRadius: '50%', offset: 0.35 }, { borderRadius: '22px' }], { duration: 1100, easing: 'cubic-bezier(.3,1,.4,1)', fill: 'both' });
          sparkle();
        }
        setText(rnd(CAP));
      } else {
        lensIn.getAnimations().forEach((a) => a.cancel());
        setText(EMPTY);
      }
      setBtns([{ t: rnd(CLOSE), k: 'yes', on: () => void close() }]);
    }

    function sparkle() {
      for (let i = 0; i < 14; i++) {
        const s = document.createElement('i');
        s.className = 'ay-spark';
        s.textContent = i % 3 ? '✦' : isBeto ? '♡' : '✧';
        const a = (i / 14) * Math.PI * 2, r = 120 + Math.random() * 60;
        s.style.left = '50%'; s.style.top = '40%';
        card.appendChild(s);
        s.animate([{ transform: 'translate(-50%,-50%) scale(.3)', opacity: 0 }, { opacity: 1, offset: 0.25 },
          { transform: `translate(calc(-50% + ${Math.cos(a) * r}px), calc(-50% + ${Math.sin(a) * r}px)) scale(1)`, opacity: 0 }],
          { duration: 1300 + Math.random() * 500, delay: 250 + i * 30, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'both' }).finished.then(() => s.remove(), () => s.remove());
      }
    }

    ask();
  });
}

/** sahne: gece mi? (gündüz aya dokununca hiçbir şey olmaz) */
export const MOON_NIGHT_MAX_DAYLIGHT = 0.35;
