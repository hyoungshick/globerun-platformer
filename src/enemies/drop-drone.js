import { glossyMat, ensureTextures } from '../world/textures.js';
import {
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

  const amberMat = glossyMat(0xf59e0b);
  const darkMat = glossyMat(0x1e293b);
  const lensMat = new THREE.MeshBasicMaterial({ color: 0xff2a55 });

  const core = new THREE.Mesh(new THREE.SphereGeometry(0.48, 18, 14), amberMat);
  core.scale.set(1.16, 0.8, 1.16);
  core.castShadow = true;

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.14, 18), darkMat);
  const eyeRing = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.04, 10, 20), darkMat);
  eyeRing.position.set(0, -0.02, 0.48);
  const lens = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), lensMat);
  lens.position.set(0, -0.02, 0.48);

  const brow = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.08, 0.1), darkMat);
  brow.position.set(0, 0.16, 0.5);
  bodyGrp.add(core, belt, eyeRing, lens, brow);

  const rotors = [];
  [[-0.58, 0.58], [0.58, 0.58], [-0.58, -0.58], [0.58, -0.58]].forEach(([rx, rz]) => {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 0.68), darkMat);
    arm.position.set(rx * 0.55, 0.1, rz * 0.55);
    arm.rotation.y = Math.atan2(rx, rz);
    const bladeGrp = new THREE.Group();
    bladeGrp.position.set(rx, 0.18, rz);
    const b1 = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.025, 0.08), new THREE.MeshBasicMaterial({ color: 0xbae6fd }));
    const b2 = b1.clone();
    b2.rotation.y = Math.PI / 2;
    bladeGrp.add(b1, b2);
    bodyGrp.add(arm, bladeGrp);
    rotors.push(bladeGrp);
  });

  const warnGrp = new THREE.Group();
  const outerRing = new THREE.Mesh(
    new THREE.RingGeometry(0.98, 1.2, 32).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false })
  );
  const fillDisc = new THREE.Mesh(
    new THREE.CircleGeometry(0.98, 32).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.3, depthWrite: false })
  );
  warnGrp.add(outerRing, fillDisc);
  warnGrp.visible = false;

  const hpBar = makeEnemyHpBar(0.92, 1.0);
  root.add(hpBar);

  root.userData = { bodyGrp, rotors, warnGrp, fillDisc, hpBar, flashMat: amberMat, baseHex: 0xf59e0b };
  return root;
}

export default {
  id: 'drop-drone',
  build(ctx, spec) {
    return createBaseEnemy(ctx, 'drop-drone', spec, buildMesh());
  },
  update(self, dt, ctx) {
    if (stepBaseEnemyCommon(self, dt, ctx)) return;

    const P = ctx.player.state;
    const distP = Math.hypot(P.x - self.x, P.z - self.z);
    const st = self.stats;
    const nowSec = ctx.loop.getClockSec();

    self.mesh.userData.rotors.forEach((r) => { r.rotation.y += dt * 28; });
    self.timer -= dt;

    if (self.state === 'patrol') {
      const ang = nowSec * (st.speed || 1.2) + self.homeX;
      self.x = self.homeX + Math.cos(ang) * (self.radius * 0.65);
      self.z = self.homeZ + Math.sin(ang) * Math.min(3.2, self.radius * 0.5);
      self.y += (self.homeY - self.y) * Math.min(1, dt * 4);
      if (distP < (st.aggroRange || 3.8) && self.timer <= 0) {
        self.state = 'warn';
        self.timer = st.warnSec || 0.70;
        self.dangerZone = { kind: 'circle', x: self.x, z: self.z, r: 1.3 };
        if (self.warnGrp) {
          self.warnGrp.visible = true;
          self.warnGrp.position.set(self.x, self.groundY + 0.05, self.z);
        }
      }
    } else if (self.state === 'warn') {
      if (self.warnGrp && self.mesh.userData.fillDisc) {
        const p = 1 - Math.max(0, self.timer / (st.warnSec || 0.70));
        self.mesh.userData.fillDisc.scale.setScalar(0.25 + p * 0.75);
      }
      if (self.timer <= 0) self.state = 'dive';
    } else if (self.state === 'dive') {
      self.y -= (st.diveSpeed || 18.0) * dt;
      if (self.y <= self.groundY + 0.45) {
        self.y = self.groundY + 0.45;
        self.state = 'recover';
        self.timer = st.recoverSec || 1.05;
        self.dangerZone = null;
        if (self.warnGrp) self.warnGrp.visible = false;
        ctx.fx.spawnShockwave(self.x, self.groundY, self.z, 0xf43f5e, 2.3, 0.22);
      }
    } else if (self.state === 'recover') {
      if (self.timer <= 0) {
        self.state = 'patrol';
        self.timer = st.cooldownSec || 1.3;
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
