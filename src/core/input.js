// Circular virtual thumbstick, action buttons & keyboard -> unified InputState per frame.
export function createInput({ audio, isPaused }) {
  const dom = {
    stickZone: document.getElementById('stickZone'),
    stickBase: document.getElementById('stickBase'),
    stickKnob: document.getElementById('stickKnob'),
    bAtk: document.getElementById('bAtk'),
    bDash: document.getElementById('bDash'),
    bJump: document.getElementById('bJump'),
    bRoll: document.getElementById('bRoll')
  };

  const keys = { w: false, s: false, a: false, d: false };
  let stickX = 0;
  let stickZ = 0;
  let stickPtrId = null;
  let stickOriginX = 90;
  let stickOriginY = 0;
  const STICK_MAX_R = 44;
  let lastFlickTime = 0;
  let lastFlickAngle = 0;
  let flickArmed = true;

  const actions = {
    attack: false,
    dash: false,
    jump: false,
    roll: false,
    rollOverride: null,
    overdrive: false,
    pause: false
  };

  function resetStickVisual() {
    stickPtrId = null;
    stickX = 0;
    stickZ = 0;
    if (dom.stickBase) {
      dom.stickBase.classList.remove('active');
      dom.stickBase.style.left = '';
      dom.stickBase.style.bottom = '';
      dom.stickBase.style.top = '';
    }
    if (dom.stickKnob) {
      dom.stickKnob.style.transform = 'translate3d(0px, 0px, 0px)';
    }
  }

  if (dom.stickZone && dom.stickBase && dom.stickKnob) {
    dom.stickZone.addEventListener('pointerdown', (e) => {
      if (isPaused() || stickPtrId !== null) return;
      e.preventDefault();
      audio.unlock();
      stickPtrId = e.pointerId;
      try { dom.stickZone.setPointerCapture(e.pointerId); } catch (_) {}

      const half = dom.stickBase.offsetWidth / 2 || 69;
      const cx = Math.max(half + 10, Math.min(window.innerWidth * 0.36, e.clientX));
      const cy = Math.max(window.innerHeight * 0.42, Math.min(window.innerHeight - half - 10, e.clientY));
      stickOriginX = cx;
      stickOriginY = cy;

      dom.stickBase.style.left = `${cx - half}px`;
      dom.stickBase.style.top = `${cy - half}px`;
      dom.stickBase.style.bottom = 'auto';
      dom.stickBase.classList.add('active');
      dom.stickKnob.style.transform = 'translate3d(0px, 0px, 0px)';
    });

    dom.stickZone.addEventListener('pointermove', (e) => {
      if (e.pointerId !== stickPtrId) return;
      e.preventDefault();
      const dx = e.clientX - stickOriginX;
      const dy = e.clientY - stickOriginY;
      const dist = Math.hypot(dx, dy);
      const clamped = Math.min(STICK_MAX_R, dist);
      const ang = Math.atan2(dy, dx);
      dom.stickKnob.style.transform = `translate3d(${(Math.cos(ang) * clamped).toFixed(1)}px, ${(Math.sin(ang) * clamped).toFixed(1)}px, 0px)`;

      const norm = dist / STICK_MAX_R;
      if (norm < 0.12) {
        stickX = 0;
        stickZ = 0;
        flickArmed = true;
      } else {
        const eff = Math.min(1, (norm - 0.12) / 0.88);
        stickX = Math.cos(ang) * eff;
        stickZ = Math.sin(ang) * eff;

        if (eff > 0.86 && flickArmed) {
          flickArmed = false;
          const now = performance.now();
          let aDiff = Math.abs(ang - lastFlickAngle);
          if (aDiff > Math.PI) aDiff = Math.PI * 2 - aDiff;
          if (now - lastFlickTime < 240 && aDiff < 0.72) {
            actions.roll = true;
            lastFlickTime = 0;
          } else {
            lastFlickTime = now;
            lastFlickAngle = ang;
          }
        }
      }
    });

    ['pointerup', 'pointercancel'].forEach((ev) => {
      dom.stickZone.addEventListener(ev, (e) => {
        if (e.pointerId === stickPtrId) resetStickVisual();
      });
    });
  }

  function bindActionBtn(el, key) {
    if (!el) return;
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      audio.unlock();
      el.classList.add('on');
      if (!isPaused()) actions[key] = true;
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach((ev) => {
      el.addEventListener(ev, () => el.classList.remove('on'));
    });
  }

  bindActionBtn(dom.bAtk, 'attack');
  bindActionBtn(dom.bDash, 'dash');
  bindActionBtn(dom.bJump, 'jump');
  bindActionBtn(dom.bRoll, 'roll');

  const lastKeyTap = {};
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    audio.unlock();
    const k = e.key.toLowerCase();

    if (e.key === 'Escape') {
      actions.pause = true;
      return;
    }
    if (isPaused()) return;

    const checkDoubleDir = (dirName, dx, dz) => {
      const now = performance.now();
      if (lastKeyTap[dirName] && now - lastKeyTap[dirName] < 240) {
        lastKeyTap[dirName] = 0;
        actions.roll = true;
        actions.rollOverride = { dx, dz };
      } else {
        lastKeyTap[dirName] = now;
      }
    };

    if (e.key === 'ArrowLeft' || k === 'a') { keys.a = true; checkDoubleDir('L', -1, 0); }
    if (e.key === 'ArrowRight' || k === 'd') { keys.d = true; checkDoubleDir('R', 1, 0); }
    if (e.key === 'ArrowUp' || k === 'w') { keys.w = true; checkDoubleDir('U', 0, -1); }
    if (e.key === 'ArrowDown' || k === 's') { keys.s = true; checkDoubleDir('D', 0, 1); }

    if (e.key === ' ') {
      e.preventDefault();
      const now = performance.now();
      if (lastKeyTap.space && now - lastKeyTap.space < 230) {
        lastKeyTap.space = 0;
        actions.dash = true;
      } else {
        lastKeyTap.space = now;
        actions.jump = true;
      }
    }
    if (k === 'j' || k === 'z' || e.key === 'Enter') actions.attack = true;
    if (k === 'e' || k === 'x') actions.dash = true;
    if (e.key === 'Shift' || k === 'c' || k === 'k') actions.roll = true;
    if (k === 'q' || k === 'l') actions.overdrive = true;
  });

  window.addEventListener('keyup', (e) => {
    const k = e.key.toLowerCase();
    if (e.key === 'ArrowLeft' || k === 'a') keys.a = false;
    if (e.key === 'ArrowRight' || k === 'd') keys.d = false;
    if (e.key === 'ArrowUp' || k === 'w') keys.w = false;
    if (e.key === 'ArrowDown' || k === 's') keys.s = false;
  });

  function pollFrame() {
    let mx = stickX;
    let mz = stickZ;
    const kx = (keys.d ? 1 : 0) - (keys.a ? 1 : 0);
    const kz = (keys.s ? 1 : 0) - (keys.w ? 1 : 0);
    if (kx !== 0 || kz !== 0) {
      const kl = Math.hypot(kx, kz);
      mx = kx / kl;
      mz = kz / kl;
    }
    const mag = Math.min(1, Math.hypot(mx, mz));

    const frameState = {
      moveX: mx,
      moveZ: mz,
      moveMag: mag,
      attack: actions.attack,
      dash: actions.dash,
      jump: actions.jump,
      roll: actions.roll,
      rollOverride: actions.rollOverride,
      overdrive: actions.overdrive,
      pause: actions.pause
    };

    actions.attack = false;
    actions.dash = false;
    actions.jump = false;
    actions.roll = false;
    actions.rollOverride = null;
    actions.overdrive = false;
    actions.pause = false;

    return frameState;
  }

  return {
    pollFrame,
    resetStickVisual
  };
}
