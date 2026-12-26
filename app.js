'use strict';

// Chess Clock — tactile tabletop mechanical clock engine.
// Side 0 = White (bottom/right by default), Side 1 = Black (top/left by default).

const STATE_KEY = 'chess-clock.state.v1';
const LANG_KEY = 'chess-clock.language';
const RING_CIRCUMFERENCE = 2 * Math.PI * 17;
const RESET_HOLD_MS = 650;
const RESET_ARM_MS = 3500;
const SCHEMA_VERSION = 1;

const PRESETS = [
  { id: 'bullet-1-0', group: 'chess', nameKey: 'presetBullet', mode: 'fischer', mainMs: 60000, incMs: 0, periods: 0, periodMs: 0, label: '1+0' },
  { id: 'bullet-2-1', group: 'chess', nameKey: 'presetBullet', mode: 'fischer', mainMs: 120000, incMs: 1000, periods: 0, periodMs: 0, label: '2+1' },
  { id: 'blitz-3-0', group: 'chess', nameKey: 'presetBlitz', mode: 'fischer', mainMs: 180000, incMs: 0, periods: 0, periodMs: 0, label: '3+0' },
  { id: 'blitz-3-2', group: 'chess', nameKey: 'presetBlitz', mode: 'fischer', mainMs: 180000, incMs: 2000, periods: 0, periodMs: 0, label: '3+2' },
  { id: 'blitz-5-0', group: 'chess', nameKey: 'presetBlitz', mode: 'fischer', mainMs: 300000, incMs: 0, periods: 0, periodMs: 0, label: '5+0' },
  { id: 'blitz-5-3', group: 'chess', nameKey: 'presetBlitz', mode: 'fischer', mainMs: 300000, incMs: 3000, periods: 0, periodMs: 0, label: '5+3' },
  { id: 'rapid-10-0', group: 'chess', nameKey: 'presetRapid', mode: 'fischer', mainMs: 600000, incMs: 0, periods: 0, periodMs: 0, label: '10+0' },
  { id: 'rapid-10-5', group: 'chess', nameKey: 'presetRapid', mode: 'fischer', mainMs: 600000, incMs: 5000, periods: 0, periodMs: 0, label: '10+5' },
  { id: 'rapid-15-10', group: 'chess', nameKey: 'presetRapid', mode: 'fischer', mainMs: 900000, incMs: 10000, periods: 0, periodMs: 0, label: '15+10' },
  { id: 'classical-30-0', group: 'chess', nameKey: 'presetClassical', mode: 'fischer', mainMs: 1800000, incMs: 0, periods: 0, periodMs: 0, label: '30+0' },
  { id: 'go-1-3x15', group: 'go', nameKey: 'presetGoFast', mode: 'byoyomi', mainMs: 60000, incMs: 0, periods: 3, periodMs: 15000, label: '1m · 3×15s' },
  { id: 'go-5-3x30', group: 'go', nameKey: 'presetGoStd', mode: 'byoyomi', mainMs: 300000, incMs: 0, periods: 3, periodMs: 30000, label: '5m · 3×30s' },
  { id: 'go-10-3x30', group: 'go', nameKey: 'presetGoStd', mode: 'byoyomi', mainMs: 600000, incMs: 0, periods: 3, periodMs: 30000, label: '10m · 3×30s' },
  { id: 'go-15-5x30', group: 'go', nameKey: 'presetGoStd', mode: 'byoyomi', mainMs: 900000, incMs: 0, periods: 5, periodMs: 30000, label: '15m · 5×30s' }
];

const DEFAULT_CONFIG = {
  presetId: 'blitz-3-2',
  mode: 'fischer',
  mainMs: [180000, 180000],
  incMs: 2000,
  periods: 3,
  periodMs: 30000
};

const el = id => document.getElementById(id);

function safeGetStorage(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSetStorage(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {}
}

function safeRemoveStorage(key) {
  try {
    localStorage.removeItem(key);
  } catch {}
}

function clampInt(value, min, max, fallback) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.round(n)));
}

function parseStrictInt(raw) {
  const str = String(raw ?? '').trim();
  if (str === '') return NaN;
  const n = Number(str);
  return Number.isInteger(n) ? n : NaN;
}

function normalizeConfig(raw) {
  if (!raw || typeof raw !== 'object') return cloneConfig(DEFAULT_CONFIG);
  const mode = raw.mode === 'byoyomi' ? 'byoyomi' : 'fischer';
  const m0 = Array.isArray(raw.mainMs) ? clampInt(raw.mainMs[0], 0, 10800000, 180000) : clampInt(raw.mainMs, 0, 10800000, 180000);
  const m1 = Array.isArray(raw.mainMs) ? clampInt(raw.mainMs[1], 0, 10800000, m0) : m0;
  const incMs = mode === 'fischer' ? clampInt(raw.incMs, 0, 120000, 0) : 0;
  const periods = mode === 'byoyomi' ? clampInt(raw.periods, 1, 10, 3) : 0;
  const periodMs = mode === 'byoyomi' ? clampInt(raw.periodMs, 5000, 120000, 30000) : 0;
  const safeM0 = (mode === 'fischer' && m0 <= 0) ? 60000 : m0;
  const safeM1 = (mode === 'fischer' && m1 <= 0) ? 60000 : m1;
  const match = PRESETS.find(p =>
    p.mode === mode && p.mainMs === safeM0 && p.mainMs === safeM1 &&
    (mode === 'fischer' ? p.incMs === incMs : (p.periods === periods && p.periodMs === periodMs))
  );
  return {
    presetId: match ? match.id : 'custom',
    mode,
    mainMs: [safeM0, safeM1],
    incMs,
    periods,
    periodMs
  };
}

function cloneConfig(c) {
  return {
    presetId: c.presetId,
    mode: c.mode,
    mainMs: [c.mainMs[0], c.mainMs[1]],
    incMs: c.incMs,
    periods: c.periods,
    periodMs: c.periodMs
  };
}

function defaultFacing() {
  try {
    return window.matchMedia('(min-width: 760px), (orientation: landscape) and (min-height: 300px) and (min-width: 600px)').matches
      ? 'same'
      : 'opposite';
  } catch {
    return 'opposite';
  }
}

function loadPreferences() {
  const defaults = {
    schemaVersion: SCHEMA_VERSION,
    config: cloneConfig(DEFAULT_CONFIG),
    sound: true,
    tone: 'mechanical',
    wakeLock: true,
    showTenths: true,
    facing: defaultFacing(),
    swapped: false
  };
  const raw = safeGetStorage(STATE_KEY);
  if (!raw) return defaults;
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return defaults;
    return {
      schemaVersion: SCHEMA_VERSION,
      config: normalizeConfig(parsed.config),
      sound: typeof parsed.sound === 'boolean' ? parsed.sound : true,
      tone: parsed.tone === 'wood' ? 'wood' : 'mechanical',
      wakeLock: typeof parsed.wakeLock === 'boolean' ? parsed.wakeLock : true,
      showTenths: typeof parsed.showTenths === 'boolean' ? parsed.showTenths : true,
      facing: parsed.facing === 'same' ? 'same' : parsed.facing === 'opposite' ? 'opposite' : defaultFacing(),
      swapped: typeof parsed.swapped === 'boolean' ? parsed.swapped : false
    };
  } catch {
    return defaults;
  }
}

function parseHashConfig() {
  const rawHash = location.hash.replace(/^#/, '').trim();
  if (!rawHash) return null;
  const params = new URLSearchParams(rawHash);
  const presetKey = params.get('preset');
  if (presetKey) {
    const found = PRESETS.find(p => p.id === presetKey);
    if (found) {
      return {
        presetId: found.id,
        mode: found.mode,
        mainMs: [found.mainMs, found.mainMs],
        incMs: found.incMs,
        periods: found.periods,
        periodMs: found.periodMs
      };
    }
  }
  const modeParam = params.get('mode');
  if (modeParam !== 'fischer' && modeParam !== 'byoyomi') return null;
  const min0 = clampInt(params.get('min'), 0, 180, 3);
  const sec0 = clampInt(params.get('sec'), 0, 59, 0);
  const bminRaw = params.get('bmin');
  const bsecRaw = params.get('bsec');
  const main0 = (min0 * 60 + sec0) * 1000;
  const main1 = (bminRaw !== null || bsecRaw !== null)
    ? (clampInt(bminRaw, 0, 180, min0) * 60 + clampInt(bsecRaw, 0, 59, sec0)) * 1000
    : main0;
  if (modeParam === 'fischer') {
    if (main0 <= 0 || main1 <= 0) return null;
    const incMs = clampInt(params.get('inc'), 0, 120, 0) * 1000;
    return normalizeConfig({ mode: 'fischer', mainMs: [main0, main1], incMs });
  }
  const periods = clampInt(params.get('periods'), 1, 10, 3);
  const periodMs = clampInt(params.get('period'), 5, 120, 30) * 1000;
  return normalizeConfig({ mode: 'byoyomi', mainMs: [main0, main1], periods, periodMs });
}

// Runtime state
const prefs = loadPreferences();
const hashConfig = parseHashConfig();
const activeConfig = hashConfig ? normalizeConfig(hashConfig) : cloneConfig(prefs.config);

function sideColor(sideIdx) {
  return (sideIdx === 0) !== prefs.swapped ? 'white' : 'black';
}

function firstSide() {
  const firstColor = activeConfig.mode === 'byoyomi' ? 'black' : 'white';
  return sideColor(0) === firstColor ? 0 : 1;
}

const clockState = {
  phase: 'idle', // 'idle' | 'running' | 'paused' | 'flagged'
  activeSide: firstSide(), // 0 = bottom, 1 = top
  flaggedSide: -1,
  lastTickAt: 0,
  sides: [createSideState(activeConfig, 0), createSideState(activeConfig, 1)]
};

function createSideState(cfg, sideIdx) {
  const colorIdx = sideColor(sideIdx) === 'white' ? 0 : 1;
  const mainMs = cfg.mainMs[colorIdx];
  const inByoyomi = cfg.mode === 'byoyomi' && mainMs === 0;
  return {
    mainMs,
    periodMs: cfg.mode === 'byoyomi' ? cfg.periodMs : 0,
    periodsLeft: cfg.mode === 'byoyomi' ? cfg.periods : 0,
    inByoyomi,
    moves: 0,
    lastWarnSec: -1
  };
}

function canSafelyReload() {
  return clockState.phase === 'idle';
}

function savePreferences() {
  safeSetStorage(STATE_KEY, JSON.stringify({
    schemaVersion: SCHEMA_VERSION,
    config: prefs.config,
    sound: prefs.sound,
    tone: prefs.tone,
    wakeLock: prefs.wakeLock,
    showTenths: prefs.showTenths,
    facing: prefs.facing,
    swapped: prefs.swapped
  }));
}

// Language setup
let langChoice = matchLanguage(new URLSearchParams(location.search).get('lang'));
try { langChoice ||= matchLanguage(localStorage.getItem(LANG_KEY)); } catch {}
const languageSelect = el('language');
languageSelect.add(new Option('', 'auto'));
for (const [code, text] of Object.entries(messages)) languageSelect.add(new Option(text.name, code));

function currentLang() {
  return langChoice || detectLanguage(navigator.languages, navigator.language);
}

function tr(key) {
  const code = currentLang();
  return messages[code]?.[key] ?? messages.en[key] ?? key;
}

// Safe rich-text renderer for **bold** segments (zero innerHTML).
function setBoldText(node, text) {
  node.replaceChildren();
  const parts = String(text).split(/\*\*(.+?)\*\*/g);
  for (let i = 0; i < parts.length; i++) {
    if (!parts[i]) continue;
    if (i % 2 === 1) {
      const strong = document.createElement('strong');
      strong.textContent = parts[i];
      node.append(strong);
    } else {
      node.append(document.createTextNode(parts[i]));
    }
  }
}

function translate() {
  const code = currentLang();
  const t = messages[code];
  document.documentElement.lang = code;
  document.documentElement.dir = code === 'ar' ? 'rtl' : 'ltr';
  document.title = t.appName;
  languageSelect.options[0].textContent = t.auto;
  languageSelect.value = langChoice || 'auto';
  el('language').setAttribute('aria-label', t.language);
  el('help').setAttribute('aria-label', t.help);
  el('close').setAttribute('aria-label', t.close);
  el('presetClose').setAttribute('aria-label', t.close);
  el('swapBtn').setAttribute('aria-label', t.swapLabel);
  el('swapBtn').title = t.swapLabel;
  el('soundBtn').setAttribute('aria-label', t.soundToggleLabel);
  el('soundBtn').title = t.soundToggleLabel;
  el('presetBtn').setAttribute('aria-label', t.timeControl);
  el('resetBtn').setAttribute('aria-label', t.reset);
  el('topMinusBtn').setAttribute('aria-label', t.adjustMinus);
  el('topPlusBtn').setAttribute('aria-label', t.adjustPlus);
  el('bottomMinusBtn').setAttribute('aria-label', t.adjustMinus);
  el('bottomPlusBtn').setAttribute('aria-label', t.adjustPlus);

  for (const node of document.querySelectorAll('[data-text]')) {
    const key = node.dataset.text;
    const value = t[key];
    if (value === undefined) continue;
    if (key.startsWith('guide') && key !== 'guideTitle') setBoldText(node, value);
    else node.textContent = value;
  }

  renderPresets();
  updateWakeStatus();
  renderAll();
}

languageSelect.onchange = () => {
  langChoice = matchLanguage(languageSelect.value);
  if (langChoice) safeSetStorage(LANG_KEY, langChoice);
  else safeRemoveStorage(LANG_KEY);
  if (location.protocol !== 'file:') {
    const url = new URL(location.href);
    url.searchParams.delete('lang');
    history.replaceState(null, '', url);
  }
  translate();
};
window.addEventListener('languagechange', () => { if (!langChoice) translate(); });

// Version badge (Beta flag shown in UI while version.js keeps strict v001)
el('version').textContent = RELEASE + ' · Beta';

// Formatting helpers
function formatShortDuration(ms) {
  const totalSec = Math.max(0, Math.round(ms / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return s === 0 ? `${m}m` : `${m}:${String(s).padStart(2, '0')}`;
}

function formatConfigBadge(cfg) {
  const same = cfg.mainMs[0] === cfg.mainMs[1];
  if (cfg.mode === 'fischer') {
    const left = cfg.mainMs[0] % 60000 === 0 ? String(cfg.mainMs[0] / 60000) : formatShortDuration(cfg.mainMs[0]);
    const inc = Math.round(cfg.incMs / 1000);
    if (same) return `${left}+${inc}`;
    const right = cfg.mainMs[1] % 60000 === 0 ? String(cfg.mainMs[1] / 60000) : formatShortDuration(cfg.mainMs[1]);
    return `${left}/${right}+${inc}`;
  }
  const main = formatShortDuration(cfg.mainMs[0]);
  const pSec = Math.round(cfg.periodMs / 1000);
  return same ? `${main} · ${cfg.periods}×${pSec}s` : `${main}/${formatShortDuration(cfg.mainMs[1])} · ${cfg.periods}×${pSec}s`;
}

function formatTimeParts(ms, allowTenths) {
  const clamped = Math.max(0, ms);
  const showTenths = allowTenths && clamped < 20000;
  if (showTenths) {
    const totalTenths = Math.ceil(clamped / 100);
    const totalSec = Math.floor(totalTenths / 10);
    const tenths = totalTenths % 10;
    const h = Math.floor(totalSec / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    const main = h > 0
      ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
      : `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    return { main, tenths: `.${tenths}` };
  }
  const totalSec = Math.ceil(clamped / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  const main = h > 0
    ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
    : `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return { main, tenths: '' };
}

function buildDeepLinkUrl() {
  const url = new URL(location.href);
  url.search = '';
  if (activeConfig.presetId && activeConfig.presetId !== 'custom') {
    url.hash = 'preset=' + activeConfig.presetId;
    return url.href;
  }
  const p = new URLSearchParams();
  p.set('mode', activeConfig.mode);
  const s0 = Math.round(activeConfig.mainMs[0] / 1000);
  p.set('min', String(Math.floor(s0 / 60)));
  if (s0 % 60) p.set('sec', String(s0 % 60));
  if (activeConfig.mainMs[1] !== activeConfig.mainMs[0]) {
    const s1 = Math.round(activeConfig.mainMs[1] / 1000);
    p.set('bmin', String(Math.floor(s1 / 60)));
    if (s1 % 60) p.set('bsec', String(s1 % 60));
  }
  if (activeConfig.mode === 'fischer') {
    p.set('inc', String(Math.round(activeConfig.incMs / 1000)));
  } else {
    p.set('periods', String(activeConfig.periods));
    p.set('period', String(Math.round(activeConfig.periodMs / 1000)));
  }
  url.hash = p.toString();
  return url.href;
}

// Top Layer Toast feedback (R098, non-shifting)
let toastTimer = null;
function showToast(text) {
  const node = el('toast');
  node.textContent = text;
  if (typeof node.showPopover === 'function') {
    try { if (!node.matches(':popover-open')) node.showPopover(); } catch {}
  }
  node.classList.add('is-open');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    node.classList.remove('is-open');
    if (typeof node.hidePopover === 'function') {
      try { if (node.matches(':popover-open')) node.hidePopover(); } catch {}
    }
  }, 1800);
}

// Increment flash indicator
const flashTimers = [null, null];
function triggerFlash(side, text) {
  const node = side === 0 ? el('flashBottom') : el('flashTop');
  if (!node) return;
  node.textContent = text;
  node.classList.remove('show');
  // Restart subtle fade cleanly without reflowing siblings
  requestAnimationFrame(() => {
    node.classList.add('show');
  });
  clearTimeout(flashTimers[side]);
  flashTimers[side] = setTimeout(() => node.classList.remove('show'), 650);
}

// Wake Lock management (never uses silent audio fallback)
let wakeSentinel = null;
async function syncWakeLock() {
  const want = prefs.wakeLock && clockState.phase === 'running' && document.visibilityState === 'visible';
  if (!('wakeLock' in navigator)) {
    updateWakeStatus();
    return;
  }
  if (want && !wakeSentinel) {
    try {
      wakeSentinel = await navigator.wakeLock.request('screen');
      wakeSentinel.addEventListener('release', () => {
        wakeSentinel = null;
        updateWakeStatus();
      });
    } catch {
      wakeSentinel = null;
    }
  } else if (!want && wakeSentinel) {
    try { await wakeSentinel.release(); } catch {}
    wakeSentinel = null;
  }
  updateWakeStatus();
}

function updateWakeStatus() {
  const node = el('wakeLockStatus');
  if (!node) return;
  if (!('wakeLock' in navigator)) node.textContent = tr('wakeUnsupported');
  else if (wakeSentinel) node.textContent = tr('wakeActive');
  else node.textContent = prefs.wakeLock ? tr('wakeIdle') : '';
}

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && clockState.phase === 'running') {
    advanceClock(performance.now());
    syncWakeLock();
    scheduleTick();
  }
});

// Core timing engine (drift-free monotonic clock)
let rafId = 0;
let fallbackTimer = 0;

function stopLoop() {
  if (rafId) {
    cancelAnimationFrame(rafId);
    rafId = 0;
  }
  if (fallbackTimer) {
    clearTimeout(fallbackTimer);
    fallbackTimer = 0;
  }
}

function scheduleTick() {
  stopLoop();
  if (clockState.phase !== 'running') return;
  rafId = requestAnimationFrame(now => {
    rafId = 0;
    advanceClock(now);
    renderClocks();
    if (clockState.phase === 'running') scheduleTick();
  });
  fallbackTimer = setTimeout(() => {
    fallbackTimer = 0;
    if (clockState.phase === 'running') {
      advanceClock(performance.now());
      renderClocks();
      if (clockState.phase === 'running') scheduleTick();
    }
  }, 250);
}

function advanceClock(now) {
  if (clockState.phase !== 'running') return;
  const dt = Math.max(0, now - clockState.lastTickAt);
  clockState.lastTickAt = now;
  const side = clockState.sides[clockState.activeSide];

  if (activeConfig.mode === 'fischer') {
    side.mainMs = Math.max(0, side.mainMs - dt);
    if (side.mainMs === 0) {
      triggerFlag(clockState.activeSide);
    }
    return;
  }

  // Japanese Go Byo-yomi (coalesce audio if a single dt jumps across multiple periods)
  let rem = dt;
  let crossedPeriod = false;
  if (!side.inByoyomi) {
    if (side.mainMs > rem) {
      side.mainMs -= rem;
      return;
    }
    rem -= side.mainMs;
    side.mainMs = 0;
    side.inByoyomi = true;
    side.periodMs = activeConfig.periodMs;
    side.lastWarnSec = -1;
    crossedPeriod = true;
  }

  let countdownBeep = 0; // 0 = none, 1 = normal, 2 = final second
  while (rem >= 0 && side.inByoyomi && clockState.phase === 'running') {
    if (side.periodMs > rem) {
      side.periodMs -= rem;
      const secLeft = Math.ceil(side.periodMs / 1000);
      if (secLeft <= 5 && secLeft >= 1 && secLeft !== side.lastWarnSec) {
        side.lastWarnSec = secLeft;
        countdownBeep = secLeft === 1 ? 2 : 1;
      }
      break;
    }
    rem -= side.periodMs;
    if (side.periodsLeft > 1) {
      side.periodsLeft -= 1;
      side.periodMs = activeConfig.periodMs;
      side.lastWarnSec = -1;
      crossedPeriod = true;
    } else {
      side.periodsLeft = 0;
      side.periodMs = 0;
      triggerFlag(clockState.activeSide);
      return;
    }
  }

  if (prefs.sound && typeof ClockAudio !== 'undefined') {
    if (crossedPeriod) ClockAudio.playPeriodTone();
    else if (countdownBeep) ClockAudio.playCountdownTick(countdownBeep === 2);
  }
}

function triggerFlag(sideIdx) {
  clockState.phase = 'flagged';
  clockState.flaggedSide = sideIdx;
  stopLoop();
  syncWakeLock();
  if (prefs.sound && typeof ClockAudio !== 'undefined') ClockAudio.playFlagBell();
  renderAll();
}

function pressPaddle(sideIdx) {
  if (typeof ClockAudio !== 'undefined') ClockAudio.unlock();
  if (clockState.phase === 'flagged' || clockState.phase === 'paused') return;

  if (clockState.phase === 'idle') {
    const startSide = sideIdx === 0 ? 1 : 0;
    clockState.activeSide = startSide;
    clockState.phase = 'running';
    clockState.lastTickAt = performance.now();
    if (prefs.sound && typeof ClockAudio !== 'undefined') ClockAudio.playClick(sideIdx, prefs.tone);
    syncWakeLock();
    renderAll();
    scheduleTick();
    return;
  }

  // Only the active player's paddle switches the turn (prevents accidental double taps).
  if (sideIdx !== clockState.activeSide) return;

  const now = performance.now();
  advanceClock(now);
  if (clockState.phase !== 'running') return;

  const mover = clockState.sides[sideIdx];
  mover.moves += 1;

  if (activeConfig.mode === 'fischer' && activeConfig.incMs > 0) {
    mover.mainMs += activeConfig.incMs;
    triggerFlash(sideIdx, `+${Math.round(activeConfig.incMs / 1000)}s`);
  } else if (activeConfig.mode === 'byoyomi' && mover.inByoyomi) {
    mover.periodMs = activeConfig.periodMs;
    mover.lastWarnSec = -1;
  }

  clockState.activeSide = sideIdx === 0 ? 1 : 0;
  clockState.lastTickAt = now;
  if (prefs.sound && typeof ClockAudio !== 'undefined') ClockAudio.playClick(sideIdx, prefs.tone);
  renderAll();
}

function togglePlayPause() {
  if (typeof ClockAudio !== 'undefined') ClockAudio.unlock();
  disarmReset();
  if (clockState.phase === 'flagged') return;

  if (clockState.phase === 'running') {
    advanceClock(performance.now());
    if (clockState.phase === 'running') {
      clockState.phase = 'paused';
      stopLoop();
      syncWakeLock();
    }
    renderAll();
    return;
  }

  if (clockState.phase === 'idle') {
    clockState.activeSide = firstSide();
  }
  clockState.phase = 'running';
  clockState.lastTickAt = performance.now();
  if (prefs.sound && typeof ClockAudio !== 'undefined') ClockAudio.playClick(clockState.activeSide, prefs.tone);
  syncWakeLock();
  renderAll();
  scheduleTick();
}

function isDirty() {
  if (clockState.phase !== 'idle') return true;
  const init0 = activeConfig.mainMs[sideColor(0) === 'white' ? 0 : 1];
  const init1 = activeConfig.mainMs[sideColor(1) === 'white' ? 0 : 1];
  return clockState.sides[0].moves > 0 || clockState.sides[1].moves > 0 ||
    clockState.sides[0].mainMs !== init0 ||
    clockState.sides[1].mainMs !== init1;
}

function resetClock(notify = true) {
  stopLoop();
  disarmReset();
  clockState.phase = 'idle';
  clockState.activeSide = firstSide();
  clockState.flaggedSide = -1;
  clockState.lastTickAt = 0;
  clockState.sides = [createSideState(activeConfig, 0), createSideState(activeConfig, 1)];
  syncWakeLock();
  renderAll();
  if (notify) showToast(tr('resetDone'));
}

function swapSides() {
  if (clockState.phase !== 'idle') return;
  disarmReset();
  prefs.swapped = !prefs.swapped;
  savePreferences();
  clockState.activeSide = firstSide();
  clockState.sides = [createSideState(activeConfig, 0), createSideState(activeConfig, 1)];
  renderAll();
  showToast(tr('swappedToast'));
}

function adjustSideTime(sideIdx, deltaMs) {
  if (clockState.phase !== 'paused') return;
  const s = clockState.sides[sideIdx];
  if (activeConfig.mode === 'byoyomi' && s.inByoyomi) {
    const cap = Math.max(activeConfig.periodMs, 120000);
    s.periodMs = Math.max(1000, Math.min(cap, s.periodMs + deltaMs));
  } else {
    s.mainMs = Math.max(1000, Math.min(10800000, s.mainMs + deltaMs));
  }
  s.lastWarnSec = -1;
  triggerFlash(sideIdx, deltaMs > 0 ? '+10s' : '−10s');
  renderClocks();
}

// Mistouch-proof Reset (hold 650ms with ring progress OR tap twice within 3.5s)
let resetHoldRaf = 0;
let resetHoldStart = 0;
let resetArmed = false;
let resetArmTimer = 0;
let holdCompleted = false;

function setRingProgress(ratio) {
  const bar = el('resetRingBar');
  if (!bar) return;
  const clamped = Math.max(0, Math.min(1, ratio));
  bar.style.strokeDashoffset = String(RING_CIRCUMFERENCE * (1 - clamped));
}

function cancelHold() {
  if (resetHoldRaf) {
    cancelAnimationFrame(resetHoldRaf);
    resetHoldRaf = 0;
  }
  el('resetBtn').classList.remove('is-holding');
  if (!resetArmed) setRingProgress(0);
}

function disarmReset() {
  cancelHold();
  resetArmed = false;
  clearTimeout(resetArmTimer);
  resetArmTimer = 0;
  el('resetBtn').classList.remove('is-armed');
  el('resetHint').textContent = '';
  setRingProgress(0);
}

function armReset() {
  resetArmed = true;
  el('resetBtn').classList.add('is-armed');
  el('resetHint').textContent = tr('tapAgainReset');
  showToast(tr('tapAgainReset'));
  setRingProgress(1);
  clearTimeout(resetArmTimer);
  resetArmTimer = setTimeout(disarmReset, RESET_ARM_MS);
}

const resetBtn = el('resetBtn');
resetBtn.addEventListener('pointerdown', event => {
  if (!event.isPrimary || event.button !== 0 || resetBtn.disabled || !isDirty()) return;
  holdCompleted = false;
  resetHoldStart = performance.now();
  resetBtn.classList.add('is-holding');
  const tickHold = now => {
    const ratio = (now - resetHoldStart) / RESET_HOLD_MS;
    if (ratio >= 1) {
      holdCompleted = true;
      cancelHold();
      resetClock(true);
      return;
    }
    setRingProgress(ratio);
    resetHoldRaf = requestAnimationFrame(tickHold);
  };
  resetHoldRaf = requestAnimationFrame(tickHold);
});
for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) {
  resetBtn.addEventListener(ev, () => cancelHold());
}
resetBtn.addEventListener('click', () => {
  if (holdCompleted) {
    holdCompleted = false;
    return;
  }
  if (!isDirty()) return;
  if (resetArmed) resetClock(true);
  else armReset();
});

// Wire paddles with instant pointerdown + safe synthetic-click deduplication
function wirePaddle(button, sideIdx) {
  let ignoreClickUntil = 0;
  button.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    ignoreClickUntil = Date.now() + 420;
    pressPaddle(sideIdx);
  });
  button.addEventListener('click', () => {
    if (Date.now() < ignoreClickUntil) return;
    pressPaddle(sideIdx);
  });
}

wirePaddle(el('padBottom'), 0);
wirePaddle(el('padTop'), 1);

el('topMinusBtn').addEventListener('click', () => adjustSideTime(1, -10000));
el('topPlusBtn').addEventListener('click', () => adjustSideTime(1, 10000));
el('bottomMinusBtn').addEventListener('click', () => adjustSideTime(0, -10000));
el('bottomPlusBtn').addEventListener('click', () => adjustSideTime(0, 10000));

// Center bridge buttons
el('playBtn').addEventListener('click', togglePlayPause);

el('swapBtn').addEventListener('click', swapSides);

el('soundBtn').addEventListener('click', () => {
  prefs.sound = !prefs.sound;
  savePreferences();
  if (prefs.sound && typeof ClockAudio !== 'undefined') ClockAudio.playClick(0, prefs.tone);
  renderAll();
});

// Presets & Custom dialog
const presetDialog = el('presetDialog');
const helpDialog = el('helpDialog');

function applyConfig(cfg) {
  const normalized = normalizeConfig(cfg);
  Object.assign(activeConfig, cloneConfig(normalized));
  prefs.config = cloneConfig(normalized);
  savePreferences();
  if (location.protocol !== 'file:' && location.hash) {
    history.replaceState(null, '', location.pathname + location.search);
  }
  resetClock(false);
  if (presetDialog.open) presetDialog.close();
}

function renderPresets() {
  const chessGrid = el('chessPresetGrid');
  const goGrid = el('goPresetGrid');
  chessGrid.replaceChildren();
  goGrid.replaceChildren();
  for (const preset of PRESETS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'preset-card' + (activeConfig.presetId === preset.id ? ' is-selected' : '');
    const title = document.createElement('strong');
    title.dir = 'ltr';
    title.textContent = preset.label;
    const sub = document.createElement('small');
    sub.textContent = tr(preset.nameKey);
    btn.append(title, sub);
    btn.addEventListener('click', () => applyConfig({
      presetId: preset.id,
      mode: preset.mode,
      mainMs: [preset.mainMs, preset.mainMs],
      incMs: preset.incMs,
      periods: preset.periods,
      periodMs: preset.periodMs
    }));
    (preset.group === 'go' ? goGrid : chessGrid).append(btn);
  }
}

function syncCustomForm() {
  const mode = activeConfig.mode;
  el('customMode').value = mode;
  const s0 = Math.round(activeConfig.mainMs[0] / 1000);
  const s1 = Math.round(activeConfig.mainMs[1] / 1000);
  el('customMin').value = String(Math.floor(s0 / 60));
  el('customSec').value = String(s0 % 60);
  el('customInc').value = String(Math.round(activeConfig.incMs / 1000));
  el('customPeriods').value = String(activeConfig.periods || 3);
  el('customPeriodSec').value = String(Math.round((activeConfig.periodMs || 30000) / 1000));
  const asym = s0 !== s1;
  el('customAsym').checked = asym;
  el('customBlackMin').value = String(Math.floor(s1 / 60));
  el('customBlackSec').value = String(s1 % 60);
  updateCustomVisibility();
  el('customError').hidden = true;
}

function updateCustomVisibility() {
  const isByoyomi = el('customMode').value === 'byoyomi';
  el('fischerFields').hidden = isByoyomi;
  el('byoyomiFields').hidden = !isByoyomi;
  el('asymFields').hidden = !el('customAsym').checked;
}

el('customMode').addEventListener('change', updateCustomVisibility);
el('customAsym').addEventListener('change', updateCustomVisibility);

el('presetBtn').addEventListener('click', () => {
  disarmReset();
  renderPresets();
  syncCustomForm();
  presetDialog.showModal();
});

el('applyCustomBtn').addEventListener('click', () => {
  const mode = el('customMode').value === 'byoyomi' ? 'byoyomi' : 'fischer';
  const min0 = parseStrictInt(el('customMin').value);
  const sec0 = parseStrictInt(el('customSec').value);
  const errNode = el('customError');
  const fail = () => {
    errNode.textContent = tr('invalidTime');
    errNode.hidden = false;
  };
  if (Number.isNaN(min0) || Number.isNaN(sec0) || min0 < 0 || min0 > 180 || sec0 < 0 || sec0 > 59) {
    return fail();
  }
  const main0 = (min0 * 60 + sec0) * 1000;
  const asym = el('customAsym').checked;
  let main1 = main0;
  if (asym) {
    const bMin = parseStrictInt(el('customBlackMin').value);
    const bSec = parseStrictInt(el('customBlackSec').value);
    if (Number.isNaN(bMin) || Number.isNaN(bSec) || bMin < 0 || bMin > 180 || bSec < 0 || bSec > 59) {
      return fail();
    }
    main1 = (bMin * 60 + bSec) * 1000;
  }
  let incMs = 0;
  let periods = 0;
  let periodMs = 0;
  if (mode === 'fischer') {
    const inc = parseStrictInt(el('customInc').value);
    if (main0 <= 0 || main1 <= 0 || Number.isNaN(inc) || inc < 0 || inc > 120) {
      return fail();
    }
    incMs = inc * 1000;
  } else {
    const pCount = parseStrictInt(el('customPeriods').value);
    const pSec = parseStrictInt(el('customPeriodSec').value);
    if (Number.isNaN(pCount) || Number.isNaN(pSec) || pCount < 1 || pCount > 10 || pSec < 5 || pSec > 120) {
      return fail();
    }
    periods = pCount;
    periodMs = pSec * 1000;
  }
  errNode.hidden = true;
  applyConfig({ mode, mainMs: [main0, main1], incMs, periods, periodMs });
});

// Help & Preferences dialog
el('help').addEventListener('click', () => {
  el('soundToggle').checked = prefs.sound;
  el('toneSelect').value = prefs.tone;
  el('wakeLockToggle').checked = prefs.wakeLock;
  el('tenthsToggle').checked = prefs.showTenths;
  el('flipToggle').checked = prefs.facing === 'opposite';
  updateWakeStatus();
  helpDialog.showModal();
});

el('soundToggle').addEventListener('change', () => {
  prefs.sound = el('soundToggle').checked;
  savePreferences();
  renderAll();
});

el('toneSelect').addEventListener('change', () => {
  prefs.tone = el('toneSelect').value === 'wood' ? 'wood' : 'mechanical';
  savePreferences();
  if (prefs.sound && typeof ClockAudio !== 'undefined') ClockAudio.playClick(0, prefs.tone);
});

el('testSoundBtn').addEventListener('click', () => {
  if (typeof ClockAudio !== 'undefined') ClockAudio.playClick(0, prefs.tone);
});

el('wakeLockToggle').addEventListener('change', () => {
  prefs.wakeLock = el('wakeLockToggle').checked;
  savePreferences();
  syncWakeLock();
});

el('tenthsToggle').addEventListener('change', () => {
  prefs.showTenths = el('tenthsToggle').checked;
  savePreferences();
  renderClocks();
});

el('flipToggle').addEventListener('change', () => {
  prefs.facing = el('flipToggle').checked ? 'opposite' : 'same';
  savePreferences();
  renderAll();
});

el('shareBtn').addEventListener('click', async () => {
  const url = buildDeepLinkUrl();
  try {
    if (navigator.share && /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent)) {
      await navigator.share({ title: tr('appName'), url });
      return;
    }
  } catch (err) {
    if (err?.name === 'AbortError') return;
  }
  try {
    await navigator.clipboard.writeText(url);
    showToast(tr('linkCopied'));
  } catch {
    showToast(tr('copyFallback'));
  }
});

// Keyboard controls
document.addEventListener('keydown', event => {
  const tag = event.target?.tagName;
  const inInput = tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA';
  if (event.metaKey || event.ctrlKey || event.altKey) return;

  if (event.key === 'Escape') {
    if (helpDialog.open || presetDialog.open) return;
    if (clockState.phase === 'running') {
      event.preventDefault();
      togglePlayPause();
    }
    return;
  }

  if (inInput || helpDialog.open || presetDialog.open) return;

  if (event.key === '?') {
    event.preventDefault();
    el('help').click();
    return;
  }
  if (event.key === 'm' || event.key === 'M') {
    event.preventDefault();
    el('soundBtn').click();
    return;
  }
  if (event.key === ' ' || event.key === 'Enter') {
    // Allow focused buttons to handle their own Enter/Space natively.
    if (tag === 'BUTTON' && event.target.id !== 'padTop' && event.target.id !== 'padBottom') return;
    event.preventDefault();
    if (clockState.phase === 'idle') pressPaddle(firstSide() === 0 ? 1 : 0);
    else if (clockState.phase === 'running') pressPaddle(clockState.activeSide);
    else if (clockState.phase === 'paused') togglePlayPause();
    return;
  }
  if (event.key === 'q' || event.key === 'Q' || event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
    event.preventDefault();
    pressPaddle(1);
    return;
  }
  if (event.key === 'p' || event.key === 'P' || event.key === 'ArrowDown' || event.key === 'ArrowRight') {
    event.preventDefault();
    pressPaddle(0);
  }
});

// Render routines (strictly zero layout-shift updates)
function renderSide(sideIdx) {
  const isTop = sideIdx === 1;
  const pad = el(isTop ? 'padTop' : 'padBottom');
  const labelEl = el(isTop ? 'labelTop' : 'labelBottom');
  const timeEl = el(isTop ? 'timeTop' : 'timeBottom');
  const mainSpan = timeEl.querySelector('.time-main');
  const tenthsSpan = timeEl.querySelector('.time-tenths');
  const movesEl = el(isTop ? 'movesTop' : 'movesBottom');
  const ruleEl = el(isTop ? 'ruleTop' : 'ruleBottom');
  const stateEl = el(isTop ? 'stateTop' : 'stateBottom');
  const s = clockState.sides[sideIdx];
  const color = sideColor(sideIdx);

  pad.dataset.color = color;
  labelEl.textContent = tr(color);
  pad.setAttribute('aria-label', tr(color) + ' ' + tr('clockAria'));

  const isActive = (clockState.phase === 'running' || clockState.phase === 'paused') && clockState.activeSide === sideIdx;
  const isFlagged = clockState.phase === 'flagged' && clockState.flaggedSide === sideIdx;
  const displayMs = s.inByoyomi ? s.periodMs : s.mainMs;
  const isWarn = !isFlagged && !s.inByoyomi && displayMs > 0 && displayMs < 20000 && displayMs >= 10000;
  const isCritical = !isFlagged && (
    (s.inByoyomi && (s.periodsLeft <= 1 || displayMs < 10000)) ||
    (!s.inByoyomi && displayMs < 10000)
  );

  pad.classList.toggle('is-active', isActive && clockState.phase === 'running');
  pad.classList.toggle('is-paused', isActive && clockState.phase === 'paused');
  pad.classList.toggle('is-warn', isWarn);
  pad.classList.toggle('is-critical', isCritical);
  pad.classList.toggle('is-byoyomi', s.inByoyomi && !isFlagged);
  pad.classList.toggle('is-flagged', isFlagged);
  pad.setAttribute('aria-pressed', isActive && clockState.phase === 'running' ? 'true' : 'false');

  const parts = formatTimeParts(displayMs, prefs.showTenths);
  mainSpan.textContent = parts.main;
  tenthsSpan.textContent = parts.tenths;
  movesEl.textContent = String(s.moves);

  if (activeConfig.mode === 'fischer') {
    const incSec = Math.round(activeConfig.incMs / 1000);
    ruleEl.textContent = incSec > 0 ? `+${incSec}s` : '—';
  } else {
    const pSec = Math.round(activeConfig.periodMs / 1000);
    ruleEl.textContent = `${s.periodsLeft}×${pSec}s`;
  }

  if (isFlagged) stateEl.textContent = tr('stateFlag');
  else if (clockState.phase === 'idle') stateEl.textContent = tr('stateReady');
  else if (clockState.phase === 'paused' && isActive) stateEl.textContent = tr('statePaused');
  else if (s.inByoyomi && isActive) stateEl.textContent = tr('stateByoyomi');
  else stateEl.textContent = '';
}

function renderClocks() {
  renderSide(0);
  renderSide(1);
}

function renderAll() {
  const stage = el('clockStage');
  stage.dataset.facing = prefs.facing;
  stage.dataset.phase = clockState.phase;

  el('presetLabel').textContent = formatConfigBadge(activeConfig);
  el('swapBtn').setAttribute('aria-pressed', prefs.swapped ? 'true' : 'false');
  el('swapBtn').disabled = clockState.phase !== 'idle';
  el('soundBtn').setAttribute('aria-pressed', prefs.sound ? 'true' : 'false');
  el('playBtn').setAttribute('aria-label', clockState.phase === 'running' ? tr('pause') : tr('start'));
  el('playBtn').disabled = clockState.phase === 'flagged';
  el('resetBtn').disabled = !isDirty();
  renderClocks();
}

// Global error escape hatch (never leave user on a dead screen)
function showRuntimeError() {
  const banner = el('errorBanner');
  if (banner) banner.hidden = false;
}
window.addEventListener('error', showRuntimeError);
window.addEventListener('unhandledrejection', showRuntimeError);
el('errorResetBtn').addEventListener('click', () => {
  safeRemoveStorage(STATE_KEY);
  safeRemoveStorage(LANG_KEY);
  history.go(0);
});

window.addEventListener('hashchange', () => {
  if (clockState.phase !== 'idle') return;
  const next = parseHashConfig();
  if (!next) return;
  Object.assign(activeConfig, cloneConfig(next));
  clockState.sides = [createSideState(activeConfig, 0), createSideState(activeConfig, 1)];
  renderAll();
});

// Boot
translate();
if (typeof Audio !== 'undefined' || typeof window.AudioContext !== 'undefined' || typeof window.webkitAudioContext !== 'undefined') {
  updateWakeStatus();
}
