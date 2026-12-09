import { makeShadowDisc, buildPunchArc, buildDashCone } from '../world/textures.js';
import { applyHeroSideStoryGear } from './gear.js';
import { createPoseAnimator } from './pose-anim.js';

const SCARF_THEMES = [
  { primary: 0xf97316, secondary: 0xfffbeb },
  { primary: 0x06b6d4, secondary: 0xfef08a },
  { primary: 0xfacc15, secondary: 0xf43f5e }
];

// Belt-scroll player entity & state machine (reuses Hero.build() untouched + gear.js + pose-anim.js).
export function createPlayer({ scene, save }) {
  const heroRig = new THREE.Group();
  const heroTiltPivot = new THREE.Group();
  heroTiltPivot.position.y = 0.72;
  heroRig.add(heroTiltPivot);

  const HeroRef = typeof Hero !== 'undefined' ? Hero : window.Hero;
  const heroModel = HeroRef.build();
  heroModel.position.y = -0.72;
  heroModel.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  const gear = applyHeroSideStoryGear(heroModel);
  heroTiltPivot.add(heroModel);
  heroRig.scale.setScalar(1.24);
  scene.add(heroRig);

  const heroShadow = makeShadowDisc(0.76);
  scene.add(heroShadow);

  const punchArc = buildPunchArc();
  scene.add(punchArc);

  const dashCone = buildDashCone();
  scene.add(dashCone);

  const poseAnim = createPoseAnimator();

  const P = {
    x: 0, y: 0, z: 0,
    vx: 0, vy: 0, vz: 0,
    facing: 1,
    yaw: Math.PI / 2,
    grounded: true,
    groundY: 0,
    coyoteTimer: 0,
    jumpBufferTimer: 0,
    isRunning: false,

    pose: 'idle',
    actionTimer: 0,
    actionDuration: 0.16,
    actionCd: 0,
    comboStep: 0,
    comboChainWindow: 0,
    jumpKicking: false,
    jumpKickHitSet: null,

    dashTimer: 0,
    dashCd: 0,
    dashHitSet: null,

    specialTimer: 0,
    invulnTimer: 0,
    hurtTimer: 0,
    downTimer: 0,
    getupTimer: 0,
    happyTimer: 0,

    grabTarget: null,
    grabTimer: 0,
    grabKnees: 0,
    grabbedBy: null,
    grabbedEscapeProgress: 0,

    heldWeapon: null,

    maxHp: 100,
    hp: 100,
    lives: 3,
    score: 0,
    gauge: 50,

    tookBossHit: false,
    checkpoint: { x: 0, y: 0, z: 0 },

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

  function setPunchArcColor(hex, scale = 1.0) {
    if (punchArc.userData && punchArc.userData.outer) {
      punchArc.userData.outer.material.color.setHex(hex);
    }
    punchArc.userData.baseScale = scale;
  }

  function equipWeapon(weaponData) {
    destroyHeldWeapon();
    P.heldWeapon = weaponData;
    if (gear.weaponMount && weaponData.mesh) {
      weaponData.mesh.position.set(0, -0.05, 0.12);
      weaponData.mesh.rotation.set(Math.PI * 0.45, 0, 0);
      weaponData.mesh.scale.setScalar(0.78);
      gear.weaponMount.add(weaponData.mesh);
    }
  }

  function takeHeldWeapon() {
    const w = P.heldWeapon;
    if (!w) return null;
    if (gear.weaponMount && w.mesh) {
      gear.weaponMount.remove(w.mesh);
      w.mesh.scale.setScalar(1.0);
      w.mesh.rotation.set(0, 0, 0);
    }
    P.heldWeapon = null;
    return w;
  }

  function destroyHeldWeapon() {
    const w = takeHeldWeapon();
    if (w && w.mesh && w.mesh.parent) {
      w.mesh.parent.remove(w.mesh);
    }
  }

  function dropHeldWeaponToStreet(ctx) {
    const w = takeHeldWeapon();
    if (!w || !ctx.items) return;
    ctx.items.spawnWeaponPickup(ctx, {
      kind: w.kind,
      x: P.x - P.facing * 0.35,
      z: ctx.belt.clampZ(P.z + 0.2),
      durability: w.durability
    });
  }

  function resetForStage(sp, keepScore = false) {
    destroyHeldWeapon();
    P.maxHp = 100;
    P.hp = 100;
    P.lives = 3;
    if (!keepScore) P.score = 0;
    P.gauge = 50;
    P.x = sp.x;
    P.y = 0;
    P.z = sp.z || 0;
    P.vx = P.vy = P.vz = 0;
    P.facing = 1;
    P.yaw = Math.PI / 2;
    P.grounded = true;
    P.groundY = 0;
    P.isRunning = false;

    P.pose = 'idle';
    P.actionTimer = 0;
    P.actionCd = 0;
    P.comboStep = 0;
    P.comboChainWindow = 0;
    P.jumpKicking = false;
    P.dashTimer = 0;
    P.dashCd = 0;
    P.specialTimer = 0;
    P.invulnTimer = 0;
    P.hurtTimer = 0;
    P.downTimer = 0;
    P.getupTimer = 0;
    P.happyTimer = 0;

    P.grabTarget = null;
    P.grabTimer = 0;
    P.grabKnees = 0;
    P.grabbedBy = null;
    P.grabbedEscapeProgress = 0;

    P.combo = 0;
    P.comboTimer = 0;
    P.coresFound = 0;
    P.stageTime = 0;
    P.stageCleared = false;
    P.tookBossHit = false;
    P.checkpoint = { x: sp.x, y: 0, z: sp.z || 0 };
  }

  function continueFromCheckpoint(ctx) {
    destroyHeldWeapon();
    P.hp = P.maxHp;
    P.lives = 3;
    P.score = 0;
    P.gauge = Math.max(50, P.gauge);
    P.x = P.checkpoint.x;
    P.y = 0;
    P.z = P.checkpoint.z || 0;
    P.vx = P.vy = P.vz = 0;
    P.hurtTimer = 0;
    P.downTimer = 0;
    P.getupTimer = 0.35;
    P.invulnTimer = 1.6;
    P.grabTarget = null;
    P.grabbedBy = null;
    ctx.events.emit('hud:sync');
  }

  function update(dt, nowSec, inp, ctx) {
    const walkCfg = ctx.data.moves.walk;
    if (!P.stageCleared) P.stageTime += dt;

    // Button triggers
    if (inp.special) ctx.moves.triggerSpecial();
    if (inp.attack) ctx.moves.handleAttackButton(inp);
    if (inp.dash) ctx.moves.triggerDashRam(inp);
    if (inp.jump) ctx.moves.triggerJumpPress();

    // Timers
    if (P.actionCd > 0) P.actionCd -= dt;
    if (P.actionTimer > 0) P.actionTimer -= dt;
    if (P.comboChainWindow > 0) P.comboChainWindow -= dt;
    if (P.dashCd > 0) P.dashCd -= dt;
    if (P.specialTimer > 0) P.specialTimer -= dt;
    if (P.invulnTimer > 0) P.invulnTimer -= dt;
    if (P.happyTimer > 0) P.happyTimer -= dt;
    if (P.jumpBufferTimer > 0) P.jumpBufferTimer -= dt;

    if (P.comboTimer > 0) {
      P.comboTimer -= dt;
      ctx.events.emit('hud:comboBar', P.comboTimer / 3.8);
      if (P.comboTimer <= 0) {
        P.combo = 0;
        ctx.events.emit('hud:combo', { combo: 0, style: ctx.damage.computeStyleRank(0) });
      }
    }

    // Grabbed by enemy state
    if (P.grabbedBy) {
      if (!P.grabbedBy.alive || !P.grabbedBy.holdingPlayer) {
        P.grabbedBy = null;
      } else {
        if (inp.mashCount > 0) {
          P.grabbedEscapeProgress += inp.mashCount * 0.22;
        }
        if (P.grabbedEscapeProgress >= 1.0) {
          const captor = P.grabbedBy;
          P.grabbedBy = null;
          P.grabbedEscapeProgress = 0;
          captor.holdingPlayer = false;
          captor.state = 'stagger';
          captor.timer = 1.2;
          P.invulnTimer = 0.5;
          ctx.fx.spawnPopup(P.x, P.y + 1.8, P.z, ctx.i18n.t('popup.grabBreak'), 'dodge');
        } else {
          P.vx = 0;
          P.vz = 0;
          P.pose = 'hurt';
          animateHero(dt, nowSec, 0, ctx);
          return;
        }
      }
    }

    // Knockdown & get-up sequence
    if (P.downTimer > 0) {
      P.downTimer -= dt;
      P.vx *= Math.max(0, 1 - dt * 6);
      P.vz *= Math.max(0, 1 - dt * 6);
      P.vy -= walkCfg.gravity * dt;
      P.x += P.vx * dt;
      P.z += P.vz * dt;
      P.y = Math.max(0, P.y + P.vy * dt);
      if (P.y <= 0) { P.y = 0; P.vy = 0; P.grounded = true; }
      ctx.belt.clampPlayer(P);
      P.pose = 'down';
      if (P.downTimer <= 0) {
        P.getupTimer = 0.28;
        P.invulnTimer = Math.max(P.invulnTimer, 0.9);
      }
      animateHero(dt, nowSec, 0, ctx);
      return;
    }

    if (P.getupTimer > 0) {
      P.getupTimer -= dt;
      P.pose = 'getup';
      animateHero(dt, nowSec, 0, ctx);
      return;
    }

    if (P.hurtTimer > 0) {
      P.hurtTimer -= dt;
      P.vx *= Math.max(0, 1 - dt * 9);
      P.vz *= Math.max(0, 1 - dt * 9);
      P.x += P.vx * dt;
      P.z += P.vz * dt;
      ctx.belt.clampPlayer(P);
      P.pose = 'hurt';
      animateHero(dt, nowSec, 0, ctx);
      return;
    }

    // Active grab hold maintenance
    if (P.grabTarget) {
      ctx.grab.updateHeldEnemy(dt);
      if (P.actionTimer <= 0 && P.grabTarget) {
        P.pose = 'grab';
      }
      P.vx = 0;
      P.vz = 0;
      animateHero(dt, nowSec, 0, ctx);
      return;
    }

    // Movement & active attack states
    if (P.dashTimer > 0) {
      P.dashTimer -= dt;
      const dCfg = ctx.data.moves.dash;
      P.vx = P.facing * dCfg.speed;
      P.x += P.vx * dt;
      P.z += P.vz * dt;
      P.pose = 'dash';
      if (ctx.rand() < 0.6) ctx.fx.spawnAfterimage(P.x, P.y, P.z, 0xf97316);
      ctx.hitbox.stepDashRamHits(ctx);
    } else if (P.actionTimer > 0 && P.grounded) {
      P.vx *= Math.max(0, 1 - dt * 11);
      P.x += P.vx * dt;
    } else {
      P.isRunning = !!inp.running && P.grounded;
      const mult = P.isRunning ? walkCfg.runMultiplier : 1.0;
      const targetVx = inp.moveX * walkCfg.speedX * mult;
      const targetVz = inp.moveZ * walkCfg.speedZ * (P.isRunning ? 1.25 : 1.0);

      if (P.grounded || !P.jumpKicking) {
        const accel = P.grounded ? 22 : 12;
        P.vx += (targetVx - P.vx) * Math.min(1, dt * accel);
        P.vz += (targetVz - P.vz) * Math.min(1, dt * accel);
      }

      if (Math.abs(inp.moveX) > 0.14 && !P.jumpKicking) {
        P.facing = inp.moveX >= 0 ? 1 : -1;
      }

      P.vy -= walkCfg.gravity * dt;
      P.x += P.vx * dt;
      P.z += P.vz * dt;
      P.y += P.vy * dt;

      if (P.y <= 0) {
        P.y = 0;
        P.vy = 0;
        P.grounded = true;
        P.jumpKicking = false;
        P.jumpKickHitSet = null;
        P.coyoteTimer = ctx.data.moves.jump.coyoteSec;
        if (P.jumpBufferTimer > 0) ctx.moves.tryConsumeJump();
      } else {
        if (P.grounded) P.coyoteTimer = ctx.data.moves.jump.coyoteSec;
        else if (P.coyoteTimer > 0) P.coyoteTimer -= dt;
        P.grounded = false;
      }

      if (P.jumpKicking) {
        P.pose = 'jump_kick';
        ctx.hitbox.stepJumpKickHits(ctx);
      } else if (!P.grounded) {
        P.pose = 'jump';
      } else if (P.stageCleared) {
        P.pose = 'victory';
      } else if (inp.moveMag > 0.14) {
        P.pose = P.isRunning ? 'run' : 'walk';
      } else {
        P.pose = 'idle';
      }

      // Check auto-grab when walking into a staggered grunt!
      ctx.grab.tryAutoGrab(inp);
    }

    ctx.belt.clampPlayer(P);

    // Collect orbs & hidden city core pieces along the belt
    ctx.world.orbs.forEach((o) => {
      if (!o.alive) return;
      o.mesh.rotation.y += dt * 3.0;
      o.mesh.position.y = o.y + Math.sin(nowSec * 3.8 + o.x) * 0.12;
      if (Math.abs(o.x - P.x) < 1.1 && Math.abs(o.z - P.z) < 0.85 && P.y < 1.5) {
        o.alive = false;
        ctx.world.worldGroup.remove(o.mesh);
        ctx.damage.addGauge(ctx.data.moves.gauge.orb);
        ctx.damage.addScore(100);
        ctx.audio.play('orb', { combo: P.combo });
      }
    });

    ctx.world.cores.forEach((c) => {
      if (!c.alive) return;
      c.mesh.rotation.y += dt * 2.4;
      c.mesh.position.y = c.y + Math.sin(nowSec * 3.2 + c.x) * 0.14;
      if (Math.abs(c.x - P.x) < 1.2 && Math.abs(c.z - P.z) < 0.9 && P.y < 1.7) {
        c.alive = false;
        ctx.world.worldGroup.remove(c.mesh);
        P.coresFound++;
        ctx.damage.addGauge(ctx.data.moves.gauge.core);
        ctx.damage.addScore(500);
        ctx.audio.play('weakBreak');
        ctx.fx.spawnShockwave(c.x, 0.05, c.z, 0xfde047, 2.8, 0.28);
        ctx.fx.spawnPopup(
          c.x, c.y + 0.7, c.z,
          ctx.i18n.t('popup.core', { cur: P.coresFound, total: ctx.world.cores.length }),
          'smash'
        );
        ctx.events.emit('hud:sync');
      }
    });

    const sp = ctx.world.stagePortal;
    if (sp) {
      sp.disc.rotation.z += dt * 2.8;
      if (!ctx.belt.isLocked() && Math.abs(P.x - sp.x) < 1.5 && Math.abs(P.z - sp.z) < 1.2) {
        ctx.world.loadStage(sp.nextLevel, ctx);
        return;
      }
    }

    animateHero(dt, nowSec, inp.moveMag, ctx);
  }

  function animateHero(dt, nowSec, moveMag) {
    P.yaw = P.facing > 0 ? Math.PI / 2 : -Math.PI / 2;
    heroRig.position.set(P.x, P.y, P.z);
    heroRig.rotation.y = P.yaw;

    heroShadow.position.set(P.x, 0.03, P.z);
    heroShadow.scale.setScalar(Math.max(0.42, 1 - P.y * 0.09));

    const prog = P.actionDuration > 0 ? Math.max(0, Math.min(1, 1 - P.actionTimer / P.actionDuration)) : 0;
    const blended = poseAnim.update(P.pose, dt, nowSec, moveMag, prog);
    poseAnim.applyToHero(blended, heroTiltPivot, heroModel);

    // Invulnerability blink after knockdown/hurt
    heroModel.visible = !(P.hurtTimer <= 0 && P.downTimer <= 0 && P.specialTimer <= 0 && P.dashTimer <= 0 && P.invulnTimer > 0 && Math.floor(nowSec * 24) % 2 === 0);

    // Boot nitro flames ignite during run, jump_kick, dash, or special!
    const nitroOn = P.dashTimer > 0 || P.specialTimer > 0 || P.jumpKicking || (P.pose === 'run' && moveMag > 0.3);
    const nitroScale = P.specialTimer > 0 ? 1.55 : (P.dashTimer > 0 ? 1.35 : 0.9);
    gear.setNitroFlames(nitroOn, nitroScale, nowSec);

    const ud = heroModel.userData;
    if (ud) {
      const spd = Math.hypot(P.vx, P.vz);
      if (ud.scarfPivot) {
        const wind = Math.min(1.3, spd * 0.09 + (P.dashTimer > 0 ? 0.75 : 0));
        ud.scarfPivot.rotation.x = 0.14 + wind * 0.58 + Math.sin(nowSec * 20) * (0.05 + wind * 0.13);
        ud.scarfPivot.rotation.y = Math.sin(nowSec * 13) * 0.12;
      }

      const hpRatio = P.hp / Math.max(1, P.maxHp);
      const Faces = (typeof Hero !== 'undefined' ? Hero : window.Hero).faces;
      let face = Faces.normal;
      if (P.hurtTimer > 0 || P.downTimer > 0 || P.grabbedBy) face = Faces.hurt;
      else if (P.happyTimer > 0 || P.dashTimer > 0 || P.specialTimer > 0 || P.pose === 'uppercut') face = Faces.happy;

      if (ud.faceMat && ud.faceMat.map !== face) {
        ud.faceMat.map = face;
        ud.faceMat.needsUpdate = true;
      }
      if (ud.bandAid1) ud.bandAid1.visible = hpRatio < 0.72;
      if (ud.bandAid2) ud.bandAid2.visible = hpRatio <= 0.42;
      if (ud.hornL && ud.hornR) {
        const droop = hpRatio <= 0.35 ? 0.25 : 0;
        const bounce = (P.pose === 'walk' || P.pose === 'run') ? Math.abs(Math.sin(nowSec * 16)) * 0.08 : Math.sin(nowSec * 3) * 0.03;
        ud.hornL.rotation.z = 0.46 + droop + bounce;
        ud.hornR.rotation.z = -0.46 - droop - bounce;
      }
    }

    // Punch / swing visual arc
    const showArc = P.actionTimer > 0 && ['jab1', 'jab2', 'hook', 'uppercut', 'weapon_swing'].includes(P.pose);
    if (showArc) {
      const alpha = Math.max(0, P.actionTimer / Math.max(0.05, P.actionDuration));
      punchArc.visible = true;
      punchArc.position.set(P.x + P.facing * 0.55, P.y + (P.pose === 'uppercut' ? 1.05 : 0.82), P.z);
      punchArc.rotation.y = P.yaw - Math.PI / 2 + (1 - alpha) * 1.1;
      punchArc.rotation.z = P.pose === 'uppercut' ? 0.65 : 0;
      if (punchArc.userData.outer) punchArc.userData.outer.material.opacity = alpha * 0.85;
      if (punchArc.userData.core) punchArc.userData.core.material.opacity = alpha * 0.92;
      const bs = punchArc.userData.baseScale || 1.0;
      punchArc.scale.setScalar(bs + (1 - alpha) * 0.22);
    } else {
      punchArc.visible = false;
    }

    if (P.dashTimer > 0) {
      dashCone.visible = true;
      dashCone.position.set(P.x + P.facing * 0.65, P.y + 0.82, P.z);
      dashCone.rotation.y = P.yaw;
      dashCone.material.color.setHex(0xf97316);
      dashCone.material.opacity = 0.58;
    } else {
      dashCone.visible = false;
    }
  }

  return {
    state: P,
    resetForStage,
    continueFromCheckpoint,
    setPunchArcColor,
    cycleScarfTheme,
    equipWeapon,
    takeHeldWeapon,
    destroyHeldWeapon,
    dropHeldWeaponToStreet,
    update
  };
}
