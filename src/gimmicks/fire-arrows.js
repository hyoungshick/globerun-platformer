// Seoul Sin-gi-jeon fire-arrow volley gimmick on the belt-scroll street (hurts both player AND enemies!).
function spawnFireArrow(self, ctx, tx, tz) {
  const wg = ctx.world.worldGroup;
  const grp = new THREE.Group();
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.95, 1.15, 28).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({
      color: 0xf43f5e,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false
    })
  );
  const fill = new THREE.Mesh(
    new THREE.CircleGeometry(0.95, 28).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({
      color: 0xf97316,
      transparent: true,
      opacity: 0.34,
      depthWrite: false
    })
  );
  fill.scale.setScalar(0.1);
  const arrow = new THREE.Mesh(
    new THREE.CylinderGeometry(0.07, 0.13, 1.6, 8),
    new THREE.MeshBasicMaterial({ color: 0xfef08a })
  );
  arrow.position.set(-2.2, 11, 0);
  arrow.rotation.z = -0.22;
  arrow.visible = false;
  grp.add(ring, fill, arrow);
  grp.position.set(tx, 0.04, tz);
  wg.add(grp);
  self.hazards.push({ x: tx, y: 0, z: tz, r: 1.15, state: 'warn', timer: 1.15, grp, fill, arrow });
}

export default {
  id: 'fire-arrows',

  build(_ctx, spec) {
    return {
      id: 'fire-arrows',
      spec,
      timer: 2.8,
      hazards: []
    };
  },

  update(self, dt, ctx) {
    const P = ctx.player.state;
    const boss = ctx.world.boss;
    const wg = ctx.world.worldGroup;

    if (!boss || !boss.defeated) {
      self.timer -= dt;
      if (self.timer <= 0) {
        self.timer = boss && boss.active ? (boss.phase === 2 ? 2.6 : 3.4) : 3.2;
        const tx = P.x + (ctx.rand() - 0.35) * 5.0;
        const tz = ctx.belt.clampZ(P.z + (ctx.rand() - 0.5) * 3.0, 0.45);
        spawnFireArrow(self, ctx, tx, tz);
      }
    }

    for (let i = self.hazards.length - 1; i >= 0; i--) {
      const fa = self.hazards[i];
      fa.timer -= dt;
      if (fa.state === 'warn') {
        const p = 1 - Math.max(0, fa.timer / 1.15);
        fa.fill.scale.setScalar(0.15 + p * 0.85);
        if (fa.timer < 0.26) {
          fa.arrow.visible = true;
          const fall = 1 - Math.max(0, fa.timer / 0.26);
          fa.arrow.position.set(-2.2 * (1 - fall), 11 * (1 - fall), 0);
        }
        if (fa.timer <= 0) {
          fa.state = 'done';
          ctx.fx.spawnShockwave(fa.x, 0.04, fa.z, 0xf97316, 2.5, 0.24);
          ctx.fx.spawnDebris(fa.x, 0.2, fa.z, [0xf97316, 0xfef08a, 0xef4444], 5, 0.85);

          if (Math.hypot(P.x - fa.x, P.z - fa.z) < fa.r && P.y < 1.3) {
            ctx.damage.hurtPlayer(12, fa.x, fa.z);
          }
          // Fire-arrows also hurt & knock down enemies thrown or standing in the zone!
          for (const e of ctx.world.enemies) {
            if (!e.alive || e.state === 'down') continue;
            if (Math.hypot(e.x - fa.x, e.z - fa.z) < fa.r + 0.35) {
              ctx.damage.hitEnemy(e, {
                damage: 24,
                dirX: e.x >= fa.x ? 1 : -1,
                knockdown: true,
                launchVy: 5.8,
                knockback: 2.5,
                source: 'fire_arrow'
              });
            }
          }

          wg.remove(fa.grp);
          self.hazards.splice(i, 1);
        }
      }
    }
  },

  onHit() {},

  dispose(self, ctx) {
    if (!self) return;
    const wg = ctx.world.worldGroup;
    self.hazards.forEach((fa) => fa.grp && wg.remove(fa.grp));
    self.hazards.length = 0;
  }
};
