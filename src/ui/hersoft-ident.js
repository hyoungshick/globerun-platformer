// HERSOFT ident, ported from the GlobeRun title sequence (hyoungshick/globerun index.html, TitleIntro).
// Stage 0: sound gate (one tap unlocks audio). Stage 1: HERSOFT / PRESENTS with the bell chime.
// Resolves once the ident has finished so the game can start behind it.
// Skipped with ?notitle or when a debug stage is given (?stage=...), so test runs go straight in.

const CSS = `
#hersoftIdent { position: fixed; inset: 0; z-index: 9999; display: flex; align-items: center; justify-content: center; cursor: pointer;
  background: #000; transition: opacity 0.6s ease; overflow: hidden; user-select: none; -webkit-user-select: none; touch-action: manipulation; }
#hersoftIdent.hi-out { opacity: 0; pointer-events: none; }
#hersoftIdent .hi-ident { position: absolute; text-align: center; color: #e2e8f0; display: none; }
#hersoftIdent.hi-play .hi-ident { display: block; animation: hiIdent 2.6s ease both; }
#hersoftIdent .hi-brand { font-family: 'Black Han Sans', 'Arial Black', sans-serif; font-size: clamp(11px, 1.6vw, 15px); letter-spacing: 0.7em; padding-left: 0.7em;
  background: linear-gradient(90deg, #64748b, #f8fafc 45%, #fde68a 50%, #f8fafc 55%, #64748b); background-size: 300% 100%;
  -webkit-background-clip: text; background-clip: text; color: transparent; }
#hersoftIdent.hi-play .hi-brand { animation: hiSheen 2.4s ease-in-out both; }
#hersoftIdent .hi-presents { margin-top: 5px; font-size: 7px; letter-spacing: 0.7em; color: #94a3b8; font-weight: 800; font-family: system-ui, sans-serif; }
#hersoftIdent .hi-loading { position: absolute; bottom: 18%; left: 0; right: 0; text-align: center; color: #64748b; font-size: 11px; font-weight: 900;
  letter-spacing: 0.5em; opacity: 0; display: none; font-family: system-ui, sans-serif; }
#hersoftIdent.hi-play .hi-loading { display: block; animation: hiLoad 1.2s ease-in-out 2.8s infinite; }
#hersoftIdent .hi-gate { position: absolute; text-align: center; color: #e2e8f0; }
#hersoftIdent.hi-play .hi-gate { display: none; }
#hersoftIdent .hi-gate .hg-icon { font-size: 30px; opacity: 0.85; animation: hiBlink 1.6s ease-in-out infinite; }
#hersoftIdent .hi-gate .hg-main { margin-top: 8px; font-family: 'Black Han Sans', 'Arial Black', sans-serif; font-size: 15px; letter-spacing: 0.4em; padding-left: 0.4em; }
#hersoftIdent .hi-gate .hg-sub { margin-top: 4px; font-size: 10px; letter-spacing: 0.15em; color: #94a3b8; font-weight: 700; font-family: system-ui, sans-serif; }
#hersoftIdent .hi-copy { position: absolute; bottom: max(14px, env(safe-area-inset-bottom)); left: 0; right: 0; text-align: center; font-size: 10px;
  color: rgba(226,232,240,0.6); font-weight: 700; letter-spacing: 0.08em; font-family: system-ui, sans-serif; }
@keyframes hiIdent { 0% { opacity: 0; transform: scale(0.96); } 20% { opacity: 1; } 78% { opacity: 1; } 100% { opacity: 0; transform: scale(1.02); } }
@keyframes hiSheen { from { background-position: 100% 0; } to { background-position: 0 0; } }
@keyframes hiLoad { 50% { opacity: 0.9; } }
@keyframes hiBlink { 50% { opacity: 0.25; } }
`;

function longVerb(ctx, dest) {
  const len = Math.floor(ctx.sampleRate * 3.4), buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6);
  }
  const cv = ctx.createConvolver(); cv.buffer = buf;
  const wet = ctx.createGain(); wet.gain.value = 0.55;
  cv.connect(wet).connect(dest);
  return cv;
}

// Bell arpeggio that blooms into an E major add9 chord and rings out (about 3 s with the reverb tail).
function playChime(ctx, dest) {
  const t0 = ctx.currentTime + 0.02, verb = longVerb(ctx, dest);
  const out = ctx.createGain(); out.gain.value = 0.9;
  out.connect(dest); out.connect(verb);
  const bell = (f, at, dur, amp) => {
    const car = ctx.createOscillator(), mod = ctx.createOscillator(), mg = ctx.createGain(), g = ctx.createGain();
    car.type = 'sine'; mod.type = 'sine';
    car.frequency.value = f; mod.frequency.value = f * 3.5;
    mg.gain.setValueAtTime(f * 1.6, at); mg.gain.exponentialRampToValueAtTime(f * 0.05, at + dur * 0.6);
    mod.connect(mg).connect(car.frequency);
    g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(amp, at + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0005, at + dur);
    car.connect(g).connect(out);
    car.start(at); mod.start(at); car.stop(at + dur + 0.05); mod.stop(at + dur + 0.05);
  };
  [659.25, 830.61, 987.77, 1318.51, 1661.22].forEach((f, i) => bell(f, t0 + i * 0.075, 1.6, 0.11 - i * 0.008));
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 0.7;
  lp.frequency.setValueAtTime(500, t0 + 0.35); lp.frequency.exponentialRampToValueAtTime(3800, t0 + 1.2); lp.frequency.exponentialRampToValueAtTime(1200, t0 + 2.8);
  const pg = ctx.createGain();
  pg.gain.setValueAtTime(0.0001, t0 + 0.32); pg.gain.linearRampToValueAtTime(0.07, t0 + 0.6);
  pg.gain.setValueAtTime(0.07, t0 + 1.5); pg.gain.exponentialRampToValueAtTime(0.0005, t0 + 3.0);
  lp.connect(pg).connect(out);
  [329.63, 493.88, 659.25, 739.99, 830.61].forEach((f) => {
    [-6, 6].forEach((cents) => {
      const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = cents;
      o.connect(lp); o.start(t0 + 0.3); o.stop(t0 + 3.05);
    });
  });
  bell(1975.53, t0 + 0.42, 2.2, 0.06);
  bell(2637.02, t0 + 0.5, 2.0, 0.035);
  const nlen = Math.floor(ctx.sampleRate * 2.1), nbuf = ctx.createBuffer(1, nlen, ctx.sampleRate), nd = nbuf.getChannelData(0);
  for (let i = 0; i < nlen; i++) nd[i] = Math.random() * 2 - 1;
  const n = ctx.createBufferSource(); n.buffer = nbuf;
  const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 6000;
  const ng = ctx.createGain(); ng.gain.setValueAtTime(0.0001, t0 + 0.3); ng.gain.linearRampToValueAtTime(0.03, t0 + 0.55); ng.gain.exponentialRampToValueAtTime(0.0003, t0 + 2.2);
  n.connect(hp).connect(ng).connect(out); n.start(t0 + 0.3); n.stop(t0 + 2.3);
}

export function shouldSkipIdent(search = window.location.search) {
  const q = new URLSearchParams(search);
  return q.has('notitle') || q.has('stage') || !!window.__qaSkipTitle;
}

export function runHersoftIdent({ audio } = {}) {
  if (shouldSkipIdent()) return Promise.resolve();
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);
  const el = document.createElement('div');
  el.id = 'hersoftIdent';
  el.innerHTML = `
    <div class="hi-gate"><div class="hg-icon">🔊</div><div class="hg-main">TAP TO START</div><div class="hg-sub">소리를 켜고 즐기세요 · Sound on</div></div>
    <div class="hi-ident"><div class="hi-brand">HERSOFT</div><div class="hi-presents">PRESENTS</div></div>
    <div class="hi-loading">LOADING</div>
    <div class="hi-copy">© ${new Date().getFullYear()} HERSOFT</div>`;
  document.body.appendChild(el);

  return new Promise((resolve) => {
    let stage = 0, t1 = 0, finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      window.removeEventListener('keydown', onInput, true);
      el.removeEventListener('pointerdown', onInput);
      el.classList.add('hi-out');
      setTimeout(() => { el.remove(); style.remove(); }, 650);
      resolve();
    };
    const onInput = (e) => {
      if (e && e.type === 'keydown') {
        if (['Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) return;
        e.stopPropagation();
        e.preventDefault();
      }
      if (stage === 0) {
        stage = 1; t1 = performance.now();
        try { audio && audio.unlock && audio.unlock(); } catch (_) {}
        el.classList.add('hi-play');
        setTimeout(() => {
          try {
            const muted = audio && audio.isMuted && audio.isMuted();
            const ctx = audio && audio.getContext && audio.getContext();
            const dest = audio && audio.getOutput && audio.getOutput();
            if (ctx && dest && !muted) playChime(ctx, dest);
          } catch (_) {}
        }, 120);
        setTimeout(finish, 2700);
        return;
      }
      if (stage === 1 && performance.now() - t1 > 900) finish();
    };
    el.addEventListener('pointerdown', onInput);
    window.addEventListener('keydown', onInput, true);
  });
}
