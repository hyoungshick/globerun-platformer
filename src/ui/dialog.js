// Lightweight radio/dialog line hook for short stage callouts (expanded in R3 city intro lines).
export function createDialog(getCtx) {
  function bindEvents(events) {
    events.on('dialog:say', ({ key, text, durationMs = 2400 }) => {
      const ctx = getCtx();
      const hintBar = document.getElementById('hintBar');
      if (!hintBar) return;
      hintBar.textContent = key ? ctx.i18n.t(key) : (text || '');
      if (durationMs > 0) {
        setTimeout(() => {
          if (ctx && ctx.hud) ctx.hud.updateContextualHint(true);
        }, durationMs);
      }
    });
  }

  return { bindEvents };
}
