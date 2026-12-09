// Commercial-grade hybrid audio engine for GlobeRun Side Story.
// Combines bundled Kenney CC0 multi-sample SFX (with pitch variation & round-robin)
// + layered Web Audio sub-bass/harmonic synthesis + Lyria BGM / procedural arcade groove fallback.
const Sound = (() => {
  let ctx = null;
  let masterGain = null;
  let muted = false;
  let unlocked = false;
  let bgmEl = null;
  let desiredBgm = 'training-ground';
  let synthBgmTimer = null;
  let synthStep = 0;

  const SFX_BANK = {
    slash: ['./assets/sfx/ui_open.mp3'],
    jump: ['./assets/sfx/ui_select.mp3'],
    doubleJump: ['./assets/sfx/laser_0.mp3', './assets/sfx/laser_1.mp3'],
    dash: ['./assets/sfx/forcefield_0.mp3'],
    dashHit: ['./assets/sfx/car_impact_0.mp3', './assets/sfx/punch_heavy_0.mp3', './assets/sfx/punch_heavy_1.mp3'],
    stomp: ['./assets/sfx/punch_heavy_2.mp3', './assets/sfx/plate_heavy_0.mp3'],
    crate: ['./assets/sfx/break_0.mp3', './assets/sfx/crunch_0.mp3', './assets/sfx/crunch_1.mp3', './assets/sfx/crunch_2.mp3'],
    armorClang: ['./assets/sfx/metal_heavy_0.mp3', './assets/sfx/metal_heavy_1.mp3'],
    weakBreak: ['./assets/sfx/glass_heavy_0.mp3', './assets/sfx/lowboom_0.mp3'],
    roll: ['./assets/sfx/ui_back.mp3'],
    perfectDodge: ['./assets/sfx/laser_2.mp3'],
    ult: ['./assets/sfx/lowboom_1.mp3', './assets/sfx/forcefield_0.mp3'],
    orb: ['./assets/sfx/coin_0.mp3'],
    hurt: ['./assets/sfx/lowboom_0.mp3'],
    click: ['./assets/sfx/ui_click.mp3'],
    victory: ['./assets/sfx/ui_confirm.mp3']
  };

  const pools = {};
  const rrIndex = {};

  function ensureCtx() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) {
        ctx = new AC();
        masterGain = ctx.createGain();
        masterGain.gain.value = 0.85;
        masterGain.connect(ctx.destination);
      }
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
  }

  function playTone(type, f0, f1, dur, vol, delay) {
    if (!ctx || !masterGain || muted) return;
    const t0 = ctx.currentTime + (delay || 0);
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, f0), t0);
    if (f1 && f1 !== f0) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + dur);
    }
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
    osc.connect(g);
    g.connect(masterGain);
    osc.start(t0);
    osc.stop(t0 + dur + 0.01);
  }

  function playNoiseBurst(dur, vol, cutoffHz) {
    if (!ctx || !masterGain || muted) return;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.6);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const flt = ctx.createBiquadFilter();
    flt.type = 'bandpass';
    flt.frequency.value = cutoffHz || 1100;
    flt.Q.value = 1.1;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    src.connect(flt);
    flt.connect(g);
    g.connect(masterGain);
    src.start();
  }

  // Layered procedural sweetening & full standalone synth SFX
  function synthLayer(kind, combo) {
    if (muted) return;
    ensureCtx();
    if (!ctx) return;
    const cPitch = Math.min(1.45, 1 + (combo || 0) * 0.035);

    switch (kind) {
      case 'slash':
        playNoiseBurst(0.09, 0.14, 1800);
        playTone('triangle', 420 * cPitch, 190, 0.09, 0.12);
        break;
      case 'jump':
        playTone('triangle', 250, 520, 0.13, 0.15);
        break;
      case 'doubleJump':
        playTone('sine', 420, 860, 0.15, 0.16);
        playTone('triangle', 630, 1120, 0.11, 0.09, 0.03);
        break;
      case 'dash':
        playNoiseBurst(0.18, 0.18, 950);
        playTone('sawtooth', 540, 145, 0.19, 0.16);
        break;
      case 'dashHit':
        // Heavy sub-bass hitstop punch + crunch
        playTone('sine', 135, 38, 0.22, 0.34);
        playTone('square', 220 * cPitch, 75, 0.14, 0.16);
        playNoiseBurst(0.15, 0.22, 820);
        break;
      case 'stomp':
        playTone('sine', 160, 55, 0.15, 0.25);
        playTone('triangle', 310 * cPitch, 620 * cPitch, 0.13, 0.16, 0.02);
        break;
      case 'crate':
        playNoiseBurst(0.14, 0.2, 1350);
        playTone('square', 195, 68, 0.13, 0.15);
        break;
      case 'armorClang':
        playTone('square', 780, 520, 0.12, 0.14);
        playTone('sine', 1240, 910, 0.16, 0.12);
        break;
      case 'weakBreak':
        playTone('sine', 150, 36, 0.32, 0.36);
        playTone('sawtooth', 520, 1040, 0.22, 0.18);
        playTone('sine', 880, 1560, 0.26, 0.16, 0.05);
        playNoiseBurst(0.24, 0.24, 1600);
        break;
      case 'roll':
        playNoiseBurst(0.1, 0.11, 700);
        playTone('sine', 330, 210, 0.1, 0.11);
        break;
      case 'perfectDodge':
        playTone('sine', 587, 880, 0.16, 0.2);
        playTone('sine', 880, 1318, 0.22, 0.2, 0.05);
        break;
      case 'ult':
        playTone('sine', 110, 35, 0.4, 0.35);
        [440, 554, 659, 880].forEach((f, idx) => playTone('sawtooth', f, f * 1.15, 0.22, 0.13, idx * 0.04));
        break;
      case 'orb':
        playTone('sine', 660 * cPitch, 880 * cPitch, 0.11, 0.14);
        playTone('sine', 990 * cPitch, 1320 * cPitch, 0.13, 0.12, 0.04);
        break;
      case 'hurt':
        playTone('sawtooth', 190, 62, 0.24, 0.22);
        playNoiseBurst(0.16, 0.16, 500);
        break;
      case 'victory':
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => playTone('triangle', f, f, 0.24, 0.18, i * 0.09));
        break;
      default:
        playTone('sine', 480, 600, 0.06, 0.1);
        break;
    }
  }

  function play(kind, opts) {
    if (muted) return;
    const combo = (opts && opts.combo) || 0;
    // Always fire subtle Web Audio transient sweetener for zero-latency smartphone punch
    synthLayer(kind, combo);

    if (window.GLOBERUN_SYNTH_ONLY) return;
    const files = SFX_BANK[kind];
    if (!files || !files.length) return;

    try {
      const idx = (rrIndex[kind] = ((rrIndex[kind] || 0) + 1) % files.length);
      const url = files[idx];
      if (!pools[url]) {
        pools[url] = [];
        for (let i = 0; i < 2; i++) {
          const a = new Audio(url);
          a.preload = 'auto';
          pools[url].push(a);
        }
      }
      const list = pools[url];
      const el = list.find((x) => x.paused || x.ended) || list[0];
      el.currentTime = 0;
      el.volume = kind === 'dashHit' || kind === 'weakBreak' ? 0.62 : 0.44;
      el.playbackRate = 0.94 + Math.random() * 0.14;
      const p = el.play();
      if (p && p.catch) p.catch(() => {});
    } catch (_) {}
  }

  // Upbeat procedural arcade groove fallback when running in single-file preview
  function startSynthBgm() {
    stopSynthBgm();
    if (muted || !unlocked) return;
    ensureCtx();
    if (!ctx) return;
    const bassNotes = desiredBgm === 'asia_neon'
      ? [110, 110, 130.8, 146.8, 164.8, 146.8, 130.8, 98]
      : [130.8, 130.8, 164.8, 196.0, 174.6, 174.6, 146.8, 196.0];
    const leadNotes = desiredBgm === 'asia_neon'
      ? [440, 0, 523.2, 587.3, 659.2, 0, 587.3, 523.2]
      : [523.2, 659.2, 0, 784.0, 698.5, 659.2, 587.3, 0];

    synthBgmTimer = setInterval(() => {
      if (muted || !ctx || document.hidden) return;
      const step = synthStep++ % 8;
      const bn = bassNotes[step];
      if (bn) playTone('triangle', bn, bn * 0.98, 0.16, 0.055);
      const ln = leadNotes[step];
      if (ln && step % 2 === 0) playTone('sine', ln, ln, 0.14, 0.035);
      if (step % 2 === 1) playNoiseBurst(0.035, 0.025, 4200);
    }, 210);
  }

  function stopSynthBgm() {
    if (synthBgmTimer) {
      clearInterval(synthBgmTimer);
      synthBgmTimer = null;
    }
  }

  function startBgm(trackName) {
    desiredBgm = trackName || 'training-ground';
    if (muted || !unlocked) return;
    if (window.GLOBERUN_SYNTH_ONLY) {
      startSynthBgm();
      return;
    }
    stopSynthBgm();
    try {
      const src = `./assets/music/${desiredBgm}.mp3`;
      if (!bgmEl) {
        bgmEl = new Audio(src);
        bgmEl.loop = true;
        bgmEl.volume = 0.28;
      } else if (!bgmEl.src.endsWith(`${desiredBgm}.mp3`)) {
        bgmEl.pause();
        bgmEl.src = src;
      }
      const p = bgmEl.play();
      if (p && p.catch) p.catch(() => startSynthBgm());
    } catch (_) {
      startSynthBgm();
    }
  }

  function unlock() {
    if (!unlocked) {
      unlocked = true;
      ensureCtx();
      if (desiredBgm && !muted) startBgm(desiredBgm);
    } else {
      ensureCtx();
    }
  }

  function setMuted(m) {
    muted = !!m;
    if (muted) {
      if (bgmEl) bgmEl.pause();
      stopSynthBgm();
    } else if (unlocked && desiredBgm) {
      startBgm(desiredBgm);
    }
    return muted;
  }

  function toggleMute() {
    return setMuted(!muted);
  }

  return {
    play,
    startBgm,
    unlock,
    setMuted,
    toggleMute,
    isMuted: () => muted
  };
})();
