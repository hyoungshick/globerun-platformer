// Camera controller (moved as-is for R1; belt-scroll side camera arrives in R2).
export function createCameraController({ camera, sunLight }) {
  const Cam = {
    x: 0, y: 8.6, z: 13.4,
    lookX: 0, lookY: 1.2, lookZ: 0,
    leadX: 2.2, leadZ: 0,
    fov: 40,
    shakeTime: 0,
    shakeAmp: 0
  };

  function shake(amp = 0.36, dur = 0.25) {
    Cam.shakeTime = Math.max(Cam.shakeTime, dur);
    Cam.shakeAmp = Math.max(Cam.shakeAmp, amp);
  }

  function snapTo(P, boss) {
    const bossMode = boss && boss.active && !boss.defeated;
    Cam.leadX = 2.4;
    Cam.leadZ = 0;
    const focusX = bossMode ? P.x * 0.65 + boss.x * 0.35 : P.x + Cam.leadX;
    const focusY = P.y * 0.65 + (bossMode ? 1.8 : 1.15);
    const focusZ = bossMode ? P.z * 0.6 + boss.z * 0.25 : P.z * 0.55;
    Cam.x = focusX;
    Cam.y = focusY + (bossMode ? 10.2 : 7.8);
    Cam.z = focusZ + (bossMode ? 16.2 : 12.8);
    Cam.lookX = focusX;
    Cam.lookY = focusY;
    Cam.lookZ = focusZ;
    camera.position.set(Cam.x, Cam.y, Cam.z);
    camera.lookAt(Cam.lookX, Cam.lookY, Cam.lookZ);
  }

  function update(dt, P, boss) {
    Cam.leadX += (Math.sin(P.yaw) * 2.4 + P.vx * 0.15 - Cam.leadX) * Math.min(1, dt * 5.0);
    Cam.leadZ += (Math.cos(P.yaw) * 0.85 + P.vz * 0.10 - Cam.leadZ) * Math.min(1, dt * 5.0);

    const bossMode = boss && boss.active && !boss.defeated;
    const focusX = bossMode ? P.x * 0.65 + boss.x * 0.35 : P.x + Cam.leadX;
    const focusY = P.y * 0.65 + (bossMode ? 1.8 : 1.15);
    const focusZ = bossMode ? P.z * 0.6 + boss.z * 0.25 : P.z * 0.55 + Cam.leadZ * 0.45;

    const desiredX = focusX;
    const desiredY = focusY + (bossMode ? 10.2 : 7.8);
    const desiredZ = focusZ + (bossMode ? 16.2 : 12.8);

    Cam.x += (desiredX - Cam.x) * Math.min(1, dt * 6.8);
    Cam.y += (desiredY - Cam.y) * Math.min(1, dt * 5.8);
    Cam.z += (desiredZ - Cam.z) * Math.min(1, dt * 6.2);
    Cam.lookX += (focusX - Cam.lookX) * Math.min(1, dt * 9.0);
    Cam.lookY += (focusY - Cam.lookY) * Math.min(1, dt * 8.0);
    Cam.lookZ += (focusZ - Cam.lookZ) * Math.min(1, dt * 8.5);

    const targetFov = (P.dashTimer > 0 || P.overdriveTimer > 0) ? 45.0 : 40.0;
    if (Math.abs(targetFov - Cam.fov) > 0.05) {
      Cam.fov += (targetFov - Cam.fov) * Math.min(1, dt * 13);
      camera.fov = Cam.fov;
      camera.updateProjectionMatrix();
    }

    let sx = 0, sy = 0;
    if (Cam.shakeTime > 0) {
      Cam.shakeTime -= dt;
      const a = Cam.shakeAmp * (Cam.shakeTime / 0.26);
      sx = (Math.random() - 0.5) * 2 * a;
      sy = (Math.random() - 0.5) * 2 * a;
    }

    camera.position.set(Cam.x + sx, Cam.y + sy, Cam.z);
    camera.lookAt(Cam.lookX + sx * 0.4, Cam.lookY + sy * 0.4, Cam.lookZ);

    sunLight.position.set(P.x + 12, P.y + 22, P.z + 14);
    sunLight.target.position.set(P.x, P.y, P.z);
    sunLight.target.updateMatrixWorld();
  }

  return {
    state: Cam,
    shake,
    snapTo,
    update
  };
}
