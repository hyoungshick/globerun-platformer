// Seoul Sin-gi-jeon fire-arrow volley gimmick adhering to Module Contract.
function spawnFireArrow(self, ctx, tx, ty, tz) {
  const wg = ctx.world.worldGroup;
  const grp = new THREE.Group();
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(1.15, 1.38, 28).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({
      color: 0xf43f5e,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false
    })
  );
  const fill = new THREE.Mesh(
    new THREE.CircleGeometry(1.15, 28).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({
      color: 0xf97316,
      transparent: true,
      opacity: 0.32,
      depthWrite: false
    })
  );
  fill.scale.setScalar(0.1);
  const arrow = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.14, 1.8, 8),
    new THREE.MeshBasicMaterial({ color: 0xfef08a })
  );
  arrow.position.set(-2.5, 12, 0);
  arrow.rotation.z = -0.22;
  arrow.visible = false;
  grp.add(ring, fill, arrow);
  grp.position.set(tx, ty + 0.05, tz);
  wg.add(grp);
  self.hazards.push({ x: tx, y: ty, z: tz, r: 1.35, state: 'warn', timer: 1.12, grp, fill, arrow });
}

export default {
  id: 'fire-arrows',

  build(_ctx, spec) {
    return {
      id: 'fire-arrows',
      spec,
      timer: 2.6,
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
        self.timer = boss && boss.active ? (boss.phase === 2 ? 2.3 : 3.2) : 3.0;
        const count = boss && boss.phase === 2 ? 2 : 1;
        for (let i = 0; i < count; i++) {
          const tx = P.x + P.vx * 0.35 + (ctx.rand() - 0.5) * 4.5;
          const tz = Math.max(-8, Math.min(8, P.z + (ctx.rand() - 0.5) * 4.0));
          const gy = ctx.world.getSurfaceHeightAt(tx, tz, P.y + 3);
          if (gy > -20) spawnFireArrow(self, ctx, tx, gy, tz);
        }
      }
    }

    for (let i = self.hazards.length - 1; i >= 0; i--) {
      const fa = self.hazards[i];
      fa.timer -= dt;
      if (fa.state === 'warn') {
        const p = 1 - Math.max(0, fa.timer / 1.12);
        fa.fill.scale.setScalar(0.15 + p * 0.85);
        if (fa.timer < 0.26) {
          fa.arrow.visible = true;
          const fall = 1 - Math.max(0, fa.timer / 0.26);
          fa.arrow.position.set(-2.5 * (1 - fall), 12 * (1 - fall), 0);
        }
        if (fa.timer <= 0) {
          fa.state = 'done';
          ctx.fx.spawnShockwave(fa.x, fa.y, fa.z, 0xf97316, 2.8, 0.26);
          ctx.fx.spawnDebris(fa.x, fa.y + 0.2, fa.z, [0xf97316, 0xfef08a, 0xef4444], 5, 0.85);
          if (Math.hypot(P.x - fa.x, P.z - fa.z) < fa.r && Math.abs(P.y - fa.y) < 1.5) {
            ctx.damage.hurtPlayer(0.5, fa.x, fa.z);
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
