// 9 Ocak — Beto'nun doğum günü sürprizi (sadece Beto görür, o gün ilk açılışta).
// Sahneler: 1) yıldızlar toplanıp yaşını yazar  2) pasta + mumlar: dilek, üfle (mikrofon ya da dokun), müzik kutusu
//           3) "Seni sevmemin N sebebi"  4) fotoğraf albümü  5) mühürlü mektup  6) final.
// Yazılar (sebepler + mektup) koda gömülü DEĞİL: gizli depodan gelir (content()).
import { lilyBloom } from './lily';
import { raspberry } from './art';
import { crown, whiteHeart } from './lovePop';

export interface BirthdayContent { reasons: string[]; letter: string; from?: string }
export interface BirthdayOpts {
  host: HTMLElement;
  name?: string;                    // Beto
  age: number;                      // 20
  content: () => Promise<BirthdayContent>;
  photos?: () => Promise<string[]>; // blob: adresleri
  onClose?: () => void;
}

const BORN = { y: 2007, m: 0, d: 9 };
const TZ = 'Europe/Istanbul';
/** İstanbul saatine göre bugün 9 Ocak mı? Yaşı döner, değilse 0. */
export function birthdayToday(nowMs = Date.now()): number {
  const p = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date(nowMs));
  const g = (t: string) => +(p.find((x) => x.type === t)?.value || 0);
  return g('month') === BORN.m + 1 && g('day') === BORN.d ? g('year') - BORN.y : 0;
}
export const bdaySeenKey = (age: number) => `bday_seen_${age}`;

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));

/* ---------- rakam takımyıldızı ---------- */
const DIGITS: Record<string, [number, number][]> = {
  '0': [[30, 0], [55, 12], [62, 50], [55, 88], [30, 100], [5, 88], [-2, 50], [5, 12], [30, 0]],
  '1': [[14, 18], [34, 0], [34, 50], [34, 100]],
  '2': [[2, 22], [18, 3], [42, 2], [58, 20], [52, 46], [26, 72], [0, 100], [30, 100], [62, 100]],
  '3': [[4, 10], [30, 0], [56, 14], [48, 40], [26, 48], [50, 56], [58, 82], [30, 100], [2, 90]],
  '4': [[46, 100], [46, 50], [46, 0], [0, 66], [30, 66], [64, 66]],
  '5': [[58, 0], [10, 0], [6, 44], [36, 38], [60, 60], [52, 90], [26, 100], [0, 88]],
  '6': [[54, 6], [26, 4], [6, 34], [2, 70], [22, 100], [50, 94], [60, 66], [34, 48], [6, 60]],
  '7': [[0, 0], [30, 0], [62, 0], [42, 46], [26, 100]],
  '8': [[30, 48], [8, 26], [30, 0], [52, 26], [30, 48], [4, 74], [30, 100], [56, 74], [30, 48]],
  '9': [[56, 40], [30, 54], [4, 34], [12, 6], [40, 0], [60, 30], [54, 70], [30, 100], [6, 94]],
};

/* ---------- müzik kutusu: "İyi ki doğdun" (Happy Birthday, kamu malı ezgi) ---------- */
function musicBox() {
  try {
    const AC = (window as any).AudioContext || (window as any).webkitAudioContext;
    const ac: AudioContext = new AC();
    const N: Record<string, number> = { G4: 392, A4: 440, B4: 493.9, C5: 523.3, D5: 587.3, E5: 659.3, F5: 698.5, G5: 784 };
    const song: [string, number][] = [
      ['G4', .75], ['G4', .25], ['A4', 1], ['G4', 1], ['C5', 1], ['B4', 2],
      ['G4', .75], ['G4', .25], ['A4', 1], ['G4', 1], ['D5', 1], ['C5', 2],
      ['G4', .75], ['G4', .25], ['G5', 1], ['E5', 1], ['C5', 1], ['B4', 1], ['A4', 2],
      ['F5', .75], ['F5', .25], ['E5', 1], ['C5', 1], ['D5', 1], ['C5', 3],
    ];
    const beat = 0.42;
    let t = ac.currentTime + 0.15;
    const master = ac.createGain(); master.gain.value = 0.22; master.connect(ac.destination);
    for (const [n, d] of song) {
      for (const [mult, vol] of [[1, 1], [2, 0.25], [3, 0.08]] as const) {
        const o = ac.createOscillator(), g = ac.createGain();
        o.type = 'sine'; o.frequency.value = N[n] * 2 * mult;
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0008, t + Math.max(0.5, d * beat * 1.6));
        o.connect(g); g.connect(master); o.start(t); o.stop(t + d * beat * 1.8);
      }
      t += d * beat;
    }
    setTimeout(() => void ac.close().catch(() => {}), (t - ac.currentTime + 2) * 1000);
  } catch { /* ses yok */ }
}

/* ---------- pasta ---------- */
function cakeSVG(candles: number): string {
  const cx = 150, top = 118, rx = 92, ry = 20;
  // mumlar üst katın elipsine iki sıra: arkada yarısı, önde yarısı
  const back = Math.ceil(candles / 2), front = candles - back;
  const pos: { x: number; y: number; back: boolean }[] = [];
  for (let i = 0; i < back; i++) { const a = Math.PI + (Math.PI * (i + 0.5)) / back; pos.push({ x: cx + Math.cos(a) * rx * 0.78, y: top + Math.sin(a) * ry * 0.7, back: true }); }
  for (let i = 0; i < front; i++) { const a = (Math.PI * (i + 0.5)) / front; pos.push({ x: cx - Math.cos(a) * rx * 0.62, y: top + Math.sin(a) * ry * 0.5 + 2, back: false }); }
  pos.sort((a, b) => a.y - b.y);
  const cols = ['#ffb3d1', '#fff', '#ffd98a', '#c9e2ff'];
  const cand = pos.map((p, i) => `
    <g class="bd-candle" data-c="${i}" transform="translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})">
      <rect x="-3" y="-34" width="6" height="34" rx="2" fill="${cols[i % 4]}" stroke="rgba(0,0,0,.12)" stroke-width=".6"/>
      <path d="M-3 -28l6 -4M-3 -18l6 -4M-3 -8l6 -4" stroke="rgba(255,90,150,.55)" stroke-width="1.4"/>
      <line x1="0" y1="-34" x2="0" y2="-38" stroke="#3a2a20" stroke-width="1"/>
      <g class="bd-flame"><ellipse cx="0" cy="-45" rx="4.6" ry="9" fill="url(#bdFl)"/><ellipse cx="0" cy="-42" rx="2" ry="4" fill="#fff8d0"/></g>
      <path class="bd-smoke" d="M0 -40 C -4 -52, 4 -60, 0 -72 S -3 -86, 1 -96" fill="none" stroke="rgba(230,230,240,.7)" stroke-width="2" stroke-linecap="round" opacity="0"/>
    </g>`).join('');
  const drips = (y: number, w: number, c: string) => Array.from({ length: 9 }, (_, i) => {
    const x = cx - w + (i + 0.5) * (2 * w / 9), h = 8 + ((i * 7) % 11);
    return `<path d="M${x - 7} ${y} q 0 ${h} 7 ${h} q 7 0 7 -${h}z" fill="${c}"/>`;
  }).join('');
  const berries = (y: number, w: number, n: number) => Array.from({ length: n }, (_, i) => {
    const x = cx - w + (i + 0.5) * (2 * w / n);
    return `<g transform="translate(${x - 8} ${y - 10})">${raspberry(16)}</g>`;
  }).join('');
  return `<svg class="bd-cake-svg" viewBox="0 0 300 330" width="300" height="330" aria-hidden="true">
    <defs>
      <radialGradient id="bdFl" cx="50%" cy="70%" r="60%"><stop offset="0" stop-color="#fff3b0"/><stop offset=".45" stop-color="#ffb347"/><stop offset="1" stop-color="#ff6a3d" stop-opacity="0"/></radialGradient>
      <linearGradient id="bdT1" x1="0" x2="1"><stop offset="0" stop-color="#ffc2da"/><stop offset=".5" stop-color="#ffe0ec"/><stop offset="1" stop-color="#ffb0cf"/></linearGradient>
      <linearGradient id="bdT2" x1="0" x2="1"><stop offset="0" stop-color="#fff2f7"/><stop offset=".5" stop-color="#fff"/><stop offset="1" stop-color="#ffe6f0"/></linearGradient>
      <radialGradient id="bdGlow" cx="50%" cy="40%" r="55%"><stop offset="0" stop-color="#ffd98a" stop-opacity=".55"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></radialGradient>
    </defs>
    <ellipse class="bd-glow" cx="150" cy="120" rx="150" ry="110" fill="url(#bdGlow)"/>
    <ellipse cx="150" cy="312" rx="140" ry="16" fill="rgba(0,0,0,.25)"/>
    <ellipse cx="150" cy="302" rx="138" ry="20" fill="#f4f0ea"/><ellipse cx="150" cy="298" rx="138" ry="20" fill="#fffdf8" stroke="#e8dccd"/>
    <path d="M28 216 v70 a122 18 0 0 0 244 0 v-70z" fill="url(#bdT1)"/>
    <ellipse cx="150" cy="216" rx="122" ry="20" fill="#fff4f8"/>${drips(216, 118, '#fff4f8')}
    <path d="M28 268 q 20 10 40 0 t 40 0 t 40 0 t 40 0 t 40 0 t 40 0" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".8"/>
    <path d="M52 164 v54 a98 16 0 0 0 196 0 v-54z" fill="url(#bdT2)"/>
    <ellipse cx="150" cy="164" rx="98" ry="17" fill="#ffd1e3"/>${drips(164, 94, '#ffd1e3')}
    ${berries(222, 112, 8)}
    <path d="M58 118 v48 a92 ${ry} 0 0 0 184 0 v-48z" fill="url(#bdT1)"/>
    <ellipse cx="150" cy="${top}" rx="${rx}" ry="${ry}" fill="#fff6fa" stroke="#ffd1e3"/>${drips(top + 2, 88, '#fff6fa')}
    ${berries(170, 88, 6)}
    ${cand}
  </svg>`;
}

/* ---------- ana akış ---------- */
export function openBirthday(o: BirthdayOpts): Promise<void> {
  return new Promise((resolve) => {
    const name = o.name || 'Beto';
    const age = Math.max(1, o.age);
    const rm = reduced();
    let content: BirthdayContent | null = null;
    const contentP = o.content().then((c) => (content = c)).catch(() => (content = { reasons: [], letter: '' }));
    let photos: string[] = [];
    const photosP = (o.photos?.() ?? Promise.resolve([])).then((p) => (photos = p)).catch(() => []);
    let micStream: MediaStream | null = null;

    const root = document.createElement('div');
    root.className = 'bd';
    root.innerHTML = `
      <div class="bd-sky" aria-hidden="true">${Array.from({ length: 70 }, (_, i) => `<i style="left:${(i * 37.7) % 100}%;top:${(i * 61.3) % 100}%;--d:${(i % 11) * .35}s;--s:${1 + (i % 3)}px"></i>`).join('')}</div>
      <button type="button" class="bd-skip" aria-label="Kapat">✕</button>
      <div class="bd-stage" data-stage></div>`;
    o.host.appendChild(root);
    const stage = root.querySelector('[data-stage]') as HTMLElement;
    root.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 900, easing: 'ease-out' });

    let closed = false;
    const close = async () => {
      if (closed) return; closed = true;
      micStream?.getTracks().forEach((t) => t.stop());
      await root.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 600, fill: 'forwards' }).finished.catch(() => {});
      root.remove(); o.onClose?.(); resolve();
    };
    root.querySelector('.bd-skip')!.addEventListener('click', () => void close());

    const scene = async (html: string, cls = '') => {
      const old = stage.firstElementChild as HTMLElement | null;
      if (old) await old.animate([{ opacity: 1 }, { opacity: 0, transform: 'scale(.97)' }], { duration: rm ? 120 : 450, fill: 'forwards' }).finished.catch(() => {});
      stage.innerHTML = `<div class="bd-scene ${cls}">${html}</div>`;
      const s = stage.firstElementChild as HTMLElement;
      s.animate([{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], { duration: rm ? 120 : 700, easing: 'cubic-bezier(.2,.9,.3,1)', fill: 'both' });
      return s;
    };
    const line = async (el: HTMLElement, text: string, hold = 1600) => {
      el.textContent = text;
      if (!rm) await el.animate([{ opacity: 0, filter: 'blur(6px)', transform: 'translateY(8px)' }, { opacity: 1, filter: 'blur(0)', transform: 'none' }], { duration: 900, easing: 'ease-out', fill: 'both' }).finished.catch(() => {});
      await sleep(rm ? 400 : hold);
    };
    const tapToGo = (s: HTMLElement, label = 'Devam') => new Promise<void>((ok) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'bd-btn'; b.textContent = label;
      b.addEventListener('click', () => ok(), { once: true });
      s.appendChild(b);
      if (!rm) b.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 500, fill: 'both' });
    });

    /* 1) yıldızlar yaşını yazar */
    const s1 = async () => {
      const s = await scene(`<div class="bd-const"><svg viewBox="-10 -10 180 130" class="bd-const-svg"></svg></div><div class="bd-say" data-say></div>`, 'bd-s1');
      const svg = s.querySelector('svg')!;
      const say = s.querySelector('[data-say]') as HTMLElement;
      await line(say, 'Bugün gökyüzü biraz farklı…', 1300);
      const digits = String(age).split('');
      const W = 70;
      const off = (180 - 20 - digits.length * W) / 2;
      let paths = '', stars = '';
      digits.forEach((d, k) => {
        const pts = DIGITS[d].map(([x, y]) => [off + k * W + x, y] as [number, number]);
        paths += `<path class="bd-cline" d="M${pts.map((p) => p.join(' ')).join(' L')}" />`;
        pts.forEach(([x, y], i) => { if (k === 0 || i < pts.length) stars += `<circle class="bd-cstar" cx="${x}" cy="${y}" r="${i % 3 ? 1.8 : 2.6}" style="--fx:${(Math.random() - .5) * 300}px;--fy:${(Math.random() - .5) * 300}px;--dl:${(Math.random() * .8).toFixed(2)}s"/>`; });
      });
      svg.innerHTML = `<g class="bd-lines">${paths}</g><g>${stars}</g>`;
      svg.querySelectorAll<SVGPathElement>('.bd-cline').forEach((p) => { const L = p.getTotalLength(); p.style.strokeDasharray = String(L); p.style.strokeDashoffset = String(L); });
      requestAnimationFrame(() => s.classList.add('gather'));
      await sleep(rm ? 200 : 2000);
      s.classList.add('draw');
      await sleep(rm ? 200 : 1600);
      await line(say, `${age} yıl önce bugün, gökyüzüne bir yıldız daha eklendi.`, 1900);
      await line(say, 'O yıldız sensin. 💫', 1200);
      await tapToGo(s, 'Gökyüzüne bak ✨');
    };

    /* 2) pasta + mumlar */
    const s2 = async () => {
      const s = await scene(`
        <div class="bd-title">İyi ki doğdun <b>${esc(name)}</b></div>
        <div class="bd-cake">${cakeSVG(age)}<div class="bd-topper">${crown(54)}</div></div>
        <div class="bd-say" data-say></div>
        <div class="bd-row" data-row></div>`, 'bd-s2');
      const say = s.querySelector('[data-say]') as HTMLElement;
      const row = s.querySelector('[data-row]') as HTMLElement;
      const candles = Array.from(s.querySelectorAll<SVGGElement>('.bd-candle'));
      await line(say, 'Önce gözlerini kapat ve bir dilek tut…', 400);
      await new Promise<void>((ok) => {
        row.innerHTML = `<button type="button" class="bd-btn">Dileğimi tuttum 🤍</button>`;
        row.firstElementChild!.addEventListener('click', () => ok(), { once: true });
      });
      row.innerHTML = '';
      await line(say, 'Şimdi mumları üfle! 🌬️', 200);
      let left = candles.length;
      const out = (c: SVGGElement) => {
        if (c.classList.contains('out')) return;
        c.classList.add('out'); left--;
        const sm = c.querySelector('.bd-smoke') as SVGPathElement;
        if (!rm) sm.animate([{ opacity: 0, strokeDasharray: '0 120' }, { opacity: .8, offset: .2 }, { opacity: 0, strokeDasharray: '120 0', transform: 'translateY(-14px)' }], { duration: 1800, easing: 'ease-out' });
        if (left === 0) void allOut();
      };
      // dokun / parmağını gezdir
      const cakeEl = s.querySelector('.bd-cake') as HTMLElement;
      const hit = (ev: PointerEvent) => {
        for (const c of candles) {
          const r = c.getBoundingClientRect();
          if (Math.abs(ev.clientX - (r.left + r.width / 2)) < 16 && ev.clientY > r.top - 30 && ev.clientY < r.bottom) out(c);
        }
      };
      cakeEl.addEventListener('pointerdown', hit);
      cakeEl.addEventListener('pointermove', (ev) => { if (ev.buttons || ev.pointerType === 'touch') hit(ev); });
      // mikrofonla üfleme
      row.innerHTML = `<button type="button" class="bd-btn ghost" data-mic>🎤 Gerçekten üflemek için dokun</button><div class="bd-hint">ya da mumlara dokun</div>`;
      row.querySelector('[data-mic]')!.addEventListener('click', async (ev) => {
        const b = ev.currentTarget as HTMLButtonElement;
        try {
          micStream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false } });
          b.textContent = 'Üfle! 🌬️'; b.disabled = true;
          const AC = (window as any).AudioContext || (window as any).webkitAudioContext;
          const ac: AudioContext = new AC();
          const an = ac.createAnalyser(); an.fftSize = 512;
          ac.createMediaStreamSource(micStream).connect(an);
          const buf = new Uint8Array(an.fftSize);
          let blowMs = 0, last = performance.now();
          const loop = () => {
            if (left === 0 || closed) { micStream?.getTracks().forEach((t) => t.stop()); micStream = null; void ac.close().catch(() => {}); return; }
            an.getByteTimeDomainData(buf);
            let sum = 0; for (const v of buf) { const x = (v - 128) / 128; sum += x * x; }
            const rms = Math.sqrt(sum / buf.length), now = performance.now();
            if (rms > 0.12) { blowMs += now - last; if (blowMs > 90) { blowMs = 0; const lit = candles.filter((c) => !c.classList.contains('out')); for (let k = 0; k < Math.min(lit.length, rms > 0.3 ? 3 : 1); k++) out(lit[Math.floor(Math.random() * lit.length)]); } }
            if (!rm) s.style.setProperty('--wind', String(Math.min(1, rms * 4)));
            last = now; requestAnimationFrame(loop);
          };
          loop();
        } catch { b.textContent = 'Mikrofon açılmadı — mumlara dokun 🤍'; b.disabled = true; }
      });
      let doneFn: () => void = () => {};
      const done = new Promise<void>((ok) => (doneFn = ok));
      async function allOut() {
        row.innerHTML = '';
        s.classList.add('blown');
        musicBox();
        fireworks(root, 9);
        confetti(root, 90);
        await line(say, `Mutlu yıllar prensesim! ${age} yaşın kutlu olsun 👑`, 2200);
        await tapToGo(s, 'Bir sürprizim daha var 💌');
        doneFn();
      }
      await done;
    };

    /* 3) sebepler */
    const s3 = async () => {
      await contentP;
      const reasons = (content?.reasons || []).filter((r) => r.trim());
      if (!reasons.length) return;
      const n = reasons.length;
      const s = await scene(`
        <div class="bd-title sm">Seni sevmemin <b>${n}</b> sebebi</div>
        <div class="bd-sub">Her yıldıza dokun</div>
        <div class="bd-grid">${reasons.map((_, i) => `<button type="button" class="bd-r" data-i="${i}" style="--i:${i}"><span>${i + 1}</span></button>`).join('')}</div>
        <div class="bd-count" data-cnt>0 / ${n}</div>
        <div class="bd-rcard" data-card hidden><div class="bd-rn" data-rn></div><div class="bd-rt" data-rt></div><button type="button" class="bd-btn sm" data-rc>Kapat</button></div>`, 'bd-s3');
      const card = s.querySelector('[data-card]') as HTMLElement;
      const seen = new Set<number>();
      let goShown = false;
      const showGo = () => new Promise<void>((ok) => { goShown = true; void tapToGo(s, seen.size === n ? 'Devam 💗' : 'Sonra bakarım, devam').then(ok); });
      let goP: Promise<void> | null = null;
      s.querySelectorAll<HTMLButtonElement>('.bd-r').forEach((b) => b.addEventListener('click', () => {
        const i = +b.dataset.i!;
        seen.add(i); b.classList.add('seen');
        (s.querySelector('[data-cnt]') as HTMLElement).textContent = `${seen.size} / ${n}`;
        (s.querySelector('[data-rn]') as HTMLElement).textContent = `#${i + 1}`;
        (s.querySelector('[data-rt]') as HTMLElement).textContent = reasons[i];
        card.hidden = false;
        if (!rm) card.animate([{ opacity: 0, transform: 'translate(-50%,-46%) scale(.9) rotate(-2deg)' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1) rotate(-1deg)' }], { duration: 420, easing: 'cubic-bezier(.2,1.3,.4,1)', fill: 'both' });
      }));
      s.querySelector('[data-rc]')!.addEventListener('click', () => {
        card.hidden = true;
        if (seen.size === n) fireworks(root, 3);
        if (!goShown && seen.size >= Math.min(5, n)) goP = showGo();
      });
      while (!goP) await sleep(200);
      await goP;
    };

    /* 4) albüm */
    const s4 = async () => {
      await photosP;
      if (!photos.length) return;
      const pics = photos.slice().sort(() => Math.random() - .5).slice(0, 7);
      const s = await scene(`
        <div class="bd-title sm">${age}. yaşına giden yoldan</div>
        <div class="bd-album">${pics.map((u, i) => `<div class="bd-pol" style="--r:${[-8, 6, -3, 9, -6, 4, -10][i]}deg;--x:${[-30, 26, -8, 34, -36, 12, 0][i]}%;--y:${[-14, -20, 4, 8, 18, 26, -2][i]}%;--i:${i}"><div style="background-image:url('${u}')"></div></div>`).join('')}</div>
        <div class="bd-say" data-say></div>`, 'bd-s4');
      await sleep(rm ? 200 : 2400);
      await line(s.querySelector('[data-say]') as HTMLElement, 'Her hâlin, her yaşın çok güzel.', 600);
      await tapToGo(s, 'Mektubun 💌');
    };

    /* 5) mektup */
    const s5 = async () => {
      await contentP;
      const letter = (content?.letter || '').trim();
      if (!letter) return;
      const from = content?.from || 'Huu huu';
      const s = await scene(`
        <div class="bd-env" data-env>
          <div class="bd-env-back"></div>
          <div class="bd-paper" data-paper><div class="bd-paper-in"><div class="bd-dear">Sevgili ${esc(name)},</div><div class="bd-ltxt" data-l></div><div class="bd-sign">— ${esc(from)} 💙</div></div></div>
          <div class="bd-env-front"></div><div class="bd-env-flap"></div>
          <div class="bd-seal">${whiteHeart(22)}</div>
        </div>
        <div class="bd-hint" data-h>Mührü kır</div>`, 'bd-s5');
      const env = s.querySelector('[data-env]') as HTMLElement;
      await new Promise<void>((ok) => env.addEventListener('click', () => ok(), { once: true }));
      (s.querySelector('[data-h]') as HTMLElement).remove();
      env.classList.add('open');
      await sleep(rm ? 100 : 1500);
      const paperEl = s.querySelector('[data-paper]') as HTMLElement;
      s.appendChild(paperEl);              // kağıdı zarftan çıkar, sahnede tam boy aç
      s.classList.add('reading');
      if (!rm) paperEl.animate([{ opacity: 0, transform: 'translateY(30px) scale(.9)' }, { opacity: 1, transform: 'none' }], { duration: 700, easing: 'cubic-bezier(.2,1,.3,1)', fill: 'both' });
      const L = s.querySelector('[data-l]') as HTMLElement;
      const paras = letter.split(/\n{2,}/);
      L.innerHTML = paras.map((p) => `<p>${p.split(/(\s+)/).map((w) => (w.trim() ? `<span class="w">${esc(w)}</span>` : w.replace(/\n/g, '<br>'))).join('')}</p>`).join('');
      const words = Array.from(L.querySelectorAll<HTMLElement>('.w'));
      const paper = s.querySelector('[data-paper]') as HTMLElement;
      let skip = false;
      paper.addEventListener('click', () => (skip = true));
      for (const w of words) {
        w.classList.add('on');
        if (!skip && !rm) { await sleep(55); if (w.offsetTop + 40 > paper.scrollTop + paper.clientHeight) paper.scrollTo({ top: w.offsetTop - paper.clientHeight / 2, behavior: 'smooth' }); }
      }
      await sleep(600);
      await tapToGo(s, 'Seni seviyorum 💗');
    };

    /* 6) final */
    const s6 = async () => {
      const s = await scene(`
        <div class="bd-fin-lily">${lilyBloom(96, -10, 'sway')}</div>
        <div class="bd-title">Bugün senin günün</div>
        <div class="bd-say" data-say></div>`, 'bd-s6');
      fireworks(root, 6);
      await line(s.querySelector('[data-say]') as HTMLElement, 'Gökyüzümüz bütün gün senin için süslü. Nice ' + (age + 1) + '. yaşlara, birlikte 🌙', 800);
      await tapToGo(s, 'Gökyüzüne dön ✨');
    };

    void (async () => {
      try {
        await s1(); if (closed) return;
        await s2(); if (closed) return;
        await s3(); if (closed) return;
        await s4(); if (closed) return;
        await s5(); if (closed) return;
        await s6();
      } finally { void close(); }
    })();
  });
}

/* ---------- efektler ---------- */
export function confetti(host: HTMLElement, n = 70) {
  if (reduced()) return;
  const cols = ['#ff8fbe', '#ffd0e3', '#ffd98a', '#fff', '#c9e2ff', '#ff5c9e'];
  for (let i = 0; i < n; i++) {
    const c = document.createElement('i');
    c.className = 'bd-conf';
    c.style.background = cols[i % cols.length];
    c.style.left = `${Math.random() * 100}%`;
    if (i % 4 === 0) { c.style.borderRadius = '50%'; c.style.width = '8px'; c.style.height = '8px'; }
    host.appendChild(c);
    c.animate([{ transform: 'translateY(-5vh) rotate(0)' }, { transform: `translate(${(Math.random() - .5) * 80}px, 110vh) rotate(${(Math.random() - .5) * 900}deg)` }],
      { duration: 2800 + Math.random() * 2400, delay: Math.random() * 900, easing: 'cubic-bezier(.25,.6,.5,1)', fill: 'both' }).finished.then(() => c.remove(), () => c.remove());
  }
}

export function fireworks(host: HTMLElement, bursts = 4, area = { top: 0.08, bottom: 0.45 }) {
  if (reduced()) return;
  const cols = ['#ffd98a', '#ff8fbe', '#ffffff', '#c9e2ff', '#ffb3d1'];
  for (let b = 0; b < bursts; b++) {
    setTimeout(() => {
      if (!host.isConnected) return;
      const x = 12 + Math.random() * 76, y = (area.top + Math.random() * (area.bottom - area.top)) * 100;
      const col = cols[Math.floor(Math.random() * cols.length)];
      const N = 22;
      for (let i = 0; i < N; i++) {
        const p = document.createElement('i');
        p.className = 'bd-fw';
        p.style.left = `${x}%`; p.style.top = `${y}%`; p.style.background = col; p.style.boxShadow = `0 0 6px ${col}`;
        host.appendChild(p);
        const a = (i / N) * Math.PI * 2, r = 60 + Math.random() * 50;
        p.animate([{ transform: 'translate(-50%,-50%) scale(1)', opacity: 1 }, { transform: `translate(calc(-50% + ${Math.cos(a) * r}px), calc(-50% + ${Math.sin(a) * r + 30}px)) scale(.3)`, opacity: 0 }],
          { duration: 1300 + Math.random() * 400, easing: 'cubic-bezier(.1,.7,.3,1)', fill: 'both' }).finished.then(() => p.remove(), () => p.remove());
      }
    }, b * 520 + Math.random() * 300);
  }
}

/** Doğum günü boyunca ana ekran süsü: arada bir havai fişek + üstte kurdeleli rozet. Durdurmak için dönen fonksiyonu çağır. */
export function birthdayHomeDecor(host: HTMLElement, o: { isBeto: boolean; name: string; age: number; onTap: () => void }) {
  const pill = document.createElement('button');
  pill.type = 'button';
  pill.className = `bd-pill${o.isBeto ? ' beto' : ''}`;
  pill.innerHTML = `${crown(22)}<span>${o.isBeto ? `İyi ki doğdun ${esc(o.name)}` : `Bugün ${esc(o.name)}'nun doğum günü`} · ${o.age}</span>`;
  pill.addEventListener('click', o.onTap);
  host.appendChild(pill);
  host.classList.add('bday-on'); // sayaç (0 gün) gizlenir, rozet onun yerinde
  if (!reduced()) pill.animate([{ opacity: 0, transform: 'translateY(-12px)' }, { opacity: 1, transform: 'none' }], { duration: 700, delay: 600, easing: 'cubic-bezier(.2,1.2,.3,1)', fill: 'both' });
  let t = 0;
  const loop = () => { fireworks(host, 2 + Math.floor(Math.random() * 2)); t = window.setTimeout(loop, 14000 + Math.random() * 12000); };
  t = window.setTimeout(loop, 2500);
  return () => { clearTimeout(t); pill.remove(); host.classList.remove('bday-on'); };
}
