'use strict';

// Pure Web Audio mechanical click & chime synthesizer.
// Zero silent audio oscillators or keep-alive loops (respects R020).
const ClockAudio = (() => {
  let ctx = null;
  let noiseBuffer = null;

  function ensureContext() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!ctx) {
      try {
        ctx = new AudioCtx();
      } catch {
        return null;
      }
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    if (!noiseBuffer && ctx) {
      const length = Math.floor(ctx.sampleRate * 0.05);
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (length * 0.16));
      }
      noiseBuffer = buffer;
    }
    return ctx;
  }

  function unlock() {
    ensureContext();
  }

  function playClick(side = 0, tone = 'mechanical') {
    const c = ensureContext();
    if (!c) return;
    const now = c.currentTime;
    const pitchFactor = side === 0 ? 1.0 : 1.12;

    if (tone === 'wood') {
      // Soft wooden rocker tap (hollow box knock).
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(340 * pitchFactor, now);
      osc.frequency.exponentialRampToValueAtTime(118 * pitchFactor, now + 0.048);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.28, now + 0.003);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);
      osc.connect(gain).connect(c.destination);
      osc.start(now);
      osc.stop(now + 0.06);

      if (noiseBuffer) {
        const noise = c.createBufferSource();
        const filter = c.createBiquadFilter();
        const ng = c.createGain();
        noise.buffer = noiseBuffer;
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(1150 * pitchFactor, now);
        filter.Q.setValueAtTime(1.8, now);
        ng.gain.setValueAtTime(0.18, now);
        ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.022);
        noise.connect(filter).connect(ng).connect(c.destination);
        noise.start(now);
        noise.stop(now + 0.03);
      }
      return;
    }

    // Crisp mechanical tournament switch ("clack / 喀"):
    // 1) Transient microswitch snap
    if (noiseBuffer) {
      const noise = c.createBufferSource();
      const filter = c.createBiquadFilter();
      const ng = c.createGain();
      noise.buffer = noiseBuffer;
      filter.type = 'highpass';
      filter.frequency.setValueAtTime(1500 * pitchFactor, now);
      ng.gain.setValueAtTime(0.32, now);
      ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.018);
      noise.connect(filter).connect(ng).connect(c.destination);
      noise.start(now);
      noise.stop(now + 0.024);
    }

    // 2) Body detent thump
    const body = c.createOscillator();
    const bg = c.createGain();
    body.type = 'triangle';
    body.frequency.setValueAtTime(240 * pitchFactor, now);
    body.frequency.exponentialRampToValueAtTime(86 * pitchFactor, now + 0.038);
    bg.gain.setValueAtTime(0.0001, now);
    bg.gain.linearRampToValueAtTime(0.24, now + 0.002);
    bg.gain.exponentialRampToValueAtTime(0.0001, now + 0.044);
    body.connect(bg).connect(c.destination);
    body.start(now);
    body.stop(now + 0.05);

    // 3) Crisp spring detent ping
    const ping = c.createOscillator();
    const pg = c.createGain();
    ping.type = 'sine';
    ping.frequency.setValueAtTime(1920 * pitchFactor, now);
    ping.frequency.exponentialRampToValueAtTime(1180 * pitchFactor, now + 0.016);
    pg.gain.setValueAtTime(0.0001, now);
    pg.gain.linearRampToValueAtTime(0.11, now + 0.0015);
    pg.gain.exponentialRampToValueAtTime(0.0001, now + 0.018);
    ping.connect(pg).connect(c.destination);
    ping.start(now);
    ping.stop(now + 0.022);
  }

  function playCountdownTick(finalSecond = false) {
    const c = ensureContext();
    if (!c) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(finalSecond ? 980 : 720, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(finalSecond ? 0.14 : 0.09, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);
    osc.connect(gain).connect(c.destination);
    osc.start(now);
    osc.stop(now + 0.075);
  }

  function playPeriodTone() {
    const c = ensureContext();
    if (!c) return;
    const now = c.currentTime;
    for (const [offset, freq] of [[0, 620], [0.09, 495]]) {
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + offset);
      gain.gain.setValueAtTime(0.0001, now + offset);
      gain.gain.linearRampToValueAtTime(0.13, now + offset + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.14);
      osc.connect(gain).connect(c.destination);
      osc.start(now + offset);
      osc.stop(now + offset + 0.16);
    }
  }

  function playFlagBell() {
    const c = ensureContext();
    if (!c) return;
    const now = c.currentTime;
    const partials = [
      [587.33, 0.16, 1.05],
      [1174.66, 0.08, 0.72],
      [1760.0, 0.04, 0.45]
    ];
    for (const [freq, amp, dur] of partials) {
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(amp, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain).connect(c.destination);
      osc.start(now);
      osc.stop(now + dur + 0.03);
    }
  }

  return { unlock, playClick, playCountdownTick, playPeriodTone, playFlagBell };
})();
