// Centralized damage, HP bar, 3 lives, score, rank, knockback, hitstop, and gauge routing.
export function createDamageSystem(getCtx) {
  function hitstopAndShake(ms = 70, amp = 0.34) {
    const ctx = getCtx();
    ctx.loop.triggerHitstop(ms);
    ctx.camera.shake(amp, 0.24);
  }

  function computeStyleRank(combo) {
    if (combo >= 18) return { rank: 'SS', color: '#fb7185' };
    if (combo >= 12) return { rank: 'S', color: '#fde047' };
    if (combo >= 7) return { rank: 'A', color: '#f97316' };
    if (combo >= 4) return { rank: 'B', color: '#38bdf8' };
    return { rank: 'C', color: '#7dd3fc' };
  }

  function computeStageRank(score, tookBossHit) {
    if (score >= 4500 && !tookBossHit) return 'SS';
    if (score >= 3200) return 'S';
    if (score >= 2000) return 'A';
    if (score >= 1000) return 'B';
    return 'C';
  }

  function addScore(points) {
    if (!points) return;
    const ctx = getCtx();
    const P = ctx.player.state;
    const bonusMult = 1 + Math.min(1.0, Math.floor(P.combo / 5) * 0.15);
    P.score += Math.round(points * bonusMult);
    ctx.events.emit('hud:sync');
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
    const spCost = (ctx.data.moves.special && ctx.data.moves.special.gaugeCost) || 50;
    const prev = P.gauge;
    P.gauge = Math.min(100, P.gauge + amount);
    if (prev < spCost && P.gauge >= spCost) {
      ctx.fx.spawnPopup(P.x, P.y + 1.85, P.z, ctx.i18n.t('popup.specialReady'), 'smash');
    }
    ctx.events.emit('hud:sync');
  }

  function healPlayer(amount, labelText) {
    const ctx = getCtx();
    const P = ctx.player.state;
    P.hp = Math.min(P.maxHp, P.hp + amount);
    if (labelText) {
      ctx.fx.spawnPopup(P.x, P.y + 1.75, P.z, labelText, 'dodge');
    }
    ctx.fx.spawnShockwave(P.x, 0.05, P.z, 0x4ade80, 2.0, 0.22);
    ctx.events.emit('hud:sync');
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

  function hurtPlayer(amount, srcX, _srcZ, opts = {}) {
    const ctx = getCtx();
    const P = ctx.player.state;
    if (ctx.debug.god) return;
    if (!opts.dot && (P.invulnTimer > 0 || P.downTimer > 0 || P.specialTimer > 0)) return;

    // Release player's active grab and drop held weapon when hit!
    if (P.grabTarget) {
      ctx.grab.releaseGrab(false);
    }
    if (P.heldWeapon) {
      ctx.player.dropHeldWeaponToStreet(ctx);
    }

    const dmg = amount !== undefined ? amount : 10;
    P.hp = Math.max(0, P.hp - dmg);
    addGauge(opts.dot ? 4 : (ctx.data.moves.gauge.hurtGain || 16));

    if (!opts.dot) {
      P.combo = 0;
      ctx.events.emit('hud:combo', { combo: 0, style: computeStyleRank(0) });
      ctx.audio.play('hurt');
      ctx.fx.flashScreen('hurt', 240);
      ctx.camera.shake(0.32, 0.22);

      const dir = P.x >= (srcX !== undefined ? srcX : P.x - 1) ? 1 : -1;
      if (opts.knockdown) {
        P.downTimer = 0.72;
        P.invulnTimer = 1.25;
        P.vx = dir * 5.8;
        P.vy = 5.4;
        P.grounded = false;
      } else {
        P.hurtTimer = 0.28;
        P.invulnTimer = 0.65;
        P.vx = dir * 3.8;
      }
    }

    if (ctx.world.boss && ctx.world.boss.active) {
      P.tookBossHit = true;
    }

    if (P.hp <= 0) {
      if (P.grabbedBy) {
        P.grabbedBy.holdingPlayer = false;
        P.grabbedBy = null;
      }
      P.lives -= 1;
      if (P.lives > 0) {
        P.hp = P.maxHp;
        P.downTimer = 0.80;
        P.hurtTimer = 0;
        P.invulnTimer = 2.0;
        P.vy = 6.2;
        P.grounded = false;
        ctx.fx.spawnShockwave(P.x, 0.06, P.z, 0xfb7185, 3.8, 0.30);
        ctx.fx.spawnPopup(P.x, P.y + 1.85, P.z, ctx.i18n.t('popup.lifeLost'), 'crit');
      } else {
        if (ctx.encounters) ctx.encounters.recordFailure(ctx);
        ctx.events.emit('player:gameover');
      }
    }

    ctx.events.emit('hud:sync');
  }

  return {
    hitstopAndShake,
    computeStyleRank,
    computeStageRank,
    addScore,
    addCombo,
    addGauge,
    healPlayer,
    hitEnemy,
    hitBoss,
    hurtPlayer
  };
}
