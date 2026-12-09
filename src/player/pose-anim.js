// Keyframe pose animation system per body part, smoothly blended over time.
// Covers every pose in GAME_DESIGN.md Section 7:
// idle, walk, run, jab1, jab2, hook, uppercut, jump, jump_kick, dash,
// grab, knee, throw_fwd, throw_back, weapon_swing, pickup, hurt, down, getup, special, victory.

const BASE_POSE = {
  torsoPitch: 0,
  torsoYaw: 0,
  torsoRoll: 0,
  torsoY: 0,
  armLX: -0.75,
  armLZ: 0.45,
  armRX: -0.85,
  armRZ: -0.45,
  footLX: -0.26,
  footLY: 0.15,
  footLZ: 0.14,
  footRX: 0.26,
  footRY: 0.15,
  footRZ: 0.14,
  goggleX: -0.30,
  blendSpeed: 18
};

export const HERO_POSES = {
  idle: {
    torsoPitch: 0.05,
    torsoYaw: -0.18,
    armLX: -1.05,
    armLZ: 0.36,
    armRX: -0.95,
    armRZ: -0.42,
    footLZ: 0.20,
    footRZ: 0.04,
    blendSpeed: 14
  },
  walk: {
    torsoPitch: 0.10,
    torsoYaw: 0,
    armLX: -0.85,
    armLZ: 0.44,
    armRX: -0.85,
    armRZ: -0.44,
    blendSpeed: 16
  },
  run: {
    torsoPitch: 0.34,
    torsoYaw: 0,
    armLX: -1.1,
    armLZ: 0.5,
    armRX: -1.1,
    armRZ: -0.5,
    goggleX: -0.16,
    blendSpeed: 20
  },
  jab1: {
    torsoPitch: 0.16,
    torsoYaw: 0.48,
    armLX: -1.62,
    armLZ: 0.08,
    armRX: -0.75,
    armRZ: -0.55,
    footLZ: 0.28,
    footRZ: -0.05,
    blendSpeed: 38
  },
  jab2: {
    torsoPitch: 0.18,
    torsoYaw: -0.54,
    armLX: -0.72,
    armLZ: 0.52,
    armRX: -1.68,
    armRZ: -0.06,
    footLZ: -0.04,
    footRZ: 0.30,
    blendSpeed: 38
  },
  hook: {
    torsoPitch: 0.22,
    torsoYaw: -0.82,
    torsoRoll: -0.12,
    armLX: -0.68,
    armLZ: 0.62,
    armRX: -1.55,
    armRZ: -0.78,
    footRZ: 0.34,
    blendSpeed: 34
  },
  uppercut: {
    torsoPitch: -0.22,
    torsoYaw: -0.58,
    torsoY: 0.16,
    armLX: -0.55,
    armLZ: 0.58,
    armRX: -2.45,
    armRZ: -0.16,
    footRY: 0.24,
    footRZ: 0.30,
    blendSpeed: 36
  },
  jump: {
    torsoPitch: 0.12,
    armLX: -1.25,
    armLZ: 0.55,
    armRX: -1.25,
    armRZ: -0.55,
    footLY: 0.24,
    footLZ: 0.06,
    footRY: 0.22,
    footRZ: 0.20,
    blendSpeed: 24
  },
  jump_kick: {
    torsoPitch: -0.28,
    torsoYaw: -0.32,
    armLX: -0.95,
    armLZ: 0.78,
    armRX: -0.72,
    armRZ: -0.78,
    footLY: 0.22,
    footLZ: -0.08,
    footRY: 0.32,
    footRZ: 0.54,
    goggleX: -0.14,
    blendSpeed: 36
  },
  dash: {
    torsoPitch: 0.52,
    torsoYaw: -0.22,
    armLX: -1.45,
    armLZ: 0.22,
    armRX: -1.65,
    armRZ: -0.15,
    footLY: 0.18,
    footLZ: -0.16,
    footRY: 0.16,
    footRZ: 0.26,
    goggleX: -0.08,
    blendSpeed: 34
  },
  grab: {
    torsoPitch: 0.18,
    torsoYaw: 0,
    armLX: -1.48,
    armLZ: 0.20,
    armRX: -1.48,
    armRZ: -0.20,
    footLZ: 0.22,
    footRZ: 0.06,
    blendSpeed: 26
  },
  knee: {
    torsoPitch: 0.30,
    torsoY: 0.06,
    armLX: -1.15,
    armLZ: 0.26,
    armRX: -1.15,
    armRZ: -0.26,
    footLY: 0.15,
    footRY: 0.44,
    footRZ: 0.42,
    blendSpeed: 38
  },
  throw_fwd: {
    torsoPitch: 0.46,
    torsoYaw: -0.45,
    armLX: -1.85,
    armLZ: 0.28,
    armRX: -1.95,
    armRZ: -0.28,
    footRZ: 0.32,
    blendSpeed: 32
  },
  throw_back: {
    torsoPitch: -0.48,
    torsoYaw: 0.38,
    torsoY: 0.08,
    armLX: -2.45,
    armLZ: 0.32,
    armRX: -2.45,
    armRZ: -0.32,
    blendSpeed: 32
  },
  weapon_swing: {
    torsoPitch: 0.28,
    torsoYaw: -0.68,
    armLX: -0.82,
    armLZ: 0.55,
    armRX: -1.78,
    armRZ: -0.42,
    footRZ: 0.32,
    blendSpeed: 36
  },
  pickup: {
    torsoPitch: 0.58,
    torsoY: -0.20,
    armLX: -1.2,
    armLZ: 0.38,
    armRX: -1.35,
    armRZ: -0.22,
    blendSpeed: 30
  },
  hurt: {
    torsoPitch: -0.34,
    torsoRoll: 0.14,
    armLX: -0.45,
    armLZ: 0.85,
    armRX: -0.45,
    armRZ: -0.85,
    blendSpeed: 32
  },
  down: {
    torsoPitch: -1.48,
    torsoY: -0.44,
    armLX: -0.35,
    armLZ: 1.05,
    armRX: -0.35,
    armRZ: -1.05,
    footLY: 0.18,
    footRY: 0.18,
    blendSpeed: 22
  },
  getup: {
    torsoPitch: 0.32,
    torsoY: -0.10,
    armLX: -1.15,
    armLZ: 0.45,
    armRX: -1.15,
    armRZ: -0.45,
    blendSpeed: 22
  },
  special: {
    torsoPitch: -0.26,
    torsoY: 0.12,
    armLX: -2.15,
    armLZ: 0.95,
    armRX: -2.15,
    armRZ: -0.95,
    footLY: 0.20,
    footLZ: -0.06,
    footRY: 0.20,
    footRZ: 0.28,
    goggleX: -0.10,
    blendSpeed: 34
  },
  victory: {
    torsoPitch: -0.14,
    torsoY: 0.08,
    armLX: -2.55,
    armLZ: 0.48,
    armRX: -2.55,
    armRZ: -0.48,
    blendSpeed: 18
  }
};

export function createPoseAnimator() {
  const cur = Object.assign({}, BASE_POSE);
  let currentName = 'idle';

  function update(poseName, dt, nowSec, moveRatio = 0, actionProgress = 0) {
    currentName = HERO_POSES[poseName] ? poseName : 'idle';
    const tgt = Object.assign({}, BASE_POSE, HERO_POSES[currentName]);

    // Add natural cyclic motion for idle, walk, and run
    if (currentName === 'idle') {
      const b = Math.sin(nowSec * 5.2);
      tgt.torsoY += b * 0.025;
      tgt.armLX += b * 0.06;
      tgt.armRX -= b * 0.06;
    } else if (currentName === 'walk' || currentName === 'run') {
      const freq = currentName === 'run' ? 19.5 : 12.5;
      const amp = (currentName === 'run' ? 1.0 : 0.68) * Math.max(0.35, moveRatio);
      const cyc = Math.sin(nowSec * freq);
      tgt.torsoY += Math.abs(cyc) * 0.05 * amp;
      tgt.torsoYaw += cyc * 0.16 * amp;
      tgt.armLX = -0.82 - cyc * 0.72 * amp;
      tgt.armRX = -0.82 + cyc * 0.72 * amp;
      tgt.footLZ = 0.14 + cyc * 0.24 * amp;
      tgt.footRZ = 0.14 - cyc * 0.24 * amp;
      tgt.footLY = 0.15 + Math.max(0, -cyc) * 0.11 * amp;
      tgt.footRY = 0.15 + Math.max(0, cyc) * 0.11 * amp;
    } else if (currentName === 'weapon_swing') {
      // Wind-up overhead -> smash down across progress [0..1]
      const swingArc = actionProgress < 0.28 ? -2.45 : -1.35 + (actionProgress - 0.28) * 0.85;
      tgt.armRX = swingArc;
    }

    const rate = Math.min(1, dt * (tgt.blendSpeed || 18));
    for (const key of Object.keys(BASE_POSE)) {
      if (key === 'blendSpeed') continue;
      cur[key] += (tgt[key] - cur[key]) * rate;
    }
    return cur;
  }

  function applyToHero(pose, heroTiltPivot, heroModel) {
    heroTiltPivot.rotation.x = pose.torsoPitch;
    heroTiltPivot.rotation.y = pose.torsoYaw;
    heroTiltPivot.rotation.z = pose.torsoRoll;
    heroTiltPivot.position.y = 0.72 + pose.torsoY;

    const ud = heroModel.userData;
    if (!ud) return;
    if (ud.armL) {
      ud.armL.rotation.x = pose.armLX;
      ud.armL.rotation.z = pose.armLZ;
    }
    if (ud.armR) {
      ud.armR.rotation.x = pose.armRX;
      ud.armR.rotation.z = pose.armRZ;
    }
    if (ud.footL) {
      ud.footL.position.set(pose.footLX, pose.footLY, pose.footLZ);
    }
    if (ud.footR) {
      ud.footR.position.set(pose.footRX, pose.footRY, pose.footRZ);
    }
    if (ud.goggleGrp) {
      ud.goggleGrp.rotation.x = pose.goggleX;
    }
  }

  return {
    update,
    applyToHero,
    getCurrentPoseName: () => currentName
  };
}
