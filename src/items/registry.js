import { createBreakableInstance } from './breakable.js';
import { createFoodPickup } from './food.js';
import { createWeaponPickup, buildWeaponMesh } from './weapon.js';

export function createItemSystem() {
  function populateStageItems(stageData, ctx) {
    clearItems(ctx);

    for (const bSpec of (stageData.breakables || [])) {
      ctx.world.breakables.push(createBreakableInstance(ctx, bSpec));
    }

    for (const pSpec of (stageData.pickups || [])) {
      if (pSpec.category === 'food') {
        ctx.world.pickups.push(createFoodPickup(ctx, pSpec));
      } else {
        ctx.world.pickups.push(createWeaponPickup(ctx, pSpec));
      }
    }
  }

  function clearItems(ctx) {
    const wg = ctx.world.worldGroup;
    for (const b of ctx.world.breakables) {
      if (b.mesh) wg.remove(b.mesh);
      if (b.shadow) wg.remove(b.shadow);
    }
    for (const p of ctx.world.pickups) {
      if (p.mesh) wg.remove(p.mesh);
      if (p.shadow) wg.remove(p.shadow);
    }
    ctx.world.breakables.length = 0;
    ctx.world.pickups.length = 0;
  }

  function spawnFoodPickup(ctx, spec) {
    const f = createFoodPickup(ctx, spec);
    ctx.world.pickups.push(f);
    return f;
  }

  function spawnWeaponPickup(ctx, spec) {
    const w = createWeaponPickup(ctx, spec);
    ctx.world.pickups.push(w);
    return w;
  }

  function hitBreakable(b, damage, dirX, ctx) {
    if (!b || !b.alive) return;
    b.hp -= damage;
    b.wobbleTimer = 0.18;
    ctx.audio.play('crate');

    if (b.hp <= 0) {
      b.alive = false;
      ctx.world.worldGroup.remove(b.mesh);
      if (b.shadow) ctx.world.worldGroup.remove(b.shadow);

      ctx.damage.hitstopAndShake(55, 0.25);
      ctx.damage.addScore(b.cfg.score || 80);
      ctx.damage.addGauge(ctx.data.moves.gauge.breakable || 8);
      ctx.fx.spawnDebris(b.x, 0.55, b.z, b.cfg.debrisColors || [0xf97316, 0xfef08a], 10, 1.05);
      ctx.fx.spawnShockwave(b.x, 0.05, b.z, 0xfde047, 2.2, 0.20);

      if (b.drop) {
        const dropZ = ctx.belt.clampZ(b.z + 0.35, 0.35);
        const dropX = b.x + (dirX || 1) * 0.25;
        if (b.drop.category === 'weapon') {
          spawnWeaponPickup(ctx, { kind: b.drop.id || 'traffic-cone', x: dropX, z: dropZ });
        } else {
          spawnFoodPickup(ctx, { id: b.drop.id || 'tteokbokki', x: dropX, z: dropZ });
        }
      }
    }
  }

  function findNearestPickup(ctx, maxDistX = 1.15, maxDistZ = 0.85) {
    const P = ctx.player.state;
    let best = null;
    let bestD = Infinity;
    for (const p of ctx.world.pickups) {
      if (!p.alive) continue;
      const dx = Math.abs(p.x - P.x);
      const dz = Math.abs(p.z - P.z);
      if (dx <= maxDistX && dz <= maxDistZ) {
        const d = dx + dz;
        if (d < bestD) {
          bestD = d;
          best = p;
        }
      }
    }
    return best;
  }

  function tryPickupNearest(ctx) {
    const item = findNearestPickup(ctx);
    if (!item) return false;

    item.alive = false;
    ctx.world.worldGroup.remove(item.mesh);
    if (item.shadow) ctx.world.worldGroup.remove(item.shadow);

    if (item.category === 'food') {
      ctx.audio.play('orb');
      ctx.damage.addScore(item.cfg.score || 150);
      ctx.damage.healPlayer(item.cfg.heal || 35, ctx.i18n.t(item.cfg.nameKey || 'item.food.tteokbokki'));
      return true;
    }

    if (item.category === 'weapon') {
      // Drop any currently held weapon first
      if (ctx.player.state.heldWeapon) {
        ctx.player.dropHeldWeaponToStreet(ctx);
      }
      ctx.audio.play('click');
      ctx.damage.addScore(item.cfg.score || 120);
      const handMesh = buildWeaponMesh(item.kind);
      ctx.player.equipWeapon({
        kind: item.kind,
        cfg: item.cfg,
        durability: item.durability,
        mesh: handMesh
      });
      ctx.fx.spawnPopup(item.x, 1.55, item.z, ctx.i18n.t(item.cfg.nameKey || 'item.weapon.cone'), 'smash');
      ctx.events.emit('hud:sync');
      return true;
    }

    return false;
  }

  function update(dt, nowSec, ctx) {
    for (const b of ctx.world.breakables) {
      if (!b.alive) continue;
      if (b.wobbleTimer > 0) {
        b.wobbleTimer -= dt;
        b.mesh.rotation.z = Math.sin(nowSec * 60) * 0.14;
        if (b.mesh.userData.flashMat && b.mesh.userData.flashMat.emissive) {
          b.mesh.userData.flashMat.emissive.setHex(b.wobbleTimer > 0 ? 0xffffff : 0x000000);
          b.mesh.userData.flashMat.emissiveIntensity = b.wobbleTimer > 0 ? 0.45 : 0;
        }
      } else {
        b.mesh.rotation.z = 0;
      }
    }

    for (const p of ctx.world.pickups) {
      if (!p.alive) continue;
      const model = p.mesh.children[0];
      if (model) {
        model.rotation.y = nowSec * 2.2;
        model.position.y = Math.sin(nowSec * 4.2 + p.x) * 0.06;
      }
    }
  }

  return {
    populateStageItems,
    clearItems,
    spawnFoodPickup,
    spawnWeaponPickup,
    hitBreakable,
    findNearestPickup,
    tryPickupNearest,
    update
  };
}
