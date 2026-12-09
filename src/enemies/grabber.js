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

function buildGrabberMesh() {
  const root = buildBipedGruntRig({
    primaryHex: 0xf59e0b,
    secondaryHex: 0x1e293b,
    darkHex: 0x27272a,
    torsoScale: [1.18, 1.08, 1.12],
    headHex: 0x78350f
  });
  const ud = root.userData;
  const steel = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.82, roughness: 0.22 });

  // Vehicle parts: tow-truck beacon dome on helmet, tire shoulder pauldrons, and winch-clamp forearms!
  const beacon = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.13, 0.14, 12),
    new THREE.MeshBasicMaterial({ color: 0xf43f5e })
  );
  beacon.position.set(0, 0.28, 0);
  ud.head.add(beacon);

  [-0.48, 0.48].forEach((sx) => {
    const pauldron = makeWheel(0.20, 0.16);
    pauldron.position.set(sx, 1.18, 0);
    ud.bodyGrp.add(pauldron);
  });

  [ud.armL, ud.armR].forEach((arm) => {
    const clamp = new THREE.Mesh(
      new THREE.TorusGeometry(0.14, 0.045, 8, 14, Math.PI * 1.35),
      steel
    );
    clamp.position.set(0, -0.48, 0.05);
    clamp.rotation.y = Math.PI / 2;
    arm.add(clamp);
  });

  return root;
}

export default {
  id: 'grabber',

  build(ctx, spec) {
    return createBaseEnemy(ctx, 'grabber', spec, buildGrabberMesh());
  },

  update(self, dt, ctx) {
    if (stepBaseEnemyCommon(self, dt, ctx)) return;
    const P = ctx.player.state;
    const nowSec = ctx.loop.getClockSec();

    if (self.holdingPlayer) {
      if (P.grabbedBy !== self || P.specialTimer > 0 || P.downTimer > 0) {
        self.holdingPlayer = false;
        ctx.director.releaseAttackToken(self);
        self.state = 'recover';
        self.timer = 0.8;
        return;
      }
      self.timer -= dt;
      self.x = P.x - self.facing * 0.78;
      self.z = P.z;
      animateBipedPose(self, 'attack_grab', nowSec);
      syncBaseEnemyTransform(self);

      self.squeezeTick = (self.squeezeTick || 0) + dt;
      if (self.squeezeTick >= 0.55) {
        self.squeezeTick = 0;
        ctx.damage.hurtPlayer(Math.round((self.stats.holdDps || 7) * 0.55), self.x, self.z, { dot: true });
      }

      if (self.timer <= 0) {
        self.holdingPlayer = false;
        P.grabbedBy = null;
        ctx.director.releaseAttackToken(self);
        self.state = 'recover';
        self.timer = 0.85;
        self.attackCd = 1.8;
      }
      return;
    }

    if (self.state === 'approach') {
      if (stepBrawlerApproach(self, dt, ctx, 1.25)) {
        self.state = 'windup';
        self.timer = self.stats.windupSec || 0.66;
        self.attackDidHit = false;
      }
      return;
    }

    if (self.state === 'windup') {
      self.timer -= dt;
      self.facing = P.x >= self.x ? 1 : -1;
      animateBipedPose(self, 'windup_grab', nowSec);
      syncBaseEnemyTransform(self);
      if (self.timer <= 0) {
        self.state = 'attack';
        self.timer = self.stats.attackSec || 0.28;
      }
      return;
    }

    if (self.state === 'attack') {
      self.timer -= dt;
      self.x += self.facing * 3.4 * dt;
      ctx.belt.clampEntity(self, 0.45, 0.36, true);
      animateBipedPose(self, 'attack_grab', nowSec);
      syncBaseEnemyTransform(self);

      if (!self.attackDidHit && !P.grabbedBy && P.invulnTimer <= 0 && P.downTimer <= 0 && P.specialTimer <= 0) {
        const dx = (P.x - self.x) * self.facing;
        const dz = Math.abs(P.z - self.z);
        if (dx >= -0.2 && dx <= (self.stats.attackReach || 1.5) && dz <= (self.stats.depthTol || 0.72) && P.y < 0.9) {
          self.attackDidHit = true;
          if (P.grabTarget) ctx.grab.releaseGrab(false);
          P.grabbedBy = self;
          P.grabbedEscapeProgress = 0;
          self.holdingPlayer = true;
          self.squeezeTick = 0;
          self.timer = self.stats.holdSec || 2.3;
          ctx.audio.play('hurt');
          ctx.fx.spawnPopup(P.x, P.y + 1.9, P.z, ctx.i18n.t('popup.grabbed'), 'crit');
          return;
        }
      }

      if (self.timer <= 0) {
        ctx.director.releaseAttackToken(self);
        self.state = 'recover';
        self.timer = self.stats.recoverSec || 0.95;
        self.attackCd = 1.6;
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
