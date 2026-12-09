// Auto-grab on contact with a staggered enemy, knee strikes, and forward/backward throws.
export function createGrabSystem(getCtx) {
  function tryAutoGrab(inp) {
    const ctx = getCtx();
    const P = ctx.player.state;
    const gCfg = ctx.data.moves.grab;
    if (P.grabTarget || P.grabbedBy || !P.grounded) return false;
    if (P.actionTimer > 0 || P.dashTimer > 0 || P.specialTimer > 0 || P.hurtTimer > 0 || P.downTimer > 0) {
      return false;
    }
    // Only auto-grab when player is actively walking/pushing toward or touching a staggered foe
    if (!inp || inp.moveMag < 0.12) return false;

    for (const e of ctx.world.enemies) {
      if (!e.alive || !e.grabbable || e.state !== 'stagger') continue;
      const dx = e.x - P.x;
      const dz = Math.abs(e.z - P.z);
      if (Math.abs(dx) <= gCfg.autoRangeX && dz <= gCfg.autoRangeZ) {
        P.facing = dx >= 0 ? 1 : -1;
        P.yaw = P.facing > 0 ? Math.PI / 2 : -Math.PI / 2;
        P.grabTarget = e;
        P.grabTimer = gCfg.holdDurationSec;
        P.grabKnees = 0;
        P.vx = 0;
        P.vz = 0;
        P.pose = 'grab';

        e.state = 'grabbed';
        e.dangerZone = null;
        if (ctx.director) ctx.director.releaseAttackToken(e);
        e.x = P.x + P.facing * gCfg.holdOffsetX;
        e.z = P.z;
        e.y = 0;
        e.facing = -P.facing;

        ctx.audio.play('click');
        ctx.fx.spawnPopup(e.x, e.y + 1.65, e.z, ctx.i18n.t('popup.grab'), 'dodge');
        ctx.events.emit('hud:sync');
        return true;
      }
    }
    return false;
  }

  function updateHeldEnemy(dt) {
    const ctx = getCtx();
    const P = ctx.player.state;
    const e = P.grabTarget;
    if (!e) return;

    if (!e.alive || e.state !== 'grabbed') {
      P.grabTarget = null;
      return;
    }

    P.grabTimer -= dt;
    const holdOff = ctx.data.moves.grab.holdOffsetX;
    e.x = P.x + P.facing * holdOff;
    e.z = P.z;
    e.y = 0;
    e.facing = -P.facing;

    if (P.grabTimer <= 0) {
      releaseGrab(true);
    }
  }

  function releaseGrab(pushAway = false) {
    const ctx = getCtx();
    const P = ctx.player.state;
    const e = P.grabTarget;
    P.grabTarget = null;
    P.grabTimer = 0;
    if (e && e.alive && e.state === 'grabbed') {
      e.state = 'recover';
      e.timer = 0.45;
      if (pushAway) {
        e.x += P.facing * 0.55;
        ctx.belt.clampEntity(e);
      }
    }
    ctx.events.emit('hud:sync');
  }

  function executeKneeStrike() {
    const ctx = getCtx();
    const P = ctx.player.state;
    const gCfg = ctx.data.moves.grab;
    const e = P.grabTarget;
    if (!e || !e.alive) {
      P.grabTarget = null;
      return;
    }

    P.grabKnees += 1;
    P.actionTimer = gCfg.kneeDurationSec;
    P.actionDuration = gCfg.kneeDurationSec;
    P.actionCd = gCfg.kneeDurationSec * 0.9;
    P.pose = 'knee';

    const finishKnockdown = P.grabKnees >= gCfg.maxKnees || e.hp - gCfg.kneeDamage <= 0;
    if (finishKnockdown) {
      P.grabTarget = null;
    }

    ctx.audio.play('stomp', { combo: P.combo });
    ctx.damage.hitEnemy(e, {
      damage: gCfg.kneeDamage,
      dirX: P.facing,
      dirZ: 0,
      knockdown: finishKnockdown,
      keepGrabbed: !finishKnockdown,
      calloutKey: 'popup.knee',
      source: 'knee'
    });
    ctx.events.emit('hud:sync');
  }

  function executeThrow(throwDir) {
    const ctx = getCtx();
    const P = ctx.player.state;
    const gCfg = ctx.data.moves.grab;
    const e = P.grabTarget;
    if (!e || !e.alive) {
      P.grabTarget = null;
      return;
    }

    const dir = throwDir >= 0 ? 1 : -1;
    const isBackThrow = dir !== P.facing;
    P.grabTarget = null;
    P.grabTimer = 0;

    P.pose = isBackThrow ? 'throw_back' : 'throw_fwd';
    P.actionTimer = gCfg.throwDurationSec;
    P.actionDuration = gCfg.throwDurationSec;
    P.actionCd = gCfg.throwDurationSec;
    P.invulnTimer = Math.max(P.invulnTimer, 0.32);

    ctx.audio.play('dashHit', { combo: P.combo });
    ctx.damage.addCombo(1);
    ctx.damage.addScore(150);
    ctx.damage.addGauge(ctx.data.moves.gauge.heavyHit);
    ctx.fx.spawnPopup(P.x, P.y + 1.85, P.z, ctx.i18n.t('popup.throw'), 'smash');

    ctx.thrown.launchEnemy(e, {
      dirX: dir,
      speed: gCfg.throwSpeed,
      vy: gCfg.throwVy,
      landingDamage: gCfg.throwDamage,
      collisionDamage: gCfg.collisionDamage,
      depthTol: gCfg.collisionDepthTol
    });
    ctx.events.emit('hud:sync');
  }

  return {
    tryAutoGrab,
    updateHeldEnemy,
    releaseGrab,
    executeKneeStrike,
    executeThrow
  };
}
