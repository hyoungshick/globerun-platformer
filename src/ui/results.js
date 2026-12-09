// Stage clear 3-star victory modal (displays exact clearTime === saved bestTime).
export function createResults(getCtx, menus) {
  const victoryModal = document.getElementById('victoryModal');
  const vicTitle = document.getElementById('vicTitle');
  const vicStars = document.getElementById('vicStars');
  const vicSummary = document.getElementById('vicSummary');

  let lastPayload = null;

  function renderPayload(payload) {
    if (!payload) return;
    const ctx = getCtx();
    const t = ctx.i18n.t;

    if (vicTitle) vicTitle.textContent = t('victory.title');
    if (vicStars) {
      let sHtml = '';
      for (let i = 1; i <= 3; i++) {
        sHtml += `<span class="${i <= payload.stars ? 'earned' : 'missed'}">★</span>`;
      }
      vicStars.innerHTML = sHtml;
    }
    if (vicSummary) {
      const timeStr = Number(payload.clearTime).toFixed(1);
      const bestStr = Number(payload.bestTime).toFixed(1);
      vicSummary.innerHTML = t('victory.summary', {
        time: timeStr,
        best: bestStr,
        cores: payload.coresFound,
        totalCores: payload.totalCores
      });
    }
  }

  function open(payload) {
    lastPayload = payload;
    menus.setPaused(true);
    renderPayload(payload);
    if (victoryModal) victoryModal.classList.add('open');
  }

  function init(events) {
    events.on('stage:victory', open);
    events.on('lang:changed', () => {
      if (victoryModal && victoryModal.classList.contains('open') && lastPayload) {
        renderPayload(lastPayload);
      }
    });

    const btnReplay = document.getElementById('btnVicReplay');
    if (btnReplay) {
      btnReplay.addEventListener('click', () => {
        const ctx = getCtx();
        ctx.audio.play('click');
        menus.closeAllModals();
        ctx.world.loadStage('seoul-gwanghwamun', ctx);
      });
    }

    const btnTraining = document.getElementById('btnVicTraining');
    if (btnTraining) {
      btnTraining.addEventListener('click', () => {
        const ctx = getCtx();
        ctx.audio.play('click');
        menus.closeAllModals();
        ctx.world.loadStage('test-room', ctx);
      });
    }
  }

  return {
    init,
    open
  };
}
