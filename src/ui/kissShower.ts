// Beto uygulamaya ara sıra girdiğinde ekranı / kamerayı öpen gerçekçi öpücük animasyonu.
// Yazı yok, sadece öpücük izleri, hafif cam buğusu, cam dokunuş halkası ve ince parıltılar.
// pointer-events: none olduğu için kullanıcı etkileşimini asla engellemez.

const KISS_COOLDOWN_MS = 3 * 60 * 60 * 1000; // en az 3 saat ara
const KISS_CHANCE = 0.45; // ara sıra (sürpriz hissi için %45 olasılık)
const KISS_KEY = 'gk.lastKissAt';

interface KissSpec {
  x: number;    // %
  y: number;    // %
  w: number;    // px (390px ekrana göre ölçeklenir)
  rot: number;  // deg
  t: number;    // ms gecikme
  hero?: boolean;
}

const PALETTE = [
  { main: '#ff4f8b', hi: '#ffc6dc', deep: '#a31347', glow: 'rgba(255,79,139,.55)' },
  { main: '#f0356b', hi: '#ffb8cd', deep: '#8f0d36', glow: 'rgba(240,53,107,.55)' },
  { main: '#ff6ba0', hi: '#ffd4e6', deep: '#b01c55', glow: 'rgba(255,107,160,.52)' },
  { main: '#e62c5c', hi: '#ffbacb', deep: '#820b2d', glow: 'rgba(230,44,92,.55)' },
];

// Doğal ritim: mwah… mwah… mwah-mwah-mwah… ve ortada yakın plan final öpücüğü
const CHOREOGRAPHY: KissSpec[] = [
  { x: 24, y: 23, w: 92,  rot: -19, t: 100 },
  { x: 76, y: 21, w: 98,  rot: 17,  t: 440 },
  { x: 19, y: 50, w: 102, rot: 13,  t: 760 },
  { x: 81, y: 46, w: 94,  rot: -21, t: 980 },
  { x: 31, y: 74, w: 96,  rot: -15, t: 1180 },
  { x: 73, y: 73, w: 100, rot: 19,  t: 1340 },
  { x: 52, y: 26, w: 88,  rot: -7,  t: 1520 },
  { x: 26, y: 36, w: 84,  rot: 22,  t: 1680 },
  { x: 68, y: 60, w: 90,  rot: -12, t: 1840 },
  { x: 50, y: 48, w: 178, rot: -5,  t: 2220, hero: true },
];

let uid = 0;
let activeWrap: HTMLElement | null = null;

function kissSVG(p: (typeof PALETTE)[number], id: number): string {
  return `<svg viewBox="0 0 140 90" width="100%" height="100%" aria-hidden="true" style="overflow:visible;filter:drop-shadow(0 4px 14px ${p.glow})">
    <defs>
      <radialGradient id="ku-${id}" cx="50%" cy="32%" r="62%">
        <stop offset="0%" stop-color="${p.hi}" stop-opacity="0.96"/>
        <stop offset="38%" stop-color="${p.main}" stop-opacity="0.95"/>
        <stop offset="100%" stop-color="${p.deep}" stop-opacity="0.88"/>
      </radialGradient>
      <radialGradient id="kl-${id}" cx="50%" cy="62%" r="60%">
        <stop offset="0%" stop-color="${p.hi}" stop-opacity="0.92"/>
        <stop offset="44%" stop-color="${p.main}" stop-opacity="0.96"/>
        <stop offset="100%" stop-color="${p.deep}" stop-opacity="0.9"/>
      </radialGradient>
    </defs>
    <!-- Üst dudak (doğal aşk yayı) -->
    <path d="M12 43 C24 27, 42 13, 57 22 C63 25.5, 67 28, 70 28 C73 28, 77 25.5, 83 22 C98 13, 116 27, 128 43 C112 39, 93 41, 70 38.5 C47 41, 28 39, 12 43 Z"
          fill="url(#ku-${id})" opacity="0.94"/>
    <!-- Alt dolgun dudak -->
    <path d="M17 48.5 C35 51, 52 50, 70 51.5 C88 50, 105 51, 123 48.5 C115 68, 96 81, 70 81 C44 81, 25 68, 17 48.5 Z"
          fill="url(#kl-${id})" opacity="0.95"/>
    <!-- Yumuşak iç dudak gölgesi -->
    <path d="M27 45.5 Q70 48.5 113 45.5" stroke="${p.deep}" stroke-width="1.6" stroke-linecap="round" fill="none" opacity="0.22"/>
    <!-- Doğal ruj izi ince doku çizgileri -->
    <g stroke="${p.deep}" stroke-width="1.15" stroke-linecap="round" opacity="0.26" fill="none">
      <path d="M36 30 Q39 36 38 40"/>
      <path d="M48 25 Q50 32 49 38"/>
      <path d="M60 27 Q61 33 60 38"/>
      <path d="M80 27 Q79 33 80 38"/>
      <path d="M92 25 Q90 32 91 38"/>
      <path d="M104 30 Q101 36 102 40"/>
      <path d="M37 53 Q40 63 43 70"/>
      <path d="M51 53 Q53 65 54 76"/>
      <path d="M64 53 Q65 66 65 78"/>
      <path d="M76 53 Q75 66 75 78"/>
      <path d="M89 53 Q87 65 86 76"/>
      <path d="M103 53 Q100 63 97 70"/>
    </g>
    <!-- Islak/parlak cam yansıması -->
    <path d="M48 67 Q70 75 92 67" stroke="#ffffff" stroke-width="2.6" stroke-linecap="round" fill="none" opacity="0.34"/>
    <path d="M42 25 Q51 20 58 24" stroke="#ffffff" stroke-width="1.6" stroke-linecap="round" fill="none" opacity="0.28"/>
    <path d="M82 24 Q89 20 98 25" stroke="#ffffff" stroke-width="1.4" stroke-linecap="round" fill="none" opacity="0.24"/>
  </svg>`;
}

function miniHeart(color: string, size: number): string {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7.5-4.6-9.6-9.3C.9 8.2 3 4.5 6.6 4.5c2.1 0 3.9 1.2 5.4 3.1 1.5-1.9 3.3-3.1 5.4-3.1 3.6 0 5.7 3.7 4.2 7.2C19.5 16.4 12 21 12 21z" fill="${color}"/></svg>`;
}

/** Doğrudan öpücük animasyonunu oynatır (yazısız, tam ekran cam öpücüğü). */
export function playKissShower(host: HTMLElement): void {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (activeWrap?.isConnected) return;

  const wrap = document.createElement('div');
  wrap.className = 'kiss-shower';
  wrap.setAttribute('aria-hidden', 'true');
  wrap.style.cssText = 'position:fixed;inset:0;z-index:85;pointer-events:none;overflow:hidden;';

  const blush = document.createElement('div');
  blush.style.cssText =
    'position:absolute;inset:0;background:radial-gradient(circle at 50% 48%,rgba(255,105,160,.22) 0%,rgba(255,79,139,.07) 56%,rgba(0,0,0,0) 100%);opacity:0;transition:opacity 500ms ease;';
  wrap.appendChild(blush);
  host.appendChild(wrap);
  activeWrap = wrap;

  const scaleFactor = Math.max(0.82, Math.min(1.22, (host.clientWidth || window.innerWidth || 390) / 390));
  const timers: number[] = [];

  requestAnimationFrame(() => {
    blush.style.opacity = '1';
  });

  const spawnBurst = (cxPct: number, cyPct: number, color: string, count: number, hero = false) => {
    for (let i = 0; i < count; i++) {
      const sp = document.createElement('div');
      const sz = hero ? 10 + (i % 3) * 4 : 7 + (i % 2) * 3;
      sp.style.cssText = `position:absolute;left:${cxPct}%;top:${cyPct}%;pointer-events:none;will-change:transform,opacity;`;
      sp.innerHTML = miniHeart(i % 2 === 0 ? '#ffffff' : color, sz);
      wrap.appendChild(sp);
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
      const dist = (hero ? 58 : 30) + Math.random() * (hero ? 48 : 26);
      const dx = Math.cos(ang) * dist;
      const dy = Math.sin(ang) * dist - (hero ? 24 : 14);
      sp.animate(
        [
          { transform: 'translate(-50%,-50%) scale(.2)', opacity: 0 },
          { transform: `translate(calc(-50% + ${dx * 0.45}px),calc(-50% + ${dy * 0.45}px)) scale(1.08)`, opacity: 0.95, offset: 0.34 },
          { transform: `translate(calc(-50% + ${dx}px),calc(-50% + ${dy - 18}px)) scale(.45)`, opacity: 0 },
        ],
        { duration: (hero ? 1250 : 920) + Math.random() * 280, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'forwards' }
      ).finished.then(() => sp.remove());
    }
  };

  CHOREOGRAPHY.forEach((k, idx) => {
    const tm = window.setTimeout(() => {
      if (!wrap.isConnected) return;
      const p = PALETTE[idx % PALETTE.length];
      const w = Math.round(k.w * scaleFactor);
      const h = Math.round(w * 0.64);

      const node = document.createElement('div');
      node.className = 'kiss-node';
      node.style.cssText = `position:absolute;left:${k.x}%;top:${k.y}%;width:${w}px;height:${h}px;transform-origin:center center;will-change:transform,opacity,filter;`;

      // Sıcak cam buğusu halkası
      const mist = document.createElement('div');
      mist.style.cssText =
        'position:absolute;left:50%;top:50%;width:165%;height:155%;transform:translate(-50%,-50%);border-radius:50%;background:radial-gradient(circle,rgba(255,232,242,.36) 0%,rgba(255,190,218,.14) 45%,rgba(255,190,218,0) 74%);filter:blur(11px);pointer-events:none;';

      // Cama dokunuş ışıltı halkası
      const ring = document.createElement('div');
      ring.style.cssText = `position:absolute;left:50%;top:50%;width:${Math.round(w * 0.9)}px;height:${Math.round(w * 0.9)}px;transform:translate(-50%,-50%) scale(.35);border-radius:50%;border:1.5px solid rgba(255,220,236,.55);opacity:0;pointer-events:none;`;

      node.appendChild(mist);
      node.appendChild(ring);
      node.insertAdjacentHTML('beforeend', kissSVG(p, ++uid));
      wrap.appendChild(node);

      // Kameraya / cama yaklaşıp yumuşakça basma fiziği
      node.animate(
        [
          {
            transform: `translate(-50%,-50%) rotate(${k.rot - 10}deg) scale(${k.hero ? 2.35 : 1.85})`,
            opacity: 0,
            filter: 'blur(9px)',
          },
          {
            transform: `translate(-50%,-50%) rotate(${k.rot}deg) scale(0.89)`,
            opacity: 0.97,
            filter: 'blur(0px)',
            offset: 0.46,
          },
          {
            transform: `translate(-50%,-50%) rotate(${k.rot}deg) scale(1.04)`,
            opacity: 0.94,
            filter: 'blur(0px)',
            offset: 0.74,
          },
          {
            transform: `translate(-50%,-50%) rotate(${k.rot}deg) scale(1)`,
            opacity: k.hero ? 0.96 : 0.86,
            filter: 'blur(0px)',
          },
        ],
        { duration: k.hero ? 520 : 360, easing: 'cubic-bezier(.16,.9,.3,1)', fill: 'forwards' }
      );

      mist.animate(
        [
          { opacity: 0, transform: 'translate(-50%,-50%) scale(.55)' },
          { opacity: k.hero ? 0.92 : 0.68, transform: 'translate(-50%,-50%) scale(1.08)', offset: 0.34 },
          { opacity: 0, transform: 'translate(-50%,-50%) scale(1.42)' },
        ],
        { duration: k.hero ? 2200 : 1450, easing: 'ease-out', fill: 'forwards' }
      );

      ring.animate(
        [
          { opacity: 0.65, transform: 'translate(-50%,-50%) scale(.4)' },
          { opacity: 0, transform: 'translate(-50%,-50%) scale(1.45)' },
        ],
        { duration: k.hero ? 760 : 540, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'forwards' }
      );

      spawnBurst(k.x, k.y, p.main, k.hero ? 10 : 4, Boolean(k.hero));
    }, k.t);
    timers.push(tm);
  });

  // Tüm öpücükler ekranda kaldıktan sonra buğu gibi yumuşakça süzülüp kaybolur
  timers.push(
    window.setTimeout(() => {
      if (!wrap.isConnected) return;
      blush.style.opacity = '0';
      const nodes = [...wrap.querySelectorAll<HTMLElement>('.kiss-node')];
      nodes.forEach((n, i) => {
        const curOp = getComputedStyle(n).opacity;
        n.animate(
          [
            { opacity: curOp, filter: 'blur(0px)' },
            { opacity: 0, filter: 'blur(6px)' },
          ],
          { duration: 900, delay: i * 42, easing: 'ease-in', fill: 'forwards' }
        );
      });
    }, 4100)
  );

  timers.push(
    window.setTimeout(() => {
      timers.forEach(clearTimeout);
      wrap.remove();
      if (activeWrap === wrap) activeWrap = null;
    }, 5600)
  );
}

/** Yalnızca Beto için, ara sıra (en az 3 saat ara + %45 olasılık, veya ?kiss ile test) öpücük animasyonunu başlatır. */
export function maybePlayKissShower(opts: { host: HTMLElement; isBeto: boolean }): boolean {
  const force = new URLSearchParams(location.search).has('kiss');
  if (!opts.isBeto && !force) return false;

  if (!force) {
    const now = Date.now();
    let last = 0;
    try {
      const saved = Number(localStorage.getItem(KISS_KEY) || '0');
      if (Number.isFinite(saved)) last = saved;
    } catch { /* yok */ }
    if (now - last < KISS_COOLDOWN_MS) return false;
    if (Math.random() > KISS_CHANCE) return false;
    try { localStorage.setItem(KISS_KEY, String(now)); } catch { /* yok */ }
  }

  playKissShower(opts.host);
  return true;
}
