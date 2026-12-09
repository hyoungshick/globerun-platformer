import { glossyMat, makeOutlineMesh, makeShadowDisc } from '../world/textures.js';

export function makeAngryEyes(widthSpread, y, z, scale = 1) {
  const g = new THREE.Group();
  const whiteMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
  const browMat = glossyMat(0x0f172a);
  [-1, 1].forEach((side) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.11 * scale, 10, 8), whiteMat);
    eye.position.set(side * widthSpread, y, z);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.055 * scale, 8, 6), pupilMat);
    pupil.position.set(side * widthSpread, y - 0.01 * scale, z + 0.085 * scale);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.24 * scale, 0.058 * scale, 0.08 * scale), browMat);
    brow.position.set(side * widthSpread, y + 0.11 * scale, z + 0.06 * scale);
    brow.rotation.z = side * 0.35;
    g.add(eye, pupil, brow);
  });
  return g;
}

export function makeWheel(r, w) {
  const grp = new THREE.Group();
  const tire = new THREE.Mesh(
    new THREE.CylinderGeometry(r, r, w, 14).rotateZ(Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.65 })
  );
  const rim = new THREE.Mesh(
    new THREE.CylinderGeometry(r * 0.54, r * 0.54, w * 1.06, 10).rotateZ(Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.78, roughness: 0.22 })
  );
  tire.castShadow = true;
  grp.add(tire, rim);
  return grp;
}

export function makeEnemyHpBar(yOffset, width = 1.0) {
  const grp = new THREE.Group();
  grp.position.y = yOffset;
  const bg = new THREE.Mesh(
    new THREE.PlaneGeometry(width, 0.14),
    new THREE.MeshBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.86, side: THREE.DoubleSide })
  );
  const fill = new THREE.Mesh(
    new THREE.PlaneGeometry(width - 0.06, 0.09),
    new THREE.MeshBasicMaterial({ color: 0xfb7185, side: THREE.DoubleSide })
  );
  fill.position.z = 0.01;
  grp.add(bg, fill);
  grp.visible = false;
  grp.userData = { fill, fullW: width - 0.06 };
  return grp;
}

// Builds an articulated bipedal humanoid brawler rig with vehicle parts attached!
export function buildBipedGruntRig({
  primaryHex = 0xef4444,
  secondaryHex = 0xfacc15,
  darkHex = 0x1e293b,
  torsoScale = [1, 1, 1],
  headHex = 0x334155
}) {
  const root = new THREE.Group();
  const pivot = new THREE.Group();
  pivot.position.y = 0.78;
  root.add(pivot);

  const bodyGrp = new THREE.Group();
  bodyGrp.position.y = -0.78;
  pivot.add(bodyGrp);

  const primaryMat = glossyMat(primaryHex, { roughness: 0.28 });
  const secondaryMat = glossyMat(secondaryHex, { roughness: 0.30 });
  const darkMat = glossyMat(darkHex, { roughness: 0.42 });
  const headMat = glossyMat(headHex, { roughness: 0.32 });

  // Torso (vehicle hood/chassis chestplate)
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.64, 0.44), primaryMat);
  torso.scale.set(torsoScale[0], torsoScale[1], torsoScale[2]);
  torso.position.y = 0.88;
  torso.castShadow = true;
  torso.add(makeOutlineMesh(torso.geometry, 1.05, 0x090d16));
  bodyGrp.add(torso);

  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.69 * torsoScale[0], 0.13, 0.47 * torsoScale[2]), secondaryMat);
  belt.position.y = 0.58;
  bodyGrp.add(belt);

  // Head + angry monster eyes
  const head = new THREE.Group();
  head.position.set(0, 1.38, 0.02);
  const skull = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.42, 0.44), headMat);
  skull.castShadow = true;
  skull.add(makeOutlineMesh(skull.geometry, 1.06, 0x090d16));
  const eyes = makeAngryEyes(0.12, 0.02, 0.22, 0.82);
  head.add(skull, eyes);
  bodyGrp.add(head);

  // Articulated arms & legs
  const armL = new THREE.Group();
  armL.position.set(-0.42 * torsoScale[0], 1.12, 0.02);
  const armLMesh = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.48, 0.20), darkMat);
  armLMesh.position.y = -0.20;
  armLMesh.castShadow = true;
  armL.add(armLMesh);

  const armR = new THREE.Group();
  armR.position.set(0.42 * torsoScale[0], 1.12, 0.02);
  const armRMesh = armLMesh.clone();
  armR.add(armRMesh);

  const legL = new THREE.Group();
  legL.position.set(-0.18 * torsoScale[0], 0.54, 0);
  const legLMesh = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.52, 0.24), darkMat);
  legLMesh.position.y = -0.26;
  legLMesh.castShadow = true;
  legL.add(legLMesh);

  const legR = new THREE.Group();
  legR.position.set(0.18 * torsoScale[0], 0.54, 0);
  const legRMesh = legLMesh.clone();
  legR.add(legRMesh);

  bodyGrp.add(armL, armR, legL, legR);

  // Stagger dizzy-stars crown (signals player can walk in for Auto-Grab!)
  const dizzyStars = new THREE.Group();
  dizzyStars.position.set(0, 1.82, 0);
  const starMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), starMat);
    s.position.set(Math.cos(a) * 0.34, 0, Math.sin(a) * 0.34);
    dizzyStars.add(s);
  }
  dizzyStars.visible = false;
  root.add(dizzyStars);

  // Ground wind-up warning ring (every enemy attack has a clear visible wind-up!)
  const warnRing = new THREE.Mesh(
    new THREE.RingGeometry(0.56, 0.76, 24).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({
      color: 0xf43f5e,
      transparent: true,
      opacity: 0.88,
      side: THREE.DoubleSide,
      depthWrite: false
    })
  );
  warnRing.position.y = 0.04;
  warnRing.visible = false;
  root.add(warnRing);

  const hpBar = makeEnemyHpBar(1.98, 0.96);
  root.add(hpBar);

  root.userData = {
    pivot,
    bodyGrp,
    torso,
    head,
    armL,
    armR,
    legL,
    legR,
    dizzyStars,
    warnRing,
    hpBar,
    flashMat: primaryMat,
    baseHex: primaryHex
  };
  return root;
}

export function createBaseEnemy(ctx, id, spec, mesh) {
  const stats = (ctx.data.enemies && ctx.data.enemies[id]) || {};
  const wg = ctx.world.worldGroup;

  const y = spec.y || 0;
  const z = ctx.belt ? ctx.belt.clampZ(spec.z !== undefined ? spec.z : 0) : (spec.z || 0);
  mesh.position.set(spec.x, y, z);
  wg.add(mesh);

  const shadow = makeShadowDisc(0.58);
  shadow.position.set(spec.x, 0.02, z);
  wg.add(shadow);

  const hp = stats.hp !== undefined ? stats.hp : 45;
  const enterMode = spec.enterMode || null;

  return {
    id,
    type: id,
    stats,
    slotSeed: spec.slotSeed || 0,
    x: spec.x,
    y,
    z,
    vx: 0,
    vy: 0,
    vz: 0,
    facing: spec.x >= ctx.player.state.x ? -1 : 1,
    yaw: -Math.PI / 2,
    hp,
    maxHp: hp,
    damage: stats.damage !== undefined ? stats.damage : 10,
    hitR: stats.hitR || 0.56,
    height: stats.height || 1.55,
    grabbable: stats.grabbable !== undefined ? stats.grabbable : true,
    staggerAccum: 0,
    state: enterMode === 'door' || enterMode === 'vehicle' ? 'spawn_enter' : 'approach',
    timer: enterMode ? 0.38 : 0.15 + ctx.rand() * 0.35,
    attackCd: 0.4 + ctx.rand() * 0.45,
    attackDidHit: false,
    holdingPlayer: false,
    flashTimer: 0,
    alive: true,
    dangerZone: null,
    mesh,
    shadow
  };
}

// Steps shared states (spawn_enter, hurt, stagger, grabbed, thrown, down, getup, ko_fly).
// Returns true if the enemy is busy in a shared state and custom approach/attack AI should NOT run this frame.
export function stepBaseEnemyCommon(self, dt, ctx) {
  if (!self.alive) return true;
  const nowSec = ctx.loop.getClockSec();
  const ud = self.mesh.userData || {};

  if (self.attackCd > 0) self.attackCd -= dt;

  if (self.flashTimer > 0) {
    self.flashTimer -= dt;
    if (ud.flashMat && ud.flashMat.emissive) {
      ud.flashMat.emissive.setHex(self.flashTimer > 0 ? 0xffffff : 0x000000);
      ud.flashMat.emissiveIntensity = self.flashTimer > 0 ? 0.55 : 0;
    }
  }

  if (ud.dizzyStars) {
    ud.dizzyStars.visible = self.state === 'stagger';
    if (ud.dizzyStars.visible) ud.dizzyStars.rotation.y = nowSec * 5.5;
  }

  if (ud.warnRing) {
    ud.warnRing.visible = self.state === 'windup';
    if (ud.warnRing.visible) {
      ud.warnRing.scale.setScalar(0.9 + Math.sin(nowSec * 26) * 0.12);
    }
  }

  // Thrown enemies are stepped by src/combat/thrown.js
  if (self.state === 'thrown') {
    if (ud.hpBar && ud.hpBar.visible) ud.hpBar.rotation.y = -self.yaw;
    return true;
  }

  if (self.state === 'spawn_enter') {
    self.timer -= dt;
    self.z += 2.6 * dt;
    if (self.y > 0) {
      self.vy -= 26 * dt;
      self.y = Math.max(0, self.y + self.vy * dt);
    }
    ctx.belt.clampEntity(self, 0.35, 0.35, false);
    animateBipedPose(self, 'walk', nowSec);
    syncBaseEnemyTransform(self);
    if (self.timer <= 0 && self.y <= 0) {
      self.y = 0;
      self.state = 'approach';
    }
    return true;
  }

  if (self.state === 'grabbed') {
    animateBipedPose(self, 'hurt', nowSec);
    syncBaseEnemyTransform(self);
    return true;
  }

  if (self.state === 'ko_fly') {
    self.timer -= dt;
    self.x += self.vx * dt;
    self.y += self.vy * dt;
    self.vy -= 26 * dt;
    if (ud.pivot) ud.pivot.rotation.x = -1.35;
    syncBaseEnemyTransform(self);
    if (self.timer <= 0 || (self.y <= 0 && self.vy < 0)) {
      finalizeBaseEnemyDefeat(self, ctx);
    }
    return true;
  }

  if (self.state === 'down') {
    self.timer -= dt;
    self.vx *= Math.max(0, 1 - dt * 6.5);
    self.x += self.vx * dt;
    if (self.y > 0 || self.vy > 0) {
      self.vy -= 28 * dt;
      self.y = Math.max(0, self.y + self.vy * dt);
    }
    ctx.belt.clampEntity(self, 0.45, 0.36, true);
    animateBipedPose(self, 'down', nowSec);
    syncBaseEnemyTransform(self);
    if (self.timer <= 0 && self.y <= 0) {
      if (self.hp <= 0) {
        finalizeBaseEnemyDefeat(self, ctx);
      } else {
        self.state = 'getup';
        self.timer = 0.28;
      }
    }
    return true;
  }

  if (self.state === 'getup') {
    self.timer -= dt;
    animateBipedPose(self, 'getup', nowSec);
    syncBaseEnemyTransform(self);
    if (self.timer <= 0) {
      self.state = 'approach';
    }
    return true;
  }

  if (self.state === 'hurt') {
    self.timer -= dt;
    self.vx *= Math.max(0, 1 - dt * 10);
    self.x += self.vx * dt;
    ctx.belt.clampEntity(self, 0.45, 0.36, true);
    animateBipedPose(self, 'hurt', nowSec);
    syncBaseEnemyTransform(self);
    if (self.timer <= 0) {
      self.state = 'approach';
    }
    return true;
  }

  if (self.state === 'stagger') {
    self.timer -= dt;
    self.vx *= Math.max(0, 1 - dt * 10);
    self.x += self.vx * dt;
    ctx.belt.clampEntity(self, 0.45, 0.36, true);
    animateBipedPose(self, 'stagger', nowSec);
    syncBaseEnemyTransform(self);
    if (self.timer <= 0) {
      self.staggerAccum = 0;
      self.state = 'approach';
    }
    return true;
  }

  return false;
}

// Shared brawler navigation: walk onto visible screen, align in Z depth, maintain spacing, and initiate windup only with director token.
export function stepBrawlerApproach(self, dt, ctx, preferredRange = 1.35) {
  const P = ctx.player.state;
  const nowSec = ctx.loop.getClockSec();
  const speedX = self.stats.speedX || 3.4;
  const speedZ = self.stats.speedZ || 2.4;
  const depthTol = (self.stats.depthTol || 0.72) * 0.78;

  const vis = ctx.belt.getVisibleXRange(ctx.camera.state.x);
  self.facing = P.x >= self.x ? 1 : -1;

  // 1. If spawned just outside screen edge, jog onto visible street first without attacking!
  if (self.x < vis.minX + 1.0) {
    self.x += speedX * 1.15 * dt;
    animateBipedPose(self, 'walk', nowSec);
    syncBaseEnemyTransform(self);
    return false;
  }
  if (self.x > vis.maxX - 1.0) {
    self.x -= speedX * 1.15 * dt;
    animateBipedPose(self, 'walk', nowSec);
    syncBaseEnemyTransform(self);
    return false;
  }

  // 2. Ask director whether we can pursue directly or wait in a flank slot
  const slot = ctx.director.assignFlankSlot(self, ctx);
  const canTryAttack = self.attackCd <= 0 && !P.grabbedBy && P.downTimer <= 0;

  let targetX = P.x - self.facing * preferredRange;
  let targetZ = P.z;
  if (!canTryAttack) {
    targetX = P.x + slot.side * (preferredRange + 1.1);
    targetZ = ctx.belt.clampZ(P.z + slot.zOffset);
  }

  const dx = targetX - self.x;
  const dz = targetZ - self.z;
  let moving = false;

  if (Math.abs(dx) > 0.16) {
    self.x += Math.sign(dx) * Math.min(Math.abs(dx), speedX * dt);
    moving = true;
  }
  if (Math.abs(dz) > 0.10) {
    self.z += Math.sign(dz) * Math.min(Math.abs(dz), speedZ * dt);
    moving = true;
  }

  // Soft separation from other grunts so crowds stay readable
  for (const other of ctx.world.enemies) {
    if (other === self || !other.alive || other.state === 'thrown' || other.state === 'grabbed') continue;
    const ox = self.x - other.x;
    const oz = self.z - other.z;
    const d = Math.hypot(ox, oz);
    if (d > 0.001 && d < 0.78) {
      self.x += (ox / d) * 1.6 * dt;
      self.z += (oz / d) * 1.3 * dt;
    }
  }

  ctx.belt.clampEntity(self, 0.45, 0.36, true);

  const distXToPlayer = Math.abs(P.x - self.x);
  const distZToPlayer = Math.abs(P.z - self.z);
  if (canTryAttack && distXToPlayer <= preferredRange + 0.35 && distZToPlayer <= depthTol) {
    if (ctx.director.requestAttackToken(self, ctx)) {
      animateBipedPose(self, 'idle', nowSec);
      syncBaseEnemyTransform(self);
      return true;
    }
  }

  animateBipedPose(self, moving ? 'walk' : 'idle', nowSec);
  syncBaseEnemyTransform(self);
  return false;
}

export function animateBipedPose(self, pose, nowSec) {
  const ud = self.mesh.userData;
  if (!ud || !ud.pivot) return;
  const p = ud.pivot;

  p.rotation.set(0, 0, 0);
  p.position.y = 0.78;
  if (ud.armL) ud.armL.rotation.set(-0.35, 0, 0.15);
  if (ud.armR) ud.armR.rotation.set(-0.35, 0, -0.15);
  if (ud.legL) ud.legL.rotation.set(0, 0, 0);
  if (ud.legR) ud.legR.rotation.set(0, 0, 0);

  if (pose === 'walk') {
    const c = Math.sin(nowSec * 11 + self.slotSeed);
    p.position.y = 0.78 + Math.abs(c) * 0.04;
    if (ud.armL) ud.armL.rotation.x = -0.35 - c * 0.55;
    if (ud.armR) ud.armR.rotation.x = -0.35 + c * 0.55;
    if (ud.legL) ud.legL.rotation.x = c * 0.6;
    if (ud.legR) ud.legR.rotation.x = -c * 0.6;
  } else if (pose === 'windup_punch') {
    p.rotation.y = 0.45;
    p.rotation.x = -0.14;
    if (ud.armR) { ud.armR.rotation.x = -1.45; ud.armR.rotation.z = -0.65; }
    if (ud.armL) { ud.armL.rotation.x = -1.1; }
  } else if (pose === 'attack_punch') {
    p.rotation.y = -0.52;
    p.rotation.x = 0.20;
    if (ud.armR) { ud.armR.rotation.x = -1.62; ud.armR.rotation.z = -0.05; }
  } else if (pose === 'windup_kick') {
    p.rotation.x = 0.24;
    p.position.y = 0.68;
    if (ud.legR) ud.legR.rotation.x = -0.95;
    if (ud.armL) ud.armL.rotation.z = 0.55;
    if (ud.armR) ud.armR.rotation.z = -0.55;
  } else if (pose === 'attack_kick') {
    p.rotation.x = -0.32;
    p.position.y = 0.86;
    if (ud.legR) ud.legR.rotation.x = -1.58;
  } else if (pose === 'windup_grab') {
    p.rotation.x = -0.18;
    if (ud.armL) { ud.armL.rotation.x = -1.55; ud.armL.rotation.z = 0.72; }
    if (ud.armR) { ud.armR.rotation.x = -1.55; ud.armR.rotation.z = -0.72; }
  } else if (pose === 'attack_grab') {
    p.rotation.x = 0.25;
    if (ud.armL) { ud.armL.rotation.x = -1.48; ud.armL.rotation.z = 0.16; }
    if (ud.armR) { ud.armR.rotation.x = -1.48; ud.armR.rotation.z = -0.16; }
  } else if (pose === 'hurt') {
    p.rotation.x = -0.35;
    if (ud.armL) ud.armL.rotation.z = 0.7;
    if (ud.armR) ud.armR.rotation.z = -0.7;
  } else if (pose === 'stagger') {
    p.rotation.x = 0.36 + Math.sin(nowSec * 14) * 0.08;
    if (ud.armL) ud.armL.rotation.x = 0.25;
    if (ud.armR) ud.armR.rotation.x = 0.25;
  } else if (pose === 'down') {
    p.rotation.x = -1.52;
    p.position.y = 0.24;
  } else if (pose === 'getup') {
    p.rotation.x = 0.38;
    p.position.y = 0.56;
  }
}

export function syncBaseEnemyTransform(self) {
  self.yaw = self.facing >= 0 ? Math.PI / 2 : -Math.PI / 2;
  self.mesh.position.set(self.x, Math.max(0, self.y), self.z);
  self.mesh.rotation.y = self.yaw;
  if (self.shadow) {
    self.shadow.position.set(self.x, 0.02, self.z);
    self.shadow.scale.setScalar(Math.max(0.4, 1 - Math.max(0, self.y) * 0.08));
  }
  const hpBar = self.mesh.userData && self.mesh.userData.hpBar;
  if (hpBar && hpBar.visible) {
    hpBar.rotation.y = -self.yaw;
  }
}

export function applyBaseEnemyHit(self, hit, ctx) {
  if (!self.alive) return;
  const dmg = hit.damage !== undefined ? hit.damage : 10;
  const dirX = hit.dirX || (self.x >= ctx.player.state.x ? 1 : -1);

  if (self.holdingPlayer && ctx.player.state.grabbedBy === self) {
    self.holdingPlayer = false;
    ctx.player.state.grabbedBy = null;
  }
  if (ctx.director) ctx.director.releaseAttackToken(self);
  self.dangerZone = null;

  self.hp -= dmg;
  self.staggerAccum += dmg;
  self.flashTimer = 0.14;
  self.facing = -dirX;

  ctx.damage.addCombo(1);
  ctx.damage.addScore(hit.knockdown ? 50 : 25);
  if (hit.source !== "special") {
    ctx.damage.addGauge(hit.knockdown ? ctx.data.moves.gauge.heavyHit : ctx.data.moves.gauge.lightHit);
  }

  const hpBar = self.mesh.userData && self.mesh.userData.hpBar;
  if (hpBar) {
    if (self.hp > 0) {
      hpBar.visible = true;
      const ratio = Math.max(0.05, self.hp / self.maxHp);
      hpBar.userData.fill.scale.x = ratio;
      hpBar.userData.fill.position.x = -(1 - ratio) * hpBar.userData.fullW * 0.5;
    } else {
      hpBar.visible = false;
    }
  }

  if (hit.calloutKey) {
    ctx.fx.spawnPopup(self.x, self.y + self.height + 0.35, self.z, ctx.i18n.t(hit.calloutKey), hit.knockdown ? 'smash' : '');
  }
  ctx.fx.spawnDebris(self.x, self.y + 0.9, self.z, [0xfef08a, 0xffffff], 4, 0.85);

  if (self.hp <= 0) {
    ctx.damage.hitstopAndShake(62, 0.28);
    ctx.audio.play('dashHit', { combo: ctx.player.state.combo });
    self.state = 'ko_fly';
    self.vx = dirX * 5.8;
    self.vy = hit.launchVy || 5.5;
    self.y = Math.max(0.1, self.y);
    self.timer = 0.46;
    return;
  }

  if (hit.keepGrabbed) {
    self.state = 'grabbed';
    ctx.audio.play('stomp', { combo: ctx.player.state.combo });
    return;
  }

  if (hit.knockdown) {
    ctx.damage.hitstopAndShake(58, 0.28);
    ctx.audio.play('dashHit', { combo: ctx.player.state.combo });
    self.state = 'down';
    self.staggerAccum = 0;
    self.vx = dirX * (hit.knockback || 3.0);
    self.vy = hit.launchVy || 5.2;
    self.y = Math.max(0.08, self.y);
    self.timer = 0.85;
    return;
  }

  const threshold = self.stats.staggerThreshold || 15;
  if (self.grabbable && (hit.stagger || self.staggerAccum >= threshold)) {
    self.state = 'stagger';
    self.staggerAccum = 0;
    self.timer = self.stats.staggerSec || 1.7;
    self.vx = dirX * 1.4;
    ctx.audio.play('stomp', { combo: ctx.player.state.combo });
    return;
  }

  self.state = 'hurt';
  self.timer = hit.hitstunSec || 0.34;
  self.vx = dirX * ((hit.knockback || 0.5) * 2.2);
  ctx.audio.play('stomp', { combo: ctx.player.state.combo });
}

export function finalizeBaseEnemyDefeat(self, ctx) {
  if (!self.alive) return;
  const baseHex = (self.mesh.userData && self.mesh.userData.baseHex) || self.stats.baseHex || 0xef4444;
  ctx.damage.addScore(self.stats.score || 200);
  disposeBaseEnemy(self, ctx);
  ctx.fx.spawnDebris(self.x, 0.65, self.z, [baseHex, 0xfacc15, 0x38bdf8, 0xf8fafc], 12, 1.15);
  ctx.fx.spawnShockwave(self.x, 0.04, self.z, 0xfde047, 2.4, 0.22);
}

export function disposeBaseEnemy(self, ctx) {
  if (!self) return;
  if (self.holdingPlayer && ctx.player && ctx.player.state.grabbedBy === self) {
    ctx.player.state.grabbedBy = null;
  }
  self.holdingPlayer = false;
  self.alive = false;
  self.dangerZone = null;
  if (ctx.director) ctx.director.releaseAttackToken(self);
  const wg = ctx.world.worldGroup;
  if (self.mesh) wg.remove(self.mesh);
  if (self.shadow) wg.remove(self.shadow);
}
