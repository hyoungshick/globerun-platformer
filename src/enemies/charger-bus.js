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

  const crimson = glossyMat(0xdc2626);
  const gold = glossyMat(0xfacc15);
  const glass = glossyMat(0x38bdf8, { metalness: 0.6, roughness: 0.12 });
  const steel = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.82, roughness: 0.22 });

  const box = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.56, 2.36), crimson);
  box.position.y = 0.98;
  box.castShadow = true;

  const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.16, 2.4), gold);
  stripe.position.y = 0.98;

  const win1 = new THREE.Mesh(new THREE.BoxGeometry(1.53, 0.34, 1.96), glass);
  win1.position.y = 0.66;
  const win2 = new THREE.Mesh(new THREE.BoxGeometry(1.53, 0.34, 1.96), glass);
  win2.position.y = 1.36;

  const plow = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.44, 0.34), steel);
  plow.position.set(0, 0.42, 1.26);

  const eyes = makeAngryEyes(0.34, 0.68, 1.2, 1.22);
  bodyGrp.add(box, stripe, win1, win2, plow, eyes);

  const wheels = [];
  [[-0.76, 0.28, 0.72], [0.76, 0.28, 0.72], [-0.76, 0.28, -0.72], [0.76, 0.28, -0.72]].forEach(([wx, wy, wz]) => {
    const w = makeWheel(0.28, 0.24);
    w.position.set(wx, wy, wz);
    bodyGrp.add(w);
    wheels.push(w);
  });

  const laneMat = new THREE.MeshBasicMaterial({
    color: 0xf43f5e,
    transparent: true,
    opacity: 0.4,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const laneMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.88, 8.5).rotateX(-Math.PI / 2), laneMat);
  laneMesh.geometry.translate(0, 0, 4.5);
  laneMesh.position.y = 0.06;
  laneMesh.visible = false;
  root.add(laneMesh);

  const hpBar = makeEnemyHpBar(2.15, 1.55);
  root.add(hpBar);

  root.userData = { bodyGrp, wheels, laneMesh, hpBar, flashMat: crimson, baseHex: 0xdc2626 };
  return root;
}

export default {
  id: 'charger-bus',
  build(ctx, spec) {
    return createBaseEnemy(ctx, 'charger-bus', spec, buildMesh());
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

    self.timer -= dt;
    if (self.state === 'patrol') {
      if (distP < 11.5) {
        const targetYaw = Math.atan2(dxP, dzP);
        let dYaw = targetYaw - self.yaw;
        while (dYaw > Math.PI) dYaw -= Math.PI * 2;
        while (dYaw < -Math.PI) dYaw += Math.PI * 2;
        self.yaw += dYaw * Math.min(1, dt * (st.speed || 3.8));
      }
      if (distP < (st.aggroRange || 10.0) && self.timer <= 0) {
        self.state = 'telegraph';
        self.timer = st.telegraphSec || 0.88;
        if (lane) lane.visible = true;
        self.dangerZone = { kind: 'lane', x: self.x, z: self.z, fx: Math.sin(self.yaw), fz: Math.cos(self.yaw), len: 8.5, halfW: 1.0 };
      }
    } else if (self.state === 'telegraph') {
      if (lane) lane.material.opacity = 0.28 + Math.sin(nowSec * 22) * 0.16;
      if (self.timer <= 0) {
        self.state = 'charge';
        self.timer = st.chargeDurSec || 0.62;
        if (lane) lane.visible = false;
      }
    } else if (self.state === 'charge') {
      const cSpd = st.chargeSpeed || 14.0;
      self.x += Math.sin(self.yaw) * cSpd * dt;
      self.z += Math.cos(self.yaw) * cSpd * dt;
      const bounds = ctx.world.stageData && ctx.world.stageData.bounds;
      if (bounds) {
        self.z = Math.max(bounds.minZ + 1.2, Math.min(bounds.maxZ - 1.2, self.z));
      }
      self.mesh.userData.wheels.forEach((w) => { w.rotation.x += dt * 16; });
      if (self.timer <= 0) {
        self.state = 'cooldown';
        self.timer = st.cooldownSec || 1.35;
        self.dangerZone = null;
      }
    } else if (self.state === 'cooldown') {
      if (self.timer <= 0) {
        self.state = 'patrol';
        self.timer = 1.1;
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
