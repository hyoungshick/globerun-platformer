// Move execution driven by data/moves.json (R1 action moveset).
export function createMovesSystem(getCtx) {
  function triggerAttackComboOrDive(inp) {
    const ctx = getCtx();
    const P = ctx.player.state;
    const movesCfg = ctx.data.moves;
    if (P.slashCd > 0 || P.dashTimer > 0) return;
    P.onLadder = null;

    const diveCfg = movesCfg.diveSlam;
    if (!P.grounded && P.y - P.groundY > diveCfg.minAirHeight && !P.diveSlamming) {
      P.diveSlamming = true;
      P.vy = diveCfg.vy;
      P.vx = Math.sin(P.yaw) * diveCfg.forwardSpeed;
      P.vz = Math.cos(P.yaw) * diveCfg.forwardSpeed;
      ctx.audio.play('dash');
      return;
    }

    const tgt = ctx.hitbox.findBestTarget(ctx, 4.8);
    if (tgt) {
      P.yaw = Math.atan2(tgt.x - P.x, tgt.z - P.z);
    } else if (inp && inp.moveMag > 0.14) {
      P.yaw = Math.atan2(inp.moveX, inp.moveZ);
    }

    const slashCfg = movesCfg.slash;
    if (P.comboChainWindow > 0) {
      P.comboStep = (P.comboStep + 1) % slashCfg.steps.length;
    } else {
      P.comboStep = 0;
    }
    const step = slashCfg.steps[P.comboStep];
    const isFinisher = !!step.heavy;

    P.comboChainWindow = slashCfg.chainWindowSec;
    P.slashTimer = step.durationSec;
    P.slashDuration = step.durationSec;
    P.slashCd = step.cooldownSec;

    P.vx = Math.sin(P.yaw) * step.stepSpeed;
    P.vz = Math.cos(P.yaw) * step.stepSpeed;

    ctx.player.setSlashColor(step.colorHex);
    ctx.audio.play(isFinisher ? 'stomp' : 'slash', { combo: P.combo });

    if (isFinisher) {
      ctx.fx.spawnShockwave(P.x, P.y, P.z, 0xfde047, 3.2, 0.24);
      ctx.fx.spawnAeroWave(P.x, P.y, P.z, P.yaw, movesCfg.aeroWave);
    }

    ctx.hitbox.applyMeleeArc(ctx, {
      reach: step.reach,
      damage: step.damage,
      fx: Math.sin(P.yaw),
      fz: Math.cos(P.yaw),
      heavy: isFinisher,
      calloutKey: isFinisher ? 'popup.cyclone' : null
    });
  }

  function triggerRocketDash(inp, isOverdrive = false) {
    const ctx = getCtx();
    const P = ctx.player.state;
    const dashCfg = ctx.data.moves.dash;
    const odCfg = ctx.data.moves.overdrive;

    if (!isOverdrive && P.dashCd > 0) return;
    if (!P.grounded && !P.canAirDash && !isOverdrive) return;
    if (!P.grounded && !isOverdrive) P.canAirDash = false;

    P.onLadder = null;
    P.rollTimer = 0;
    P.diveSlamming = false;

    if (P.y - P.groundY > 0.1 && P.y - P.groundY < 1.4 && P.vy > 0) {
      P.vy = 0;
      P.y = Math.min(P.y, P.groundY + 0.32);
    } else {
      P.vy = 0;
    }

    const tgt = ctx.hitbox.findBestTarget(ctx, isOverdrive ? odCfg.softLockRange : dashCfg.softLockRange);
    if (tgt) {
      P.yaw = Math.atan2(tgt.x - P.x, tgt.z - P.z);
    } else if (inp && inp.moveMag > 0.18) {
      P.yaw = Math.atan2(inp.moveX, inp.moveZ);
    }

    P.dashDirX = Math.sin(P.yaw);
    P.dashDirZ = Math.cos(P.yaw);
    P.dashTimer = isOverdrive ? odCfg.dashDurationSec : dashCfg.durationSec;
    P.dashCd = isOverdrive ? odCfg.dashCooldownSec : dashCfg.cooldownSec;
    P.isOverdriveDash = !!isOverdrive;
    P.invulnTimer = Math.max(P.invulnTimer, P.dashTimer + 0.1);
    P.happyTimer = 0.45;

    ctx.audio.play(isOverdrive ? 'ult' : 'dash', { combo: P.combo });
    ctx.fx.spawnShockwave(P.x, P.y, P.z, isOverdrive ? 0xfacc15 : 0xf97316, isOverdrive ? 4.2 : 2.6, 0.22);
  }

  function triggerJumpPress() {
    const ctx = getCtx();
    const P = ctx.player.state;
    P.jumpBufferTimer = ctx.data.moves.jump.bufferSec;
    tryConsumeJump();
  }

  function tryConsumeJump() {
    const ctx = getCtx();
    const P = ctx.player.state;
    const jCfg = ctx.data.moves.jump;
    if (P.jumpBufferTimer <= 0) return false;

    if (P.onLadder) {
      P.onLadder = null;
      P.ladderExitCd = 0.25;
      P.vy = jCfg.ladderJumpVy;
      P.jumpsLeft = 1;
      P.jumpBufferTimer = 0;
      ctx.audio.play('jump');
      return true;
    }

    if (P.grounded || P.coyoteTimer > 0) {
      P.grounded = false;
      P.coyoteTimer = 0;
      P.jumpBufferTimer = 0;
      P.vy = jCfg.vy;
      P.jumpsLeft = 1;
      P.rollTimer = 0;
      ctx.audio.play('jump');
      ctx.fx.spawnShockwave(P.x, P.y, P.z, 0xbae6fd, 1.6, 0.18);
      return true;
    }

    if (P.jumpsLeft > 0) {
      P.jumpsLeft = 0;
      P.jumpBufferTimer = 0;
      P.vy = jCfg.doubleJumpVy;
      P.rollTimer = 0;
      P.diveSlamming = false;
      P.doubleJumpSpin = jCfg.spinSec;
      ctx.audio.play('doubleJump');
      ctx.fx.spawnShockwave(P.x, P.y, P.z, 0x38bdf8, 2.2, 0.22);
      return true;
    }
    return false;
  }

  function triggerRoll(inp) {
    const ctx = getCtx();
    const P = ctx.player.state;
    const rCfg = ctx.data.moves.roll;
    if (P.rollCd > 0 || P.rollTimer > 0) return;

    P.onLadder = null;
    P.dashTimer = 0;
    P.diveSlamming = false;

    const ov = inp && inp.rollOverride;
    if (ov && (ov.dx !== 0 || ov.dz !== 0)) {
      const l = Math.hypot(ov.dx, ov.dz);
      P.rollDirX = ov.dx / l;
      P.rollDirZ = ov.dz / l;
    } else if (inp && inp.moveMag > 0.14) {
      P.rollDirX = inp.moveX / inp.moveMag;
      P.rollDirZ = inp.moveZ / inp.moveMag;
    } else {
      P.rollDirX = Math.sin(P.yaw);
      P.rollDirZ = Math.cos(P.yaw);
    }

    P.yaw = Math.atan2(P.rollDirX, P.rollDirZ);
    P.rollTimer = rCfg.durationSec;
    P.rollCd = rCfg.cooldownSec;
    P.invulnTimer = Math.max(P.invulnTimer, rCfg.invulnSec);
    ctx.audio.play('roll');

    if (ctx.hitbox.isPlayerInsideRedTelegraph(ctx)) {
      ctx.loop.triggerSlowmo(rCfg.perfectSlowmoSec, 0.34);
      P.dashCd = 0;
      P.canAirDash = true;
      ctx.audio.play('perfectDodge');
      ctx.fx.flashScreen('perfect', 280);
      ctx.damage.addGauge(rCfg.perfectGaugeGain);
      ctx.damage.addCombo(2);
      ctx.fx.spawnShockwave(P.x, P.y, P.z, 0x38bdf8, 4.4, 0.32);
      ctx.fx.spawnPopup(P.x, P.y + 1.75, P.z, ctx.i18n.t('popup.perfectEvade'), 'dodge');
    }
  }

  function triggerOverdrive(inp) {
    const ctx = getCtx();
    const P = ctx.player.state;
    const odCfg = ctx.data.moves.overdrive;
    if (P.gauge < 100) return;

    P.gauge = 0;
    P.overdriveTimer = odCfg.auraSec;
    P.invulnTimer = 1.1;
    P.happyTimer = 1.0;
    ctx.fx.flashScreen('overdrive', 380);
    ctx.camera.shake(0.40, 0.34);
    triggerRocketDash(inp, true);
    ctx.fx.spawnShockwave(P.x, P.y, P.z, 0xfde047, 6.2, 0.4);
    ctx.fx.spawnPopup(P.x, P.y + 2.0, P.z, ctx.i18n.t('popup.hyperDash'), 'crit');
    ctx.events.emit('hud:sync');
  }

  return {
    triggerAttackComboOrDive,
    triggerRocketDash,
    triggerJumpPress,
    tryConsumeJump,
    triggerRoll,
    triggerOverdrive
  };
}
