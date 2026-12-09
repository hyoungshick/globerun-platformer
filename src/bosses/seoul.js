import { ensureTextures, glossyMat, makeShadowDisc } from '../world/textures.js';
import { makeAngryEyes } from '../enemies/enemy-base.js';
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

  const deck = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.25, 5.4), goldMat);
  deck.position.y = 1.25;
  deck.castShadow = true;

  const skirt = new THREE.Mesh(new THREE.BoxGeometry(3.65, 0.34, 5.65), jadeMat);
  skirt.position.y = 0.72;

  const pavilion = new THREE.Mesh(new THREE.BoxGeometry(2.75, 1.55, 3.15), crimsonMat);
  pavilion.position.set(0, 2.55, -0.35);
  pavilion.castShadow = true;

  [[-1.25, -1.75], [1.25, -1.75], [-1.25, 1.05], [1.25, 1.05]].forEach(([px, pz]) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 1.6, 10), crimsonMat);
    col.position.set(px, 2.55, pz);
    chassis.add(col);
  });

  const roof1 = new THREE.Mesh(new THREE.ConeGeometry(2.85, 1.15, 4), roofMat);
  roof1.rotation.y = Math.PI / 4;
  roof1.scale.set(1.15, 1.0, 1.32);
  roof1.position.set(0, 3.85, -0.35);
  roof1.castShadow = true;

  const finial = new THREE.Mesh(new THREE.OctahedronGeometry(0.34, 0), chromeMat);
  finial.position.set(0, 4.55, -0.35);

  const tigerGrp = new THREE.Group();
  tigerGrp.position.set(0, 1.6, 2.85);
  const tHead = new THREE.Mesh(new THREE.SphereGeometry(0.95, 18, 14), whiteTigerMat);
  tHead.scale.set(1.08, 0.95, 1.05);
  tHead.castShadow = true;
  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.48, 0.65), whiteTigerMat);
  snout.position.set(0, -0.22, 0.72);
  [-0.3, 0.3].forEach((fx) => {
    const fang = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.36, 8), chromeMat);
    fang.rotation.x = Math.PI;
    fang.position.set(fx, -0.5, 0.88);
    tigerGrp.add(fang);
  });
  const tEyes = makeAngryEyes(0.38, 0.16, 0.82, 1.45);
  tigerGrp.add(tHead, snout, tEyes);

  chassis.add(deck, skirt, pavilion, roof1, finial, tigerGrp);

  const wheels = [];
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.55 });
  [[-1.92, 0.82, 1.65], [1.92, 0.82, 1.65], [-1.92, 0.82, -1.65], [1.92, 0.82, -1.65]].forEach(([wx, wy, wz]) => {
    const wg = new THREE.Group();
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.82, 0.52, 18).rotateZ(Math.PI / 2), tireMat);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.56, 12).rotateZ(Math.PI / 2), chromeMat);
    tire.castShadow = true;
    wg.add(tire, hub);
    for (let s = 0; s < 3; s++) {
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.58, 1.25, 0.13), chromeMat);
      spoke.rotation.x = (s * Math.PI) / 3;
      wg.add(spoke);
    }
    wg.position.set(wx, wy, wz);
    chassis.add(wg);
    wheels.push(wg);
  });

  const sockets = [
    new THREE.Vector3(-1.85, 1.45, 0.2),
    new THREE.Vector3(1.85, 1.45, 0.2),
    new THREE.Vector3(0, 1.48, -2.85),
    new THREE.Vector3(-1.55, 2.45, -1.65),
    new THREE.Vector3(1.55, 2.45, -1.65),
    new THREE.Vector3(0, 2.35, 1.45)
  ];

  const chargeLane = new THREE.Mesh(
    new THREE.PlaneGeometry(3.8, 16).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({
      color: 0xf43f5e,
      transparent: true,
      opacity: 0.38,
      side: THREE.DoubleSide,
      depthWrite: false
    })
  );
  chargeLane.geometry.translate(0, 0, 8.5);
  chargeLane.position.y = 0.08;
  chargeLane.visible = false;
  root.add(chargeLane);

  const slamRing = new THREE.Mesh(
    new THREE.RingGeometry(0.8, 6.2, 40).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({
      color: 0xf97316,
      transparent: true,
      opacity: 0.36,
      side: THREE.DoubleSide,
      depthWrite: false
    })
  );
  slamRing.position.y = 0.09;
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

  // Freeze stage clear timer immediately so shown clearTime === saved bestTime.
  P.stageCleared = true;
  const clearTime = Number(P.stageTime.toFixed(1));

  ctx.events.emit('boss:sync');
  ctx.damage.hitstopAndShake(95, 0.55);
  ctx.audio.play('victory');
  ctx.fx.spawnDebris(self.x, self.y + 2.0, self.z, [0xf59e0b, 0xdc2626, 0x10b981, 0xfef08a], 30, 1.65);
  ctx.fx.spawnShockwave(self.x, self.y, self.z, 0xfde047, 9.5, 0.55);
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
  const bestTime = ctx.save.state.bestTime[stageId];
  ctx.save.persist();
  ctx.events.emit('hud:sync');

  setTimeout(() => {
    if (ctx.world.currentStageId === stageId && self.defeated) {
      ctx.events.emit('stage:victory', {
        stageId,
        stars,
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
    bMesh.position.set(spec.x, spec.y, spec.z);
    bMesh.rotation.y = -Math.PI / 2;
    wg.add(bMesh);

    const bShadow = makeShadowDisc(2.95);
    bShadow.position.set(spec.x, spec.y + 0.04, spec.z);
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
      y: spec.y,
      z: spec.z,
      yaw: -Math.PI / 2,
      hitR: 2.65,
      active: false,
      defeated: false,
      phase: 1,
      state: 'idle',
      timer: 1.4,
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

  update(self, dt, ctx) {
    if (!self || self.defeated) return;
    const P = ctx.player.state;
    const nowSec = ctx.loop.getClockSec();

    if (!self.active) {
      if (P.x >= (self.spec.triggerX || 82)) {
        self.active = true;
        ctx.events.emit('boss:sync');
        ctx.fx.spawnPopup(self.x, self.y + 4.2, self.z, ctx.i18n.t('popup.bossAppear'), 'crit');
      } else {
        return;
      }
    }

    const ud = self.mesh.userData;
    animateBossWeakPoints(self, nowSec, dt);

    if (P.dashTimer > 0 || P.overdriveTimer > 0) {
      for (const wp of self.wps) {
        if (!wp.alive) continue;
        wp.orb.getWorldPosition(_wpWorld);
        const d = Math.hypot(_wpWorld.x - P.x, _wpWorld.z - P.z);
        if (d < 1.9 && Math.abs(_wpWorld.y - (P.y + 0.95)) < 2.2) {
          wp.alive = false;
          wp.orb.visible = false;
          self.aliveWpsCount--;
          self.flashTimer = 0.22;
          P.dashTimer = 0;
          P.vx = -P.dashDirX * 8.2;
          P.vz = -P.dashDirZ * 8.2;
          P.vy = 6.4;
          P.grounded = false;
          P.canAirDash = true;

          ctx.damage.hitstopAndShake(90, 0.50);
          ctx.audio.play('weakBreak');
          ctx.damage.addCombo(3);
          ctx.damage.addGauge(ctx.data.moves.gauge.weakPoint || 32);
          ctx.fx.spawnShockwave(_wpWorld.x, self.y + 0.2, _wpWorld.z, 0xf43f5e, 5.4, 0.34);
          ctx.fx.spawnDebris(_wpWorld.x, _wpWorld.y, _wpWorld.z, [0xff2a55, 0xfef08a, 0xf97316], 15, 1.35);
          ctx.fx.spawnPopup(_wpWorld.x, _wpWorld.y + 0.9, _wpWorld.z, ctx.i18n.t('popup.weakSmash'), 'crit');

          if (self.aliveWpsCount <= 0) {
            if (self.phase === 1) {
              self.phase = 2;
              self.state = 'slam_warn';
              self.timer = 1.05;
              ud.pavilion.material.color.setHex(0x7c3aed);
              assignBossWeakPoints(self, self.spec.weakPointsPhase2 || 4, ctx.rand);
              ctx.fx.spawnShockwave(self.x, self.y, self.z, 0xfacc15, 7.8, 0.45);
              ctx.fx.spawnPopup(self.x, self.y + 4.4, self.z, ctx.i18n.t('popup.phase2'), 'crit');
            } else {
              defeatBoss(self, ctx);
              return;
            }
          } else {
            relocateRemainingBossWeakPoints(self, ctx.rand);
          }
          ctx.events.emit('boss:sync');
          break;
        }
      }
    }

    const dxP = P.x - self.x;
    const dzP = P.z - self.z;
    const distP = Math.hypot(dxP, dzP);
    if (distP < self.hitR + 0.45 && P.y < self.y + 3.4) {
      const nx = dxP / Math.max(0.01, distP);
      const nz = dzP / Math.max(0.01, distP);
      P.x = self.x + nx * (self.hitR + 0.55);
      P.z = self.z + nz * (self.hitR + 0.55);
      if (self.state === 'charge') {
        ctx.damage.hurtPlayer(1.0, self.x, self.z);
      } else if (P.dashTimer > 0) {
        P.dashTimer = 0;
        P.vx = nx * 7.8;
        P.vz = nz * 7.8;
        ctx.audio.play('armorClang');
        ctx.fx.spawnPopup(P.x, P.y + 1.5, P.z, ctx.i18n.t('popup.hitRedWeak'), '');
      }
    }

    self.timer -= dt;
    const spdMult = self.phase === 2 ? 1.3 : 1.0;

    if (self.state === 'idle' || self.state === 'stalk') {
      const targetYaw = Math.atan2(dxP, dzP);
      let dYaw = targetYaw - self.yaw;
      while (dYaw > Math.PI) dYaw -= Math.PI * 2;
      while (dYaw < -Math.PI) dYaw += Math.PI * 2;
      self.yaw += dYaw * Math.min(1, dt * 2.5 * spdMult);

      if (distP > 6.4) {
        self.x += Math.sin(self.yaw) * 3.6 * spdMult * dt;
        self.z += Math.cos(self.yaw) * 3.6 * spdMult * dt;
        ud.wheels.forEach((w) => { w.rotation.x += dt * 5.0; });
      }

      if (self.timer <= 0) {
        if (distP < 6.2 && ctx.rand() < 0.5) {
          self.state = 'slam_warn';
          self.timer = 0.92;
          ud.slamRing.visible = true;
          self.dangerZone = { kind: 'circle', x: self.x, z: self.z, r: 6.2 };
        } else {
          self.state = 'charge_warn';
          self.timer = 0.96;
          ud.chargeLane.visible = true;
          self.dangerZone = {
            kind: 'lane',
            x: self.x,
            z: self.z,
            fx: Math.sin(self.yaw),
            fz: Math.cos(self.yaw),
            len: 16,
            halfW: 2.0
          };
        }
      }
    } else if (self.state === 'charge_warn') {
      ud.chargeLane.material.opacity = 0.28 + Math.sin(nowSec * 24) * 0.16;
      if (self.timer <= 0) {
        self.state = 'charge';
        self.timer = 0.82;
        ud.chargeLane.visible = false;
      }
    } else if (self.state === 'charge') {
      self.x += Math.sin(self.yaw) * 17.0 * spdMult * dt;
      self.z += Math.cos(self.yaw) * 17.0 * spdMult * dt;
      self.x = Math.max((self.spec.arenaMinX || 80) + 3.2, Math.min((self.spec.arenaMaxX || 122) - 3.2, self.x));
      self.z = Math.max(-7.8, Math.min(7.8, self.z));
      ud.wheels.forEach((w) => { w.rotation.x += dt * 16; });
      if (self.timer <= 0) {
        self.state = 'breather';
        self.timer = 1.6;
        self.dangerZone = null;
      }
    } else if (self.state === 'slam_warn') {
      ud.slamRing.material.opacity = 0.26 + Math.sin(nowSec * 22) * 0.16;
      self.mesh.position.y = self.y + Math.sin((1 - Math.max(0, self.timer / 0.92)) * Math.PI) * 1.45;
      if (self.timer <= 0) {
        self.mesh.position.y = self.y;
        ud.slamRing.visible = false;
        self.dangerZone = null;
        ctx.fx.spawnShockwave(self.x, self.y, self.z, 0xf97316, 7.2, 0.35);
        ctx.camera.shake(0.38, 0.28);
        ctx.audio.play('dashHit');
        if (distP < 6.2 && P.y < self.y + 1.4) ctx.damage.hurtPlayer(1.0, self.x, self.z);
        self.state = 'breather';
        self.timer = 1.4;
      }
    } else if (self.state === 'breather') {
      if (self.timer <= 0) {
        self.state = 'stalk';
        self.timer = self.phase === 2 ? 1.6 : 2.2;
      }
    }

    if (self.state !== 'slam_warn') self.mesh.position.y = self.y;
    self.mesh.position.x = self.x;
    self.mesh.position.z = self.z;
    self.mesh.rotation.y = self.yaw;
    self.shadow.position.set(self.x, self.y + 0.04, self.z);
  },

  onHit(self, hit, ctx) {
    if (!self || !self.active || self.defeated) return;
    const P = ctx.player.state;
    if (hit.source === 'melee') {
      ctx.audio.play('armorClang');
      ctx.fx.spawnPopup(
        (P.x + self.x) * 0.5,
        P.y + 1.6,
        (P.z + self.z) * 0.5,
        ctx.i18n.t('popup.armored'),
        ''
      );
    }
  },

  dispose(self, ctx) {
    disposeBaseBoss(self, ctx);
  }
};
