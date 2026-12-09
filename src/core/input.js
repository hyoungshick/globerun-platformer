// 8-direction stick (double-push in same direction to Run), 4 action buttons (Attack, Jump, Dash, Special) & keyboard.
export function createInput({ audio, isPaused }) {
  const dom = {
    stickZone: document.getElementById('stickZone'),
    stickBase: document.getElementById('stickBase'),
    stickKnob: document.getElementById('stickKnob'),
    bAtk: document.getElementById('bAtk'),
    bDash: document.getElementById('bDash'),
    bJump: document.getElementById('bJump'),
    bSpecial: document.getElementById('bSpecial')
  };

  const keys = { w: false, s: false, a: false, d: false };
  let stickX = 0;
  let stickZ = 0;
  let stickPtrId = null;
  let stickOriginX = 90;
  let stickOriginY = 0;
  const STICK_MAX_R = 44;

  // Double-push / double-tap run state
  let runActive = false;
  let runDirX = 0;
  let lastStickSector = 0;
  let lastStickPushTime = 0;
  let stickReturnedNeutral = true;
  const lastKeyTap = { L: 0, R: 0 };

  const actions = {
    attack: false,
    dash: false,
    jump: false,
    special: false,
    pause: false,
    mashCount: 0
  };

  function resetStickVisual() {
    stickPtrId = null;
    stickX = 0;
    stickZ = 0;
    runActive = false;
    stickReturnedNeutral = true;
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
      if (norm < 0.16) {
        stickX = 0;
        stickZ = 0;
        if (!stickReturnedNeutral) actions.mashCount++;
        stickReturnedNeutral = true;
        runActive = false;
      } else {
        // Snap angle cleanly to 8 directions while preserving analog speed feel
        const octant = Math.round(ang / (Math.PI / 4));
        const snappedAng = octant * (Math.PI / 4);
        const eff = Math.min(1, (norm - 0.16) / 0.84);
        stickX = Math.cos(snappedAng) * eff;
        stickZ = Math.sin(snappedAng) * eff;

        if (eff > 0.72 && stickReturnedNeutral) {
          stickReturnedNeutral = false;
          actions.mashCount++;
          const horizSign = Math.abs(stickX) > 0.35 ? Math.sign(stickX) : 0;
          const sector = octant;
          const now = performance.now();
          if (now - lastStickPushTime < 280 && (sector === lastStickSector || (horizSign !== 0 && horizSign === runDirX))) {
            runActive = true;
            runDirX = horizSign;
            lastStickPushTime = 0;
          } else {
            lastStickPushTime = now;
            lastStickSector = sector;
            runDirX = horizSign;
          }
        }
      }
    });

    ['pointerup', 'pointercancel'].forEach((ev) => {
      dom.stickZone.addEventListener(ev, (e) => {
        if (e.pointerId === stickPtrId) {
          stickPtrId = null;
          stickX = 0;
          stickZ = 0;
          runActive = false;
          stickReturnedNeutral = true;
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
      });
    });
  }

  function bindActionBtn(el, key) {
    if (!el) return;
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      audio.unlock();
      el.classList.add('on');
      if (!isPaused()) {
        actions[key] = true;
        actions.mashCount++;
      }
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach((ev) => {
      el.addEventListener(ev, () => el.classList.remove('on'));
    });
  }

  bindActionBtn(dom.bAtk, 'attack');
  bindActionBtn(dom.bDash, 'dash');
  bindActionBtn(dom.bJump, 'jump');
  bindActionBtn(dom.bSpecial, 'special');

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    audio.unlock();
    const k = e.key.toLowerCase();

    if (e.key === 'Escape') {
      actions.pause = true;
      return;
    }
    if (isPaused()) return;
    actions.mashCount++;

    const checkDoubleDir = (dirKey, sign) => {
      const now = performance.now();
      if (lastKeyTap[dirKey] && now - lastKeyTap[dirKey] < 270) {
        runActive = true;
        runDirX = sign;
        lastKeyTap[dirKey] = 0;
      } else {
        lastKeyTap[dirKey] = now;
      }
    };

    if (e.key === 'ArrowLeft' || k === 'a') { keys.a = true; checkDoubleDir('L', -1); }
    if (e.key === 'ArrowRight' || k === 'd') { keys.d = true; checkDoubleDir('R', 1); }
    if (e.key === 'ArrowUp' || k === 'w') { keys.w = true; }
    if (e.key === 'ArrowDown' || k === 's') { keys.s = true; }

    if (k === 'j' || k === 'z' || e.key === 'Enter') actions.attack = true;
    if (k === 'k' || e.key === ' ') {
      e.preventDefault();
      actions.jump = true;
    }
    if (k === 'e' || k === 'x') actions.dash = true;
    if (k === 'l' || k === 'q' || e.key === 'Shift') actions.special = true;
  });

  window.addEventListener('keyup', (e) => {
    const k = e.key.toLowerCase();
    if (e.key === 'ArrowLeft' || k === 'a') { keys.a = false; if (!keys.d && stickPtrId === null) runActive = false; }
    if (e.key === 'ArrowRight' || k === 'd') { keys.d = false; if (!keys.a && stickPtrId === null) runActive = false; }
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
    if (mag < 0.1) runActive = false;
    if (runActive && runDirX !== 0 && mx !== 0 && Math.sign(mx) !== runDirX) {
      runActive = false;
    }

    const frameState = {
      moveX: mx,
      moveZ: mz,
      moveMag: mag,
      running: runActive && mag > 0.25,
      attack: actions.attack,
      dash: actions.dash,
      jump: actions.jump,
      special: actions.special,
      pause: actions.pause,
      mashCount: actions.mashCount
    };

    actions.attack = false;
    actions.dash = false;
    actions.jump = false;
    actions.special = false;
    actions.pause = false;
    actions.mashCount = 0;

    return frameState;
  }

  return {
    pollFrame,
    resetStickVisual
  };
}
