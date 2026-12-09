// Centralized hit & danger-zone detection against enemy/boss body cylinders & crates.
export function createHitbox() {
  const _wpPos = new THREE.Vector3();

  function findBestTarget(ctx, maxRange = 5.5) {
    const P = ctx.player.state;
    const boss = ctx.world.boss;
    let best = null;
    let bestScore = Infinity;
    const fx = Math.sin(P.yaw);
    const fz = Math.cos(P.yaw);

    if (boss && boss.active && !boss.defeated && Array.isArray(boss.wps)) {
      boss.wps.forEach((wp) => {
        if (!wp.alive) return;
        wp.orb.getWorldPosition(_wpPos);
        const dx = _wpPos.x - P.x;
        const dz = _wpPos.z - P.z;
        const dy = Math.abs(_wpPos.y - (P.y + 0.9));
        const d = Math.hypot(dx, dz);
        if (d <= maxRange + 2.0 && dy < 2.6) {
          const dot = d > 0.01 ? (dx * fx + dz * fz) / d : 1;
          const score = d - dot * 1.7;
          if (score < bestScore) {
            bestScore = score;
            best = { x: _wpPos.x, y: _wpPos.y - 0.5, z: _wpPos.z, kind: 'weakpoint' };
          }
        }
      });
    }

    ctx.world.enemies.forEach((e) => {
      if (!e.alive || e.launched) return;
      const dx = e.x - P.x;
      const dz = e.z - P.z;
      const dy = Math.abs(e.y - P.y);
      const d = Math.hypot(dx, dz);
      if (d <= maxRange && dy < 2.4) {
        const dot = d > 0.01 ? (dx * fx + dz * fz) / d : 1;
        if (dot > -0.4 || d < 2.6) {
          const score = d - dot * 1.5;
          if (score < bestScore) {
            bestScore = score;
            best = { x: e.x, y: e.y, z: e.z, kind: 'enemy', ref: e };
          }
        }
      }
    });

    return best;
  }

  function applyMeleeArc(ctx, { reach, damage, fx, fz, heavy, calloutKey }) {
    const P = ctx.player.state;

    ctx.world.crates.forEach((c) => {
      if (!c.alive) return;
      const dx = c.cx - (P.x + fx * 0.65);
      const dz = c.cz - (P.z + fz * 0.65);
      if (Math.hypot(dx, dz) < (heavy ? 2.2 : 1.8) && Math.abs(c.cy - (P.y + 0.85)) < 1.5) {
        if (heavy || c.cracked) {
          ctx.damage.smashCrate(c, heavy);
        } else {
          c.cracked = true;
          c.mesh.scale.set(1.14, 0.86, 1.14);
          setTimeout(() => c.mesh && c.mesh.scale.set(1, 1, 1), 85);
          ctx.audio.play('crate');
        }
      }
    });

    ctx.world.enemies.forEach((e) => {
      if (!e.alive || e.launched) return;
      const d = Math.hypot(e.x - P.x, e.z - P.z);
      if (d <= reach + e.hitR * 0.65 && Math.abs(e.y - P.y) < 1.9) {
        ctx.damage.hitEnemy(e, {
          damage,
          dirX: fx,
          dirZ: fz,
          heavy,
          calloutKey,
          source: 'melee'
        });
      }
    });

    const boss = ctx.world.boss;
    if (boss && boss.active && !boss.defeated) {
      if (Math.hypot(boss.x - P.x, boss.z - P.z) <= boss.hitR + 1.9) {
        ctx.damage.hitBoss(boss, {
          damage,
          dirX: fx,
          dirZ: fz,
          heavy: false,
          source: 'melee'
        });
      }
    }
  }

  function applyRadialBurst(ctx, { radius, crateRadius, damage, calloutKey }) {
    const P = ctx.player.state;
    if (crateRadius > 0) {
      ctx.world.crates.forEach((c) => {
        if (c.alive && Math.hypot(c.cx - P.x, c.cz - P.z) < crateRadius && Math.abs(c.cy - (P.y + 0.8)) < 2.0) {
          ctx.damage.smashCrate(c, true);
        }
      });
    }
    ctx.world.enemies.forEach((e) => {
      if (e.alive && !e.launched && Math.hypot(e.x - P.x, e.z - P.z) < radius && Math.abs(e.y - P.y) < 2.0) {
        const dx = e.x - P.x;
        const dz = e.z - P.z;
        const l = Math.max(0.01, Math.hypot(dx, dz));
        ctx.damage.hitEnemy(e, {
          damage,
          dirX: dx / l,
          dirZ: dz / l,
          heavy: true,
          calloutKey,
          source: 'burst'
        });
      }
    });
  }

  function stepAeroWaveHits(wp, ctx) {
    ctx.world.crates.forEach((c) => {
      if (c.alive && Math.hypot(c.cx - wp.x, c.cz - wp.z) < 1.6 && Math.abs(c.cy - wp.y) < 1.5) {
        ctx.damage.smashCrate(c, false);
      }
    });
    ctx.world.enemies.forEach((e) => {
      if (e.alive && !e.launched && !wp.hitSet.has(e) && Math.hypot(e.x - wp.x, e.z - wp.z) < e.hitR + wp.hitRadius && Math.abs(e.y + 0.6 - wp.y) < 1.8) {
        wp.hitSet.add(e);
        ctx.damage.hitEnemy(e, {
          damage: wp.damage,
          dirX: wp.vx / wp.speed,
          dirZ: wp.vz / wp.speed,
          heavy: true,
          calloutKey: 'popup.aeroWave',
          source: 'wave'
        });
      }
    });
  }

  function checkPlayerVsEnemies(ctx) {
    const P = ctx.player.state;
    const stompCfg = ctx.data.moves.stomp;
    const dashCfg = ctx.data.moves.dash;

    ctx.world.enemies.forEach((e) => {
      if (!e.alive || e.launched) return;
      const distXZ = Math.hypot(e.x - P.x, e.z - P.z);

      if (P.dashTimer > 0 && distXZ < e.hitR + 0.9 && Math.abs((e.y + e.height * 0.5) - (P.y + 0.75)) < 1.4) {
        ctx.damage.hitEnemy(e, {
          damage: dashCfg.damage,
          dirX: P.dashDirX,
          dirZ: P.dashDirZ,
          heavy: true,
          calloutKey: 'popup.crash',
          source: 'dash'
        });
        return;
      }

      if ((e.stompable || P.diveSlamming) && P.vy < -0.5 && distXZ < e.hitR + 0.5 && P.y >= e.y + e.height * 0.42 && P.y <= e.y + e.height + 0.6) {
        P.diveSlamming = false;
        P.vy = stompCfg.bounceVy;
        P.jumpsLeft = 1;
        P.canAirDash = true;
        P.happyTimer = 0.45;
        ctx.audio.play('stomp', { combo: P.combo });
        ctx.damage.hitEnemy(e, {
          damage: stompCfg.damage,
          dirX: 0,
          dirZ: 0,
          heavy: true,
          calloutKey: 'popup.stomp',
          source: 'stomp'
        });
        return;
      }

      if (distXZ < e.hitR + 0.36 && P.y < e.y + e.height - 0.15 && P.y + 1.35 > e.y) {
        ctx.damage.hurtPlayer(e.damage || 0.5, e.x, e.z);
      }
    });
  }

  function isPlayerInsideRedTelegraph(ctx) {
    const P = ctx.player.state;
    const gimmick = ctx.world.gimmick;
    if (gimmick && Array.isArray(gimmick.hazards)) {
      for (const h of gimmick.hazards) {
        if (h.state === 'warn' && Math.hypot(P.x - h.x, P.z - h.z) < h.r + 0.6) return true;
      }
    }
    for (const e of ctx.world.enemies) {
      if (!e.alive || !e.dangerZone) continue;
      const dz = e.dangerZone;
      if (dz.kind === 'circle' && Math.hypot(P.x - dz.x, P.z - dz.z) < dz.r + 0.55) return true;
      if (dz.kind === 'lane') {
        const dx = P.x - dz.x, dzp = P.z - dz.z;
        const fwd = dx * dz.fx + dzp * dz.fz;
        const lat = Math.abs(-dx * dz.fz + dzp * dz.fx);
        if (fwd >= -0.5 && fwd <= dz.len && lat <= dz.halfW + 0.5) return true;
      }
    }
    const boss = ctx.world.boss;
    if (boss && boss.active && !boss.defeated && boss.dangerZone) {
      const dz = boss.dangerZone;
      if (dz.kind === 'circle' && Math.hypot(P.x - dz.x, P.z - dz.z) < dz.r + 0.65) return true;
      if (dz.kind === 'lane') {
        const dx = P.x - dz.x, dzp = P.z - dz.z;
        const fwd = dx * dz.fx + dzp * dz.fz;
        const lat = Math.abs(-dx * dz.fz + dzp * dz.fx);
        if (fwd >= -0.5 && fwd <= dz.len && lat <= dz.halfW + 0.65) return true;
      }
    }
    return false;
  }

  return {
    findBestTarget,
    applyMeleeArc,
    applyRadialBurst,
    stepAeroWaveHits,
    checkPlayerVsEnemies,
    isPlayerInsideRedTelegraph
  };
}
