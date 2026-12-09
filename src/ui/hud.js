// Top HUD (HP bar + 3 lives + Nitro gauge + Score + City chip), GO arrow, combo rank, boss weak-point bar, and 1-line hint bar.
export function createHud(getCtx) {
  const dom = {
    hpFill: document.getElementById('hpFill'),
    hpText: document.getElementById('hpText'),
    livesVal: document.getElementById('livesVal'),
    scoreVal: document.getElementById('scoreVal'),
    odFill: document.getElementById('odFill'),
    odText: document.getElementById('odText'),
    corePill: document.getElementById('corePill'),
    coreVal: document.getElementById('coreVal'),
    cityChip: document.getElementById('cityChip'),
    btnStage: document.getElementById('btnStage'),
    btnSound: document.getElementById('btnSound'),
    goBanner: document.getElementById('goBanner'),
    comboBox: document.getElementById('comboBox'),
    styleRank: document.getElementById('styleRank'),
    comboNum: document.getElementById('comboNum'),
    comboLbl: document.getElementById('comboLbl'),
    comboBarFill: document.getElementById('comboBarFill'),
    bossHud: document.getElementById('bossHud'),
    bossName: document.getElementById('bossName'),
    bossPhaseTag: document.getElementById('bossPhaseTag'),
    bossWpRow: document.getElementById('bossWpRow'),
    hintBar: document.getElementById('hintBar'),
    bSpecial: document.getElementById('bSpecial'),
    lblAtk: document.getElementById('lblAtk'),
    lblDash: document.getElementById('lblDash'),
    lblJump: document.getElementById('lblJump'),
    lblSpecial: document.getElementById('lblSpecial')
  };

  let lastHintKey = null;
  let goTimer = null;

  function updateCityChip() {
    const ctx = getCtx();
    if (!dom.cityChip || !ctx.world.stageData) return;
    const stageData = ctx.world.stageData;
    const cityMeta = ctx.data.cities && stageData.cityId ? ctx.data.cities[stageData.cityId] : null;
    const utcOffset = stageData.cityChip
      ? stageData.cityChip.utcOffset
      : (cityMeta && cityMeta.utcOffset !== null ? cityMeta.utcOffset : null);
    const cityCode = (stageData.cityChip && stageData.cityChip.city) || (cityMeta && cityMeta.cityCode) || null;

    if (cityCode && utcOffset !== null && utcOffset !== undefined) {
      const now = new Date();
      const utcMs = now.getTime() + now.getTimezoneOffset() * 60000;
      const cityDate = new Date(utcMs + utcOffset * 3600000);
      const hh = String(cityDate.getHours()).padStart(2, '0');
      const mm = String(cityDate.getMinutes()).padStart(2, '0');
      dom.cityChip.innerHTML = `${cityCode} <span class="num">${hh}:${mm}</span>`;
    } else {
      dom.cityChip.textContent = ctx.i18n.t('chip.training');
    }
  }

  function syncHud() {
    const ctx = getCtx();
    const P = ctx.player.state;
    const t = ctx.i18n.t;

    const hpPct = Math.max(0, Math.min(100, Math.round((P.hp / Math.max(1, P.maxHp)) * 100)));
    if (dom.hpFill) {
      dom.hpFill.style.width = `${hpPct}%`;
      dom.hpFill.classList.toggle('low', hpPct <= 30);
    }
    if (dom.hpText) dom.hpText.textContent = `${Math.ceil(P.hp)}`;
    if (dom.livesVal) dom.livesVal.textContent = `x${Math.max(0, P.lives)}`;
    if (dom.scoreVal) dom.scoreVal.textContent = String(P.score).padStart(6, '0');

    if (dom.corePill) {
      const totalCores = ctx.world.cores.length;
      const hasCores = totalCores > 0;
      dom.corePill.style.display = hasCores ? 'inline-flex' : 'none';
      if (hasCores && dom.coreVal) dom.coreVal.textContent = `${P.coresFound}/${totalCores}`;
    }

    const spCost = (ctx.data.moves && ctx.data.moves.special && ctx.data.moves.special.gaugeCost) || 50;
    const pct = Math.min(100, Math.floor(P.gauge));
    const spReady = pct >= spCost;
    if (dom.odFill) {
      dom.odFill.style.width = `${pct}%`;
      dom.odFill.classList.toggle('max', spReady);
    }
    if (dom.odText) dom.odText.textContent = pct >= 100 ? 'MAX' : `${pct}%`;
    if (dom.bSpecial) dom.bSpecial.classList.toggle('special-ready', spReady);

    if (dom.lblAtk) {
      const nearPickup = ctx.items && ctx.items.findNearestPickup(ctx);
      dom.lblAtk.textContent = nearPickup ? t('btn.pickup') : t('btn.attack');
    }
    if (dom.lblDash) dom.lblDash.textContent = P.heldWeapon ? t('btn.throw') : t('btn.dash');
    if (dom.lblJump) dom.lblJump.textContent = t('btn.jump');
    if (dom.lblSpecial) dom.lblSpecial.textContent = t('btn.special');
    if (dom.comboLbl) dom.comboLbl.textContent = t('combo.hit');
    if (dom.goBanner) dom.goBanner.textContent = t('hud.go');

    if (dom.btnStage) {
      dom.btnStage.textContent = ctx.world.currentStageId === 'test-room'
        ? t('top.toSeoul')
        : t('top.toTraining');
    }
    if (dom.btnSound) {
      dom.btnSound.textContent = ctx.audio.isMuted() ? t('top.mute') : t('top.sound');
    }
    updateCityChip();
  }

  function syncBossHud() {
    const ctx = getCtx();
    if (!dom.bossHud) return;
    const boss = ctx.world.boss;
    if (!boss || !boss.active || boss.defeated) {
      dom.bossHud.classList.remove('show');
      return;
    }
    dom.bossHud.classList.add('show');
    if (dom.bossName) {
      dom.bossName.textContent = boss.nameKey ? ctx.i18n.t(boss.nameKey) : '';
    }
    if (dom.bossPhaseTag) {
      dom.bossPhaseTag.textContent = boss.phase === 2 ? ctx.i18n.t('boss.phase2') : ctx.i18n.t('boss.phase1');
    }
    if (dom.bossWpRow) {
      let html = '';
      for (let i = 0; i < boss.totalWps; i++) {
        html += `<div class="wp-pip ${i < boss.aliveWpsCount ? 'alive' : ''}"></div>`;
      }
      dom.bossWpRow.innerHTML = html;
    }
  }

  function syncCombo({ combo, style }) {
    if (!dom.comboBox || !dom.comboNum) return;
    if (combo < 2) {
      dom.comboBox.classList.remove('active');
      return;
    }
    dom.comboNum.textContent = `x${combo}`;
    dom.comboBox.classList.add('active');
    if (dom.styleRank && style) {
      dom.styleRank.textContent = style.rank;
      dom.styleRank.style.color = style.color;
    }
  }

  function syncComboBar(ratio) {
    if (dom.comboBarFill) {
      dom.comboBarFill.style.width = `${Math.max(0, ratio * 100).toFixed(0)}%`;
    }
  }

  function setGoBanner(active) {
    if (!dom.goBanner) return;
    if (goTimer) {
      clearTimeout(goTimer);
      goTimer = null;
    }
    if (active) {
      dom.goBanner.textContent = getCtx().i18n.t('hud.go');
      dom.goBanner.classList.add('show');
      goTimer = setTimeout(() => {
        if (dom.goBanner) dom.goBanner.classList.remove('show');
      }, 2800);
    } else {
      dom.goBanner.classList.remove('show');
    }
  }

  function updateContextualHint(force = false) {
    const ctx = getCtx();
    const stageData = ctx.world.stageData;
    if (!dom.hintBar || !stageData || !Array.isArray(stageData.hints)) return;
    const P = ctx.player.state;

    // Dynamic Attack button label when walking over/away from pickups
    if (dom.lblAtk && ctx.items) {
      const near = ctx.items.findNearestPickup(ctx);
      const want = near ? ctx.i18n.t('btn.pickup') : ctx.i18n.t('btn.attack');
      if (dom.lblAtk.textContent !== want) dom.lblAtk.textContent = want;
    }

    const item = stageData.hints.find((h) => P.x >= h.x0 && P.x < h.x1);
    if (!item) return;
    const keyOrText = item.key || (ctx.i18n.getLang() === 'en' ? item.en : item.ko);
    if (!force && keyOrText === lastHintKey) return;
    lastHintKey = keyOrText;
    dom.hintBar.textContent = item.key ? ctx.i18n.t(item.key) : keyOrText;
  }

  function bindEvents(events) {
    events.on('hud:sync', syncHud);
    events.on('boss:sync', syncBossHud);
    events.on('hud:combo', syncCombo);
    events.on('hud:comboBar', syncComboBar);
    events.on('hud:go', setGoBanner);
    events.on('stage:loaded', () => {
      lastHintKey = null;
      if (dom.comboBox) dom.comboBox.classList.remove('active');
      setGoBanner(false);
      syncHud();
      syncBossHud();
      updateContextualHint(true);
    });
    events.on('lang:changed', () => {
      syncHud();
      syncBossHud();
      updateContextualHint(true);
    });
  }

  return {
    bindEvents,
    syncHud,
    syncBossHud,
    updateContextualHint
  };
}
