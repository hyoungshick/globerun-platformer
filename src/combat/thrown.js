// Thrown enemies & thrown weapons become horizontal projectiles that bowl into other enemies & boss weak points.
export function createThrownSystem() {
  const flyingEnemies = [];
  const flyingWeapons = [];

  function launchEnemy(enemy, {
    dirX = 1,
    speed = 17.2,
    vy = 6.2,
    landingDamage = 22,
    collisionDamage = 20,
    depthTol = 1.05
  }) {
    if (!enemy || !enemy.alive) return;
    enemy.state = 'thrown';
    enemy.dangerZone = null;
    enemy.holdingPlayer = false;
    enemy.vx = dirX * speed;
    enemy.vy = vy;
    enemy.y = Math.max(0.18, enemy.y);
    enemy.facing = -dirX;

    flyingEnemies.push({
      enemy,
      dirX,
      landingDamage,
      collisionDamage,
      depthTol,
      hitSet: new Set(),
      age: 0
    });
  }

  function launchWeapon(weaponObj, {
    x,
    y,
    z,
    dirX = 1,
    speed = 16.5,
    damage = 30
  }) {
    if (!weaponObj || !weaponObj.mesh) return;
    const mesh = weaponObj.mesh;
    mesh.position.set(x, y, z);
    flyingWeapons.push({
      weaponObj,
      mesh,
      x,
      y,
      z,
      dirX,
      vx: dirX * speed,
      damage,
      age: 0,
      life: 0.95,
      addedToWorld: false
    });
  }

  function clearAll(ctx) {
    flyingEnemies.length = 0;
    const wg = ctx && ctx.world ? ctx.world.worldGroup : null;
    while (flyingWeapons.length > 0) {
      const fw = flyingWeapons.pop();
      if (wg && fw.mesh) wg.remove(fw.mesh);
    }
  }

  function update(dt, ctx) {
    const vis = ctx.belt.getVisibleXRange(ctx.camera.state.x);
    const wg = ctx.world.worldGroup;

    // 1. Flying thrown / dash-rammed enemies
    for (let i = flyingEnemies.length - 1; i >= 0; i--) {
      const fe = flyingEnemies[i];
      const e = fe.enemy;
      if (!e || !e.alive || e.state !== 'thrown') {
        flyingEnemies.splice(i, 1);
        continue;
      }

      fe.age += dt;
      e.x += e.vx * dt;
      e.y += e.vy * dt;
      e.vy -= 25.0 * dt;

      if (e.mesh) {
        e.mesh.position.set(e.x, Math.max(0, e.y), e.z);
        e.mesh.rotation.z = fe.dirX * Math.min(Math.PI * 0.55, fe.age * 7.5);
      }
      if (e.shadow) {
        e.shadow.position.set(e.x, 0.03, e.z);
        e.shadow.scale.setScalar(Math.max(0.4, 1 - Math.max(0, e.y) * 0.08));
      }

      // Smash breakable props in path
      if (ctx.items) {
        for (const b of ctx.world.breakables) {
          if (!b.alive) continue;
          if (Math.abs(b.x - e.x) < 1.0 && Math.abs(b.z - e.z) < 0.95) {
            ctx.items.hitBreakable(b, 999, fe.dirX, ctx);
          }
        }
      }

      // Bowl into other enemies in the street band!
      for (const other of ctx.world.enemies) {
        if (other === e || !other.alive || fe.hitSet.has(other)) continue;
        if (other.state === 'thrown' || other.state === 'down') continue;
        if (Math.abs(other.x - e.x) < other.hitR + 0.82 && Math.abs(other.z - e.z) <= fe.depthTol) {
          fe.hitSet.add(other);
          ctx.damage.hitstopAndShake(65, 0.34);
          ctx.audio.play('dashHit', { combo: ctx.player.state.combo });
          ctx.damage.addScore(250);
          ctx.fx.spawnShockwave(other.x, 0.25, other.z, 0xf97316, 2.8, 0.22);
          ctx.damage.hitEnemy(other, {
            damage: fe.collisionDamage,
            dirX: fe.dirX,
            knockdown: true,
            launchVy: 6.0,
            knockback: 3.2,
            calloutKey: 'popup.bowling',
            source: 'thrown_enemy'
          });
        }
      }

      // Thrown enemies can also smash boss weak points!
      const hitBossWp = ctx.hitbox.checkProjectileOrDashVsBoss(ctx, e.x, e.y + 0.8, e.z, 'thrown_enemy');

      const hitScreenEdge = (fe.dirX > 0 && e.x >= vis.maxX - 0.55) || (fe.dirX < 0 && e.x <= vis.minX + 0.55);
      const hitGround = fe.age > 0.12 && e.y <= 0;

      if (hitBossWp || hitScreenEdge || hitGround) {
        e.y = 0;
        e.vy = 0;
        e.vx = 0;
        if (e.mesh) e.mesh.rotation.z = 0;
        ctx.belt.clampEntity(e, 0.5, 0.36, true);
        ctx.fx.spawnShockwave(e.x, 0.04, e.z, 0xfde047, 2.2, 0.20);
        ctx.audio.play('stomp');

        ctx.damage.hitEnemy(e, {
          damage: fe.landingDamage,
          dirX: fe.dirX,
          knockdown: true,
          launchVy: 0,
          knockback: 0.2,
          calloutKey: null,
          source: 'throw_land'
        });
        flyingEnemies.splice(i, 1);
      }
    }

    // 2. Flying thrown weapons (traffic cones, etc.)
    for (let i = flyingWeapons.length - 1; i >= 0; i--) {
      const fw = flyingWeapons[i];
      if (!fw.addedToWorld) {
        wg.add(fw.mesh);
        fw.addedToWorld = true;
      }

      fw.age += dt;
      fw.x += fw.vx * dt;
      fw.mesh.position.set(fw.x, fw.y, fw.z);
      fw.mesh.rotation.z -= fw.dirX * dt * 18;

      let consumed = false;

      if (ctx.items) {
        for (const b of ctx.world.breakables) {
          if (!b.alive) continue;
          if (Math.abs(b.x - fw.x) < 0.9 && Math.abs(b.z - fw.z) < 0.85) {
            ctx.items.hitBreakable(b, 999, fw.dirX, ctx);
            consumed = true;
            break;
          }
        }
      }

      if (!consumed) {
        for (const e of ctx.world.enemies) {
          if (!e.alive || e.state === 'thrown' || e.state === 'down') continue;
          if (Math.abs(e.x - fw.x) < e.hitR + 0.75 && Math.abs(e.z - fw.z) < 0.92) {
            ctx.damage.hitstopAndShake(70, 0.34);
            ctx.audio.play('dashHit');
            ctx.damage.addScore(220);
            ctx.damage.hitEnemy(e, {
              damage: fw.damage,
              dirX: fw.dirX,
              knockdown: true,
              launchVy: 6.2,
              knockback: 3.4,
              calloutKey: 'popup.coneHit',
              source: 'thrown_weapon'
            });
            consumed = true;
            break;
          }
        }
      }

      if (!consumed && ctx.hitbox.checkProjectileOrDashVsBoss(ctx, fw.x, fw.y, fw.z, 'thrown_weapon')) {
        consumed = true;
      }

      if (consumed || fw.age >= fw.life || fw.x < vis.minX - 1 || fw.x > vis.maxX + 1) {
        ctx.fx.spawnDebris(fw.x, fw.y, fw.z, [0xf97316, 0xffffff], 7, 0.95);
        wg.remove(fw.mesh);
        flyingWeapons.splice(i, 1);
      }
    }
  }

  return {
    launchEnemy,
    launchWeapon,
    clearAll,
    update
  };
}
