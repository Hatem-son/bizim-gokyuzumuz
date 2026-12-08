import './fonts';
import './style.css';
import './screens.css';
import './prenses.css'; // HOTFIX-36: Beto prenses teması (en sonda)

import { Engine } from '../gokyuzu/engine';
import { makeGeom, skyToScreen, wrapX, mod } from '../gokyuzu/skyGeom';
import { defaultLocation } from '../gokyuzu/astro';
import { SkyWorker } from '../gokyuzu/workerClient';
import { SkyRenderer } from '../gokyuzu/skyRender';
import { WeatherRenderer } from '../gokyuzu/weatherRender';
import { Effects, drawUserStar } from '../gokyuzu/effects';
import { Plane, schedulePlane } from '../gokyuzu/plane';
import { SwipeHint } from '../gokyuzu/swipeHint';
import { playIntro } from '../gokyuzu/intro';
import { startWeather } from '../gokyuzu/weather';
import { clamp, hash } from '../gokyuzu/util';
import { installKeyboard } from './keyboard';
import { Beach } from './beach';
import { OceanHeart } from './ocean';
import { PALM_CSS } from './palm';
import { ART_CSS } from './art';
import { LILY_CSS } from './lily';
import { Wind } from './wind';
import { core } from './core';
import { initUI, $, $$, h, toast, sleep, clearPageStack, closeIsland, island } from './ui';
import { state, PEOPLE, Star, Kind, setMe, toUiWho, toDbWho } from './state';
import {
  buildHome,
  buildForeground,
  placeForeground,
  syncHomeSeaBottles,
  showLive,
  showStarLikedBanner,
  sendHeart,
  partnerOnline, dropLanterns } from './home';
import { triggerStarLikePush, unsubscribeAllPush } from '../lib/push';
import { fetchDiaryJar, type DiaryEntryMeta } from '../lib/diary';
import { openCompose, freeSpot, recordDailyStarSent } from './compose';
import { openBoard, openWatch, renderDrawing, Stroke, DrawLivePacket } from './draw';
import { encodeDrawingBytes, decodeDrawingBytes } from '../lib/drawCodec';
import type { DiaryPeekPacket } from '../lib/diary';
// Ayarlar/arşiv/yıldız sayfaları ilk çizimden SONRA, ilk kullanımda yüklenir (ana paket küçülür)
const lazyPages = () => import('./pages');
const lazyJar = () => import('./jarView');
const openStar = (st: Star) => lazyPages().then((m) => m.openStar(st));
const openArchive = () => void lazyPages().then((m) => m.openArchive());
const openJar = () => void lazyJar().then((m) => m.openDiaryJar());
const openJarWrite = () => void lazyJar().then((m) => m.openDiaryJar(undefined, true));
const openBottle = (t: { owner: 'hamham' | 'beto'; index: number }) => void lazyJar().then((m) => m.openDiaryJar(t));
const openSettings = () => void lazyPages().then((m) => m.openSettings());
const openCountdown = () => void lazyPages().then((m) => m.openCountdown());
setTimeout(() => void lazyPages(), 400); // hemen önceden ısıt
import { runAuth, runLock, applyPersona } from './auth';
import { maybeAskCute } from './cutePop'; // HOTFIX-34
import { openMoon, MOON_NIGHT_MAX_DAYLIGHT } from './moonPop'; // HOTFIX-47
import { moonPhotosApi, ayPhotoUrls } from '../lib/moonPhotos'; // HOTFIX-47/49
import { openBirthday, birthdayHomeDecor, birthdayToday, bdaySeenKey } from './birthday'; // HOTFIX-50
import { birthdayContent } from '../lib/birthdayContent'; // HOTFIX-50
import { HeartSync } from './kalpKalbe'; // Aynı anda kalp senkronu → gökyüzüne ortak beyaz yıldız
import { maybePlayKissShower } from './kissShower';
import { I } from './icons';
import { registerServiceWorker } from '../lib/pwa';
import { isSupabaseConfigured, getSessionAndProfile, inferWhoFromEmail, signOutSupabase } from '../lib/supabase';
import { loadSavedKey, clearActiveKey } from '../lib/crypto';
// HOTFIX-37: arka plan kilidi kaldırıldı (lib/lock'tan hasBiometric/BACKGROUND_LOCK_MS artık kullanılmıyor)
import { STORAGE_KEYS, store } from '../lib/storage';
import {
  fetchAllStars,
  getServerNowMs,
  subscribeStarsRealtime,
  markStarUnlockNotified,
  prepareEncryptedStar,
  uploadPreparedStar,
  decryptStarPayload,
  sessionToStarUuid,
  purgeStarsInRange,
  OfflineNetworkError,
  isOfflineLikeError,
} from '../lib/stars';
import { listQueuedStars, removeQueuedStar, enqueueEncryptedStar } from '../lib/outbox';
import { PairRealtime } from '../lib/realtime';
import { isStarHazel } from '../lib/hazel';
import type { StarRecord } from '../types';

void registerServiceWorker();
void unsubscribeAllPush();

const app = document.getElementById('app')!;

// ---------- HOTFIX-50: 9 Ocak doğum günü ----------
let stopBdayDecor: (() => void) | null = null;
/** Bugün (İstanbul saatiyle) 9 Ocak ise süsü başlatır; Beto ise o yaş için ilk girişte sürprizi açar. Test: ?bday */
function startBirthday(delay: number): boolean {
  const test = new URLSearchParams(location.search).has('bday');
  const age = birthdayToday(getServerNowMs()) || (test ? 20 : 0);
  if (!age) return false;
  const isBeto = state.me === 'beto';
  const betoName = PEOPLE[isBeto ? state.me : state.partner].name;
  const play = () => {
    const blobs: string[] = [];
    void openBirthday({
      host: app, name: betoName, age,
      content: birthdayContent,
      photos: async () => { const u = await ayPhotoUrls(); blobs.push(...u); return u; },
      onClose: () => blobs.forEach((u) => URL.revokeObjectURL(u)),
    });
  };
  stopBdayDecor?.();
  stopBdayDecor = birthdayHomeDecor(app, { isBeto, name: betoName, age, onTap: () => (isBeto ? play() : core.openCountdown()) });
  if (isBeto) {
    let seen = false;
    try { seen = !!localStorage.getItem(bdaySeenKey(age)); } catch { /* yok */ }
    if (!seen || test) {
      setTimeout(() => { try { localStorage.setItem(bdaySeenKey(age), '1'); } catch { /* yok */ } play(); }, 1200 + delay);
    }
  }
  return true;
}
// Çift tıklama (double-tap) ve iki parmakla yakınlaştırmayı (pinch-zoom) iOS Safari & PWA'da kesin olarak engelle
document.addEventListener('dblclick', (e) => e.preventDefault(), { passive: false });
document.addEventListener('gesturestart', (e) => e.preventDefault(), { passive: false });
document.addEventListener('gesturechange', (e) => e.preventDefault(), { passive: false });
document.addEventListener('gestureend', (e) => e.preventDefault(), { passive: false });
document.addEventListener(
  'touchmove',
  (e) => {
    if (e.touches.length > 1) e.preventDefault();
  },
  { passive: false }
);
let lastTouchEndAt = 0;
document.addEventListener(
  'touchend',
  (e) => {
    const now = performance.now();
    const tgt = e.target as HTMLElement | null;
    if (now - lastTouchEndAt < 300 && (!tgt || !/^(INPUT|TEXTAREA)$/.test(tgt.tagName))) {
      e.preventDefault();
      // Tek tıklama davranışının (button click) kaybolmaması için hedef düğmeyse click tetikle
      const clickable = tgt?.closest('button,a,label,[role="button"]') as HTMLElement | null;
      clickable?.click();
    }
    lastTouchEndAt = now;
  },
  { passive: false }
);

// Geçiş animasyonu (translateX) sırasında odaklanan öğelerin kapsayıcıyı kaydırmasını engelle
app.addEventListener('scroll', () => {
  if (app.scrollLeft || app.scrollTop) app.scrollTo(0, 0);
});
window.addEventListener('scroll', () => {
  if (window.scrollX || window.scrollY) window.scrollTo(0, 0);
});

// iOS 26: ana ekran uygulamasında fixed + inset:0 alt ~48pt'yi boş bırakır → standalone'da gerçek ekran yüksekliği (--app-h)
const standalone = () =>
  (navigator as Navigator & { standalone?: boolean }).standalone === true ||
  matchMedia('(display-mode: standalone)').matches;
function fitViewport() {
  const h = standalone() ? Math.max(window.innerHeight, window.screen.height) : window.innerHeight;
  document.documentElement.style.setProperty('--app-h', Math.round(h) + 'px');
  const ae = document.activeElement as HTMLElement | null;
  if (ae && /^(INPUT|TEXTAREA)$/.test(ae.tagName)) return; // klavye açıkken yeniden ölçme (odak kaybolmasın)
  if (standalone() && !document.documentElement.classList.contains('kb-open')) {
    app.style.display = 'none';
    void app.offsetHeight;
    app.style.display = '';
  }
}
installKeyboard();
fitViewport();
addEventListener('resize', fitViewport);
addEventListener('pageshow', fitViewport);
setTimeout(fitViewport, 300);

// GERÇEK ekran boyutu: getBoundingClientRect() / clientHeight'tan alınır ve resize/pageshow/orientationchange'de yeniden ölçülür
function measureApp() {
  const r = app.getBoundingClientRect();
  const w = Math.round(r.width || app.clientWidth || 390);
  const h = Math.round(r.height || app.clientHeight || 844);
  return { w, h };
}
const initDim = measureApp();
let W = initDim.w;
let H = initDim.h;
const HORIZON = Math.round(H * 0.71);
const st = document.createElement('style');
st.textContent = ART_CSS + PALM_CSS + LILY_CSS + '@keyframes spin{to{transform:rotate(360deg)}}';
document.head.appendChild(st);
initUI(app);

// ---------- katmanlar ----------
app.insertAdjacentHTML(
  'afterbegin',
  `
  <div id="skyWrap" class="layer"><canvas id="cSky"></canvas><canvas id="cWBack"></canvas><canvas id="cStars"></canvas><div id="planeHost" class="layer" style="pointer-events:none"></div><canvas id="cWFront"></canvas></div>
  <div id="groundWrap" class="layer" style="pointer-events:none"><canvas id="cGround"></canvas></div>
  <canvas id="cOcean"></canvas>
  <canvas id="cFx"></canvas>
  <div id="fgWrap" class="layer" style="pointer-events:none;z-index:4"></div>
  <div id="flash" class="layer" style="background:#dfe6ff;opacity:0;pointer-events:none;z-index:6"></div>`
);

function cv(id: string, maxDpr = 1.5, extraH = 0) {
  const d = Math.min(devicePixelRatio || 1, maxDpr);
  const c = document.getElementById(id) as HTMLCanvasElement;
  const ch = H + extraH;
  c.width = Math.round(W * d);
  c.height = Math.round(ch * d);
  c.style.width = `${W}px`;
  c.style.height = `${ch}px`;
  const x = c.getContext('2d')!;
  x.setTransform(d, 0, 0, d, 0, 0);
  return x;
}

const geom = makeGeom(W, HORIZON);
const P = geom.panoW;
const X0 = P / 2;
Object.assign(core, { W, H, skyW: P, horizonY: HORIZON });

const worker = new SkyWorker();
const engine = new Engine(defaultLocation, geom);
const sky = new SkyRenderer(cv('cSky', 1.5), geom, worker);
sky.moonTint = null;

// Safari üst çubuk rengi = gökyüzünün üst rengi (alt zemin rengi beach.ts içinde kumsal rengine eşitlenir)
const themeMeta = document.querySelector('meta[name="theme-color"]') as HTMLMetaElement | null;
let chromeAt = 0;
let chromeCol = '';
const mkEdge = (c: string) => {
  const e = document.createElement('div');
  e.className = 'edge ' + c;
  document.body.appendChild(e);
  return e;
};
const edgeT = mkEdge('t');
const edgeB = mkEdge('b');
let edgeAt = -1e9;
function syncChrome(now: number) {
  if (now - chromeAt < 1500) return;
  chromeAt = now;
  const col = sky.sampleColors()?.top;
  if (!col || col === chromeCol) return;
  chromeCol = col;
  themeMeta?.setAttribute('content', col);
  if (standalone()) return;
  document.documentElement.style.backgroundColor = col;
  edgeT.style.background = col;
  try {
    // GPU→CPU geri okuma kareyi dondurur: en çok 30 sn'de bir, tek piksel
    if (now - edgeAt < 30_000) return;
    edgeAt = now;
    // alt kenar: sahnenin GÖRÜNEN en alt satırı (tuvalin +96px tamponu değil)
    const g = document.getElementById('cGround') as HTMLCanvasElement;
    const row = Math.max(0, Math.round((g.height * H) / (H + 96)) - 2);
    const p = g.getContext('2d')!.getImageData(Math.floor(g.width / 2), row, 1, 1).data;
    edgeB.style.background = `rgb(${p[0]},${p[1]},${p[2]})`;
  } catch {
    // Ignore read errors
  }
}

const weatherRenderer = new WeatherRenderer(worker, cv('cWBack', 1.5), cv('cWFront', 1.5), $('#flash'), geom, engine.weather);
weatherRenderer.lightningEnabled = state.settings.lightning;
const beach = new Beach(cv('cGround', 1.5, 96), { W, H, horizonY: HORIZON, skyW: P, x0: X0 });
const ocean = new OceanHeart(cv('cOcean', 1.5), geom, beach.shoreY);
let fg: HTMLElement | null = null;
const wind = new Wind();
const fx = new Effects(cv('cFx', 1.5), { w: W, h: H });
fx.flashEl = $('#flash');
const starsCtx = cv('cStars', 1.5);
const starsCv = document.getElementById('cStars') as HTMLCanvasElement;
let starOp = '';

engine.onLowPower = (low) => {
  weatherRenderer.maxParticles = low ? 160 : 320;
};
engine.sampleSky = () => sky.sampleColors();
engine.onTarget = (s, ms) => sky.request(s, ms);

let wxOverridden = false;
let stopWeather = startWeather(defaultLocation, (w) => {
  if (wxOverridden) return;
  engine.setWeather(w, 3000);
  weatherRenderer.setWeather(w);
  core.refreshHome();
});
core.reloadWeather = () => {
  wxOverridden = false;
  stopWeather();
  stopWeather = startWeather(defaultLocation, (w) => {
    if (wxOverridden) return;
    engine.setWeather(w, 2500);
    weatherRenderer.setWeather(w);
    core.refreshHome();
  });
};

const plane = new Plane({
  host: $('#planeHost'),
  fontFamily: '"Cormorant Garamond", serif',
  view: () => ({ w: W, topY: Math.round(H * 0.22), bottomY: Math.round(H * 0.39) }),
  messages: () =>
    state.me === 'ham'
      ? ['Beto, seni çok özledim', '9 Ocak yakında', 'Gökyüzümüz seninle güzel', 'Seni seviyorum Betooo', 'Aklımdasın hep güzelim']
      : ['Huu huu, seni çok özledim', '9 Ocak yakında', 'Aklımdasın hep', 'Seni seviyorum Huu huu', 'Gökyüzümüz seninle güzel'],
  daylight: () => engine.sky.current.daylight,
  wind: () => engine.weather.wind,
  onTap: (t) => toast(t, I.heart(14)),
});
const tickPlane = schedulePlane(plane, () => engine.weather.kind !== 'thunder' && engine.weather.fog < 0.65);

let shownAct: { a: string; t: number } | null = null;
const landedDrawIds = new Set<string>();

function landDrawing(strokes: Stroke[], sid?: string, collab = false) {
  if (!strokes || !strokes.length) return;
  const starId = sessionToStarUuid(sid);
  const isCollab = collab || strokes.some((s) => s.by && s.by !== state.partner);
  const existing = state.stars.find((s) => s.id === starId);
  if (existing) {
    existing.kind = 'draw';
    existing.draw = strokes;
    if (isCollab) existing.collab = true;
    core.refreshHome();
    return;
  }
  if (landedDrawIds.has(starId)) return;
  landedDrawIds.add(starId);

  const target = freeSpot();
  const starX = mod(target.x + core.scrollX, P);
  const starY = target.y;
  const stNew: Star = {
    id: starId,
    from: state.partner,
    kind: 'draw',
    draw: strokes,
    collab: isCollab || undefined,
    createdAt: Date.now(),
    opened: false,
    x: starX,
    y: starY,
    visible: false,
  };
  state.stars.push(stNew);
  engine.busy(2600);
  fx.incoming(
    { x: Math.max(36, Math.min(W - 36, target.x)), y: target.y },
    {
      now: performance.now(),
      tint: PEOPLE[state.partner].color,
      onSettle: () => {
        stNew.visible = true;
        stNew.arrivedAt = performance.now();
      },
    }
  );
  showLive('left', { star: stNew });
  if (isCollab) {
    toast('Çiziminiz gökyüzünde', I.starFill(14), 1800);
  }
  core.refreshHome();
}

async function landMyDrawing(strokes: Stroke[], sid?: string, collab = true) {
  if (!strokes || !strokes.length) return;
  const starId = sessionToStarUuid(sid);
  if (landedDrawIds.has(starId) || state.stars.some((s) => s.id === starId)) return;
  landedDrawIds.add(starId);

  const target = freeSpot();
  const starX = mod(target.x + core.scrollX, P);
  const starY = target.y;
  const xPct = Math.max(0.05, Math.min(99.95, (starX / Math.max(1, P)) * 100));
  const yPct = Math.max(2, Math.min(96, ((starY - 70) / Math.max(1, HORIZON - 130)) * 100));

  const isCollab = collab || strokes.some((s) => s.by && s.by !== state.me);
  let uploadedRec: StarRecord | null = null;
  try {
    const mediaBytes = await encodeDrawingBytes(strokes);
    const env = await prepareEncryptedStar({
      id: starId,
      from: toDbWho(state.me),
      kind: 'draw',
      data: {
        text: '',
        mime: 'application/gzip',
        collab: isCollab ? true : undefined,
      },
      pos: { x: xPct, y: yPct },
      mediaBytes,
      once: false,
      unlockAt: null,
    });
    try {
      uploadedRec = await uploadPreparedStar(env);
    } catch (err) {
      if (err instanceof OfflineNetworkError || isOfflineLikeError(err)) {
        await enqueueEncryptedStar(env);
        core.onOutboxChange();
      } else {
        throw err;
      }
    }
  } catch {
    toast('Çizim gönderilemedi · tekrar dene', I.info(14), 3400);
    landedDrawIds.delete(starId);
    return;
  }

  const star: Star = {
    id: starId,
    from: state.me,
    kind: 'draw',
    draw: strokes,
    collab: isCollab || undefined,
    createdAt: uploadedRec ? Date.parse(uploadedRec.createdAt) : Date.now(),
    opened: false,
    x: starX,
    y: starY,
    visible: false,
    raw: uploadedRec ?? undefined,
  };
  if (!state.stars.some((s) => s.id === star.id)) {
    state.stars.push(star);
  }
  recordDailyStarSent(star.createdAt);
  engine.busy(2400);
  fx.land(target, {
    now: performance.now(),
    tint: PEOPLE[state.me].color,
    onSettle: () => {
      star.visible = true;
      star.arrivedAt = performance.now();
    },
  });
  core.refreshHome();
  if (isCollab) {
    toast('Çiziminiz gökyüzünde', I.starFill(14), 1800);
  } else {
    const me = PEOPLE[state.me];
    island({
      avatar: I.starFill(18),
      color: me.color,
      title: `${PEOPLE[state.partner].of} gökyüzünde`,
      sub: `${PEOPLE[state.partner].name} haber alacak`,
      ms: 3200,
    });
  }
}

async function joinCollabDirect(sid?: string) {
  if (document.querySelector('.board,.watch')) return;
  const res = await openBoard([], { collab: true, sid, fromWatch: true });
  if (res && !res.remoteFin && res.strokes.length) {
    await landMyDrawing(res.strokes, res.sid, true);
  }
}

const pairRealtime = new PairRealtime({
  onPartnerOnline: (online) => partnerOnline(online),
  onPartnerActivity: (act, explicit) => {
    if (!inHome) return;
    if (act === 'idle') {
      if (explicit) shownAct = null;
      void closeIsland();
      return;
    }
    // HOTFIX 22 & 24: İzleme ekranı / çizim tahtası açıkken hiçbir "yazıyor/çiziyor" kartı çıkmaz
    if (pairRealtime.inDrawView) return;
    const now = Date.now();
    // Aynı etkinlik için kart 60 sn içinde ikinci kez çıkmaz (gönderen gerçekten null yollayınca sıfırlanır)
    if (shownAct && shownAct.a === act && now - shownAct.t < 60_000) return;
    shownAct = { a: act, t: now };
    if (act === 'drawing') {
      showLive('drawing', {
        onWatch: () => {
          shownAct = { a: 'drawing', t: Date.now() };
          void closeIsland();
          openWatch();
        },
        onJoin: () => {
          shownAct = { a: 'drawing', t: Date.now() };
          void closeIsland();
          void joinCollabDirect();
        },
      });
      return;
    }
    showLive(act);
  },
  onPartnerHeart: () => {
    if (!inHome) return;
    const now = Date.now();
    if (now - lastPartnerHeartRecvMs < 2500) return; // spam kalpleri yoksay
    lastPartnerHeartRecvMs = now;
    // Başka bir sayfadaysa veya gökyüzünde başka yere kaydıysa direkt ana ekrana, mumların önüne getir
    clearPageStack();
    core.homeEl?.getAnimations().forEach((a) => a.cancel());
    app.querySelectorAll('.sheet,.backdrop,.cdpage,.mp-wrap,.bp-page').forEach((n) => n.remove());
    const homeScroll = X0 - W / 2;
    const moved = Math.abs(mod(core.scrollX - homeScroll + P / 2, P) - P / 2) > 24;
    if (moved) core.scrollTo(homeScroll, 480);
    partnerOnline(true);
    setTimeout(() => sendHeart(true), moved ? 260 : 0);
    toast(`${PEOPLE[state.partner].name} sana kalp gönderdi · mumuna dokun 💗`, I.heartFill(14), 3400);
    heartSync.partnerHeart();
  },
  onPartnerStarLike: (starId, kind) => {
    if (!inHome) return;
    partnerOnline(true);
    showStarLikedBanner(starId, kind);
  },
});

const NEW_WHITE_STAR_SINCE_MS = Date.parse('2026-12-09T00:00:00+03:00');
const PURGE_TEST_START_ISO = '2026-12-09T00:00:00+03:00';
const PURGE_TEST_END_ISO = '2026-12-09T01:42:00+03:00';
const PURGE_TEST_START_MS = Date.parse(PURGE_TEST_START_ISO);
const PURGE_TEST_END_MS = Date.parse(PURGE_TEST_END_ISO);
let lastPartnerHeartRecvMs = 0;
let syncingStar = false;

function istanbulDayKey(ms: number): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Istanbul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date(ms));
  const y = parts.find((p) => p.type === 'year')?.value ?? '2026';
  const m = parts.find((p) => p.type === 'month')?.value ?? '12';
  const d = parts.find((p) => p.type === 'day')?.value ?? '09';
  return `${y}-${m}-${d}`;
}

/** İkiniz 12 sn içinde mumlarınıza dokunduğunuzda o gün için gökyüzüne tek bir sade beyaz yıldız bırakır (mesaj yok). */
async function leaveSyncedMomentStar(): Promise<void> {
  if (!inHome || syncingStar) return;
  syncingStar = true;
  try {
    const srvNow = getServerNowMs();
    const dayKey = istanbulDayKey(srvNow);
    const deterministicId = sessionToStarUuid(`sync-day-v2-${dayKey}`);
    if (state.stars.some((s) => s.id === deterministicId)) return;

    const target = freeSpot();
    const P = Math.max(1, geom.panoW);
    const starX = mod(target.x + core.scrollX, P);
    const starY = target.y;
    const xPct = Math.max(0.05, Math.min(99.95, (starX / P) * 100));
    const yPct = Math.max(2, Math.min(96, ((starY - 70) / Math.max(1, HORIZON - 130)) * 100));

    const env = await prepareEncryptedStar({
      id: deterministicId,
      from: toDbWho(state.me),
      kind: 'note',
      data: { text: '', subkind: 'text' },
      pos: { x: xPct, y: yPct },
      once: false,
      unlockAt: null,
    });

    let record: StarRecord | null = null;
    try {
      record = await uploadPreparedStar(env);
    } catch (err) {
      if (err instanceof OfflineNetworkError || isOfflineLikeError(err)) {
        await enqueueEncryptedStar(env);
        core.onOutboxChange();
      } else {
        throw err;
      }
    }

    const createdAt = record ? Date.parse(record.createdAt) : Date.now();
    if (!state.stars.some((s) => s.id === env.id)) {
      state.stars.push({
        id: env.id,
        from: state.me,
        kind: 'text',
        text: '',
        createdAt,
        opened: true,
        x: starX,
        y: starY,
        visible: true,
        arrivedAt: performance.now(),
        raw: record ?? undefined,
      });
    }
    fx.land(target, { now: performance.now(), tint: '#ffffff' });
    engine.busy(2400);
    core.refreshHome();
  } catch {
    // sessiz
  } finally {
    syncingStar = false;
  }
}

// İkiniz ~12 sn içinde mumlarınıza dokunursanız gökyüzüne ortak beyaz yıldız bırakılır (Kalp kalbe kaldırıldı)
const heartSync = new HeartSync(() => {
  if (!inHome) return;
  void leaveSyncedMomentStar();
});
pairRealtime.onCollabFin = (strokes, sid, collab) => landDrawing(strokes, sid, collab);
pairRealtime.onDrawPacket((pkt) => {
  if (pkt.t === 'dinvite' && inHome && !pairRealtime.inDrawView) {
    shownAct = { a: 'drawing', t: Date.now() };
    showLive('invite', {
      onWatch: () => {
        void closeIsland();
        openWatch();
      },
      onJoin: () => {
        void closeIsland();
        void joinCollabDirect(pkt.sid);
      },
    });
  }
});

let stopStarsRealtime: (() => void) | null = null;
let realtimeActiveWho: string | null = null;

/** Yıldızın 360° silindirik gök kubbedeki ekran konumu + Ay koruma yarıçapı. */
function computeStarScreenPos(
  t: Star,
  scrollX = core.scrollX,
  moonPos?: { x: number; y: number } | null
): { x: number; y: number } {
  let x = wrapX(geom, t.x, scrollX);
  let y = t.y;
  const mp =
    moonPos !== undefined
      ? moonPos
      : engine.sky.current.moonAlpha > 0.01
        ? skyToScreen(geom, engine.sky.current.moonDisp, engine.sky.current.moonVaz, scrollX)
        : null;
  if (mp) {
    const dx = x - mp.x, dy = y - mp.y;
    const d = Math.hypot(dx, dy);
    const minDist = 38;
    if (d < minDist) {
      const ang = d > 0.5 ? Math.atan2(dy, dx) : (hash(t.id) % 628) / 100;
      x = mp.x + Math.cos(ang) * minDist;
      y = clamp(mp.y + Math.sin(ang) * minDist, 64, HORIZON - 48);
    }
  }
  return { x, y };
}

let cachedJarEntries: DiaryEntryMeta[] = [];

function rebuildFg() {
  fg?.remove();
  fg = buildForeground(P, H, beach.shoreY, X0);
  syncHomeSeaBottles(fg, cachedJarEntries);
  $('#fgWrap').innerHTML = '';
  $('#fgWrap').appendChild(fg);
  wind.attach(fg);
  placeForeground(fg, geom, core.scrollX);
}

let fgPersona: string | null = null;

Object.assign(core, {
  engine,
  fx,
  sky,
  weatherRenderer,
  worker,
  plane,
  geom,
  starScreenPos: (stObj: Star) => computeStarScreenPos(stObj),
  scrollToStar: (stObj: Star, ms = 650) => {
    const delta = wrapX(geom, stObj.x, core.scrollX) - W / 2;
    core.scrollTo(core.scrollX + delta, ms);
  },
  onPersona: () => {
    app.dataset.me = state.me;
    sky.moonTint = state.me === 'beto' ? [1.06, 0.99, 0.84] : null;
    if (fg && fgPersona !== state.me) {
      fgPersona = state.me;
      rebuildFg();
    }
  },
  triggerOcean: () => {
    ocean.resetCooldown();
    if (ocean.start(performance.now(), core.scrollX)) engine.busy(1000);
  },
  openCompose,
  openArchive,
  openJar,
  openJarWrite,
  openBottle,
  openSettings,
  openCountdown,
  openStar: (stObj: Star) => void openStar(stObj),
  openBoard: (existing?: unknown[] | null, opts?: { collab?: boolean; sid?: string }) =>
    openBoard((existing as Stroke[] | null) ?? null, opts),
  renderDrawingPreview: (cvEl: HTMLCanvasElement, strokes: unknown[], upTo?: number) =>
    renderDrawing(cvEl, strokes as Stroke[], 1, upTo ?? Infinity),
  encodeDrawing: (strokes: unknown[]) => encodeDrawingBytes(strokes as Stroke[]),
  decodeDrawing: (bytes: Uint8Array<ArrayBuffer>) => decodeDrawingBytes(bytes),
  sendDrawPacket: (pkt: DrawLivePacket) => void pairRealtime.sendDrawPacket(pkt),
  onDrawPacket: (cb: (pkt: DrawLivePacket) => void) => pairRealtime.onDrawPacket(cb),
  sendDiaryPacket: (pkt: DiaryPeekPacket) => void pairRealtime.sendDiaryPacket(pkt),
  onDiaryPacket: (cb: (pkt: DiaryPeekPacket) => void) => pairRealtime.onDiaryPacket(cb),
  requestDraw: () => pairRealtime.requestDraw(),
  setInDrawView: (v: boolean) => {
    pairRealtime.inDrawView = v;
  },
  onCollabFin: (strokes: Stroke[], sid?: string, collab?: boolean) =>
    pairRealtime.onCollabFin?.(strokes, sid, collab),
  landMyDrawing: (strokes: Stroke[], sid?: string, collab?: boolean) =>
    landMyDrawing(strokes, sid, collab),
  markDrawSessionLanded: (sidOrStarId: string) => {
    landedDrawIds.add(sessionToStarUuid(sidOrStarId));
  },
  onSendHeart: () => { pairRealtime.sendHeart(); heartSync.myHeart(); }, // HOTFIX-51
  onLikeStar: (starId: string, kind: string) => {
    pairRealtime.sendStarLike(starId, kind);
    void triggerStarLikePush(kind);
  },
  refreshSeaBottles: (entries?: DiaryEntryMeta[]) => {
    if (entries) {
      cachedJarEntries = entries;
      syncHomeSeaBottles(fg, cachedJarEntries);
      if (fg) placeForeground(fg, geom, core.scrollX);
      return;
    }
    void fetchDiaryJar()
      .then((res) => {
        cachedJarEntries = res.entries;
        syncHomeSeaBottles(fg, cachedJarEntries);
        if (fg) placeForeground(fg, geom, core.scrollX);
      })
      .catch(() => undefined);
  },
  onOutboxChange: () => void syncOfflineAndOutbox(),
  setMyLiveActivity: (act: 'writing' | 'sending' | 'drawing' | 'photo' | 'voice' | 'idle') =>
    pairRealtime.setMyActivity(act),
});
core.scrollX = X0 - W / 2;
applyPersona();

// ---------- zemin ışığı → lilyum ve kavanoz renkleri ----------
const lerpHex = (a: string, b: string, t: number) => {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const ch = (s: number) => Math.round(((pa >> s) & 255) + (((pb >> s) & 255) - ((pa >> s) & 255)) * t);
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
};
const FLORA: Record<string, [string, string]> = {
  '--petal-base': ['#8d8aa6', '#fff6f4'], '--petal-mid': ['#a88fa8', '#ffdbe6'], '--petal-tip': ['#9c9ab4', '#ffffff'],
  '--petal-throat': ['#b9a074', '#f4d27e'], '--petal-vein': ['#a05f86', '#ef8fb2'], '--petal-spot': ['#6e3d5c', '#c4577f'],
  '--palm-leaf': ['#080b14', '#2f5a35'], '--palm-leaf-2': ['#05070d', '#24452a'], '--palm-leaf-hi': ['#0f1420', '#5f8f4c'], '--palm-rachis': ['#0c1019', '#6d7f3e'],
  '--palm-dead': ['#0d0e14', '#8a6a3e'], '--palm-dead-2': ['#08090e', '#6b4f2c'],
  '--palm-trunk': ['#0d1019', '#8a6c4e'], '--palm-trunk-2': ['#06080e', '#5b4532'],
  '--palm-ring': ['#161a26', '#46331f'], '--palm-coco': ['#06080e', '#5a4026'], '--palm-coco-hi': ['#141824', '#9b7a4c'],
};
let floraKey = -1;
let lastDayBool: boolean | null = null;
function updateFlora(day: number) {
  const k = Math.round(day * 40);
  if (k === floraKey) return;
  floraKey = k;
  const r = document.documentElement.style;
  for (const [v, [n, d]] of Object.entries(FLORA)) r.setProperty(v, lerpHex(n, d, day));
  r.setProperty('--jar-inner', `rgba(255,190,110,${(0.25 + 0.5 * (1 - day)).toFixed(2)})`);
  r.setProperty('--wind', String(engine.weather.wind));
  r.setProperty('--rope', day > 0.5 ? 'rgba(70,52,36,.9)' : 'rgba(150,140,130,.55)');
  const isDay = day > 0.5;
  if (lastDayBool !== isDay) {
    lastDayBool = isDay;
    core.refreshHome();
  }
}

// ---------- ana döngü ----------
let starsShown = false;
let inHome = false;
let home: HTMLElement | null = null;
let nextMeteor = performance.now() + 30_000;
let oceanDwell = 0;
let oceanAt = 180; // sn: ana ekranda kalma süresi / ilk selam eşiği (3 dk)
// döngü önbellekleri (HOTFIX 15 / A1)
let cssAt = -1e9;
const skyCss = { hor: 'rgb(50,56,81)', top: 'rgb(26,32,58)' };
let overlayOpen = false;
let partnerLit = false;
const rmq = matchMedia('(prefers-reduced-motion: reduce)');
let reduceMotion = rmq.matches;
rmq.addEventListener?.('change', () => (reduceMotion = rmq.matches));

engine.add((now, dt, s) => {
  syncChrome(now);
  const sx = core.scrollX;
  sky.frame(now, s, sx);
  weatherRenderer.frame(now, dt, s, sx);
  tickPlane(now);
  // DOM okumaları (getComputedStyle / querySelector) karede değil, en çok 250 ms'de bir
  if (now - cssAt > 250) {
    cssAt = now;
    const cs = getComputedStyle(document.documentElement);
    skyCss.hor = cs.getPropertyValue('--sky-hor') || skyCss.hor;
    skyCss.top = cs.getPropertyValue('--sky-top') || skyCss.top;
    overlayOpen = Boolean(app.querySelector('.sheet,.page,.board,.watch,.auth,.cdpage'));
    const fullPageOpen = Boolean(app.querySelector('.page,.cdpage,.bd-wrap'));
    partnerLit = Boolean(fg?.querySelector('.lantern.partner.on'));
    engine.throttle = fullPageOpen ? 500 : overlayOpen ? 60 : 0; // tam sayfa açıkken arka plan dinlenir (ısınmayı azaltır)
  }
  updateFlora(s.daylight);

  wind.strength = Math.max(
    engine.weather.wind,
    engine.weather.kind === 'thunder'
      ? 0.75
      : engine.weather.kind === 'heavyRain' || engine.weather.kind === 'heavySnow'
        ? 0.6
        : 0
  );
  wind.dir = engine.weather.windSign || 1;
  beach.wind = wind.strength;
  beach.windDir = wind.dir;
  // balina: ana ekrandayken arada bir (2.5–6 dk), fırtınada ve hareket azalt açıkken değil
  if (
    home &&
    inHome &&
    !beach.whale.active &&
    now > beach.whale.next &&
    engine.weather.kind !== 'thunder' &&
    !reduceMotion
  ) {
    beach.whale.start(now, core.scrollX, W);
  }
  if (beach.whale.active) engine.busy(200);
  wind.frame(dt);

  const moonPos = s.moonAlpha > 0.02 ? skyToScreen(geom, s.moonDisp, s.moonVaz, sx) : null;
  const glints: { x: number; k: number; warm: boolean }[] = [];
  if (moonPos) {
    glints.push({ x: moonPos.x, k: s.moonAlpha * s.phase.fraction * (1 - s.daylight) * 0.9, warm: false });
  }
  if (s.sunAlpha > 0.02) {
    glints.push({
      x: skyToScreen(geom, s.sunDisp, s.sunVaz, sx).x,
      k: s.sunAlpha * (0.35 + 0.65 * (1 - Math.min(1, s.sunAlt / 25))),
      warm: s.sunAlt < 12,
    });
  }
  // fenerler: denize sıcak ışık yolu — DÜNYA KOORDİNATINA SABİT (palmiye ekran dışına çıkıp display:none olduğunda x=0'da solda takılı kalmaz!)
  if (fg && !fg.parentElement?.classList.contains('pre')) {
    const mineX = wrapX(geom, mod(X0 - 22, P), sx);
    if (mineX > -120 && mineX < W + 120) {
      glints.push({ x: mineX, k: 0.42 * (1 - s.daylight) + 0.05, warm: true });
    }
    if (partnerLit) {
      const partnerX = wrapX(geom, mod(X0 - 70, P), sx);
      if (partnerX > -120 && partnerX < W + 120) {
        glints.push({ x: partnerX, k: 0.42 * (1 - s.daylight) + 0.05, warm: true });
      }
    }
  }
  const candles: { x: number; y: number; k: number }[] = [];
  beach.frame(
    now,
    sx,
    sky.refl,
    { hor: skyCss.hor, top: skyCss.top },
    s.daylight,
    s.sunLight,
    glints,
    candles
  );

  if (fg) placeForeground(fg, geom, sx, now);

  // bulut örtüsü: yıldızlar alçak bulutların ARKASINDA kalır (katman sırası) + yoğun bulutta soluklaşır, tamamen kaybolmaz
  const so = Math.max(0.45, 1 - 0.45 * Math.max(engine.weather.cloud, engine.weather.precip)).toFixed(2);
  if (so !== starOp) {
    starOp = so;
    starsCv.style.opacity = so;
  }
  starsCtx.clearRect(0, 0, W, H);
  if (starsShown) {
    const srvNow = getServerNowMs();
    const exposure = sky.intro.stars[0] ?? 1;
    for (const t of state.stars) {
      if (!t.visible) continue;
      const pos = computeStarScreenPos(t, sx, moonPos);
      if (pos.x < -30 || pos.x > W + 30) continue;
      const altDeg = (HORIZON - pos.y) / geom.pxPerDeg;
      const ext = clamp(altDeg / 14) * 0.72 + 0.28;
      const isSilentWhite = t.createdAt >= NEW_WHITE_STAR_SINCE_MS;
      const unread = !isSilentWhite && t.from === state.partner && !t.opened && !(t.unlockAt && t.unlockAt > srvNow);
      drawUserStar(starsCtx, pos.x, pos.y, t.id, now, {
        tint: isSilentWhite || !t.opened ? '#ffffff' : PEOPLE[t.from].color,
        daylight: s.daylight,
        arrivedAt: t.arrivedAt,
        unread,
        hazel: t.hazel,
        ext,
        exposure,
      });
    }
  }

  if (ocean.frame(now, sx, s.daylight, reduceMotion)) engine.busy(200);
  if (fx.frame(now, dt)) engine.busy(200);
  if (now > nextMeteor) {
    if (s.starVis[1] > 0.6 && engine.weather.cloud < 0.4) {
      fx.decorative(now);
      engine.busy(1100);
    }
    nextMeteor = now + 40_000 + Math.random() * 60_000;
  }

  // deniz selamı: ana ekranda ~3 dk KALINIRSA gelir; sonrasında ancak 8–12 dk daha kalınırsa gösterir
  if (home?.isConnected && inHome && starsShown && !overlayOpen && document.visibilityState === 'visible') {
    oceanDwell += dt;
    if (oceanDwell >= oceanAt && engine.weather.precip < 0.5 && ocean.start(now, sx)) {
      engine.busy(1000);
      oceanDwell = 0;
      oceanAt = 480 + Math.random() * 240;
    }
  } else if (overlayOpen) {
    oceanDwell = Math.max(0, oceanDwell - dt * 0.5);
  }
});

// ---------- gökyüzü: sınırsız 360° sürükle (kaydır) + dokun (yıldız aç / deniz selamı) ----------
let anim = 0;
let hint: SwipeHint | null = null;
const prog = () => hint?.setProgress(mod(core.scrollX - (X0 - W / 2), P) / P);

core.scrollTo = (x, ms = 600) => {
  cancelAnimationFrame(anim);
  const from = core.scrollX, to = x, t0 = performance.now();
  const step = () => {
    const t = Math.min(1, (performance.now() - t0) / ms);
    core.scrollX = from + (to - from) * (1 - Math.pow(1 - t, 3));
    prog();
    engine.busy(100);
    if (t < 1) anim = requestAnimationFrame(step);
  };
  step();
};

let drag: { x: number; y: number; sx: number; t: number; moved: boolean; v: number; lx: number; lt: number } | null = null;
app.addEventListener('pointerdown', (e) => {
  if ((e.target as HTMLElement).closest('button,input,textarea,select,label,.sheet,.page,.board,.watch,.auth,.cdpage,.jar,.backdrop,.island-pop')) return;
  if (!core.homeEl) return;
  cancelAnimationFrame(anim);
  drag = { x: e.clientX, y: e.clientY, sx: core.scrollX, t: performance.now(), moved: false, v: 0, lx: e.clientX, lt: performance.now() };
});
addEventListener('pointermove', (e) => {
  if (!drag) return;
  const dx = e.clientX - drag.x;
  if (!drag.moved && Math.abs(dx) > 6) { drag.moved = true; hint?.onScrollStart(); }
  if (!drag.moved) return;
  core.scrollX = drag.sx - dx;
  prog();
  const now = performance.now();
  drag.v = (e.clientX - drag.lx) / Math.max(1, now - drag.lt);
  drag.lx = e.clientX;
  drag.lt = now;
  engine.busy(300);
}, { passive: true });
addEventListener('pointerup', (e) => {
  if (!drag) return;
  const d = drag;
  drag = null;
  if (!d.moved) { tapSky(e); return; }
  core.scrollTo(core.scrollX - d.v * 260, 650);
  hint?.onScrollEnd();
});
addEventListener('pointercancel', () => { drag = null; });

function tapSky(e: PointerEvent) {
  if (app.querySelector('.sheet,.page,.board,.watch,.auth,.cdpage')) return;
  const r = app.getBoundingClientRect();
  const tx = e.clientX - r.left, ty = e.clientY - r.top;
  // HOTFIX-47: gece aya dokun → "Ayı daha detaylı görmek ister misiniz?"
  {
    const sk = engine.sky.current;
    if (sk.daylight < MOON_NIGHT_MAX_DAYLIGHT && sk.moonAlpha > 0.05) {
      const mp = skyToScreen(geom, sk.moonDisp, sk.moonVaz, core.scrollX);
      if (Math.hypot(mp.x - tx, mp.y - ty) < 42) {
        engine.busy(400);
        void openMoon(moonPhotosApi, { me: state.me, partnerName: PEOPLE[state.partner].name });
        return;
      }
    }
  }
  if (ty > geom.horizonY && ty < beach.shoreY && ocean.start(performance.now(), core.scrollX)) {
    engine.busy(1000);
    return;
  }
  let best: Star | null = null, bd = 34;
  let bestPos = { x: 0, y: 0 };
  for (const t of state.stars) {
    if (!t.visible) continue;
    const pos = computeStarScreenPos(t);
    const d = Math.hypot(pos.x - tx, pos.y - ty);
    if (d < bd) { bd = d; best = t; bestPos = pos; }
  }
  if (best) {
    const isSilentWhite = best.createdAt >= NEW_WHITE_STAR_SINCE_MS;
    fx.land(bestPos, { now: performance.now() - 700, tint: isSilentWhite ? '#ffffff' : PEOPLE[best.from].color });
    engine.busy(800);
    if (!isSilentWhite) core.openStar(best);
  }
}

// ---------- Supabase StarRecord -> UI Star dönüşümü (360° dünya koordinatı) ----------
export function mapRecordToStar(rec: StarRecord, allRecords: StarRecord[], visible = true): Star {
  const kind: Kind =
    rec.kind === 'photo'
      ? 'photo'
      : rec.kind === 'voice'
        ? 'voice'
        : rec.kind === 'draw' || (rec.kind === 'note' && rec.hasMedia)
          ? 'draw'
          : 'text';
  const x = mod((rec.x / 100) * geom.panoW, geom.panoW);
  const y = Math.max(70, Math.min(HORIZON - 56, 70 + (rec.y / 100) * (HORIZON - 130)));
  const unlockAt = rec.unlockAt ? Date.parse(rec.unlockAt) : undefined;
  const locked = Boolean(unlockAt && unlockAt > getServerNowMs());
  const hazel = !locked && rec.from === 'beto' && isStarHazel(rec, allRecords);
  return {
    id: rec.id,
    from: toUiWho(rec.from),
    kind,
    createdAt: Date.parse(rec.createdAt) || Date.now(),
    unlockAt: Number.isFinite(unlockAt) ? unlockAt : undefined,
    opened: Boolean(rec.openedAt),
    x,
    y,
    hazel,
    visible,
    raw: rec,
  };
}

async function loadStarsFromBackend() {
  if (!isSupabaseConfigured) return;
  const dbMe = toDbWho(state.me);
  void purgeStarsInRange(PURGE_TEST_START_ISO, PURGE_TEST_END_ISO);
  const allRecords = await fetchAllStars(dbMe);
  const records = allRecords.filter((r) => {
    const ms = Date.parse(r.createdAt);
    return !(Number.isFinite(ms) && ms >= PURGE_TEST_START_MS && ms < PURGE_TEST_END_MS);
  });
  const mapped = records.map((r) => mapRecordToStar(r, records, false));
  const queued = await listQueuedStars(dbMe);
  for (const q of queued) {
    if (q.queuedAt >= PURGE_TEST_START_MS && q.queuedAt < PURGE_TEST_END_MS) {
      void removeQueuedStar(q.id);
      continue;
    }
    if (!mapped.some((s) => s.id === q.id)) {
      const kind: Kind = q.kind === 'photo' ? 'photo' : q.kind === 'voice' ? 'voice' : q.kind === 'draw' ? 'draw' : 'text';
      mapped.push({
        id: q.id,
        from: state.me,
        kind,
        createdAt: q.queuedAt,
        unlockAt: q.unlockAt ? Date.parse(q.unlockAt) : undefined,
        opened: false,
        x: mod((q.x / 100) * geom.panoW, geom.panoW),
        y: Math.max(70, Math.min(HORIZON - 56, 70 + (q.y / 100) * (HORIZON - 130))),
        visible: false,
      });
    }
  }
  state.stars = mapped;
}

// ---------- çevrimdışı uyarısı + şifreli giden kutusu (IndexedDB) ----------
let offlineEl: HTMLElement | null = null;
let flushingOutbox = false;

function setOfflineBanner(text: string | null) {
  if (!text) {
    if (offlineEl) {
      const el = offlineEl;
      offlineEl = null;
      el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: 'forwards' }).finished.then(() => el.remove());
    }
    return;
  }
  if (!offlineEl) {
    offlineEl = h(`<div class="offline toast glass-strong" role="status" aria-live="polite">${I.cloud(14)}<span></span></div>`);
    app.appendChild(offlineEl);
    offlineEl.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 280, fill: 'forwards' });
  }
  offlineEl.querySelector('span')!.textContent = text;
}

async function syncOfflineAndOutbox() {
  if (!inHome) {
    setOfflineBanner(null);
    return;
  }
  const dbMe = toDbWho(state.me);
  const queued = await listQueuedStars(dbMe);
  const online = navigator.onLine !== false;

  if (!online) {
    setOfflineBanner(
      queued.length > 0
        ? `Çevrimdışı · ${queued.length} yıldız bağlantı gelince gidecek`
        : 'Çevrimdışı · yıldızların bağlantı gelince gidecek'
    );
    return;
  }

  if (queued.length === 0) {
    setOfflineBanner(null);
    return;
  }

  if (flushingOutbox) return;
  flushingOutbox = true;
  setOfflineBanner(`Bekleyen ${queued.length} yıldız gökyüzüne bırakılıyor…`);
  let sentCount = 0;
  try {
    for (const env of queued) {
      try {
        const uploaded = await uploadPreparedStar(env);
        await removeQueuedStar(env.id);
        const stLocal = state.stars.find((s) => s.id === env.id);
        if (stLocal) stLocal.raw = uploaded;
        sentCount++;
      } catch (err) {
        if (err instanceof OfflineNetworkError || isOfflineLikeError(err)) break;
        await removeQueuedStar(env.id);
      }
    }
  } finally {
    flushingOutbox = false;
  }

  const remaining = await listQueuedStars(dbMe);
  if (remaining.length > 0) {
    setOfflineBanner(`Çevrimdışı · ${remaining.length} yıldız bağlantı gelince gidecek`);
  } else {
    setOfflineBanner(null);
    if (sentCount > 0) {
      island({
        avatar: I.starFill(18),
        color: PEOPLE[state.me].color,
        title: 'Yıldızların ulaştı',
        sub: `${PEOPLE[state.partner].of} gökyüzünde`,
        ms: 3200,
      });
    }
  }
  core.refreshHome();
}

window.addEventListener('online', () => void syncOfflineAndOutbox());
window.addEventListener('offline', () => void syncOfflineAndOutbox());

// ---------- açılış + giriş + ana ekran ----------

/** Tek kalıcı Realtime aboneliği: kimlik doğrulama biter bitmez kurulur; ekran değişince yeniden kurulmaz. */
function ensureRealtimeStarted() {
  if (!isSupabaseConfigured) {
    pairRealtime.start(toDbWho(state.me));
    return;
  }
  const dbMe = toDbWho(state.me);
  pairRealtime.start(dbMe);
  if (realtimeActiveWho === dbMe) return;
  realtimeActiveWho = dbMe;
  stopStarsRealtime?.();
  stopStarsRealtime = subscribeStarsRealtime(dbMe, {
    onInsert: (rec) => {
      const existing = state.stars.find((s) => s.id === rec.id);
      if (existing) {
        existing.raw = rec;
        if (rec.kind === 'draw' || (rec.kind === 'note' && rec.hasMedia)) {
          existing.kind = 'draw';
        }
        core.refreshHome();
        return;
      }
      const tRecv = performance.now();
      const allRecs = [...(state.stars.map((s) => s.raw).filter(Boolean) as StarRecord[]), rec];
      const stNew = mapRecordToStar(rec, allRecs, false);
      state.stars.push(stNew);
      if (stNew.from === state.partner) {
        const curPos = computeStarScreenPos(stNew);
        let targetScrollX = core.scrollX;
        if (curPos.x < 24 || curPos.x > W - 24) {
          targetScrollX = core.scrollX + (curPos.x - W / 2);
          core.scrollTo(targetScrollX, 550);
        }
        const screenSpot = computeStarScreenPos(stNew, targetScrollX);
        engine.busy(2600);
        fx.incoming(
          { x: Math.max(36, Math.min(W - 36, screenSpot.x)), y: screenSpot.y },
          {
            now: performance.now(),
            tint: PEOPLE[state.partner].color,
            onSettle: () => {
              stNew.visible = true;
              stNew.arrivedAt = performance.now();
            },
          }
        );
        showLive('left', { star: stNew });
        core.lastInsertLatencyMs = Math.round((performance.now() - tRecv) * 100) / 100;
        core.refreshHome();

        if (!stNew.unlockAt || stNew.unlockAt <= getServerNowMs()) {
          void decryptStarPayload(rec, dbMe)
            .then((pl) => {
              if (rec.kind === 'draw' || (rec.kind === 'note' && rec.hasMedia && pl.subkind === 'draw')) {
                stNew.kind = 'draw';
                rec.kind = 'draw';
                if (pl.collab) stNew.collab = true;
              } else if (rec.kind === 'photo') {
                stNew.kind = 'photo';
                stNew.caption = pl.caption;
              } else if (rec.kind === 'voice') {
                stNew.kind = 'voice';
                if (pl.dur) stNew.voiceSec = pl.dur;
                if (pl.peaks) stNew.voicePeaks = pl.peaks;
              } else {
                stNew.kind = 'text';
                stNew.text = pl.text || undefined;
              }
            })
            .catch(() => undefined);
        }
      } else {
        stNew.visible = true;
        core.refreshHome();
      }
    },
    onUpdate: (rec) => {
      const ex = state.stars.find((s) => s.id === rec.id);
      if (ex) {
        ex.opened = Boolean(rec.openedAt);
        ex.raw = rec;
        core.refreshHome();
      }
    },
  });
}

// HOTFIX-37: Face ID / şifre SADECE ilk girişte sorulur.
// Uygulama arka plana atılınca, telefon kilitlenince ya da iOS uygulamayı arkada kapatıp yeniden yükleyince TEKRAR sorulmaz.
// Uygulama app switcher'dan tamamen kapatılıp uzun süre sonra açılınca sorulur.
const UNLOCK_KEY = 'gk.unlocked';
const LAST_ACTIVE_KEY = 'gk.lastActive';
const RESUME_GRACE_MS = 10 * 60_000; // iOS'un arkada sessizce kapattığı PWA'yı "ilk giriş" sayma penceresi
function markUnlocked() {
  try { sessionStorage.setItem(UNLOCK_KEY, '1'); localStorage.setItem(LAST_ACTIVE_KEY, String(Date.now())); } catch { /* yok */ }
}
function alreadyUnlocked(): boolean {
  try {
    if (sessionStorage.getItem(UNLOCK_KEY) === '1') return true;
    const last = Number(localStorage.getItem(LAST_ACTIVE_KEY) || 0);
    return last > 0 && Date.now() - last < RESUME_GRACE_MS;
  } catch { return false; }
}
const touchActive = () => { try { if (sessionStorage.getItem(UNLOCK_KEY) === '1') localStorage.setItem(LAST_ACTIVE_KEY, String(Date.now())); } catch { /* yok */ } };
window.setInterval(() => { if (!document.hidden) touchActive(); }, 30_000);
window.addEventListener('pagehide', touchActive);

async function resolveBootMode(): Promise<'auth' | 'lock' | 'home'> {
  const hasKey = await loadSavedKey();
  if (!isSupabaseConfigured) {
    const savedMe = store.get<string | null>(STORAGE_KEYS.me, null);
    if (!savedMe || !hasKey) return 'auth';
    return state.settings.faceId && !alreadyUnlocked() ? 'lock' : 'home';
  }
  const { session, profile, networkFailed } = await getSessionAndProfile();
  if (profile?.who) {
    setMe(toUiWho(profile.who));
  } else if (session?.user?.email) {
    const inferred = inferWhoFromEmail(session.user.email);
    if (inferred) setMe(toUiWho(inferred));
  }
  if (!session && !networkFailed) return 'auth';
  if (!hasKey) return 'auth';
  return state.settings.faceId && !alreadyUnlocked() ? 'lock' : 'home';
}

async function enterHome(preloaded = false, fadeDelay = 150) {
  if (!preloaded) {
    await loadStarsFromBackend();
  }
  if (fgPersona !== state.me || !fg) {
    fgPersona = state.me;
    rebuildFg();
  }
  // Animasyonun ÜSTÜNE hiçbir şey binmez: selam yazısı, kaydırma ipucu, tek tek kayan sayaç/dock, açılan zambak, yanıp sönen yıldız YOK.
  // Arayüz (sayaç, hava, dock, zambak) kamera yerleşirken TEK parça hâlinde, sade bir solmayla görünür.
  $('#fgWrap').classList.remove('pre');
  dropLanterns(fadeDelay); // HOTFIX-37: mum ipiyle birlikte dalından iner (ip tek başına havada görünmez)
  [...document.querySelectorAll('#fgWrap .sea-bottle')].forEach((j) =>
    (j as HTMLElement).animate([{ opacity: 0 }, { opacity: 1 }], { duration: 900, delay: fadeDelay, easing: 'ease-out', fill: 'backwards' })
  );

  home = buildHome();
  app.appendChild(home);
  inHome = true;
  markUnlocked(); // ana ekrana girildi = bu oturum açıldı
  // HOTFIX-50: 9 Ocak — doğum günü (sürpriz + gün boyu süs). O gün "tatlılık" sorusu çıkmaz.
  const bdayOn = startBirthday(fadeDelay);
  // Beto'ya ara sıra (en az 3 saat ara + %45 olasılık) yazısız ekran öpücüğü sürprizi; çıkarsa tatlılık sorusunu ertele
  let kissPlayed = false;
  if (!bdayOn) {
    setTimeout(() => {
      if (!inHome) return;
      kissPlayed = maybePlayKissShower({ host: app, isBeto: state.me === 'beto' });
    }, 1100 + fadeDelay);
  }
  // HOTFIX-34: ara sıra "bir tatlılık görmek ister misiniz?"
  if (!bdayOn) {
    setTimeout(() => {
      if (!kissPlayed) maybeAskCute({ me: state.me, partnerName: PEOPLE[state.partner].name });
    }, 3200 + fadeDelay);
  }

  hint = new SwipeHint(home, PEOPLE[state.me].color); // yalnızca kullanıcı kaydırınca görünür
  prog();
  home.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 900, delay: fadeDelay, easing: 'ease-out', fill: 'backwards' });

  starsShown = true;
  for (const t of state.stars) t.visible = true; // yıldızlar hazır yerinde
  core.refreshHome();
  core.refreshSeaBottles();
  ensureRealtimeStarted();
  void syncOfflineAndOutbox();
  void lazyPages().then((m) => m.warmStarsInBackground(state.stars));

  const sp = new URLSearchParams(location.search);
  const targetStarId = sp.get('star');
  if (targetStarId) {
    const found = state.stars.find((s) => s.id === targetStarId);
    if (found) {
      core.scrollToStar(found, 500);
      setTimeout(() => void openStar(found), 600);
    }
    history.replaceState(null, '', '/');
  }
}


const urlQuery = new URLSearchParams(location.search);

async function boot(mode?: 'auth' | 'lock' | 'home') {
  // Ayarlar → "Face ID ile aç" kapalıysa kilit ekranı hiç gelmez: oturum açıksa doğrudan ana ekran (iPhone'un kendi kilidi korur).
  if (mode === 'lock' && !state.settings.faceId) mode = 'home';
  clearPageStack();
  $$('.screen.home,.auth,.page,.sheet,.backdrop,.board,.watch,.cdpage,.scene-fg,.island-pop').forEach((x) => x.remove());
  core.homeEl = null as unknown as HTMLElement;
  home = null;
  inHome = false;
  starsShown = false;
  oceanDwell = 0;

  document.getElementById('boot')?.remove(); // lacivert pozlama/bekleme katmanı YOK: sahne ilk andan görünür
  const overlay = document.createElement('div'); // yalnızca playIntro imzası için; ekrana eklenmez
  sky.intro.stars = [0, 0, 0];

  applyPersona();
  fgPersona = state.me;
  rebuildFg();
  $('#fgWrap').classList.add('pre');

  const sessionTask = (async () => {
    let resolved = mode ?? (await resolveBootMode());
    if (resolved === 'lock' && !state.settings.faceId) resolved = 'home';
    applyPersona();
    if (resolved === 'home' || resolved === 'lock') {
      ensureRealtimeStarted();
    }
    if (resolved === 'home') {
      await loadStarsFromBackend();
    }
    return resolved;
  })();

  const ready = new Promise<void>((r) => {
    const c = () => (sky.ready ? r() : setTimeout(c, 30));
    c();
  });
  app.style.visibility = 'hidden'; // yarım çizilmiş kare görünmesin (sahne hazır olunca animasyonla birlikte açılır)
  await ready;
  for (let i = 0; i < 3; i++) await new Promise((r) => requestAnimationFrame(r));

  // Üst boşluk dolgusu: gökyüzü atmosferinin en üst satırı + 2B grenle dikişsiz doldurulur; intro bitince temizlenir.
  const capH = Math.ceil(H * 0.46);
  const capDpr = Math.min(devicePixelRatio || 1, 1.5);
  const skyCap = document.createElement('canvas');
  skyCap.width = Math.round(W * capDpr);
  skyCap.height = Math.round((capH + 2) * capDpr);
  skyCap.style.cssText = `position:absolute;left:0;top:${-capH}px;width:${W}px;height:${capH + 2}px;pointer-events:none`;
  $('#skyWrap').prepend(skyCap);
  const capCtx = skyCap.getContext('2d')!;
  capCtx.scale(capDpr, capDpr);
  const follow = (until: number) => {
    try {
      sky.drawCap(capCtx, W, capH + 2, core.scrollX);
    } catch {
      // Ignore transient draw error
    }
    if (performance.now() < until) requestAnimationFrame(() => follow(until));
    else skyCap.remove();
  };
  follow(performance.now() + 3600);
  app.style.visibility = ''; // gökyüzü ilk karesini çizer çizmez başlar; font/ısınma beklemesi YOK (fontlar gömülü)

  let first = true;
  try {
    first = !localStorage.getItem('gk.seen') || urlQuery.get('intro') === 'full';
    localStorage.setItem('gk.seen', '1');
  } catch {
    // Ignore storage errors
  }

  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const introKind: 'full' | 'short' = first && !reduced ? 'full' : 'short';
  const introK = introKind === 'short' ? 0.45 : 1;
  $('#fgWrap').animate([{ transform: `translate3d(0,${Math.round(H * 0.62)}px,0)` }, { transform: 'none' }], {
    duration: 3200 * introK,
    easing: 'cubic-bezier(.25,.1,.12,1)',
  });
  const reveal = playIntro(
    { overlay, sky: $('#skyWrap'), ground: $('#groundWrap'), setStars: (a, b, c) => (sky.intro.stars = [a, b, c]) },
    introKind
  );

  const resolved = await sessionTask;
  if (resolved === 'home') {
    await enterHome(true, Math.round(1500 * introK));
    await reveal;
    return;
  }
  await sleep(introKind === 'short' ? 420 : 900);
  const after = () => {
    ensureRealtimeStarted();
    void enterHome(false);
  };
  if (resolved === 'lock') runLock(app, after);
  else runAuth(app, after);
}

core.logout = async () => {
  pairRealtime.stop();
  stopStarsRealtime?.();
  stopStarsRealtime = null;
  realtimeActiveWho = null;
  await signOutSupabase();
  await clearActiveKey();
  store.del(STORAGE_KEYS.me);
  store.del(STORAGE_KEYS.starsLocal);
  store.del(STORAGE_KEYS.verifyLocal);
  try {
    // taslaklar (gokyuzu.draft.v4.*) ve Supabase oturum belirteçleri (sb-*) yerelden silinir
    for (const k of Object.keys(localStorage)) {
      if (k.startsWith(STORAGE_KEYS.draftPrefix) || k.startsWith('sb-')) localStorage.removeItem(k);
    }
    // service worker önbelleği (yalnızca uygulama kabuğu tutulur; yine de çıkışta boşaltılır)
    if ('caches' in window) for (const name of await caches.keys()) await caches.delete(name);
  } catch {
    // Ignore storage errors
  }
  state.stars = [];
  await boot('auth');
};


// Zamanlı yıldızların kilit açılma anı kontrolü (sekme açıkken)
window.setInterval(() => {
  if (document.hidden || !inHome) return;
  const now = getServerNowMs();
  for (const s of state.stars) {
    if (s.from === state.partner && s.unlockAt && s.unlockAt <= now && s.raw && !s.raw.unlockNotified) {
      void markStarUnlockNotified(s.raw);
      const allRecs = state.stars.map((x) => x.raw).filter(Boolean) as StarRecord[];
      s.hazel = s.raw.from === 'beto' && isStarHazel(s.raw, allRecs);
      island({
        avatar: I.starFill(18),
        color: PEOPLE[state.partner].color,
        title: 'Bir yıldızın var',
        ms: 5200,
      });
      core.refreshHome();
    }
  }
}, 15_000);

let hiddenAt = 0;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    hiddenAt = Date.now();
    oceanDwell = 0;
  } else {
    const awayMs = hiddenAt ? Date.now() - hiddenAt : 0;
    hiddenAt = 0;
    void syncOfflineAndOutbox();
    void awayMs; // HOTFIX-37: arka plandan dönüşte Face ID/şifre SORULMAZ (eski: BACKGROUND_LOCK_MS sonra kilit)
    touchActive();
    if (inHome) {
      ensureRealtimeStarted();
    }
  }
});

// resize + pageshow + orientationchange: canvas boyutları getBoundingClientRect() / clientHeight'tan yeniden ölçülür
const resizeScene = () => {
  if (document.documentElement.classList.contains('kb-open')) return;
  const { w: nw, h: nh } = measureApp();
  if (nw <= 0 || nh <= 0 || (nw === W && nh === H)) return;
  W = nw;
  H = nh;
  geom.W = W;
  Object.assign(core, { W, H });
  cv('cSky', 1.5);
  cv('cWBack', 1.5);
  cv('cStars', 1.5);
  cv('cWFront', 1.5);
  cv('cGround', 1.5, 96);
  cv('cOcean', 1.5);
  cv('cFx', 1.5);
  fx.view.w = W;
  fx.view.h = H;
  beach.resize(W, H);
  if (fg) rebuildFg();
};
window.addEventListener('resize', resizeScene);
window.addEventListener('pageshow', resizeScene);
window.addEventListener('orientationchange', () => setTimeout(resizeScene, 250));
if (typeof ResizeObserver !== 'undefined') {
  new ResizeObserver(resizeScene).observe(app);
}

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.addEventListener('message', (ev) => {
    const data = ev.data as { type?: string; starId?: string } | null;
    if (data?.type === 'notification-open' && data.starId && inHome) {
      const found = state.stars.find((s) => s.id === data.starId);
      if (found) {
        core.scrollToStar(found, 500);
        setTimeout(() => void openStar(found), 550);
      }
    }
  });
}

engine.start();
void boot();
