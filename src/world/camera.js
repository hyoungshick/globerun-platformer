// Side belt-scroll camera tilted 22.5 degrees down:
// - Follows horizontally only (no yaw/orbit rotation)
// - Places the street band slightly above screen centre so touch controls never cover combat
// - Locks cleanly to encounter combat zones and boss arenas
const TILT_DEG = 22.5;
const TILT_RAD = (TILT_DEG * Math.PI) / 180;
const CAM_DIST = 16.2;
const LOOK_Y = -0.82;
const LOOK_Z = 0.15;
const OFFSET_Y = Math.sin(TILT_RAD) * CAM_DIST; // ~6.20m above LOOK_Y -> camY ~5.38m
const OFFSET_Z = Math.cos(TILT_RAD) * CAM_DIST; // ~14.97m -> camZ ~15.12m
const BASE_FOV = 34;

export function createCameraController({ camera, sunLight, belt }) {
  camera.fov = BASE_FOV;
  camera.updateProjectionMatrix();

  const Cam = {
    x: 0,
    y: LOOK_Y + OFFSET_Y,
    z: LOOK_Z + OFFSET_Z,
    lookX: 0,
    lookY: LOOK_Y,
    lookZ: LOOK_Z,
    leadX: 1.0,
    shakeTime: 0,
    shakeAmp: 0
  };

  function computeHalfVisibleX() {
    const vHalf = Math.tan(((camera.fov || BASE_FOV) * 0.5 * Math.PI) / 180) * CAM_DIST;
    return vHalf * (camera.aspect || 2.16) * 0.92;
  }

  function computeDesiredX(P, boss) {
    const halfVis = computeHalfVisibleX();
    if (belt) belt.setHalfVisibleX(halfVis);

    const facingLead = (P.facing || 1) * 1.15;
    let targetX = P.x + facingLead;

    if (boss && boss.active && !boss.defeated) {
      targetX = P.x * 0.58 + boss.x * 0.42;
    }

    if (belt) {
      const xb = belt.getActiveXBounds();
      const span = xb.maxX - xb.minX;
      const edgePad = Math.min(halfVis * 0.86, span * 0.5);
      if (xb.minX + edgePad >= xb.maxX - edgePad) {
        targetX = (xb.minX + xb.maxX) * 0.5;
      } else {
        targetX = Math.max(xb.minX + edgePad, Math.min(xb.maxX - edgePad, targetX));
      }
    }
    return targetX;
  }

  function shake(amp = 0.34, dur = 0.24) {
    Cam.shakeTime = Math.max(Cam.shakeTime, dur);
    Cam.shakeAmp = Math.max(Cam.shakeAmp, amp);
  }

  function snapTo(P, boss) {
    const tx = computeDesiredX(P, boss);
    Cam.x = tx;
    Cam.y = LOOK_Y + OFFSET_Y;
    Cam.z = LOOK_Z + OFFSET_Z;
    Cam.lookX = tx;
    Cam.lookY = LOOK_Y;
    Cam.lookZ = LOOK_Z;
    camera.position.set(Cam.x, Cam.y, Cam.z);
    camera.lookAt(Cam.lookX, Cam.lookY, Cam.lookZ);
    sunLight.position.set(Cam.x + 11, 22, 14);
    sunLight.target.position.set(Cam.x, 0, 0);
    sunLight.target.updateMatrixWorld();
  }

  function update(dt, P, boss) {
    const desiredX = computeDesiredX(P, boss);
    Cam.x += (desiredX - Cam.x) * Math.min(1, dt * 7.2);
    Cam.y = LOOK_Y + OFFSET_Y;
    Cam.z = LOOK_Z + OFFSET_Z;
    Cam.lookX = Cam.x;
    Cam.lookY = LOOK_Y;
    Cam.lookZ = LOOK_Z;

    let sx = 0;
    let sy = 0;
    if (Cam.shakeTime > 0) {
      Cam.shakeTime -= dt;
      const a = Cam.shakeAmp * Math.max(0, Cam.shakeTime / 0.24);
      sx = (Math.random() - 0.5) * 2 * a;
      sy = (Math.random() - 0.5) * 2 * a;
    }

    camera.position.set(Cam.x + sx, Cam.y + sy, Cam.z);
    camera.lookAt(Cam.lookX + sx, Cam.lookY + sy * 0.5, Cam.lookZ);

    sunLight.position.set(Cam.x + 11, 22, 14);
    sunLight.target.position.set(Cam.x, 0, 0);
    sunLight.target.updateMatrixWorld();
  }

  return {
    state: Cam,
    shake,
    snapTo,
    update,
    getHalfVisibleX: computeHalfVisibleX
  };
}
