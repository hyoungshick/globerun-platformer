// Belt-scroll moveset driven by data/moves.json:
// - 4-hit Bumper Knuckle combo (jab1 -> jab2 -> hook [stagger] -> uppercut [knockdown])
// - Pickup ground food / weapon; weapon swing & weapon throw
// - Jump & Jump Kick
// - Nitro Dash Ram (also triggered by Run + Attack!)
// - Special Nitro Burst (uses gauge instead of HP; breaks enemy grabs!)
export function createMovesSystem(getCtx) {
  function handleAttackButton(inp) {
    const ctx = getCtx();
    const P = ctx.player.state;
    const movesCfg = ctx.data.moves;

    if (P.downTimer > 0 || P.getupTimer > 0 || P.hurtTimer > 0 || P.specialTimer > 0) return;
    if (P.grabbedBy) {
      // Mashing attack helps shake out of enemy grab
      P.grabbedEscapeProgress += 0.24;
      return;
    }
    if (P.actionCd > 0 || P.dashTimer > 0) return;

    // 1. Holding a grabbed enemy -> Throw (if stick forward/back) or Knee strike
    if (P.grabTarget && P.grabTarget.alive) {
      if (inp && Math.abs(inp.moveX) > 0.30) {
        ctx.grab.executeThrow(Math.sign(inp.moveX));
      } else {
        ctx.grab.executeKneeStrike();
      }
      return;
    }

    // 2. Airborne -> Jump Kick!
    if (!P.grounded) {
      if (!P.jumpKicking) {
        const jk = movesCfg.jumpKick;
        if (inp && Math.abs(inp.moveX) > 0.2) P.facing = Math.sign(inp.moveX);
        P.jumpKicking = true;
        P.jumpKickHitSet = new Set();
        P.pose = 'jump_kick';
        P.vx = P.facing * jk.forwardSpeed;
        ctx.audio.play('slash', { combo: P.combo });
      }
      return;
    }

    // 3. Standing over a ground pickup (food or weapon) -> Pick up!
    if (ctx.items && ctx.items.tryPickupNearest(ctx)) {
      P.pose = 'pickup';
      P.actionTimer = 0.18;
      P.actionDuration = 0.18;
      P.actionCd = 0.16;
      P.vx = 0;
      P.vz = 0;
      return;
    }

    // 4. Running + Attack -> Nitro Dash Ram!
    if (inp && inp.running) {
      triggerDashRam(inp);
      return;
    }

    if (inp && Math.abs(inp.moveX) > 0.2) {
      P.facing = Math.sign(inp.moveX);
    }

    // 5. Holding a pickup weapon -> Weapon Swing!
    if (P.heldWeapon) {
      triggerWeaponSwing();
      return;
    }

    // 6. Unarmed 4-Hit Bumper Knuckle Combo (Jab -> Jab -> Hook -> Uppercut)
    const comboCfg = movesCfg.combo;
    if (P.comboChainWindow > 0) {
      P.comboStep = (P.comboStep + 1) % comboCfg.steps.length;
    } else {
      P.comboStep = 0;
    }
    const step = comboCfg.steps[P.comboStep];

    P.comboChainWindow = comboCfg.chainWindowSec;
    P.pose = step.pose;
    P.actionTimer = step.durationSec;
    P.actionDuration = step.durationSec;
    P.actionCd = step.cooldownSec;
    P.vx = P.facing * step.stepSpeed;
    P.vz = 0;

    ctx.player.setPunchArcColor(step.colorHex, step.knockdown ? 1.25 : 0.95);
    ctx.audio.play(step.knockdown ? 'stomp' : 'slash', { combo: P.combo });

    if (step.knockdown) {
      ctx.fx.spawnShockwave(P.x + P.facing * 0.9, P.y + 0.2, P.z, 0xfde047, 2.2, 0.20);
    }

    ctx.hitbox.applyBeltBoxHit(ctx, {
      reach: step.reach,
      depthTol: comboCfg.depthTolerance,
      damage: step.damage,
      dirX: P.facing,
      hitstunSec: step.hitstunSec,
      stagger: step.stagger,
      knockdown: step.knockdown,
      launchVy: step.launchVy || 0,
      knockback: step.knockback,
      calloutKey: step.knockdown ? 'popup.uppercut' : null,
      source: step.id
    });
  }

  function triggerWeaponSwing() {
    const ctx = getCtx();
    const P = ctx.player.state;
    const w = P.heldWeapon;
    if (!w) return;
    const wCfg = ctx.data.moves.weapon;

    P.pose = 'weapon_swing';
    P.actionTimer = wCfg.swingDurationSec;
    P.actionDuration = wCfg.swingDurationSec;
    P.actionCd = wCfg.cooldownSec;
    P.vx = P.facing * 4.2;
    P.vz = 0;

    ctx.player.setPunchArcColor(0xf97316, 1.3);
    ctx.audio.play('stomp', { combo: P.combo });

    const hitCount = ctx.hitbox.applyBeltBoxHit(ctx, {
      reach: w.cfg.reach || wCfg.reach,
      depthTol: wCfg.depthTolerance,
      damage: w.cfg.damage || 24,
      dirX: P.facing,
      hitstunSec: 0.48,
      stagger: false,
      knockdown: true,
      launchVy: 6.4,
      knockback: 3.4,
      calloutKey: 'popup.coneHit',
      source: 'weapon'
    });

    if (hitCount > 0) {
      w.durability -= 1;
      if (w.durability <= 0) {
        ctx.fx.spawnPopup(P.x + P.facing * 1.1, P.y + 1.5, P.z, ctx.i18n.t('popup.coneBreak'), 'crit');
        ctx.fx.spawnDebris(P.x + P.facing * 1.1, P.y + 0.9, P.z, [0xf97316, 0xffffff], 8, 1.0);
        ctx.player.destroyHeldWeapon();
      }
    }
  }

  function triggerDashRam(inp) {
    const ctx = getCtx();
    const P = ctx.player.state;
    const dCfg = ctx.data.moves.dash;

    if (P.downTimer > 0 || P.getupTimer > 0 || P.hurtTimer > 0 || P.grabbedBy) return;
    if (P.dashCd > 0 || P.dashTimer > 0) return;

    if (P.grabTarget) {
      ctx.grab.releaseGrab(false);
    }

    if (inp && Math.abs(inp.moveX) > 0.2) {
      P.facing = Math.sign(inp.moveX);
    }

    // If holding a weapon and pressing Dash, hurl the weapon down the street!
    if (P.heldWeapon) {
      const w = ctx.player.takeHeldWeapon();
      ctx.thrown.launchWeapon(w, {
        x: P.x + P.facing * 0.8,
        y: P.y + 0.95,
        z: P.z,
        dirX: P.facing,
        speed: ctx.data.moves.weapon.throwSpeed,
        damage: (w.cfg && w.cfg.throwDamage) || 30
      });
      ctx.pose = 'throw_fwd';
      P.pose = 'throw_fwd';
      P.actionTimer = 0.22;
      P.actionDuration = 0.22;
      P.dashCd = 0.24;
      ctx.audio.play('dash');
      return;
    }

    P.dashTimer = dCfg.durationSec;
    P.dashCd = dCfg.cooldownSec;
    P.dashHitSet = new Set();
    P.pose = 'dash';
    P.vx = P.facing * dCfg.speed;
    P.vz = (inp && inp.moveZ ? inp.moveZ * 2.2 : 0);
    P.happyTimer = 0.35;

    ctx.audio.play('dash', { combo: P.combo });
    ctx.fx.spawnShockwave(P.x, P.y + 0.05, P.z, 0xf97316, 2.2, 0.20);
  }

  function triggerJumpPress() {
    const ctx = getCtx();
    const P = ctx.player.state;
    if (P.downTimer > 0 || P.getupTimer > 0 || P.hurtTimer > 0 || P.grabbedBy) return;
    if (P.grabTarget) ctx.grab.releaseGrab(false);
    P.jumpBufferTimer = ctx.data.moves.jump.bufferSec;
    tryConsumeJump();
  }

  function tryConsumeJump() {
    const ctx = getCtx();
    const P = ctx.player.state;
    const jCfg = ctx.data.moves.jump;
    if (P.jumpBufferTimer <= 0) return false;

    if (P.grounded || P.coyoteTimer > 0) {
      P.grounded = false;
      P.coyoteTimer = 0;
      P.jumpBufferTimer = 0;
      P.vy = jCfg.vy;
      P.jumpKicking = false;
      P.actionTimer = 0;
      P.pose = 'jump';
      ctx.audio.play('jump');
      ctx.fx.spawnShockwave(P.x, 0.03, P.z, 0xbae6fd, 1.5, 0.16);
      return true;
    }
    return false;
  }

  function triggerSpecial() {
    const ctx = getCtx();
    const P = ctx.player.state;
    const spCfg = ctx.data.moves.special;

    if (P.downTimer > 0 || P.specialTimer > 0) return;
    if (P.gauge < spCfg.gaugeCost) return;

    const wasGrabbed = !!P.grabbedBy;
    if (P.grabbedBy) {
      const gEnemy = P.grabbedBy;
      P.grabbedBy = null;
      P.grabbedEscapeProgress = 0;
      if (gEnemy.alive) {
        gEnemy.holdingPlayer = false;
        gEnemy.state = 'stagger';
        gEnemy.timer = 1.2;
      }
    }
    if (P.grabTarget) {
      ctx.grab.releaseGrab(false);
    }

    P.gauge = Math.max(0, P.gauge - spCfg.gaugeCost);
    P.specialTimer = spCfg.durationSec;
    P.actionTimer = spCfg.durationSec;
    P.actionDuration = spCfg.durationSec;
    P.dashTimer = 0;
    P.hurtTimer = 0;
    P.invulnTimer = Math.max(P.invulnTimer, spCfg.invulnSec);
    P.happyTimer = 0.8;
    P.vx = 0;
    P.vz = 0;
    P.pose = 'special';

    ctx.audio.play('ult', { combo: P.combo });
    ctx.fx.flashScreen('overdrive', 300);
    ctx.damage.hitstopAndShake(spCfg.hitstopMs, spCfg.shakeAmp);
    ctx.fx.spawnShockwave(P.x, P.y + 0.08, P.z, 0xfacc15, 5.2, 0.36);
    ctx.fx.spawnDebris(P.x, P.y + 0.8, P.z, [0x38bdf8, 0xfacc15, 0xf97316], 14, 1.25);
    ctx.fx.spawnPopup(
      P.x,
      P.y + 1.95,
      P.z,
      ctx.i18n.t(wasGrabbed ? 'popup.grabBreak' : 'popup.nitroBurst'),
      'crit'
    );

    ctx.hitbox.applySpecialBurst(ctx, spCfg);
    ctx.events.emit('hud:sync');
  }

  return {
    handleAttackButton,
    triggerDashRam,
    triggerJumpPress,
    tryConsumeJump,
    triggerSpecial
  };
}
