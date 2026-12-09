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

  const cyanMat = glossyMat(0x06b6d4);
  const pinkMat = glossyMat(0xf43f5e);
  const goldMat = glossyMat(0xfacc15);

  const hull = new THREE.Mesh(new THREE.ConeGeometry(0.48, 1.48, 12).rotateX(Math.PI / 2), cyanMat);
  hull.scale.set(1.0, 0.85, 1.0);
  hull.position.set(0, 0.56, 0.05);
  hull.castShadow = true;

  const horn = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.54, 10), pinkMat);
  horn.position.set(0, 1.04, 0.18);
  horn.rotation.x = 0.22;

  [-1, 1].forEach((s) => {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.1, 0.38), pinkMat);
    wing.position.set(s * 0.48, 0.58, -0.05);
    wing.rotation.z = -s * 0.2;
    bodyGrp.add(wing);
  });

  const spring = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.36, 10), goldMat);
  spring.position.set(0, 0.28, 0);

  const eyes = makeAngryEyes(0.18, 0.72, 0.54, 0.94);
  bodyGrp.add(hull, horn, spring, eyes);

  const wheels = [];
  [[0, 0.24, 0.52], [0, 0.24, -0.52]].forEach(([wx, wy, wz]) => {
    const w = makeWheel(0.24, 0.22);
    w.position.set(wx, wy, wz);
    bodyGrp.add(w);
    wheels.push(w);
  });

  const hpBar = makeEnemyHpBar(1.52, 1.0);
  root.add(hpBar);

  root.userData = { bodyGrp, wheels, spring, hpBar, flashMat: cyanMat, baseHex: 0x06b6d4 };
  return root;
}

export default {
  id: 'hopper-bike',
  build(ctx, spec) {
    return createBaseEnemy(ctx, 'hopper-bike', spec, buildMesh());
  },
  update(self, dt, ctx) {
    if (stepBaseEnemyCommon(self, dt, ctx)) return;

    const P = ctx.player.state;
    const dxP = P.x - self.x;
    const dzP = P.z - self.z;
    const distP = Math.hypot(dxP, dzP);
    const st = self.stats;

    self.timer -= dt;
    if (self.state === 'patrol') {
      if (self.timer <= 0) {
        self.state = 'crouch';
        self.timer = st.crouchSec || 0.40;
        const ang = distP < 10 ? Math.atan2(dxP, dzP) : ctx.rand() * Math.PI * 2;
        self.yaw = ang;
        self.dangerZone = { kind: 'circle', x: self.x + Math.sin(ang) * 3.1, z: self.z + Math.cos(ang) * 3.1, r: 1.5 };
      }
    } else if (self.state === 'crouch') {
      self.mesh.userData.bodyGrp.scale.set(1.16, 0.70, 1.16);
      if (self.timer <= 0) {
        self.state = 'hop';
        self.mesh.userData.bodyGrp.scale.set(0.9, 1.18, 0.9);
        self.vy = st.hopVy || 10.4;
        const hSpd = st.speed || 6.5;
        self.vx = Math.sin(self.yaw) * hSpd;
        self.vz = Math.cos(self.yaw) * hSpd;
      }
    } else if (self.state === 'hop') {
      self.x += self.vx * dt;
      self.z += self.vz * dt;
      self.y += self.vy * dt;
      self.vy -= 28 * dt;
      if (Math.hypot(self.x - self.homeX, self.z - self.homeZ) > self.radius + 2.5) {
        self.vx *= -0.5;
        self.vz *= -0.5;
      }
      if (self.y <= self.homeY) {
        self.y = self.homeY;
        self.vy = 0;
        self.mesh.userData.bodyGrp.scale.set(1, 1, 1);
        self.state = 'patrol';
        self.timer = st.hopCooldownSec || 1.1;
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
