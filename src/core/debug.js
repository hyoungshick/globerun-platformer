// URL debug options: ?stage=<id>&zone=<n>&god=1&fps=1&skip=boss (or ?debug)
export function createDebug(searchStr = window.location.search) {
  const params = new URLSearchParams(searchStr);
  const hasDebugFlag = params.has('debug') && params.get('debug') !== '0';

  const stage = params.get('stage') || null;
  const zoneParam = params.get('zone');
  const zone = zoneParam !== null && zoneParam !== '' && !Number.isNaN(Number(zoneParam))
    ? Math.max(0, Math.floor(Number(zoneParam)))
    : null;
  const god = params.get('god') === '1' || params.get('god') === 'true';
  const showFps = params.get('fps') === '1' || params.get('fps') === 'true' || hasDebugFlag;
  const skip = params.get('skip') || null;

  let fpsEl = document.getElementById('fpsMeter');
  if (showFps && fpsEl) {
    fpsEl.style.display = 'inline-flex';
  }

  let accTime = 0;
  let accFrames = 0;
  let currentFps = 0;

  function tickFps(rawDt) {
    if (!showFps) return;
    accTime += rawDt;
    accFrames += 1;
    if (accTime >= 0.25) {
      currentFps = Math.round(accFrames / accTime);
      accTime = 0;
      accFrames = 0;
      if (!fpsEl) fpsEl = document.getElementById('fpsMeter');
      if (fpsEl) {
        fpsEl.innerHTML = `<span class="num">${currentFps}</span> FPS`;
      }
    }
  }

  // Applies one-time or per-load debug teleports (?zone=<checkpointIdx> or ?skip=boss)
  let initialApplied = false;
  function applyInitialStageOptions(ctx) {
    if (initialApplied) return;
    initialApplied = true;

    const P = ctx.player.state;
    const stageData = ctx.world.stageData;
    if (!stageData) return;

    if (skip === 'boss' && ctx.world.boss) {
      const b = ctx.world.boss;
      const targetX = Math.max((b.spec.triggerX || 82) + 8, (b.spec.x || 104) - 12);
      const targetY = b.spec.y || 0;
      const targetZ = b.spec.z || 0;
      teleport(ctx, targetX, targetY, targetZ);
      return;
    }

    if (zone !== null && Array.isArray(stageData.checkpoints) && stageData.checkpoints.length > 0) {
      const idx = Math.min(zone, stageData.checkpoints.length - 1);
      const cp = stageData.checkpoints[idx];
      teleport(ctx, cp.x, (cp.y || 0) + 0.05, cp.z || 0);
    }
  }

  function teleport(ctx, x, y, z) {
    const P = ctx.player.state;
    P.x = x;
    P.y = y;
    P.z = z;
    P.vx = 0;
    P.vy = 0;
    P.vz = 0;
    P.yaw = Math.PI / 2;
    P.checkpoint = { x, y, z };
    P.lastSafePos = { x, y, z };
    ctx.camera.snapTo(P, ctx.world.boss);
  }

  return {
    stage,
    zone,
    god,
    showFps,
    skip,
    getFps: () => currentFps,
    tickFps,
    teleport,
    applyInitialStageOptions
  };
}
