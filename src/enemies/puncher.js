import { glossyMat } from '../world/textures.js';
import {
  makeWheel,
  buildBipedGruntRig,
  createBaseEnemy,
  stepBaseEnemyCommon,
  stepBrawlerApproach,
  animateBipedPose,
  syncBaseEnemyTransform,
  applyBaseEnemyHit,
  disposeBaseEnemy
} from './enemy-base.js';

function buildPuncherMesh() {
  const root = buildBipedGruntRig({
    primaryHex: 0xef4444,
    secondaryHex: 0xfacc15,
    darkHex: 0x1e293b,
    headHex: 0x334155
  });
  const ud = root.userData;
  const chrome = new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.85, roughness: 0.18 });
  const headlightMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

  // Vehicle parts: car bumper chest grille, headlight shoulder pads, spare tire backpack, chrome bumper fists!
  const grille = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.18, 0.08), chrome);
  grille.position.set(0, 0.88, 0.24);
  ud.bodyGrp.add(grille);

  [-0.36, 0.36].forEach((sx) => {
    const hl = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), headlightMat);
    hl.position.set(sx, 1.12, 0.18);
    ud.bodyGrp.add(hl);
  });

  const spareTire = makeWheel(0.24, 0.16);
  spareTire.rotation.y = Math.PI / 2;
  spareTire.position.set(0, 0.92, -0.28);
  ud.bodyGrp.add(spareTire);

  const roofCap = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.11, 0.20), glossyMat(0xfacc15));
  roofCap.position.set(0, 0.24, 0);
  ud.head.add(roofCap);

  [ud.armL, ud.armR].forEach((arm) => {
    const fist = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.20, 0.26), chrome);
    fist.position.set(0, -0.44, 0.03);
    arm.add(fist);
  });

  return root;
}

export default {
  id: 'puncher',

  build(ctx, spec) {
    return createBaseEnemy(ctx, 'puncher', spec, buildPuncherMesh());
  },

  update(self, dt, ctx) {
    if (stepBaseEnemyCommon(self, dt, ctx)) return;
    const P = ctx.player.state;
    const nowSec = ctx.loop.getClockSec();

    if (self.state === 'approach') {
      if (stepBrawlerApproach(self, dt, ctx, 1.25)) {
        self.state = 'windup';
        self.timer = self.stats.windupSec || 0.52;
        self.attackDidHit = false;
      }
      return;
    }

    if (self.state === 'windup') {
      self.timer -= dt;
      self.facing = P.x >= self.x ? 1 : -1;
      animateBipedPose(self, 'windup_punch', nowSec);
      syncBaseEnemyTransform(self);
      if (self.timer <= 0) {
        self.state = 'attack';
        self.timer = self.stats.attackSec || 0.22;
      }
      return;
    }

    if (self.state === 'attack') {
      self.timer -= dt;
      self.x += self.facing * 2.8 * dt;
      ctx.belt.clampEntity(self, 0.45, 0.36, true);
      animateBipedPose(self, 'attack_punch', nowSec);
      syncBaseEnemyTransform(self);

      if (!self.attackDidHit) {
        const dx = (P.x - self.x) * self.facing;
        const dz = Math.abs(P.z - self.z);
        if (dx >= -0.2 && dx <= (self.stats.attackReach || 1.55) && dz <= (self.stats.depthTol || 0.72) && P.y < 1.1) {
          self.attackDidHit = true;
          ctx.damage.hurtPlayer(self.damage, self.x, self.z);
        }
      }

      if (self.timer <= 0) {
        ctx.director.releaseAttackToken(self);
        self.state = 'recover';
        self.timer = self.stats.recoverSec || 0.65;
        self.attackCd = 1.05;
      }
      return;
    }

    if (self.state === 'recover') {
      self.timer -= dt;
      animateBipedPose(self, 'idle', nowSec);
      syncBaseEnemyTransform(self);
      if (self.timer <= 0) {
        self.state = 'approach';
      }
    }
  },

  onHit(self, hit, ctx) {
    applyBaseEnemyHit(self, hit, ctx);
  },

  dispose(self, ctx) {
    disposeBaseEnemy(self, ctx);
  }
};
