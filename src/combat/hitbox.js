// Belt-scroll attack boxes with strict Z depth tolerance vs enemy/boss cylinders & breakables.
export function createHitbox() {
  const _wpWorld = new THREE.Vector3();

  function applyBeltBoxHit(ctx, {
    reach = 1.9,
    depthTol = 0.82,
    damage = 10,
    dirX = 1,
    hitstunSec = 0.35,
    stagger = false,
    knockdown = false,
    launchVy = 0,
    knockback = 0.5,
    calloutKey = null,
    source = 'melee'
  }) {
    const P = ctx.player.state;
    let hits = 0;

    // 1. Breakable street props (trash cans, vending machines, cone stacks)
    if (ctx.items) {
      for (const b of ctx.world.breakables) {
        if (!b.alive) continue;
        const dx = (b.x - P.x) * dirX;
        const dz = Math.abs(b.z - P.z);
        if (dx >= -0.35 && dx <= reach + b.hitR && dz <= depthTol + 0.25) {
          ctx.items.hitBreakable(b, damage, dirX, ctx);
          hits++;
        }
      }
    }

    // 2. Enemies within forward reach AND Z depth tolerance
    for (const e of ctx.world.enemies) {
      if (!e.alive || e.state === 'thrown' || e.state === 'down' || e.state === 'spawn_enter') continue;
      const dx = (e.x - P.x) * dirX;
      const dz = Math.abs(e.z - P.z);
      if (dx >= -0.35 && dx <= reach + e.hitR && dz <= depthTol) {
        ctx.damage.hitEnemy(e, {
          damage,
          dirX,
          hitstunSec,
          stagger,
          knockdown,
          launchVy,
          knockback,
          calloutKey,
          source
        });
        hits++;
      }
    }

    // 3. Boss armor feedback on normal punches/swings
    const boss = ctx.world.boss;
    if (boss && boss.active && !boss.defeated) {
      const dx = (boss.x - P.x) * dirX;
      const dz = Math.abs(boss.z - P.z);
      if (dx >= -0.5 && dx <= reach + boss.hitR && dz <= depthTol + 1.1) {
        ctx.damage.hitBoss(boss, { damage, dirX, source });
        hits++;
      }
    }

    return hits;
  }

  function stepJumpKickHits(ctx) {
    const P = ctx.player.state;
    const jk = ctx.data.moves.jumpKick;
    if (!P.jumpKickHitSet) P.jumpKickHitSet = new Set();

    if (ctx.items) {
      for (const b of ctx.world.breakables) {
        if (!b.alive || P.jumpKickHitSet.has(b)) continue;
        const dx = (b.x - P.x) * P.facing;
        const dz = Math.abs(b.z - P.z);
        if (dx >= -0.3 && dx <= jk.reach + b.hitR && dz <= jk.depthTolerance + 0.2) {
          P.jumpKickHitSet.add(b);
          ctx.items.hitBreakable(b, jk.damage, P.facing, ctx);
        }
      }
    }

    for (const e of ctx.world.enemies) {
      if (!e.alive || P.jumpKickHitSet.has(e) || e.state === 'thrown' || e.state === 'down') continue;
      const dx = (e.x - P.x) * P.facing;
      const dz = Math.abs(e.z - P.z);
      if (dx >= -0.3 && dx <= jk.reach + e.hitR && dz <= jk.depthTolerance) {
        P.jumpKickHitSet.add(e);
        ctx.damage.hitEnemy(e, {
          damage: jk.damage,
          dirX: P.facing,
          hitstunSec: 0.45,
          knockdown: true,
          launchVy: 5.5,
          knockback: jk.knockback,
          calloutKey: 'popup.jumpKick',
          source: 'jump_kick'
        });
      }
    }
  }

  function stepDashRamHits(ctx) {
    const P = ctx.player.state;
    const dCfg = ctx.data.moves.dash;
    if (!P.dashHitSet) P.dashHitSet = new Set();

    if (ctx.items) {
      for (const b of ctx.world.breakables) {
        if (!b.alive || P.dashHitSet.has(b)) continue;
        const dx = (b.x - P.x) * P.facing;
        const dz = Math.abs(b.z - P.z);
        if (dx >= -0.3 && dx <= dCfg.reach + b.hitR && dz <= dCfg.depthTolerance + 0.2) {
          P.dashHitSet.add(b);
          ctx.items.hitBreakable(b, 999, P.facing, ctx);
        }
      }
    }

    for (const e of ctx.world.enemies) {
      if (!e.alive || P.dashHitSet.has(e) || e.state === 'thrown' || e.state === 'down') continue;
      const dx = (e.x - P.x) * P.facing;
      const dz = Math.abs(e.z - P.z);
      if (dx >= -0.3 && dx <= dCfg.reach + e.hitR && dz <= dCfg.depthTolerance) {
        P.dashHitSet.add(e);
        ctx.damage.hitstopAndShake(dCfg.hitstopMs, dCfg.shakeAmp);
        ctx.audio.play('dashHit', { combo: P.combo });
        ctx.damage.addCombo(1);
        ctx.damage.addScore(180);
        ctx.damage.addGauge(ctx.data.moves.gauge.heavyHit);
        ctx.fx.spawnPopup(e.x, e.y + 1.65, e.z, ctx.i18n.t('popup.dashRam'), 'smash');

        // Launch enemy across the screen so they collide with other grunts!
        ctx.thrown.launchEnemy(e, {
          dirX: P.facing,
          speed: dCfg.launchSpeed,
          vy: dCfg.launchVy,
          landingDamage: dCfg.damage,
          collisionDamage: ctx.data.moves.grab.collisionDamage,
          depthTol: ctx.data.moves.grab.collisionDepthTol
        });
      }
    }

    // Check boss weak points during Dash Ram
    checkProjectileOrDashVsBoss(ctx, P.x + P.facing * 0.65, P.y + 0.95, P.z, 'dash');
  }

  function applySpecialBurst(ctx, spCfg) {
    const P = ctx.player.state;

    if (ctx.items) {
      for (const b of ctx.world.breakables) {
        if (!b.alive) continue;
        if (Math.abs(b.x - P.x) <= spCfg.radiusX && Math.abs(b.z - P.z) <= spCfg.radiusZ) {
          ctx.items.hitBreakable(b, 999, b.x >= P.x ? 1 : -1, ctx);
        }
      }
    }

    for (const e of ctx.world.enemies) {
      if (!e.alive || e.state === 'thrown') continue;
      const dx = e.x - P.x;
      const dz = Math.abs(e.z - P.z);
      if (Math.abs(dx) <= spCfg.radiusX && dz <= spCfg.radiusZ) {
        const dirX = dx >= 0 ? 1 : -1;
        ctx.damage.hitEnemy(e, {
          damage: spCfg.damage,
          dirX,
          hitstunSec: 0.5,
          knockdown: true,
          launchVy: spCfg.launchVy,
          knockback: spCfg.knockback,
          calloutKey: null,
          source: 'special'
        });
      }
    }
  }

  function checkProjectileOrDashVsBoss(ctx, wx, wy, wz, source = 'dash') {
    const boss = ctx.world.boss;
    if (!boss || !boss.active || boss.defeated || !Array.isArray(boss.wps)) return false;

    // Boss weak points can be broken by dash, thrown enemies, or thrown weapons during openings!
    if (ctx.world.bossModule && ctx.world.bossModule.tryBreakWeakPointAt) {
      return ctx.world.bossModule.tryBreakWeakPointAt(boss, wx, wy, wz, source, ctx);
    }

    for (const wp of boss.wps) {
      if (!wp.alive) continue;
      wp.orb.getWorldPosition(_wpWorld);
      if (Math.hypot(_wpWorld.x - wx, _wpWorld.z - wz) < 1.95 && Math.abs(_wpWorld.y - wy) < 2.2) {
        ctx.damage.hitBoss(boss, { source, wp });
        return true;
      }
    }
    return false;
  }

  return {
    applyBeltBoxHit,
    stepJumpKickHits,
    stepDashRamHits,
    applySpecialBurst,
    checkProjectileOrDashVsBoss
  };
}
