// "Aşk pop-out'u" — anı veya yıldız bırakmadan hemen önce çıkar.
// askLove('star' | 'memory', { me, partnerName, partnerColor }) → kullanıcı "tamam" diyene kadar bekler, sonra resolve olur.
// Her açılışta farklı bir senaryo (son 4'ü tekrar etmez). Mevcut lily.ts + art.ts kullanır. Production'da src/ui/lovePop.ts olarak durur.
import { lilyBloom } from './lily';
import { raspberry } from './art';

export type LoveKind = 'star' | 'memory';
export interface LoveOpts { me?: string; partnerName?: string; partnerColor?: string; host?: HTMLElement }

const rnd = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;


let gid = 0;
// kabarık beyaz kalp (pembe gölgeli, parlak)
export function whiteHeart(size = 40) {
  const g = 'wh' + (++gid);
  return `<svg width="${size}" height="${size * 0.92}" viewBox="0 0 32 30" aria-hidden="true" style="overflow:visible"><defs>
    <radialGradient id="${g}" cx=".38" cy=".3" r=".9"><stop offset="0" stop-color="#fff"/><stop offset=".62" stop-color="#fff4f9"/><stop offset="1" stop-color="#ffc8dd"/></radialGradient></defs>
    <path d="M16 28.5S1.5 19.6 1.5 9.6C1.5 5.1 5 2.2 8.7 2.2c3 0 5.4 1.7 7.3 4.3 1.9-2.6 4.3-4.3 7.3-4.3 3.7 0 7.2 2.9 7.2 7.4 0 10-14.5 18.9-14.5 18.9Z" fill="url(#${g})" stroke="#ff9cc2" stroke-width="1"/>
    <ellipse cx="9.2" cy="8.4" rx="3.4" ry="2.1" transform="rotate(-32 9.2 8.4)" fill="#fff" opacity=".95"/>
    <circle cx="13.2" cy="6.4" r=".9" fill="#fff"/></svg>`;
}
export function crown(w = 34) {
  const g = 'cr' + (++gid);
  return `<svg width="${w}" height="${w * 0.62}" viewBox="0 0 34 21" aria-hidden="true"><defs><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6c9"/><stop offset=".55" stop-color="#ffd36e"/><stop offset="1" stop-color="#e8a43c"/></linearGradient></defs>
    <path d="M3 18 L1.5 6 L10 12 L17 2.5 L24 12 L32.5 6 L31 18 Z" fill="url(#${g})" stroke="#d48a2a" stroke-width=".8" stroke-linejoin="round"/>
    <rect x="3" y="16.5" width="28" height="3.4" rx="1.6" fill="url(#${g})" stroke="#d48a2a" stroke-width=".7"/>
    <circle cx="17" cy="2.5" r="2" fill="#ff7eb0" stroke="#fff" stroke-width=".6"/><circle cx="1.5" cy="6" r="1.5" fill="#ffb1d0"/><circle cx="32.5" cy="6" r="1.5" fill="#ffb1d0"/>
    <path d="M17 9.5 l1.6 2.6 -1.6 2.6 -1.6 -2.6 Z" fill="#ff5c9e"/><circle cx="9" cy="14.6" r="1.1" fill="#9fdcff"/><circle cx="25" cy="14.6" r="1.1" fill="#9fdcff"/></svg>`;
}
export function bow(w = 54) {
  return `<svg width="${w}" height="${w * 0.6}" viewBox="0 0 54 32" aria-hidden="true"><defs><linearGradient id="bw${++gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffa9cb"/><stop offset="1" stop-color="#ff6fa8"/></linearGradient></defs>
    <path d="M27 14 C 18 2, 3 2, 4 12 C 5 21, 18 21, 27 15 Z" fill="url(#bw${gid})" stroke="#ec5a94" stroke-width="1"/>
    <path d="M27 14 C 36 2, 51 2, 50 12 C 49 21, 36 21, 27 15 Z" fill="url(#bw${gid})" stroke="#ec5a94" stroke-width="1"/>
    <path d="M24 16 L16 30 L21 28.5 L23 31.5 L27 17 Z M30 16 L38 30 L33 28.5 L31 31.5 L27 17 Z" fill="#ff7fb0" stroke="#ec5a94" stroke-width=".8"/>
    <path d="M9 9 C 13 6, 18 8, 22 12" stroke="#fff" stroke-opacity=".7" stroke-width="1.6" fill="none" stroke-linecap="round"/>
    <path d="M45 9 C 41 6, 36 8, 32 12" stroke="#fff" stroke-opacity=".5" stroke-width="1.4" fill="none" stroke-linecap="round"/>
    <rect x="23.5" y="10.5" width="7" height="8" rx="3.4" fill="#ff5c9e" stroke="#e04a86" stroke-width=".8"/><rect x="25" y="11.5" width="2" height="3" rx="1" fill="#fff" opacity=".6"/></svg>`;
}
export const HEART_ICON = `<svg width="17" height="16" viewBox="0 0 32 30" aria-hidden="true"><path d="M16 28.5S1.5 19.6 1.5 9.6C1.5 5.1 5 2.2 8.7 2.2c3 0 5.4 1.7 7.3 4.3 1.9-2.6 4.3-4.3 7.3-4.3 3.7 0 7.2 2.9 7.2 7.4 0 10-14.5 18.9-14.5 18.9Z" fill="#fff"/></svg>`;

// çoooook — harfleri dalgalanan kelime
function wavy(word: string) {
  return `<b class="lp-w">${[...word].map((c, i) => `<i style="--i:${i}">${c}</i>`).join('')}</b>`;
}
const cok = (min = 4, max = 9) => wavy('ç' + 'o'.repeat(min + Math.floor(Math.random() * (max - min + 1))) + 'k');

// ================= SENARYOLAR =================
// Her senaryo küçük bir ağaç: adımlar (step), butonlar, son efekt.
// {p}: hitap (prensesim / aşkım…), {k}: "yıldızını"/"anını", {kn}: "yıldız gönderme"/"anı yazma", {cok}: dalgalanan çoooook
type Fx = 'burst' | 'finger' | 'crown' | 'kiss' | 'lily' | 'berry' | 'hug';
interface Btn { l: string | string[]; c: 'yes' | 'no' | 'ghost'; to?: string }
interface Step { t: string[]; b?: Btn[]; fx?: Fx; end?: boolean; no?: string[] }
interface Scenario { id: string; only?: 'beto' | 'hamham'; steps: Record<string, Step> }

const SCENARIOS: Scenario[] = [
  { id: 'seviyorum', steps: {
    q: { t: ['Aşkım, ben seni {cok} seviyorum, biliyor musun?', '{p}, ben seni {cok} seviyorum, biliyor musun?'],
      b: [{ l: 'Biliyorum aşkım', c: 'yes', to: 'a' }, { l: 'Yok inanmıyorum 🥺', c: 'no' }] },
    a: { t: ['bak ama {cok} seviyorum hee'], fx: 'burst',
      b: [{ l: 'Tamam biliyorum', c: 'yes', to: 'a1' }, { l: 'Anladım aşk', c: 'ghost', to: 'a2' }] },
    a1: { t: ['bak vallah seviyorum, bil yani', 'vallah billah seviyorum, bil yani 🥹', 'bak vallah seviyorum, unutma yani'], fx: 'burst', end: true },
    a2: { t: [''], fx: 'finger', end: true },
  } },
  { id: 'ozledin', steps: {
    q: { t: ['{p}, beni özledin mi?', '{p}, söyle bakalım… beni özledin mi?', 'Bir şey soracağım, dürüst ol: özledin mi beni?'],
      b: [{ l: ['Çok özledim 🥺', 'Hem de nasıl 🥺'], c: 'yes', to: 'a' }, { l: 'Hayır özlemedim', c: 'no' }],
      no: ['yalan söylüyorsun, burnun uzadı bak 🤥', 'özlemediysen bu {kk} kime gidiyor o zaman?', 'gözlerin özledim diyor ama, ben gördüm 👀'] },
    a: { t: ['ben de seni o kadar özledim ki yıldızlar bile benden sıkıldı', 'ben de seni {cok} özledim, saatleri sayıyorum'],
      b: [{ l: 'Gel o zaman 🏃‍♀️', c: 'yes', to: 'a1' }, { l: 'Ben daha çok özledim', c: 'ghost', to: 'a2' }] },
    a1: { t: ['koşarak geliyorum, kapıyı aç {p} 💨', 'yoldayım, sarılmaya hazır ol 🤗'], fx: 'hug', end: true },
    a2: { t: ['olamaz, ben daha çok özledim. bu tartışmayı kazanamazsın 😤'],
      b: [{ l: 'Tamam sen kazandın', c: 'yes', to: 'a3' }] },
    a3: { t: ['kazandım ama ödül sensin zaten 🏆', 'kazandım, ödülüm de bir öpücük 😚'], fx: 'kiss', end: true },
  } },
  { id: 'prenses', only: 'beto', steps: {
    q: { t: ['Bu gökyüzünün prensesi kim, biliyor musun?', 'Bu gece bütün yıldızlar bir prensese bakıyor. Kime acaba?'],
      b: [{ l: 'Ben miyim? 🥹', c: 'yes', to: 'a' }, { l: 'Ben değilim', c: 'no' }],
      no: ['sen değilsen ben bu tacı kime vereyim?', 'prenses inkâr ediyor, krallıkta panik var 😱', 'lilyumlar bile biliyor, bir sen bilmiyorsun'] },
    a: { t: ['tabii ki sen, tacını bile hazırladım 👑', 'başka kim olacak? tacın burada 👑'], fx: 'crown',
      b: [{ l: 'Takıyorum 👑', c: 'yes', to: 'a1' }] },
    a1: { t: ['çok yakıştı, gökyüzü kıskandı şu an', 'işte şimdi tam bir prenses oldun 💗', 'krallığın hazır prensesim, emret yeter'], fx: 'burst', end: true },
  } },
  { id: 'tatli', steps: {
    q: { t: ['Tatlılık ölçerim az önce patladı. Sebebi sen misin?', 'Bugünün tatlılık rekoru kırıldı, rekor sahibi sen misin?'],
      b: [{ l: 'Evet benim 😌', c: 'yes', to: 'a' }, { l: 'Ben değilim', c: 'no' }],
      no: ['tamirci "bu kadar tatlılık görmedim" dedi, adresi sen çıktın', 'inkâr etme, ahududular bile senden şeker alıyor 🍓', 'tatlılık polisi geliyor, teslim ol'] },
    a: { t: ['biliyordum. cihazı tamire götürdüm, adam "bu kadar tatlılık görmedim" dedi', 'biliyordum, dünyanın en tatlısı sensin, resmi oldu'],
      b: [{ l: 'Hihi 🙈', c: 'yes', to: 'a1' }] },
    a1: { t: ['bak yine yaptın, yine tatlı oldun', 'işte bu "hihi" yüzünden 💗'], fx: 'berry', end: true },
  } },
  { id: 'opucuk', steps: {
    q: { t: ['Bu {k} göndermeden önce bir öpücük borcun var. Ödeyecek misin?', 'Dur bakalım {p}! Geçiş ücreti: bir öpücük. Ödüyor musun?'],
      b: [{ l: 'Ödüyorum 😘', c: 'yes', to: 'a' }, { l: 'Borcum yok', c: 'no' }],
      no: ['borç defteri burada, imzan var 📒', 'borç faiziyle büyüyor bak, iki öpücük oldu', 'ödemezsen {kn} kapısı açılmaz 🚪'] },
    a: { t: ['borç kapandı… ama faizi var, bir tane daha 😚'], fx: 'kiss',
      b: [{ l: 'Al bir tane daha 😚', c: 'yes', to: 'a1' }] },
    a1: { t: ['tamam şimdi gönderebilirsin, ben uçuyorum şu an', 'teşekkürler {p}, kalbim pır pır 💓'], fx: 'burst', end: true },
  } },
  { id: 'yaninda', steps: {
    q: { t: ['Şu an yanında olsam ilk ne yapardın?', 'Kapını çalsam şu an, ilk ne yaparsın?'],
      b: [{ l: 'Sarılırdım 🤗', c: 'yes', to: 'a' }, { l: 'Öperdim 😚', c: 'yes', to: 'b' }, { l: 'Kaçardım', c: 'no' }],
      no: ['kaçamazsın, ben de koşarım 🏃', 'kaçsan bile kalbin bende kalıyor, boşuna', 'nereye kaçıyorsun, gökyüzü bizim zaten'] },
    a: { t: ['ben de seni bırakmazdım, en az 10 dakika'],
      b: [{ l: '20 dakika', c: 'yes', to: 'a1' }] },
    a1: { t: ['anlaştık: 20 dakika sarılma + bir öpücük bonus'], fx: 'hug', end: true },
    b: { t: ['yanaklarım kızardı şu an, hayal ettim bile 🥰'], fx: 'kiss', end: true },
  } },
  { id: 'gulumse', steps: {
    q: { t: ['Şu an gülümsüyor musun?', 'Ekrana bakarken gülümsüyorsun, değil mi?'],
      b: [{ l: 'Gülümsüyorum ☺️', c: 'yes', to: 'a' }, { l: 'Hayır', c: 'no' }],
      no: ['yalancı, dudağının kenarı kıpırdadı, gördüm', 'gülümsemezsen {kn} yok, kural bu', 'bir gülümse bak, lilyumlar açacak 🌸'] },
    a: { t: ['işte dünyanın en güzel manzarası bu, denizden bile güzel', 'o gülümseme için her şeyi yaparım {p}'], fx: 'lily', end: true },
  } },
  { id: 'kim', steps: {
    q: { t: ['Kim kimi daha çok seviyor?', 'Soru: kim kimi daha {cok} seviyor?'],
      b: [{ l: 'Ben seni ❤️', c: 'yes', to: 'a' }, { l: 'Sen beni', c: 'ghost', to: 'b' }] },
    a: { t: ['yok, ben seni. gökyüzü kadar'],
      b: [{ l: 'Ben daha çok', c: 'yes', to: 'a1' }] },
    a1: { t: ['peki: deniz kadar + gökyüzü kadar + bütün ahududular kadar 🍓'],
      b: [{ l: 'Tamam berabere 🤝', c: 'yes', to: 'a2' }] },
    a2: { t: ['berabere ama ben bir tık önde, haberin olsun 😌'], fx: 'burst', end: true },
    b: { t: ['doğru cevap! ama sen de beni çok seviyorsun, biliyorum 💗'], fx: 'burst', end: true },
  } },
  { id: 'dilek', steps: {
    q: { t: ['Bu {k} bırakmadan önce bir dilek tut. Tuttun mu?', 'Kayan yıldız geçti şimdi! Dilek tuttun mu?'],
      b: [{ l: 'Tuttum ✨', c: 'yes', to: 'a' }, { l: 'Tutmadım', c: 'no' }],
      no: ['hemen tut, yıldız bekliyor', 'dilek tutmadan {kn} olmaz, kural bu', 'tutmazsan ben senin yerine tutarım: hep beraber olalım 💗'] },
    a: { t: ['ben de seninle aynısını tuttum, bence içinde ben varım 😌', 'söyleme! söylersen olmaz. ama içinde ben varım, değil mi?'],
      b: [{ l: 'Var tabii 💗', c: 'yes', to: 'a1' }, { l: 'Belki 😏', c: 'ghost', to: 'a2' }] },
    a1: { t: ['o zaman kesin olacak, yıldızlar söz verdi'], fx: 'burst', end: true },
    a2: { t: ['belki mi?? 😤 tamam, bir dahakine kesin olacağım'], fx: 'berry', end: true },
  } },
];

// Israrla "hayır"a basınca (3+)
const STUBBORN = (me: string) => {
  const hz = me === 'beto' ? 'kızım' : 'oğlum';
  return [
    `hâlâ mı ya ${me === 'beto' ? 'malmısın' : 'malsın'} ${hz} sen`,
    `hâlâ mı basıyosun ona ${hz}, buton küçüldü fark etmedin mi`,
    `${hz} bak yeminle ağlarım şimdi, hâlâ mı? 😭`,
    'o butonu artık ben bile göremiyorum, sen nasıl basıyorsun',
    'ısrarcı çıktın ha… ama yine de seviyorum seni 🙄',
    'ya basma artık ona, parmağın yoruldu şimdi',
    `bu kaçıncı oldu ${hz}, ben saymayı bıraktım`,
    'tamam küstüm… 3 saniye. bitti, barıştık 💗',
  ];
};
const LEAVE = (kind: LoveKind) => kind === 'star'
  ? ['yıldız gönderme özelliğinden çık git leeen', 'inanmayan yıldız gönderemez, kapı orada 🚪']
  : ['anı yazma özelliğinden çık git leeen', 'şişe sana küstü bak, mantarı açılmıyor 🍾'];

function petname(me: string) {
  return me === 'beto' ? rnd(['prensesim', 'prensesim', 'güzelim', 'minnoşum', 'bebeğim', 'tatlım']) : rnd(['aşkım', 'bebeğim', 'yakışıklım', 'tatlım']);
}

function pickScenario(me: string): Scenario {
  const pool = SCENARIOS.filter((s) => !s.only || s.only === me);
  let recent: string[] = [];
  try { recent = JSON.parse(localStorage.getItem('lp_recent') || '[]'); } catch { /* yok */ }
  const fresh = pool.filter((s) => !recent.includes(s.id));
  const sc = rnd(fresh.length ? fresh : pool);
  try { localStorage.setItem('lp_recent', JSON.stringify([sc.id, ...recent].slice(0, Math.min(4, pool.length - 1)))); } catch { /* yok */ }
  return sc;
}

export function askLove(kind: LoveKind, o: LoveOpts = {}): Promise<void> {
  return new Promise((resolve) => {
    const host = o.host || document.getElementById('app') || document.body;
    const me = o.me || 'beto';
    const who = o.partnerName || (me === 'beto' ? 'Huu huu' : 'Beto');
    const rm = reduced();
    const sc = pickScenario(me);
    const p = petname(me);
    const fill = (t: string) => t
      .replace(/\{cok\}/g, () => cok())
      .replace(/\{p\}/g, p)
      .replace(/\{k\}/g, kind === 'star' ? 'yıldızı' : 'anıyı')
      .replace(/\{kk\}/g, kind === 'star' ? 'yıldız' : 'anı')
      .replace(/\{kn\}/g, kind === 'star' ? 'yıldız gönderme' : 'anı yazma')
      .replace(/^(.)/, (c) => c.toLocaleUpperCase('tr'));

    const root = document.createElement('div');
    root.className = 'lp';
    root.innerHTML = `
      <div class="lp-scrim"></div>
      <div class="lp-hearts" aria-hidden="true"></div>
      <div class="lp-card" role="dialog" aria-modal="true" aria-label="Aşk sorusu">
        <div class="lp-lace" aria-hidden="true"></div>
        <div class="lp-paper">
          <div class="lp-stitch" aria-hidden="true"></div>
          <div class="lp-who"><span class="lp-dot">♡</span> ${who} diyor ki <span class="lp-dot">♡</span></div>
          <div class="lp-text" aria-live="polite"></div>
          <div class="lp-fin" aria-hidden="true"></div>
          <div class="lp-btns"></div>
        </div>
        <div class="lp-corner l" aria-hidden="true">${lilyBloom(84, -18, 'sway')}<span class="lp-rb a">${raspberry(22)}</span><span class="lp-rb b">${raspberry(16)}</span></div>
        <div class="lp-corner r" aria-hidden="true">${lilyBloom(70, 24, 'sway')}<span class="lp-rb c">${raspberry(19)}</span></div>
        <div class="lp-corner bl" aria-hidden="true">${lilyBloom(58, 40, 'sway')}<span class="lp-rb d">${raspberry(17)}</span></div>
        <div class="lp-medal" aria-hidden="true"><div class="lp-crown">${crown(36)}</div><div class="lp-heart">${whiteHeart(40)}</div></div>
        <div class="lp-bow" aria-hidden="true">${bow(58)}</div>
      </div>`;
    host.appendChild(root);

    const card = root.querySelector('.lp-card') as HTMLElement;
    const textEl = root.querySelector('.lp-text') as HTMLElement;
    const btns = root.querySelector('.lp-btns') as HTMLElement;
    const fin = root.querySelector('.lp-fin') as HTMLElement;
    const hearts = root.querySelector('.lp-hearts') as HTMLElement;
    const medal = root.querySelector('.lp-medal') as HTMLElement;

    // ---- uçuşan kalpler / ahududular / lilyumlar ----
    const spawn = (x?: number, burst = false, only?: 'berry' | 'lily' | 'kiss') => {
      const e = document.createElement('span');
      const r = Math.random();
      if (only === 'berry' || (!only && r < 0.12)) { e.className = 'lp-h rb'; e.innerHTML = raspberry(12 + Math.random() * 10); }
      else if (only === 'lily' || (!only && r < 0.22)) { e.className = 'lp-h pt'; e.innerHTML = lilyBloom(16 + Math.random() * 16, Math.random() * 360); }
      else if (only === 'kiss') { e.className = 'lp-h p'; e.textContent = rnd(['💋', '♥', '💗']); }
      else { e.className = 'lp-h ' + rnd(['w', 'w', 'p', 'p', 's']); e.textContent = e.className.endsWith('s') ? rnd(['✦', '✧', '⋆']) : '♥'; }
      e.style.cssText = `left:${x ?? Math.random() * 100}%;font-size:${10 + Math.random() * 18}px;opacity:0`;
      if (burst) e.classList.add('bu');
      hearts.appendChild(e);
      const dx = (Math.random() - 0.5) * (burst ? 320 : 50);
      const rise = burst ? 120 + Math.random() * 260 : 260 + Math.random() * 360;
      const a = e.animate([
        { transform: `translate(0, ${burst ? 0 : 30}px) scale(.5)`, opacity: 0 },
        { opacity: burst ? 1 : 0.8, offset: 0.2 },
        { transform: `translate(${dx}px, -${rise}px) scale(${1 + Math.random() * .5}) rotate(${(Math.random() - .5) * 50}deg)`, opacity: 0 },
      ], { duration: (burst ? 1400 : 4200) + Math.random() * 1800, easing: 'cubic-bezier(.2,.7,.3,1)' });
      a.onfinish = () => e.remove();
    };
    let amb: number | undefined;
    if (!rm) { amb = window.setInterval(() => spawn(), 520); for (let i = 0; i < 5; i++) setTimeout(() => spawn(), i * 120); }
    const burst = (n = 22, only?: 'berry' | 'lily' | 'kiss') => { if (!rm) for (let i = 0; i < n; i++) setTimeout(() => spawn(8 + Math.random() * 84, true, only), i * 28); };
    const thump = () => { if (!rm) medal.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.18)' }, { transform: 'scale(1)' }], { duration: 520, easing: 'ease-out' }); };

    // ---- metin ----
    let first = true;
    const setText = async (html: string, grr = false) => {
      if (!first && !rm) await textEl.animate([{ opacity: 1, filter: 'blur(0)', transform: 'none' }, { opacity: 0, filter: 'blur(6px)', transform: 'translateY(-8px) scale(.97)' }], { duration: 180, fill: 'forwards' }).finished.catch(() => {});
      first = false;
      textEl.innerHTML = html ? `<span class="lp-in">${html}</span>` : '';
      textEl.classList.toggle('grr', grr);
      if (!rm) textEl.animate([{ opacity: 0, filter: 'blur(6px)', transform: 'translateY(10px) scale(.96)' }, { opacity: 1, filter: 'blur(0)', transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.2,.9,.3,1.2)', fill: 'forwards' });
    };

    // ---- efektler ----
    const showFin = (html: string, low: boolean) => {
      fin.innerHTML = html; fin.classList.toggle('low', low);
      if (!rm) fin.animate([
        { transform: 'translateY(40px) scale(0) rotate(-30deg)', opacity: 0 },
        { transform: 'translateY(-8px) scale(1.25) rotate(8deg)', opacity: 1, offset: 0.55 },
        { transform: 'translateY(0) scale(.95) rotate(-4deg)', opacity: 1, offset: 0.78 },
        { transform: 'scale(1) rotate(0)', opacity: 1 },
      ], { duration: 780, easing: 'cubic-bezier(.2,.9,.3,1)', fill: 'forwards' });
      else fin.style.opacity = '1';
    };
    const fx = (f: Fx | undefined, hasText: boolean, isEnd: boolean) => {
      if (!f) return;
      thump();
      const low = hasText;
      if (f === 'burst') burst(isEnd ? 34 : 18);
      else if (f === 'finger') { showFin('<span class="lp-emo">🖕</span>', false); burst(10); }
      else if (f === 'crown') {
        // taç madalyondan zıplayıp büyür
        const c = root.querySelector('.lp-crown') as HTMLElement;
        if (!rm) c.animate([{ transform: 'rotate(-8deg) scale(1)' }, { transform: 'translateY(-26px) rotate(6deg) scale(1.9)' }, { transform: 'rotate(-8deg) scale(1.25)' }], { duration: 900, easing: 'cubic-bezier(.2,.9,.3,1.3)', fill: 'forwards' });
        burst(16);
      }
      else if (f === 'kiss') { if (isEnd) showFin('<span class="lp-emo">💋</span>', low); burst(20, 'kiss'); }
      else if (f === 'hug') { if (isEnd) showFin('<span class="lp-emo">💞</span>', low); burst(26); }
      else if (f === 'lily') { if (isEnd) showFin(lilyBloom(110, 0, 'sway'), low); burst(14, 'lily'); }
      else if (f === 'berry') { if (isEnd) showFin(raspberry(70), low); burst(18, 'berry'); }
    };

    // ---- butonlar ----
    const mkBtn = (label: string, cls: string) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'lp-b ' + cls;
      b.innerHTML = (cls === 'yes' ? `<span class="lp-bi">${HEART_ICON}</span>` : '') + `<span>${label}</span>` + (cls === 'yes' ? '<span class="lp-sp">✦</span>' : '');
      return b;
    };

    let done = false;
    const finish = async (delay: number) => {
      if (done) return; done = true;
      await sleep(delay);
      if (amb) clearInterval(amb);
      if (!rm) {
        card.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-26px) scale(.9)' }], { duration: 320, easing: 'ease-in', fill: 'forwards' });
        await root.querySelector('.lp-scrim')!.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 340, fill: 'forwards' }).finished.catch(() => {});
      }
      root.remove();
      resolve();
    };

    const go = async (id: string) => {
      const st = sc.steps[id];
      const txt = fill(rnd(st.t));
      btns.innerHTML = '';
      if (id !== 'q') { fin.innerHTML = ''; fin.style.opacity = '0'; }
      await setText(txt);
      fx(st.fx, !!txt, !!st.end);
      if (st.end) { finish(st.fx === 'finger' ? 1900 : 2300); return; }
      let nos = 0;
      let yesEls: HTMLElement[] = [];
      const els = (st.b || []).map((bt) => {
        const el = mkBtn(fill(Array.isArray(bt.l) ? rnd(bt.l) : bt.l), bt.c);
        if (bt.c === 'yes') yesEls.push(el);
        el.addEventListener('click', async () => {
          if (bt.c === 'no') {
            nos++;
            const s = Math.max(0.34, Math.pow(0.78, nos));
            el.style.transform = `scale(${s})`;
            el.style.opacity = String(Math.max(0.5, 1 - nos * 0.1));
            yesEls.forEach((y) => (y.style.transform = `scale(${Math.min(1.28, 1 + nos * 0.07)})`));
            if (!rm) {
              card.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-9px) rotate(-1deg)' }, { transform: 'translateX(8px) rotate(.8deg)' }, { transform: 'translateX(-5px)' }, { transform: 'none' }], { duration: 380 });
              el.animate([{ transform: `scale(${s / 0.78})` }, { transform: `scale(${s * 0.8})` }, { transform: `scale(${s})` }], { duration: 420, easing: 'ease-out' });
            }
            const pool = nos >= 3 ? STUBBORN(me) : [...(st.no || []), ...(nos === 1 ? LEAVE(kind) : [])];
            await setText(fill(rnd(pool.length ? pool : LEAVE(kind))), true);
            return;
          }
          if (bt.to) go(bt.to);
        });
        btns.appendChild(el);
        return el;
      });
      if (!rm) els.forEach((b, i) => b.animate([{ opacity: 0, transform: 'translateY(14px) scale(.9)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: 120 + i * 90, easing: 'cubic-bezier(.2,.9,.3,1.3)', fill: 'backwards' }));
    };

    if (!rm) {
      root.querySelector('.lp-scrim')!.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, fill: 'backwards' });
      card.animate([{ opacity: 0, transform: 'translateY(40px) scale(.82)' }, { opacity: 1, transform: 'none' }], { duration: 560, easing: 'cubic-bezier(.2,1.1,.3,1)', fill: 'backwards' });
    }
    go('q');
  });
}
