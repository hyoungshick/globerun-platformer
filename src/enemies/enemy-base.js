import { glossyMat, makeShadowDisc } from '../world/textures.js';

export function makeAngryEyes(widthSpread, y, z, scale = 1) {
  const g = new THREE.Group();
  const whiteMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
  const browMat = glossyMat(0x0f172a);
  [-1, 1].forEach((side) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.13 * scale, 12, 10), whiteMat);
    eye.position.set(side * widthSpread, y, z);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.068 * scale, 10, 8), pupilMat);
    pupil.position.set(side * widthSpread, y - 0.01 * scale, z + 0.095 * scale);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.28 * scale, 0.068 * scale, 0.09 * scale), browMat);
    brow.position.set(side * widthSpread, y + 0.13 * scale, z + 0.07 * scale);
    brow.rotation.z = side * 0.35;
    g.add(eye, pupil, brow);
  });
  return g;
}

export function makeWheel(r, w) {
  const grp = new THREE.Group();
  const tire = new THREE.Mesh(
    new THREE.CylinderGeometry(r, r, w, 16).rotateZ(Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.62 })
  );
  const rim = new THREE.Mesh(
    new THREE.CylinderGeometry(r * 0.56, r * 0.56, w * 1.06, 12).rotateZ(Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0xf1f5f9, metalness: 0.78, roughness: 0.22 })
  );
  tire.castShadow = true;
  grp.add(tire, rim);
  return grp;
}

export function makeEnemyHpBar(yOffset, width = 1.1) {
  const grp = new THREE.Group();
  grp.position.y = yOffset;
  const bg = new THREE.Mesh(
    new THREE.PlaneGeometry(width, 0.16),
    new THREE.MeshBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.85, side: THREE.DoubleSide })
  );
  const fill = new THREE.Mesh(
    new THREE.PlaneGeometry(width - 0.06, 0.10),
    new THREE.MeshBasicMaterial({ color: 0xfb7185, side: THREE.DoubleSide })
  );
  fill.position.z = 0.01;
  grp.add(bg, fill);
  grp.visible = false;
  grp.userData = { fill, fullW: width - 0.06 };
  return grp;
}

export function createBaseEnemy(ctx, id, spec, mesh) {
  const stats = (ctx.data.enemies && ctx.data.enemies[id]) || {};
  const wg = ctx.world.worldGroup;

  mesh.position.set(spec.x, spec.y, spec.z);
  wg.add(mesh);

  const shadow = makeShadowDisc(stats.shadowRadius || 0.78);
  wg.add(shadow);

  let warnGrp = null;
  if (mesh.userData && mesh.userData.warnGrp) {
    warnGrp = mesh.userData.warnGrp;
    wg.add(warnGrp);
  }

  const hp = stats.hp !== undefined ? stats.hp : 2;
  return {
    id,
    type: id,
    stats,
    x: spec.x,
    y: spec.y,
    z: spec.z,
    homeX: spec.x,
    homeY: spec.y,
    homeZ: spec.z,
    groundY: spec.groundY !== undefined ? spec.groundY : spec.y,
    radius: spec.radius || 5.0,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw: -Math.PI / 2,
    hp,
    maxHp: hp,
    damage: stats.damage !== undefined ? stats.damage : 0.5,
    hitR: stats.hitR || 0.86,
    height: stats.height || 1.15,
    stompable: stats.stompable !== undefined ? stats.stompable : true,
    state: 'patrol',
    timer: ctx.rand() * 0.9,
    flashTimer: 0,
    squashTimer: 0,
    launched: false,
    alive: true,
    dangerZone: null,
    mesh,
    shadow,
    warnGrp
  };
}

// Handles hit-flash, squash-stretch, HP bar facing, and bowling-launched flying collisions.
// Returns true if the enemy is launched/dead and AI movement should be skipped this frame.
export function stepBaseEnemyCommon(self, dt, ctx) {
  if (!self.alive) return true;

  if (self.flashTimer > 0) {
    self.flashTimer -= dt;
    if (self.mesh.userData && self.mesh.userData.flashMat) {
      self.mesh.userData.flashMat.emissive.setHex(self.flashTimer > 0 ? 0xffffff : 0x000000);
      self.mesh.userData.flashMat.emissiveIntensity = self.flashTimer > 0 ? 0.58 : 0;
    }
  }

  if (self.squashTimer > 0) {
    self.squashTimer -= dt;
    const s = self.squashTimer > 0 ? 1.22 : 1.0;
    const sy = self.squashTimer > 0 ? 0.78 : 1.0;
    if (self.mesh.userData && self.mesh.userData.bodyGrp) {
      self.mesh.userData.bodyGrp.scale.set(s, sy, s);
    }
  }

  const hpBar = self.mesh.userData && self.mesh.userData.hpBar;
  if (hpBar && hpBar.visible) {
    hpBar.rotation.y = -self.yaw;
  }

  if (self.launched) {
    self.timer -= dt;
    self.x += self.vx * dt;
    self.z += self.vz * dt;
    self.y += self.vy * dt;
    self.vy -= 26 * dt;
    self.mesh.position.set(self.x, self.y, self.z);
    self.mesh.rotation.x += dt * 17;
    self.mesh.rotation.z += dt * 13;

    ctx.world.crates.forEach((c) => {
      if (c.alive && Math.hypot(c.cx - self.x, c.cz - self.z) < 1.4 && Math.abs(c.cy - self.y) < 1.4) {
        ctx.damage.smashCrate(c, true);
      }
    });
    ctx.world.enemies.forEach((other) => {
      if (other !== self && other.alive && !other.launched && Math.hypot(other.x - self.x, other.z - self.z) < other.hitR + 0.95) {
        ctx.damage.hitEnemy(other, {
          damage: 3,
          dirX: self.vx / 23,
          dirZ: self.vz / 23,
          heavy: true,
          calloutKey: 'popup.chainCrash',
          source: 'chain'
        });
      }
    });

    if (self.timer <= 0 || self.y < self.groundY - 0.5) {
      finalizeBaseEnemyDefeat(self, ctx);
    }
    return true;
  }

  return false;
}

export function syncBaseEnemyTransform(self) {
  self.mesh.position.set(self.x, self.y, self.z);
  self.mesh.rotation.y = self.yaw;
  if (self.shadow) {
    self.shadow.position.set(self.x, self.groundY + 0.03, self.z);
    self.shadow.scale.setScalar(Math.max(0.4, 1 - Math.max(0, self.y - self.groundY) * 0.08));
  }
}

export function applyBaseEnemyHit(self, hit, ctx) {
  if (!self.alive) return;
  const dmg = hit.damage || 1;
  const dirX = hit.dirX || 0;
  const dirZ = hit.dirZ || 0;
  const heavy = !!hit.heavy;

  self.hp -= dmg;
  self.flashTimer = 0.14;
  self.squashTimer = 0.16;
  ctx.damage.addCombo(1);
  ctx.damage.addGauge(heavy ? ctx.data.moves.gauge.heavyHit : ctx.data.moves.gauge.lightHit);

  const hpBar = self.mesh.userData && self.mesh.userData.hpBar;
  if (hpBar && self.hp > 0) {
    hpBar.visible = true;
    const ratio = Math.max(0.05, self.hp / self.maxHp);
    hpBar.userData.fill.scale.x = ratio;
    hpBar.userData.fill.position.x = -(1 - ratio) * hpBar.userData.fullW * 0.5;
  }

  if (hit.calloutKey) {
    ctx.fx.spawnPopup(self.x, self.y + self.height + 0.55, self.z, ctx.i18n.t(hit.calloutKey), heavy ? 'smash' : '');
  }

  if (self.hp <= 0 || (heavy && self.stompable && dmg >= 2)) {
    if (hpBar) hpBar.visible = false;
    if (heavy && (dirX !== 0 || dirZ !== 0)) {
      self.launched = true;
      self.dangerZone = null;
      if (self.warnGrp) self.warnGrp.visible = false;
      if (self.mesh.userData && self.mesh.userData.laneMesh) self.mesh.userData.laneMesh.visible = false;
      const l = Math.max(0.01, Math.hypot(dirX, dirZ));
      self.vx = (dirX / l) * 23.5;
      self.vz = (dirZ / l) * 23.5;
      self.vy = 8.0;
      self.timer = 0.5;
      ctx.damage.hitstopAndShake(80, 0.40);
      ctx.audio.play('dashHit', { combo: ctx.player.state.combo });
      ctx.fx.spawnShockwave(self.x, self.y + 0.4, self.z, 0xf97316, 3.4, 0.25);
    } else {
      ctx.damage.hitstopAndShake(62, 0.26);
      finalizeBaseEnemyDefeat(self, ctx);
    }
  } else {
    self.x += dirX * 0.85;
    self.z += dirZ * 0.85;
    ctx.fx.spawnDebris(self.x, self.y + 0.6, self.z, [0xfef08a, 0xffffff], 4, 0.8);
    ctx.audio.play('stomp', { combo: ctx.player.state.combo });
  }
}

export function finalizeBaseEnemyDefeat(self, ctx) {
  if (!self.alive) return;
  const baseHex = (self.mesh.userData && self.mesh.userData.baseHex) || self.stats.baseHex || 0xef4444;
  disposeBaseEnemy(self, ctx);
  ctx.fx.spawnDebris(self.x, self.y + 0.5, self.z, [baseHex, 0xfacc15, 0x38bdf8, 0xf8fafc], 13, 1.2);
  ctx.fx.spawnShockwave(self.x, self.y, self.z, 0xfde047, 2.9, 0.25);
}

export function disposeBaseEnemy(self, ctx) {
  self.alive = false;
  self.dangerZone = null;
  const wg = ctx.world.worldGroup;
  if (self.mesh) wg.remove(self.mesh);
  if (self.shadow) wg.remove(self.shadow);
  if (self.warnGrp) wg.remove(self.warnGrp);
}
