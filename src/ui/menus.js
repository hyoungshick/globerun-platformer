// Top-bar controls, pause overlay, continue modal (on 0 lives), language toggle, and scarf theme cycling.
export function createMenus(getCtx) {
  const pauseModal = document.getElementById('pauseModal');
  const victoryModal = document.getElementById('victoryModal');
  const continueModal = document.getElementById('continueModal');
  const btnStage = document.getElementById('btnStage');
  const btnSound = document.getElementById('btnSound');
  const btnPause = document.getElementById('btnPause');

  let paused = false;

  function isPaused() {
    return paused;
  }

  function setPaused(val) {
    paused = !!val;
    const ctx = getCtx();
    if (ctx && ctx.input) ctx.input.resetStickVisual();
  }

  function closeAllModals() {
    [pauseModal, victoryModal, continueModal].forEach((m) => m && m.classList.remove('open'));
    setPaused(false);
  }

  function togglePause() {
    if ((victoryModal && victoryModal.classList.contains('open')) ||
        (continueModal && continueModal.classList.contains('open'))) {
      return;
    }
    setPaused(!paused);
    if (pauseModal) pauseModal.classList.toggle('open', paused);
    const ctx = getCtx();
    if (ctx && ctx.audio) ctx.audio.play('click');
  }

  function openContinueModal() {
    setPaused(true);
    refreshStaticTranslations();
    if (continueModal) continueModal.classList.add('open');
  }

  function refreshStaticTranslations() {
    const ctx = getCtx();
    if (!ctx) return;
    document.documentElement.lang = ctx.i18n.getLang();
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (key) el.textContent = ctx.i18n.t(key);
    });
  }

  function init(events) {
    if (events) {
      events.on('player:gameover', openContinueModal);
    }

    const bindClick = (elOrId, fn) => {
      const el = typeof elOrId === 'string' ? document.getElementById(elOrId) : elOrId;
      if (el) el.addEventListener('click', fn);
    };

    bindClick(btnStage, () => {
      const ctx = getCtx();
      ctx.audio.unlock();
      ctx.audio.play('click');
      closeAllModals();
      const next = ctx.world.currentStageId === 'test-room' ? 'seoul-gwanghwamun' : 'test-room';
      ctx.world.loadStage(next, ctx);
    });

    bindClick(btnSound, () => {
      const ctx = getCtx();
      ctx.audio.unlock();
      ctx.audio.toggleMute();
      ctx.events.emit('hud:sync');
    });

    bindClick(btnPause, () => {
      const ctx = getCtx();
      ctx.audio.unlock();
      togglePause();
    });

    bindClick('btnResume', () => {
      const ctx = getCtx();
      ctx.audio.play('click');
      closeAllModals();
    });

    bindClick('btnRestartStage', () => {
      const ctx = getCtx();
      ctx.audio.play('click');
      closeAllModals();
      ctx.world.loadStage(ctx.world.currentStageId, ctx);
    });

    bindClick('btnScarfColor', () => {
      const ctx = getCtx();
      ctx.player.cycleScarfTheme();
      ctx.audio.play('orb');
    });

    bindClick('btnToggleLang', () => {
      const ctx = getCtx();
      const nextLang = ctx.i18n.getLang() === 'en' ? 'ko' : 'en';
      ctx.i18n.setLang(nextLang);
      ctx.save.state.lang = nextLang;
      ctx.save.persist();
      ctx.audio.play('click');
      refreshStaticTranslations();
      ctx.events.emit('lang:changed', nextLang);
    });

    bindClick('btnContinueAccept', () => {
      const ctx = getCtx();
      ctx.audio.play('click');
      closeAllModals();
      ctx.player.continueFromCheckpoint(ctx);
      if (ctx.encounters && ctx.encounters.isActive()) {
        ctx.encounters.restartCurrentEncounter(ctx);
      }
    });

    bindClick('btnContinueRestart', () => {
      const ctx = getCtx();
      ctx.audio.play('click');
      closeAllModals();
      ctx.world.loadStage(ctx.world.currentStageId, ctx);
    });

    refreshStaticTranslations();
  }

  return {
    init,
    isPaused,
    setPaused,
    togglePause,
    closeAllModals,
    refreshStaticTranslations
  };
}
