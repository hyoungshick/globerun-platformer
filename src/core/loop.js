// Fixed/clamped timestep loop with hitstop and slow-motion time scaling.
export function createLoop({ onUpdate, onHitstopTick, onRender, debug }) {
  let hitstopTimer = 0;
  let slowmoTimer = 0;
  let slowmoFactor = 0.34;
  let clockSec = 0;
  let running = false;
  let lastNow = 0;

  function triggerHitstop(ms) {
    hitstopTimer = Math.max(hitstopTimer, (ms || 75) / 1000);
  }

  function triggerSlowmo(sec, factor = 0.34) {
    slowmoTimer = Math.max(slowmoTimer, sec);
    slowmoFactor = factor;
  }

  function resetTimers() {
    hitstopTimer = 0;
    slowmoTimer = 0;
  }

  function frame(now) {
    if (!running) return;
    const rawDt = Math.min(0.035, Math.max(0.001, (now - lastNow) / 1000));
    lastNow = now;

    if (debug) debug.tickFps(rawDt);

    if (hitstopTimer > 0) {
      hitstopTimer -= rawDt;
      if (onHitstopTick) onHitstopTick(rawDt * 0.15, clockSec);
    } else {
      let dt = rawDt;
      if (slowmoTimer > 0) {
        slowmoTimer -= rawDt;
        dt *= slowmoFactor;
      }
      clockSec += dt;
      onUpdate(dt, clockSec, rawDt);
    }

    onRender();
    requestAnimationFrame(frame);
  }

  function start() {
    if (running) return;
    running = true;
    lastNow = performance.now();
    requestAnimationFrame(frame);
  }

  return {
    start,
    triggerHitstop,
    triggerSlowmo,
    resetTimers,
    getClockSec: () => clockSec
  };
}
