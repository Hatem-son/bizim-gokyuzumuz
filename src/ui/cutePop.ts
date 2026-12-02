// "Bir tatlılık görmek ister misiniz?" — uygulama açılınca ARA SIRA çıkar.
// Tek cevap var: "Evet, istiyorum". Basınca ön kamera açılır ve prenses aynasında kendini görür.
// Görüntü hiçbir yere kaydedilmez/gönderilmez; kapanınca kamera tamamen kapatılır.
import { lilyBloom } from './lily';
import { raspberry } from './art';
import { whiteHeart, crown, bow, HEART_ICON } from './lovePop';

const rnd = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const KEY = 'cp_last';

export interface CuteOpts { me?: string; partnerName?: string; host?: HTMLElement; chance?: number; minGapH?: number; force?: boolean }

/** Açılışta çağır: şans tutarsa ve son gösterimden beri yeterli süre geçtiyse sorar. */
export function maybeAskCute(o: CuteOpts = {}) {
  const chance = o.chance ?? 0.3, gap = (o.minGapH ?? 8) * 3600e3;
  let last = 0;
  try { last = +(localStorage.getItem(KEY) || 0); } catch { /* yok */ }
  if (!o.force && (Date.now() - last < gap || Math.random() > chance)) return;
  try { localStorage.setItem(KEY, String(Date.now())); } catch { /* yok */ }
  askCute(o);
}

export function askCute(o: CuteOpts = {}): Promise<void> {
  return new Promise((resolve) => {
    const host = o.host || document.getElementById('app') || document.body;
    const me = o.me || 'beto';
    const isBeto = me === 'beto';
    const who = o.partnerName || (isBeto ? 'Huu huu' : 'Beto');
    const rm = reduced();
    let stream: MediaStream | null = null;

    const Q = isBeto
      ? ['Bir tatlılık görmek ister misiniz prensesim?', 'Bugünün en tatlı şeyini görmek ister misiniz?', 'Prensesim, sana dünyanın en tatlı şeyini göstereyim mi?']
      : ['Bir tatlılık görmek ister misiniz?', 'Bugünün en yakışıklı şeyini görmek ister misin?'];
    const SEEN = isBeto
      ? ['İşte dünyanın en tatlı şeyi 💗', 'Ayna ayna söyle bana, en güzel kim? Sensin tabii 👑', 'Bak, işte benim prensesim 👑', 'Bu kadar tatlı olmak yasak olmalı 🥹', 'Gördün mü? Ben her gün buna bakıyorum 💞']
      : ['İşte dünyanın en yakışıklısı 💙', 'Ayna ayna söyle bana, en tatlı kim? Sensin tabii', 'Bak işte benim sevgilim 🥹', 'Bu yüze her gün bakmak istiyorum 💞'];
    const CLOSE = ['Hihi biliyorum 🙈', 'Biliyordum 🥹', 'Ay utandım 🙈', 'Teşekkürler aşkım 💗'];

    const root = document.createElement('div');
    root.className = 'lp cp';
    root.innerHTML = `
      <div class="lp-scrim"></div>
      <div class="lp-hearts" aria-hidden="true"></div>
      <div class="lp-card" role="dialog" aria-modal="true" aria-label="Tatlılık">
        <div class="lp-lace" aria-hidden="true"></div>
        <div class="lp-paper">
          <div class="lp-stitch" aria-hidden="true"></div>
          <div class="lp-who"><span class="lp-dot">♡</span> ${who} diyor ki <span class="lp-dot">♡</span></div>
          <div class="cp-stage">
            <div class="lp-text cp-q"><span class="lp-in">${rnd(Q)}</span></div>
            <div class="cp-mirror" aria-hidden="true">
              <div class="cp-crown">${crown(64)}</div>
              <div class="cp-frame"><div class="cp-glass"><video playsinline muted autoplay></video><div class="cp-shine"></div><div class="cp-msg"></div></div></div>
              <div class="cp-lily l">${lilyBloom(64, -24, 'sway')}</div>
              <div class="cp-lily r">${lilyBloom(56, 26, 'sway')}</div>
              <span class="cp-rb a">${raspberry(18)}</span><span class="cp-rb b">${raspberry(15)}</span>
            </div>
          </div>
          <div class="lp-text cp-seen"></div>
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
    const btns = root.querySelector('.lp-btns') as HTMLElement;
    const hearts = root.querySelector('.lp-hearts') as HTMLElement;
    const mirror = root.querySelector('.cp-mirror') as HTMLElement;
    const video = root.querySelector('video') as HTMLVideoElement;
    const seen = root.querySelector('.cp-seen') as HTMLElement;
    const qEl = root.querySelector('.cp-q') as HTMLElement;
    const msg = root.querySelector('.cp-msg') as HTMLElement;

    const spawn = (burst = false) => {
      const e = document.createElement('span');
      const r = Math.random();
      if (r < 0.12) { e.className = 'lp-h rb'; e.innerHTML = raspberry(12 + Math.random() * 10); }
      else if (r < 0.24) { e.className = 'lp-h pt'; e.innerHTML = lilyBloom(16 + Math.random() * 16, Math.random() * 360); }
      else { e.className = 'lp-h ' + rnd(['w', 'w', 'p', 's']); e.textContent = e.className.endsWith('s') ? rnd(['✦', '✧', '⋆']) : '♥'; }
      e.style.cssText = `left:${burst ? 8 + Math.random() * 84 : Math.random() * 100}%;font-size:${10 + Math.random() * 18}px;opacity:0`;
      if (burst) e.classList.add('bu');
      hearts.appendChild(e);
      const dx = (Math.random() - 0.5) * (burst ? 320 : 50), rise = burst ? 120 + Math.random() * 260 : 260 + Math.random() * 360;
      e.animate([{ transform: `translate(0,${burst ? 0 : 30}px) scale(.5)`, opacity: 0 }, { opacity: burst ? 1 : .8, offset: .2 }, { transform: `translate(${dx}px,-${rise}px) scale(${1 + Math.random() * .5}) rotate(${(Math.random() - .5) * 50}deg)`, opacity: 0 }],
        { duration: (burst ? 1400 : 4200) + Math.random() * 1800, easing: 'cubic-bezier(.2,.7,.3,1)' }).onfinish = () => e.remove();
    };
    let amb: number | undefined;
    if (!rm) { amb = window.setInterval(() => spawn(), 520); for (let i = 0; i < 5; i++) setTimeout(() => spawn(), i * 120); }
    const burst = (n = 26) => { if (!rm) for (let i = 0; i < n; i++) setTimeout(() => spawn(true), i * 28); };

    const mk = (label: string, cls: string, on: () => void) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'lp-b ' + cls;
      b.innerHTML = (cls === 'yes' ? `<span class="lp-bi">${HEART_ICON}</span>` : '') + `<span>${label}</span>` + (cls === 'yes' ? '<span class="lp-sp">✦</span>' : '');
      b.addEventListener('click', on);
      btns.innerHTML = ''; btns.appendChild(b);
      if (!rm) b.animate([{ opacity: 0, transform: 'translateY(14px) scale(.9)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: 150, easing: 'cubic-bezier(.2,.9,.3,1.3)', fill: 'backwards' });
      return b;
    };

    const close = async () => {
      stream?.getTracks().forEach((t) => t.stop()); stream = null;
      video.srcObject = null;
      if (amb) clearInterval(amb);
      if (!rm) {
        card.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-26px) scale(.9)' }], { duration: 320, easing: 'ease-in', fill: 'forwards' });
        await root.querySelector('.lp-scrim')!.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 340, fill: 'forwards' }).finished.catch(() => {});
      }
      root.remove(); resolve();
    };

    const showSeen = (html: string) => {
      seen.innerHTML = `<span class="lp-in">${html}</span>`;
      if (!rm) seen.animate([{ opacity: 0, filter: 'blur(6px)', transform: 'translateY(10px)' }, { opacity: 1, filter: 'blur(0)', transform: 'none' }], { duration: 420, delay: 300, easing: 'cubic-bezier(.2,.9,.3,1.2)', fill: 'backwards' });
    };

    const openMirror = async () => {
      // getUserMedia, kullanıcının dokunuşu içinde çağrılmalı (iOS kuralı) — o yüzden await'ten önce ilk iş bu
      const req = navigator.mediaDevices?.getUserMedia
        ? navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 720 }, height: { ideal: 960 } }, audio: false })
        : Promise.reject(new Error('no-camera'));
      btns.innerHTML = '';
      if (!rm) await qEl.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.9)' }], { duration: 220, easing: 'ease-in', fill: 'forwards' }).finished.catch(() => {});
      qEl.style.display = 'none';
      root.classList.add('open');
      if (!rm) {
        mirror.animate([{ opacity: 0, transform: 'scale(.6) translateY(30px)' }, { opacity: 1, transform: 'scale(1.04)' }, { transform: 'none' }], { duration: 700, delay: 150, easing: 'cubic-bezier(.2,1.1,.3,1)', fill: 'backwards' });
      }
      try {
        stream = await req;
        video.srcObject = stream;
        await video.play().catch(() => {});
        burst(30);
        showSeen(rnd(SEEN));
      } catch {
        // izin verilmedi / kamera yok: yine de tatlı bitsin
        root.classList.add('nocam');
        msg.innerHTML = `${lilyBloom(90, 0, 'sway')}`;
        burst(20);
        showSeen(isBeto ? 'Kamera açılmadı ama sorun değil: dünyanın en tatlı şeyi şu an bu telefonu tutuyor 💗' : 'Kamera açılmadı ama sorun değil: dünyanın en tatlısı şu an bu telefonu tutuyor 💙');
      }
      setTimeout(() => mk(rnd(CLOSE), 'yes', close), rm ? 0 : 1300);
    };

    if (!rm) {
      root.querySelector('.lp-scrim')!.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, fill: 'backwards' });
      card.animate([{ opacity: 0, transform: 'translateY(40px) scale(.82)' }, { opacity: 1, transform: 'none' }], { duration: 560, easing: 'cubic-bezier(.2,1.1,.3,1)', fill: 'backwards' });
      qEl.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: 250, fill: 'backwards' });
    }
    // TEK cevap: hayır yok 😌
    mk('Evet, istiyorum 💗', 'yes', openMirror);
  });
}
