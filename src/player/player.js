import { makeShadowDisc, buildSlashArc, buildDashCone, buildTargetReticle } from '../world/textures.js';

const SCARF_THEMES = [
  { primary: 0xf97316, secondary: 0xfffbeb },
  { primary: 0x06b6d4, secondary: 0xfef08a },
  { primary: 0xfacc15, secondary: 0xf43f5e }
];

// Player entity & movement/animation controller (reuses window.Hero.build() untouched).
export function createPlayer({ scene, save }) {
  const heroRig = new THREE.Group();
  const heroTiltPivot = new THREE.Group();
  heroTiltPivot.position.y = 0.72;
  heroRig.add(heroTiltPivot);

  const HeroRef = typeof Hero !== "undefined" ? Hero : window.Hero;
  const heroModel = HeroRef.build();
  heroModel.position.y = -0.72;
  heroModel.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  heroTiltPivot.add(heroModel);
  heroRig.scale.setScalar(1.26);
  scene.add(heroRig);

  const heroShadow = makeShadowDisc(0.75);
  scene.add(heroShadow);

  const slashArc = buildSlashArc();
  scene.add(slashArc);

  const dashCone = buildDashCone();
  scene.add(dashCone);

  const targetReticle = buildTargetReticle();
  scene.add(targetReticle);

  const P = {
    x: 0, y: 0, z: 0,
    vx: 0, vy: 0, vz: 0,
    yaw: Math.PI / 2,
    grounded: true,
    groundY: 0,
    coyoteTimer: 0,
    jumpBufferTimer: 0,
    jumpsLeft: 2,
    canAirDash: true,
    onLadder: null,
    ladderExitCd: 0,

    slashTimer: 0,
    slashDuration: 0.17,
    slashCd: 0,
    comboStep: 0,
    comboChainWindow: 0,
    diveSlamming: false,

    dashTimer: 0,
    dashCd: 0,
    dashDirX: 1,
    dashDirZ: 0,
    isOverdriveDash: false,

    rollTimer: 0,
    rollCd: 0,
    rollDirX: 1,
    rollDirZ: 0,

    invulnTimer: 0,
    hurtTimer: 0,
    happyTimer: 0,
    doubleJumpSpin: 0,

    overdriveTimer: 0,
    gauge: 40,

    maxHearts: 4,
    hearts: 4,
    tookBossHit: false,
    checkpoint: { x: 0, y: 0, z: 0 },
    lastSafePos: { x: 0, y: 0, z: 0 },

    combo: 0,
    comboTimer: 0,
    coresFound: 0,
    stageTime: 0,
    stageCleared: false
  };

  function applyScarfTheme() {
    const ud = heroModel.userData;
    if (!ud || !ud.scarfPivot) return;
    const idx = (save.state.scarfTheme || 0) % SCARF_THEMES.length;
    const th = SCARF_THEMES[idx];
    const kids = ud.scarfPivot.children;
    if (kids[0] && kids[0].material) kids[0].material.color.setHex(th.primary);
    if (kids[1] && kids[1].material) kids[1].material.color.setHex(th.primary);
    if (kids[2] && kids[2].material) kids[2].material.color.setHex(th.secondary);
  }
  applyScarfTheme();

  function cycleScarfTheme() {
    save.state.scarfTheme = ((save.state.scarfTheme || 0) + 1) % SCARF_THEMES.length;
    applyScarfTheme();
    save.persist();
  }

  function setSlashColor(hex) {
    if (slashArc.userData && slashArc.userData.outer) {
      slashArc.userData.outer.material.color.setHex(hex);
    }
  }

  function resetForStage(sp) {
    P.hearts = P.maxHearts;
    P.x = sp.x;
    P.y = sp.y;
    P.z = sp.z || 0;
    P.vx = P.vy = P.vz = 0;
    P.yaw = Math.PI / 2;
    P.grounded = true;
    P.groundY = sp.y || 0;
    P.jumpsLeft = 2;
    P.canAirDash = true;
    P.onLadder = null;
    P.dashTimer = 0;
    P.rollTimer = 0;
    P.slashTimer = 0;
    P.overdriveTimer = 0;
    P.diveSlamming = false;
    P.invulnTimer = 0;
    P.hurtTimer = 0;
    P.combo = 0;
    P.comboTimer = 0;
    P.coresFound = 0;
    P.stageTime = 0;
    P.stageCleared = false;
    P.tookBossHit = false;
    P.checkpoint = { x: sp.x, y: sp.y, z: sp.z || 0 };
    P.lastSafePos = { x: sp.x, y: sp.y, z: sp.z || 0 };
  }

  function resolveHorizontalBlockers(ctx, radius) {
    for (const s of ctx.world.solids) {
      if (s.kind === 'oneway' || s.kind === 'ramp_px') continue;
      const bottom = s.y - s.h;
      if (P.y + 0.42 < s.y && P.y + 1.5 > bottom) {
        const minX = s.x - radius, maxX = s.x + s.w + radius;
        const minZ = s.z - radius, maxZ = s.z + s.d + radius;
        if (P.x > minX && P.x < maxX && P.z > minZ && P.z < maxZ) {
          const penL = P.x - minX, penR = maxX - P.x;
          const penF = P.z - minZ, penB = maxZ - P.z;
          const m = Math.min(penL, penR, penF, penB);
          if (m === penL) { P.x = minX; P.vx = Math.min(0, P.vx); }
          else if (m === penR) { P.x = maxX; P.vx = Math.max(0, P.vx); }
          else if (m === penF) { P.z = minZ; P.vz = Math.min(0, P.vz); }
          else { P.z = maxZ; P.vz = Math.max(0, P.vz); }
        }
      }
    }

    const dashing = P.dashTimer > 0 || P.overdriveTimer > 0;
    for (const c of ctx.world.crates) {
      if (!c.alive) continue;
      const bottom = c.y - c.h;
      if (P.y + 0.25 < c.y && P.y + 1.55 > bottom) {
        const pad = dashing ? radius + 0.48 : radius;
        const minX = c.x - pad, maxX = c.x + c.w + pad;
        const minZ = c.z - pad, maxZ = c.z + c.d + pad;
        if (P.x > minX && P.x < maxX && P.z > minZ && P.z < maxZ) {
          if (dashing) {
            ctx.damage.smashCrate(c, true);
          } else {
            const penL = P.x - minX, penR = maxX - P.x;
            const penF = P.z - minZ, penB = maxZ - P.z;
            const m = Math.min(penL, penR, penF, penB);
            if (m === penL) P.x = minX;
            else if (m === penR) P.x = maxX;
            else if (m === penF) P.z = minZ;
            else P.z = maxZ;
          }
        }
      }
    }
  }

  function update(dt, nowSec, inp, ctx) {
    const movesCfg = ctx.data.moves;
    if (!P.stageCleared) P.stageTime += dt;

    if (inp.attack) ctx.moves.triggerAttackComboOrDive(inp);
    if (inp.dash) {
      if (P.gauge >= 100) ctx.moves.triggerOverdrive(inp);
      else ctx.moves.triggerRocketDash(inp, false);
    }
    if (inp.overdrive) ctx.moves.triggerOverdrive(inp);
    if (inp.jump) ctx.moves.triggerJumpPress();
    if (inp.roll) ctx.moves.triggerRoll(inp);

    if (P.slashCd > 0) P.slashCd -= dt;
    if (P.slashTimer > 0) P.slashTimer -= dt;
    if (P.comboChainWindow > 0) P.comboChainWindow -= dt;
    if (P.dashCd > 0) P.dashCd -= dt;
    if (P.rollCd > 0) P.rollCd -= dt;
    if (P.invulnTimer > 0) P.invulnTimer -= dt;
    if (P.hurtTimer > 0) P.hurtTimer -= dt;
    if (P.happyTimer > 0) P.happyTimer -= dt;
    if (P.ladderExitCd > 0) P.ladderExitCd -= dt;
    if (P.jumpBufferTimer > 0) P.jumpBufferTimer -= dt;
    if (P.doubleJumpSpin > 0) P.doubleJumpSpin -= dt;

    if (P.comboTimer > 0) {
      P.comboTimer -= dt;
      ctx.events.emit('hud:comboBar', P.comboTimer / 3.8);
      if (P.comboTimer <= 0) {
        P.combo = 0;
        ctx.events.emit('hud:combo', { combo: 0, style: ctx.damage.computeStyleRank(0) });
      }
    }

    if (P.overdriveTimer > 0) {
      P.overdriveTimer -= dt;
      if (ctx.rand() < 0.55) ctx.fx.spawnAfterimage(P.x, P.y, P.z, 0xfacc15);
      ctx.hitbox.applyRadialBurst(ctx, {
        radius: movesCfg.overdrive.auraRadius,
        crateRadius: 2.8,
        damage: movesCfg.overdrive.damage,
        calloutKey: 'popup.meteorCrash'
      });
    }

    if (!P.onLadder && P.ladderExitCd <= 0 && P.dashTimer <= 0 && P.rollTimer <= 0 && inp.moveMag > 0.25) {
      for (const ld of ctx.world.ladders) {
        if (Math.abs(P.x - ld.x) < 0.85 && Math.abs(P.z - ld.z) < 0.95) {
          if (inp.moveX > 0.25 && P.y >= ld.y0 - 0.2 && P.y < ld.y1 - 0.15) {
            P.onLadder = ld;
            P.vx = P.vy = P.vz = 0;
            P.jumpsLeft = 2;
            P.canAirDash = true;
            P.diveSlamming = false;
            break;
          }
        }
      }
    }

    const prevY = P.y;

    if (P.onLadder) {
      const ld = P.onLadder;
      P.x += (ld.x - 0.35 - P.x) * Math.min(1, dt * 12);
      P.z += (ld.z - P.z) * Math.min(1, dt * 12);
      P.yaw = Math.PI / 2;
      const climbInput = Math.abs(inp.moveZ) > Math.abs(inp.moveX) ? -inp.moveZ : inp.moveX;
      P.y += climbInput * 6.5 * dt;
      if (P.y >= ld.y1) {
        P.y = ld.y1;
        P.x = ld.x + 0.55;
        P.grounded = true;
        P.onLadder = null;
      } else if (P.y <= ld.y0) {
        P.y = ld.y0;
        P.grounded = true;
        P.onLadder = null;
        P.ladderExitCd = 0.2;
      }
    } else if (P.dashTimer > 0) {
      P.dashTimer -= dt;
      const spd = P.isOverdriveDash ? movesCfg.overdrive.speed : movesCfg.dash.speed;
      P.vx = P.dashDirX * spd;
      P.vz = P.dashDirZ * spd;
      P.vy = 0;
      P.x += P.vx * dt;
      P.z += P.vz * dt;
      if (ctx.rand() < 0.65) ctx.fx.spawnAfterimage(P.x, P.y, P.z, P.isOverdriveDash ? 0xfacc15 : 0xf97316);
    } else if (P.rollTimer > 0) {
      P.rollTimer -= dt;
      P.vx = P.rollDirX * movesCfg.roll.speed;
      P.vz = P.rollDirZ * movesCfg.roll.speed;
      P.vy -= 35 * dt;
      P.x += P.vx * dt;
      P.z += P.vz * dt;
      P.y += P.vy * dt;
      if (ctx.rand() < 0.55) ctx.fx.spawnAfterimage(P.x, P.y, P.z, 0x38bdf8);
    } else {
      const runCfg = movesCfg.run;
      const accel = P.grounded ? runCfg.groundAccel : runCfg.airAccel;
      if (!P.diveSlamming) {
        P.vx += (inp.moveX * runCfg.maxSpeed - P.vx) * Math.min(1, dt * accel);
        P.vz += (inp.moveZ * runCfg.maxSpeed - P.vz) * Math.min(1, dt * accel);
      }
      if (inp.moveMag > 0.12 && P.slashTimer <= 0) {
        const targetYaw = Math.atan2(inp.moveX, inp.moveZ);
        let diff = targetYaw - P.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        P.yaw += diff * Math.min(1, dt * 22);
      }
      P.vy -= runCfg.gravity * dt;
      P.x += P.vx * dt;
      P.z += P.vz * dt;
      P.y += P.vy * dt;
    }

    const stageData = ctx.world.stageData;
    const boss = ctx.world.boss;
    if (stageData && stageData.bounds) {
      const b = stageData.bounds;
      let minX = b.minX, maxX = b.maxX;
      if (boss && boss.active && !boss.defeated) {
        minX = Math.max(minX, boss.spec.arenaMinX || minX);
        maxX = Math.min(maxX, boss.spec.arenaMaxX || maxX);
      }
      P.x = Math.max(minX + 0.5, Math.min(maxX - 0.5, P.x));
      P.z = Math.max(b.minZ + 0.5, Math.min(b.maxZ - 0.5, P.z));
    }

    if (!P.onLadder) {
      resolveHorizontalBlockers(ctx, 0.44);

      let landed = false;
      let supportY = -Infinity;
      for (const s of ctx.world.solids) {
        if (P.x < s.x - 0.34 || P.x > s.x + s.w + 0.34 || P.z < s.z - 0.34 || P.z > s.z + s.d + 0.34) continue;
        if (s.kind === 'ramp_px') {
          const t = Math.max(0, Math.min(1, (P.x - s.x) / Math.max(0.01, s.w)));
          const rTop = (s.y - s.h) + t * s.h;
          if (P.vy <= 2.8 && P.y <= rTop + 0.3 && prevY >= rTop - 0.7) {
            if (rTop > supportY) supportY = rTop;
          }
        } else if (P.vy <= 0 && P.y <= s.y + 0.08 && prevY >= s.y - 0.6) {
          if (s.y > supportY) supportY = s.y;
        }
      }
      if (P.dashTimer <= 0 && !P.diveSlamming) {
        for (const c of ctx.world.crates) {
          if (!c.alive) continue;
          if (P.x >= c.x - 0.3 && P.x <= c.x + c.w + 0.3 && P.z >= c.z - 0.3 && P.z <= c.z + c.d + 0.3) {
            if (P.vy <= 0 && P.y <= c.y + 0.08 && prevY >= c.y - 0.5) {
              if (c.y > supportY) supportY = c.y;
            }
          }
        }
      }

      if (supportY > -Infinity) {
        P.y = supportY;
        P.vy = 0;
        landed = true;
      }

      if (landed) {
        if (P.diveSlamming) {
          const dCfg = movesCfg.diveSlam;
          P.diveSlamming = false;
          ctx.audio.play('dashHit');
          ctx.damage.hitstopAndShake(dCfg.hitstopMs, dCfg.shakeAmp);
          ctx.fx.spawnShockwave(P.x, P.y, P.z, 0x38bdf8, 4.0, 0.28);
          ctx.hitbox.applyRadialBurst(ctx, {
            radius: dCfg.shockRadius,
            crateRadius: dCfg.crateRadius,
            damage: dCfg.damage,
            calloutKey: 'popup.diveSlam'
          });
        }

        P.grounded = true;
        P.groundY = P.y;
        P.coyoteTimer = movesCfg.jump.coyoteSec;
        P.jumpsLeft = 2;
        P.canAirDash = true;
        P.lastSafePos.x = P.x;
        P.lastSafePos.y = P.y;
        P.lastSafePos.z = P.z;
        if (P.jumpBufferTimer > 0) ctx.moves.tryConsumeJump();
      } else {
        if (P.grounded) P.coyoteTimer = movesCfg.jump.coyoteSec;
        else if (P.coyoteTimer > 0) P.coyoteTimer -= dt;
        P.grounded = false;
      }

      const pitY = (stageData && stageData.bounds && stageData.bounds.pitY) || -9;
      if (P.y < pitY) {
        P.x = P.lastSafePos.x;
        P.y = P.lastSafePos.y + 0.8;
        P.z = P.lastSafePos.z;
        P.vx = P.vy = P.vz = 0;
        P.diveSlamming = false;
        ctx.damage.hurtPlayer(1.0, P.x, P.z);
      }
    }

    if (stageData && stageData.checkpoints) {
      stageData.checkpoints.forEach((cp) => {
        if (P.x >= cp.x && cp.x > P.checkpoint.x) {
          P.checkpoint = { x: cp.x, y: cp.y, z: cp.z || 0 };
          ctx.fx.spawnPopup(P.x, P.y + 1.9, P.z, ctx.i18n.t('popup.checkpoint'), 'dodge');
        }
      });
    }

    ctx.hitbox.checkPlayerVsEnemies(ctx);

    ctx.world.orbs.forEach((o) => {
      if (!o.alive) return;
      o.mesh.rotation.y += dt * 3.0;
      o.mesh.position.y = o.y + Math.sin(nowSec * 3.8 + o.x) * 0.14;
      if (Math.hypot(o.x - P.x, o.z - P.z) < 1.2 && Math.abs(o.y - (P.y + 0.8)) < 1.4) {
        o.alive = false;
        ctx.world.worldGroup.remove(o.mesh);
        ctx.damage.addGauge(movesCfg.gauge.orb);
        ctx.audio.play('orb', { combo: P.combo });
      }
    });

    ctx.world.cores.forEach((c) => {
      if (!c.alive) return;
      c.mesh.rotation.y += dt * 2.4;
      c.mesh.position.y = c.y + Math.sin(nowSec * 3.2 + c.x) * 0.18;
      if (Math.hypot(c.x - P.x, c.z - P.z) < 1.35 && Math.abs(c.y - (P.y + 0.85)) < 1.5) {
        c.alive = false;
        ctx.world.worldGroup.remove(c.mesh);
        P.coresFound++;
        ctx.damage.addGauge(movesCfg.gauge.core);
        ctx.audio.play('weakBreak');
        ctx.fx.spawnShockwave(c.x, c.y, c.z, 0xfde047, 3.4, 0.3);
        ctx.fx.spawnPopup(
          c.x, c.y + 0.7, c.z,
          ctx.i18n.t('popup.core', { cur: P.coresFound, total: ctx.world.cores.length }),
          'smash'
        );
        ctx.events.emit('hud:sync');
      }
    });

    const rp = ctx.world.respawnPad;
    if (rp) {
      rp.crystal.rotation.y += dt * 2.5;
      if (rp.cd > 0) rp.cd -= dt;
      if (rp.cd <= 0 && Math.hypot(P.x - rp.x, P.z - rp.z) < 1.5 && Math.abs(P.y - rp.y) < 1.0) {
        rp.cd = 2.8;
        ctx.world.populateDynamicEntities(stageData, ctx);
        ctx.audio.play('victory');
        ctx.fx.spawnShockwave(rp.x, rp.y, rp.z, 0x6ee7b7, 4.6, 0.34);
        ctx.fx.spawnPopup(rp.x, rp.y + 1.8, rp.z, ctx.i18n.t('popup.respawned'), 'dodge');
      }
    }

    const sp = ctx.world.stagePortal;
    if (sp) {
      sp.disc.rotation.z += dt * 2.8;
      if (Math.hypot(P.x - sp.x, P.z - sp.z) < 1.6 && Math.abs(P.y - sp.y) < 1.4) {
        ctx.world.loadStage(sp.nextLevel, ctx);
        return;
      }
    }

    const lockedTarget = ctx.hitbox.findBestTarget(ctx, 5.8);
    if (lockedTarget && (lockedTarget.kind === 'enemy' || lockedTarget.kind === 'weakpoint')) {
      targetReticle.visible = true;
      const gy = ctx.world.getSurfaceHeightAt(lockedTarget.x, lockedTarget.z, lockedTarget.y + 1.0);
      targetReticle.position.set(lockedTarget.x, (gy > -Infinity ? gy : P.groundY) + 0.05, lockedTarget.z);
      targetReticle.rotation.y = nowSec * 3.5;
      targetReticle.scale.setScalar(1 + Math.sin(nowSec * 10) * 0.09);
    } else {
      targetReticle.visible = false;
    }

    animateHeroParts(dt, nowSec, ctx);
  }

  function animateHeroParts(dt, nowSec, ctx) {
    heroRig.position.set(P.x, P.y, P.z);
    heroRig.rotation.y = P.yaw;

    const floorY = ctx.world.getSurfaceHeightAt(P.x, P.z, P.y + 0.1);
    const shY = floorY > -Infinity ? floorY : 0;
    heroShadow.position.set(P.x, shY + 0.03, P.z);
    const heightAbove = Math.max(0, P.y - shY);
    heroShadow.scale.setScalar(Math.max(0.38, 1 - heightAbove * 0.08));
    heroShadow.visible = floorY > -50;

    if (P.rollTimer > 0) {
      heroTiltPivot.rotation.x = (1 - P.rollTimer / ctx.data.moves.roll.durationSec) * Math.PI * 2;
      heroTiltPivot.rotation.y = 0;
    } else if (P.doubleJumpSpin > 0) {
      heroTiltPivot.rotation.x = (1 - P.doubleJumpSpin / ctx.data.moves.jump.spinSec) * Math.PI * 2;
      heroTiltPivot.rotation.y = 0;
    } else if (P.diveSlamming) {
      heroTiltPivot.rotation.x = 0.72;
      heroTiltPivot.rotation.y = 0;
    } else if (P.dashTimer > 0) {
      heroTiltPivot.rotation.x = 0.50;
      heroTiltPivot.rotation.y = 0;
    } else if (P.slashTimer > 0) {
      const dur = P.slashDuration || 0.17;
      const prog = 1 - P.slashTimer / dur;
      heroTiltPivot.rotation.x = 0.22;
      heroTiltPivot.rotation.y = prog * Math.PI * 2 * (P.comboStep === 1 ? -1 : 1);
    } else {
      heroTiltPivot.rotation.x += (0 - heroTiltPivot.rotation.x) * Math.min(1, dt * 16);
      heroTiltPivot.rotation.y += (0 - heroTiltPivot.rotation.y) * Math.min(1, dt * 16);
    }

    heroModel.visible = !(P.hurtTimer <= 0 && P.invulnTimer > 0 && P.rollTimer <= 0 && P.dashTimer <= 0 && Math.floor(nowSec * 24) % 2 === 0);

    const ud = heroModel.userData;
    if (!ud) return;

    const spd = Math.hypot(P.vx, P.vz);
    const running = spd > 0.7 && P.grounded;
    const cyc = Math.sin(nowSec * 18);

    if (P.onLadder) {
      const climbCyc = Math.sin(P.y * 5.2);
      if (ud.armL) { ud.armL.rotation.x = -2.1 + climbCyc * 0.55; ud.armR.rotation.x = -2.1 - climbCyc * 0.55; }
      if (ud.footL) { ud.footL.position.y = 0.14 + Math.max(0, climbCyc) * 0.14; ud.footR.position.y = 0.14 + Math.max(0, -climbCyc) * 0.14; }
    } else {
      if (ud.footL && ud.footR) {
        ud.footL.position.z = 0.14 + (running ? cyc * 0.22 : 0);
        ud.footR.position.z = 0.14 - (running ? cyc * 0.22 : 0);
        ud.footL.position.y = 0.12 + (running ? Math.max(0, -cyc) * 0.09 : 0);
        ud.footR.position.y = 0.12 + (running ? Math.max(0, cyc) * 0.09 : 0);
      }
      if (ud.armL && ud.armR) {
        if (P.slashTimer > 0) {
          ud.armL.rotation.x = -1.45;
          ud.armR.rotation.x = -1.45;
        } else if (!P.grounded) {
          ud.armL.rotation.x = -1.2;
          ud.armR.rotation.x = -1.2;
        } else {
          ud.armL.rotation.x = -0.55 - (running ? cyc * 0.7 : Math.sin(nowSec * 2.8) * 0.06);
          ud.armR.rotation.x = -0.55 + (running ? cyc * 0.7 : Math.sin(nowSec * 2.8) * 0.06);
        }
      }
    }

    if (ud.scarfPivot) {
      const wind = Math.min(1.3, spd * 0.08 + (P.dashTimer > 0 ? 0.7 : 0));
      ud.scarfPivot.rotation.x = 0.12 + wind * 0.58 + Math.sin(nowSec * 20) * (0.05 + wind * 0.13);
      ud.scarfPivot.rotation.y = Math.sin(nowSec * 13) * 0.13;
    }

    const hpRatio = P.hearts / Math.max(1, P.maxHearts);
    const Faces = (typeof Hero !== "undefined" ? Hero : window.Hero).faces;
    let face = Faces.normal;
    if (P.hurtTimer > 0) face = Faces.hurt;
    else if (P.happyTimer > 0 || P.dashTimer > 0 || P.overdriveTimer > 0) face = Faces.happy;

    if (ud.faceMat && ud.faceMat.map !== face) {
      ud.faceMat.map = face;
      ud.faceMat.needsUpdate = true;
    }
    if (ud.bandAid1) ud.bandAid1.visible = hpRatio < 0.76;
    if (ud.bandAid2) ud.bandAid2.visible = hpRatio <= 0.5;
    if (ud.hornL && ud.hornR) {
      const droop = hpRatio <= 0.4 ? 0.28 : 0;
      const bounce = running ? Math.abs(cyc) * 0.09 : Math.sin(nowSec * 3) * 0.03;
      ud.hornL.rotation.z = 0.46 + droop + bounce;
      ud.hornR.rotation.z = -0.46 - droop - bounce;
    }
    if (ud.goggleGrp) {
      ud.goggleGrp.rotation.x = P.dashTimer > 0 ? -0.10 : -0.30;
    }

    if (P.slashTimer > 0) {
      const dur = P.slashDuration || 0.17;
      const alpha = P.slashTimer / dur;
      slashArc.visible = true;
      slashArc.position.set(P.x, P.y + 0.84, P.z);
      slashArc.rotation.y = P.yaw - Math.PI / 2 + (1 - alpha) * 1.35;
      if (slashArc.userData.outer) slashArc.userData.outer.material.opacity = alpha * 0.86;
      if (slashArc.userData.core) slashArc.userData.core.material.opacity = alpha * 0.94;
      slashArc.scale.setScalar((P.comboStep === 2 ? 1.25 : 1.0) + (1 - alpha) * 0.28);
    } else {
      slashArc.visible = false;
    }

    if (P.dashTimer > 0) {
      dashCone.visible = true;
      dashCone.position.set(P.x + P.dashDirX * 0.58, P.y + 0.85, P.z + P.dashDirZ * 0.58);
      dashCone.rotation.y = P.yaw;
      dashCone.material.color.setHex(P.isOverdriveDash ? 0xfacc15 : 0xf97316);
      dashCone.material.opacity = 0.58;
    } else {
      dashCone.visible = false;
    }
  }

  return {
    state: P,
    resetForStage,
    setSlashColor,
    cycleScarfTheme,
    update
  };
}
