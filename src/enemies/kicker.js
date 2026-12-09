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

function buildKickerMesh() {
  const root = buildBipedGruntRig({
    primaryHex: 0x06b6d4,
    secondaryHex: 0xf43f5e,
    darkHex: 0x0f172a,
    torsoScale: [0.92, 1.0, 0.92],
    headHex: 0x0284c7
  });
  const ud = root.userData;
  const pinkMat = glossyMat(0xf43f5e);
  const chrome = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.18 });

  // Vehicle parts: aero scooter fairing crest, handlebar shoulder grips, exhaust-pipe shin guards & wheel-hub boots!
  const crest = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.46, 8), pinkMat);
  crest.position.set(0, 0.28, -0.02);
  crest.rotation.x = -0.35;
  ud.head.add(crest);

  const visor = new THREE.Mesh(
    new THREE.BoxGeometry(0.48, 0.13, 0.10),
    new THREE.MeshBasicMaterial({ color: 0xfef08a })
  );
  visor.position.set(0, 0.04, 0.21);
  ud.head.add(visor);

  const handlebar = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.92, 8).rotateZ(Math.PI / 2), chrome);
  handlebar.position.set(0, 1.18, -0.18);
  ud.bodyGrp.add(handlebar);

  [ud.legL, ud.legR].forEach((leg) => {
    const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.42, 8), chrome);
    exhaust.position.set(0, -0.26, -0.14);
    const bootWheel = makeWheel(0.13, 0.10);
    bootWheel.position.set(0, -0.46, 0.06);
    leg.add(exhaust, bootWheel);
  });

  return root;
}

export default {
  id: 'kicker',

  build(ctx, spec) {
    return createBaseEnemy(ctx, 'kicker', spec, buildKickerMesh());
  },

  update(self, dt, ctx) {
    if (stepBaseEnemyCommon(self, dt, ctx)) return;
    const P = ctx.player.state;
    const nowSec = ctx.loop.getClockSec();
    const prefRange = self.stats.preferredRange || 2.05;

    if (self.state === 'approach') {
      if (stepBrawlerApproach(self, dt, ctx, prefRange)) {
        self.state = 'windup';
        self.timer = self.stats.windupSec || 0.56;
        self.attackDidHit = false;
      }
      return;
    }

    if (self.state === 'windup') {
      self.timer -= dt;
      self.facing = P.x >= self.x ? 1 : -1;
      animateBipedPose(self, 'windup_kick', nowSec);
      syncBaseEnemyTransform(self);
      if (self.timer <= 0) {
        self.state = 'attack';
        self.timer = self.stats.attackSec || 0.26;
      }
      return;
    }

    if (self.state === 'attack') {
      self.timer -= dt;
      self.x += self.facing * (self.stats.lungeSpeed || 7.5) * dt;
      ctx.belt.clampEntity(self, 0.45, 0.36, true);
      animateBipedPose(self, 'attack_kick', nowSec);
      syncBaseEnemyTransform(self);

      if (!self.attackDidHit) {
        const dx = (P.x - self.x) * self.facing;
        const dz = Math.abs(P.z - self.z);
        if (dx >= -0.25 && dx <= (self.stats.attackReach || 2.15) && dz <= (self.stats.depthTol || 0.74) && P.y < 1.25) {
          self.attackDidHit = true;
          ctx.damage.hurtPlayer(self.damage, self.x, self.z);
        }
      }

      if (self.timer <= 0) {
        ctx.director.releaseAttackToken(self);
        self.state = 'recover';
        self.timer = self.stats.recoverSec || 0.72;
        self.attackCd = 1.25;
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
