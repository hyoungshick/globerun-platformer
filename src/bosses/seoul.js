import { ensureTextures, glossyMat, makeShadowDisc } from '../world/textures.js';
import { makeAngryEyes } from '../enemies/enemy-base.js';
import { ensureEnemyModule } from '../enemies/registry.js';
import {
  buildWeakPointOrb,
  assignBossWeakPoints,
  relocateRemainingBossWeakPoints,
  animateBossWeakPoints,
  disposeBaseBoss
} from './boss-base.js';

function buildSeoulTigerBossMesh() {
  ensureTextures();
  const root = new THREE.Group();
  const chassis = new THREE.Group();
  root.add(chassis);

  const goldMat = glossyMat(0xf59e0b);
  const crimsonMat = glossyMat(0xdc2626);
  const jadeMat = glossyMat(0x10b981);
  const roofMat = glossyMat(0x1e293b);
  const whiteTigerMat = glossyMat(0xf8fafc);
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, metalness: 0.85, roughness: 0.18 });

  const deck = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.15, 4.4), goldMat);
  deck.position.y = 1.15;
  deck.castShadow = true;

  const skirt = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.30, 4.6), jadeMat);
  skirt.position.y = 0.65;

  const pavilion = new THREE.Mesh(new THREE.BoxGeometry(2.15, 1.35, 2.65), crimsonMat);
  pavilion.position.set(0, 2.3, -0.3);
  pavilion.castShadow = true;

  [[-0.95, -1.4], [0.95, -1.4], [-0.95, 0.85], [0.95, 0.85]].forEach(([px, pz]) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.4, 10), crimsonMat);
    col.position.set(px, 2.3, pz);
    chassis.add(col);
  });

  const roof1 = new THREE.Mesh(new THREE.ConeGeometry(2.35, 1.0, 4), roofMat);
  roof1.rotation.y = Math.PI / 4;
  roof1.scale.set(1.1, 1.0, 1.28);
  roof1.position.set(0, 3.45, -0.3);
  roof1.castShadow = true;

  const finial = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), chromeMat);
  finial.position.set(0, 4.1, -0.3);

  const tigerGrp = new THREE.Group();
  tigerGrp.position.set(0, 1.45, 2.35);
  const tHead = new THREE.Mesh(new THREE.SphereGeometry(0.82, 16, 14), whiteTigerMat);
  tHead.scale.set(1.06, 0.95, 1.04);
  tHead.castShadow = true;
  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.42, 0.56), whiteTigerMat);
  snout.position.set(0, -0.18, 0.62);
  [-0.26, 0.26].forEach((fx) => {
    const fang = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.30, 8), chromeMat);
    fang.rotation.x = Math.PI;
    fang.position.set(fx, -0.42, 0.76);
    tigerGrp.add(fang);
  });
  const tEyes = makeAngryEyes(0.32, 0.14, 0.70, 1.25);
  tigerGrp.add(tHead, snout, tEyes);

  chassis.add(deck, skirt, pavilion, roof1, finial, tigerGrp);

  const wheels = [];
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.55 });
  [[-1.48, 0.72, 1.35], [1.48, 0.72, 1.35], [-1.48, 0.72, -1.35], [1.48, 0.72, -1.35]].forEach(([wx, wy, wz]) => {
    const wg = new THREE.Group();
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.44, 16).rotateZ(Math.PI / 2), tireMat);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.48, 12).rotateZ(Math.PI / 2), chromeMat);
    tire.castShadow = true;
    wg.add(tire, hub);
    wg.position.set(wx, wy, wz);
    chassis.add(wg);
    wheels.push(wg);
  });

  // Side-view accessible weak-point sockets on front, side, and lower pavilion
  const sockets = [
    new THREE.Vector3(1.52, 1.25, 0.3),
    new THREE.Vector3(1.48, 1.32, -1.2),
    new THREE.Vector3(0, 1.35, 2.85),
    new THREE.Vector3(1.25, 2.05, 0.75),
    new THREE.Vector3(0, 1.35, -2.35),
    new THREE.Vector3(-1.48, 1.25, 0.2)
  ];

  const chargeLane = new THREE.Mesh(
    new THREE.PlaneGeometry(2.8, 13).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({
      color: 0xf43f5e,
      transparent: true,
      opacity: 0.38,
      side: THREE.DoubleSide,
      depthWrite: false
    })
  );
  chargeLane.geometry.translate(0, 0, 6.8);
  chargeLane.position.y = 0.06;
  chargeLane.visible = false;
  root.add(chargeLane);

  const slamRing = new THREE.Mesh(
    new THREE.RingGeometry(0.7, 4.4, 36).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({
      color: 0xf97316,
      transparent: true,
      opacity: 0.36,
      side: THREE.DoubleSide,
      depthWrite: false
    })
  );
  slamRing.position.y = 0.07;
  slamRing.visible = false;
  root.add(slamRing);

  root.userData = {
    chassis,
    wheels,
    tigerGrp,
    sockets,
    chargeLane,
    slamRing,
    pavilion,
    flashMat: crimsonMat,
    baseHex: 0xdc2626
  };
  return root;
}

function defeatBoss(self, ctx) {
  const P = ctx.player.state;
  self.defeated = true;
  self.dangerZone = null;

  P.stageCleared = true;
  const clearTime = Number(P.stageTime.toFixed(1));
  ctx.damage.addScore(1500);
  const rank = ctx.damage.computeStageRank(P.score, P.tookBossHit);

  ctx.belt.unlockScreen();
  ctx.events.emit('boss:sync');
  ctx.damage.hitstopAndShake(95, 0.55);
  ctx.audio.play('victory');
  ctx.fx.spawnDebris(self.x, self.y + 1.8, self.z, [0xf59e0b, 0xdc2626, 0x10b981, 0xfef08a], 28, 1.55);
  ctx.fx.spawnShockwave(self.x, 0.05, self.z, 0xfde047, 8.5, 0.50);
  disposeBaseBoss(self, ctx);

  let stars = 1;
  const totalCores = ctx.world.cores.length;
  if (totalCores > 0 && P.coresFound >= totalCores) stars++;
  if (!P.tookBossHit) stars++;

  const stageId = ctx.world.currentStageId;
  ctx.save.state.stars[stageId] = Math.max(ctx.save.state.stars[stageId] || 0, stars);
  const prevBest = ctx.save.state.bestTime[stageId];
  if (!prevBest || clearTime < prevBest) {
    ctx.save.state.bestTime[stageId] = clearTime;
  }
  ctx.save.state.bestScore = ctx.save.state.bestScore || {};
  ctx.save.state.bestScore[stageId] = Math.max(ctx.save.state.bestScore[stageId] || 0, P.score);
  const bestTime = ctx.save.state.bestTime[stageId];
  ctx.save.persist();
  ctx.events.emit('hud:sync');

  setTimeout(() => {
    if (ctx.world.currentStageId === stageId && self.defeated) {
      ctx.events.emit('stage:victory', {
        stageId,
        stars,
        score: P.score,
        rank,
        clearTime,
        bestTime,
        coresFound: P.coresFound,
        totalCores
      });
    }
  }, 750);
}

const _wpWorld = new THREE.Vector3();

export default {
  id: 'seoul',

  build(ctx, spec) {
    const wg = ctx.world.worldGroup;
    const bMesh = buildSeoulTigerBossMesh();
    bMesh.position.set(spec.x, 0, spec.z || 0);
    bMesh.rotation.y = -Math.PI / 2;
    wg.add(bMesh);

    const bShadow = makeShadowDisc(2.35);
    bShadow.position.set(spec.x, 0.03, spec.z || 0);
    wg.add(bShadow);

    const maxOrbs = Math.max(4, spec.weakPointsPhase2 || 4);
    const wps = [];
    for (let i = 0; i < maxOrbs; i++) {
      const orb = buildWeakPointOrb();
      orb.visible = false;
      bMesh.add(orb);
      wps.push({ orb, socketIdx: i, alive: false });
    }

    const totalWps = spec.weakPointsPhase1 || 3;
    const self = {
      id: 'seoul',
      spec,
      nameKey: spec.nameKey || 'boss.seoul.name',
      x: spec.x,
      y: 0,
      z: spec.z || 0,
      yaw: -Math.PI / 2,
      hitR: 2.15,
      active: false,
      defeated: false,
      phase: 1,
      state: 'stalk',
      timer: 1.4,
      gruntSpawnTimer: 5.0,
      flashTimer: 0,
      totalWps,
      aliveWpsCount: totalWps,
      wps,
      dangerZone: null,
      mesh: bMesh,
      shadow: bShadow
    };
    assignBossWeakPoints(self, totalWps, ctx.rand);
    return self;
  },

  // Weak points break ONLY by dash, thrown enemies, or thrown weapons during non-charge openings!
  tryBreakWeakPointAt(self, wx, wy, wz, source, ctx) {
    if (!self || !self.active || self.defeated) return false;
    const P = ctx.player.state;
    const ud = self.mesh.userData;

    if (self.state === 'charge') {
      if (source === 'dash') {
        P.dashTimer = 0;
        P.vx = -P.facing * 6.5;
        ctx.audio.play('armorClang');
      }
      return false;
    }

    for (const wp of self.wps) {
      if (!wp.alive) continue;
      wp.orb.getWorldPosition(_wpWorld);
      if (Math.hypot(_wpWorld.x - wx, _wpWorld.z - wz) < 2.15 && Math.abs(_wpWorld.y - wy) < 2.2) {
        wp.alive = false;
        wp.orb.visible = false;
        self.aliveWpsCount--;
        self.flashTimer = 0.24;

        if (source === 'dash') {
          P.dashTimer = 0;
          P.vx = -P.facing * 7.2;
          P.vy = 5.6;
          P.grounded = false;
          P.invulnTimer = Math.max(P.invulnTimer, 0.45);
        }

        ctx.damage.hitstopAndShake(90, 0.48);
        ctx.audio.play('weakBreak');
        ctx.damage.addCombo(3);
        ctx.damage.addScore(400);
        ctx.damage.addGauge(ctx.data.moves.gauge.weakPoint || 35);
        ctx.fx.spawnShockwave(_wpWorld.x, 0.2, _wpWorld.z, 0xf43f5e, 4.8, 0.32);
        ctx.fx.spawnDebris(_wpWorld.x, _wpWorld.y, _wpWorld.z, [0xff2a55, 0xfef08a, 0xf97316], 14, 1.3);
        ctx.fx.spawnPopup(_wpWorld.x, _wpWorld.y + 0.85, _wpWorld.z, ctx.i18n.t('popup.weakSmash'), 'crit');

        if (self.aliveWpsCount <= 0) {
          if (self.phase === 1) {
            self.phase = 2;
            self.state = 'slam_warn';
            self.timer = 1.05;
            ud.pavilion.material.color.setHex(0x7c3aed);
            assignBossWeakPoints(self, self.spec.weakPointsPhase2 || 4, ctx.rand);
            ctx.fx.spawnShockwave(self.x, 0.05, self.z, 0xfacc15, 7.2, 0.42);
            ctx.fx.spawnPopup(self.x, 4.0, self.z, ctx.i18n.t('popup.phase2'), 'crit');
          } else {
            defeatBoss(self, ctx);
            return true;
          }
        } else {
          relocateRemainingBossWeakPoints(self, ctx.rand);
        }
        ctx.events.emit('boss:sync');
        return true;
      }
    }
    return false;
  },

  update(self, dt, ctx) {
    if (!self || self.defeated) return;
    const P = ctx.player.state;
    const nowSec = ctx.loop.getClockSec();

    if (!self.active) {
      if (P.x >= (self.spec.triggerX || 74)) {
        self.active = true;
        ctx.belt.lockScreen(self.spec.arenaMinX || 72, self.spec.arenaMaxX || 96);
        P.checkpoint = { x: (self.spec.arenaMinX || 72) + 2, y: 0, z: 0 };
        ctx.events.emit('boss:sync');
        ctx.fx.spawnPopup(self.x, 3.8, self.z, ctx.i18n.t('popup.bossAppear'), 'crit');
      } else {
        return;
      }
    }

    const ud = self.mesh.userData;
    animateBossWeakPoints(self, nowSec, dt);

    // Spawn an occasional grunt during the boss duel so the player has ammo to grab & throw!
    self.gruntSpawnTimer -= dt;
    if (self.gruntSpawnTimer <= 0 && ctx.director.countAliveEnemies(ctx) < 2) {
      self.gruntSpawnTimer = 7.5;
      ensureEnemyModule('puncher').then((mod) => {
        if (!self.active || self.defeated) return;
        const vis = ctx.belt.getVisibleXRange(ctx.camera.state.x);
        const inst = mod.build(ctx, { type: 'puncher', x: vis.minX + 0.6, y: 0, z: 0 });
        inst.module = mod;
        ctx.world.enemies.push(inst);
      }).catch(() => {});
    }

    const dxP = P.x - self.x;
    const dzP = P.z - self.z;
    const distP = Math.hypot(dxP, dzP);
    if (distP < self.hitR + 0.42 && P.y < 2.6) {
      const nx = dxP / Math.max(0.01, distP);
      const nz = dzP / Math.max(0.01, distP);
      P.x = self.x + nx * (self.hitR + 0.5);
      P.z = ctx.belt.clampZ(self.z + nz * 0.8);
      if (self.state === 'charge') {
        ctx.damage.hurtPlayer(16, self.x, self.z, { knockdown: true });
      } else if (P.dashTimer > 0) {
        P.dashTimer = 0;
        P.vx = nx * 6.8;
        ctx.audio.play('armorClang');
        ctx.fx.spawnPopup(P.x, P.y + 1.5, P.z, ctx.i18n.t('popup.hitRedWeak'), '');
      }
    }

    self.timer -= dt;
    const spdMult = self.phase === 2 ? 1.25 : 1.0;

    if (self.state === 'stalk') {
      self.yaw = dxP >= 0 ? Math.PI / 2 : -Math.PI / 2;
      if (Math.abs(dxP) > 5.4) {
        self.x += Math.sign(dxP) * 3.2 * spdMult * dt;
        ud.wheels.forEach((w) => { w.rotation.x += dt * 5.0; });
      }
      if (Math.abs(dzP) > 0.3) {
        self.z = ctx.belt.clampZ(self.z + Math.sign(dzP) * 1.8 * dt, 0.85);
      }

      if (self.timer <= 0) {
        if (distP < 4.8 && ctx.rand() < 0.5) {
          self.state = 'slam_warn';
          self.timer = 0.90;
          ud.slamRing.visible = true;
          self.dangerZone = { kind: 'circle', x: self.x, z: self.z, r: 4.4 };
        } else {
          self.state = 'charge_warn';
          self.timer = 0.92;
          ud.chargeLane.visible = true;
          self.dangerZone = { kind: 'lane', x: self.x, z: self.z, fx: Math.sin(self.yaw), fz: 0, len: 13, halfW: 1.5 };
        }
      }
    } else if (self.state === 'charge_warn') {
      ud.chargeLane.material.opacity = 0.28 + Math.sin(nowSec * 24) * 0.16;
      if (self.timer <= 0) {
        self.state = 'charge';
        self.timer = 0.72;
        ud.chargeLane.visible = false;
      }
    } else if (self.state === 'charge') {
      self.x += Math.sin(self.yaw) * 15.5 * spdMult * dt;
      self.x = Math.max((self.spec.arenaMinX || 72) + 2.8, Math.min((self.spec.arenaMaxX || 96) - 2.8, self.x));
      ud.wheels.forEach((w) => { w.rotation.x += dt * 15; });
      if (self.timer <= 0) {
        self.state = 'breather';
        self.timer = 1.85;
        self.dangerZone = null;
      }
    } else if (self.state === 'slam_warn') {
      ud.slamRing.material.opacity = 0.26 + Math.sin(nowSec * 22) * 0.16;
      self.mesh.position.y = Math.sin((1 - Math.max(0, self.timer / 0.90)) * Math.PI) * 1.35;
      if (self.timer <= 0) {
        self.mesh.position.y = 0;
        ud.slamRing.visible = false;
        self.dangerZone = null;
        ctx.fx.spawnShockwave(self.x, 0.05, self.z, 0xf97316, 5.5, 0.32);
        ctx.camera.shake(0.36, 0.26);
        ctx.audio.play('dashHit');
        if (distP < 4.4 && P.y < 1.2) ctx.damage.hurtPlayer(16, self.x, self.z, { knockdown: true });
        self.state = 'breather';
        self.timer = 1.65;
      }
    } else if (self.state === 'breather') {
      if (self.timer <= 0) {
        self.state = 'stalk';
        self.timer = self.phase === 2 ? 1.5 : 2.0;
      }
    }

    if (self.state !== 'slam_warn') self.mesh.position.y = 0;
    self.mesh.position.x = self.x;
    self.mesh.position.z = self.z;
    self.mesh.rotation.y = self.yaw;
    self.shadow.position.set(self.x, 0.03, self.z);
  },

  onHit(self, _hit, ctx) {
    if (!self || !self.active || self.defeated) return;
    const P = ctx.player.state;
    ctx.audio.play('armorClang');
    ctx.fx.spawnPopup((P.x + self.x) * 0.5, 1.65, P.z, ctx.i18n.t('popup.armored'), '');
  },

  dispose(self, ctx) {
    disposeBaseBoss(self, ctx);
  }
};
