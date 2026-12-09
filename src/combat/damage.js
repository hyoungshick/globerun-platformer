// Centralized damage, knockback, hitstop, screen shake, combo, rank and gauge routing.
export function createDamageSystem(getCtx) {
  function hitstopAndShake(ms = 75, amp = 0.36) {
    const ctx = getCtx();
    ctx.loop.triggerHitstop(ms);
    ctx.camera.shake(amp, 0.25);
  }

  function computeStyleRank(combo) {
    if (combo >= 18) return { rank: 'SS', color: '#fb7185' };
    if (combo >= 12) return { rank: 'S', color: '#fde047' };
    if (combo >= 7) return { rank: 'A', color: '#f97316' };
    if (combo >= 4) return { rank: 'B', color: '#38bdf8' };
    return { rank: 'C', color: '#7dd3fc' };
  }

  function addCombo(n = 1) {
    const ctx = getCtx();
    const P = ctx.player.state;
    P.combo += n;
    P.comboTimer = 3.8;
    ctx.events.emit('hud:combo', { combo: P.combo, style: computeStyleRank(P.combo) });
  }

  function addGauge(amount) {
    const ctx = getCtx();
    const P = ctx.player.state;
    const prev = P.gauge;
    P.gauge = Math.min(100, P.gauge + amount);
    if (prev < 100 && P.gauge >= 100) {
      ctx.fx.spawnPopup(P.x, P.y + 1.85, P.z, ctx.i18n.t('popup.overdriveMax'), 'smash');
    }
    ctx.events.emit('hud:sync');
  }

  function smashCrate(c, heavy = false) {
    if (!c.alive) return;
    const ctx = getCtx();
    c.alive = false;
    ctx.world.worldGroup.remove(c.mesh);
    ctx.audio.play('crate', { combo: ctx.player.state.combo });
    if (heavy) hitstopAndShake(66, 0.28);
    ctx.fx.spawnDebris(c.cx, c.cy, c.cz, [0xf59e0b, 0x92400e, 0xfef08a], 10, 1.05);
    addGauge(ctx.data.moves.gauge.crate);
    addCombo(1);
  }

  function hitEnemy(enemy, hit) {
    if (!enemy || !enemy.alive) return;
    const ctx = getCtx();
    if (enemy.module && enemy.module.onHit) {
      enemy.module.onHit(enemy, hit, ctx);
    }
  }

  function hitBoss(boss, hit) {
    if (!boss || boss.defeated) return;
    const ctx = getCtx();
    if (ctx.world.bossModule && ctx.world.bossModule.onHit) {
      ctx.world.bossModule.onHit(boss, hit, ctx);
    }
  }

  function hurtPlayer(amount, srcX, srcZ) {
    const ctx = getCtx();
    const P = ctx.player.state;
    if (ctx.debug.god) return;
    if (P.invulnTimer > 0 || P.rollTimer > 0 || P.overdriveTimer > 0) return;

    P.invulnTimer = 1.1;
    P.hurtTimer = 0.5;
    P.diveSlamming = false;
    P.combo = 0;
    ctx.events.emit('hud:combo', { combo: 0, style: computeStyleRank(0) });
    ctx.audio.play('hurt');
    ctx.fx.flashScreen('hurt', 280);
    ctx.camera.shake(0.36, 0.26);

    const dx = P.x - (srcX !== undefined ? srcX : P.x - 1);
    const dz = P.z - (srcZ !== undefined ? srcZ : P.z);
    const d = Math.max(0.01, Math.hypot(dx, dz));
    P.vx = (dx / d) * 9.0;
    P.vz = (dz / d) * 9.0;
    P.vy = 6.5;
    P.grounded = false;

    if (ctx.world.currentStageId === 'test-room') {
      P.hearts = Math.max(1, P.hearts - (amount || 0.5));
      ctx.fx.spawnPopup(P.x, P.y + 1.6, P.z, ctx.i18n.t('popup.tapDodge'), 'crit');
    } else {
      P.hearts = Math.max(0, P.hearts - (amount || 0.5));
      if (ctx.world.boss && ctx.world.boss.active) P.tookBossHit = true;
      if (P.hearts <= 0) {
        P.hearts = P.maxHearts;
        P.x = P.checkpoint.x;
        P.y = P.checkpoint.y + 0.5;
        P.z = P.checkpoint.z;
        P.vx = P.vy = P.vz = 0;
        ctx.fx.spawnPopup(P.x, P.y + 1.8, P.z, ctx.i18n.t('popup.checkpointRespawn'), 'dodge');
      }
    }
    ctx.events.emit('hud:sync');
  }

  return {
    hitstopAndShake,
    computeStyleRank,
    addCombo,
    addGauge,
    smashCrate,
    hitEnemy,
    hitBoss,
    hurtPlayer
  };
}
