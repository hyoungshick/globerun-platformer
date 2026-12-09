import { glossyMat, ensureTextures } from '../world/textures.js';
import {
  makeAngryEyes,
  makeWheel,
  makeEnemyHpBar,
  createBaseEnemy,
  stepBaseEnemyCommon,
  syncBaseEnemyTransform,
  applyBaseEnemyHit,
  disposeBaseEnemy
} from './enemy-base.js';

function buildMesh() {
  ensureTextures();
  const root = new THREE.Group();
  const bodyGrp = new THREE.Group();
  root.add(bodyGrp);

  const redMat = glossyMat(0xef4444);
  const yellowMat = glossyMat(0xfacc15);
  const cabMat = glossyMat(0x38bdf8, { metalness: 0.45, roughness: 0.14 });
  const chrome = new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.82, roughness: 0.18 });
  const headLightMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.46, 1.52), redMat);
  chassis.position.y = 0.44;
  chassis.castShadow = true;

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.42, 0.84), yellowMat);
  cabin.position.set(0, 0.84, -0.06);
  cabin.castShadow = true;

  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.93, 0.24, 0.46), cabMat);
  visor.position.set(0, 0.84, 0.2);

  const roofHat = new THREE.Mesh(new THREE.ConeGeometry(0.68, 0.34, 4), glossyMat(0x1e293b));
  roofHat.rotation.y = Math.PI / 4;
  roofHat.position.set(0, 1.2, -0.06);

  const bumper = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.18, 0.22), chrome);
  bumper.position.set(0, 0.3, 0.8);

  [-0.36, 0.36].forEach((hx) => {
    const hl = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), headLightMat);
    hl.position.set(hx, 0.44, 0.78);
    bodyGrp.add(hl);
  });

  const eyes = makeAngryEyes(0.24, 0.62, 0.76, 1.02);
  bodyGrp.add(chassis, cabin, visor, roofHat, bumper, eyes);

  const wheels = [];
  [[-0.56, 0.24, 0.48], [0.56, 0.24, 0.48], [-0.56, 0.24, -0.48], [0.56, 0.24, -0.48]].forEach(([wx, wy, wz]) => {
    const w = makeWheel(0.24, 0.2);
    w.position.set(wx, wy, wz);
    bodyGrp.add(w);
    wheels.push(w);
  });

  const laneMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1.25, 4.6).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.36, side: THREE.DoubleSide, depthWrite: false })
  );
  laneMesh.geometry.translate(0, 0, 2.5);
  laneMesh.position.y = 0.05;
  laneMesh.visible = false;
  root.add(laneMesh);

  const hpBar = makeEnemyHpBar(1.55, 1.05);
  root.add(hpBar);

  root.userData = { bodyGrp, wheels, laneMesh, hpBar, flashMat: redMat, baseHex: 0xef4444 };
  return root;
}

export default {
  id: 'patrol-car',
  build(ctx, spec) {
    const self = createBaseEnemy(ctx, 'patrol-car', spec, buildMesh());
    self.lungeCd = 0;
    self.warnTimer = 0;
    return self;
  },
  update(self, dt, ctx) {
    if (stepBaseEnemyCommon(self, dt, ctx)) return;

    const P = ctx.player.state;
    const dxP = P.x - self.x;
    const dzP = P.z - self.z;
    const distP = Math.hypot(dxP, dzP);
    const lane = self.mesh.userData.laneMesh;
    const st = self.stats;
    const nowSec = ctx.loop.getClockSec();

    if (self.state === 'patrol') {
      self.timer += dt;
      const targetX = self.homeX + Math.sin(self.timer * 1.45) * self.radius;
      const targetZ = self.homeZ + Math.cos(self.timer * 1.05) * Math.min(3.0, self.radius * 0.55);
      const vx = (targetX - self.x) * (st.speed || 2.5);
      const vz = (targetZ - self.z) * (st.speed || 2.5);
      self.x += vx * dt;
      self.z += vz * dt;
      if (distP < (st.aggroRange || 6.8)) {
        self.yaw = Math.atan2(dxP, dzP);
        self.lungeCd -= dt;
        if (self.lungeCd <= 0 && distP > 1.8) {
          self.state = 'lunge_warn';
          self.warnTimer = st.lungeWarnSec || 0.62;
          if (lane) lane.visible = true;
          self.dangerZone = { kind: 'lane', x: self.x, z: self.z, fx: Math.sin(self.yaw), fz: Math.cos(self.yaw), len: 4.6, halfW: 0.72 };
        }
      } else if (Math.hypot(vx, vz) > 0.1) {
        self.yaw = Math.atan2(vx, vz);
      }
      self.mesh.userData.wheels.forEach((w) => { w.rotation.x += dt * 8; });
    } else if (self.state === 'lunge_warn') {
      self.warnTimer -= dt;
      if (lane) lane.material.opacity = 0.25 + Math.sin(nowSec * 24) * 0.15;
      if (self.warnTimer <= 0) {
        self.state = 'lunge';
        self.warnTimer = st.lungeDurSec || 0.44;
        if (lane) lane.visible = false;
      }
    } else if (self.state === 'lunge') {
      self.warnTimer -= dt;
      const lSpd = st.lungeSpeed || 10.5;
      self.x += Math.sin(self.yaw) * lSpd * dt;
      self.z += Math.cos(self.yaw) * lSpd * dt;
      const bounds = ctx.world.stageData && ctx.world.stageData.bounds;
      if (bounds) {
        self.z = Math.max(bounds.minZ + 0.9, Math.min(bounds.maxZ - 0.9, self.z));
      }
      self.mesh.userData.wheels.forEach((w) => { w.rotation.x += dt * 15; });
      if (self.warnTimer <= 0) {
        self.state = 'patrol';
        self.lungeCd = st.lungeCooldownSec || 2.0;
        self.dangerZone = null;
      }
    }

    syncBaseEnemyTransform(self);
  },
  onHit(self, hit, ctx) {
    applyBaseEnemyHit(self, hit, ctx);
  },
  dispose(self, ctx) {
    disposeBaseEnemy(self, ctx);
  }
};
