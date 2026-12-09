// Belt-scroll street band limits (x range, narrow z depth band ~5.6m), walls & screen lock.
export function createBelt() {
  const state = {
    minX: -8,
    maxX: 76,
    minZ: -2.8,
    maxZ: 2.8,
    groundY: 0,
    locked: false,
    lockMinX: -8,
    lockMaxX: 76,
    halfVisibleX: 9.2
  };

  function configure(stageData) {
    const b = (stageData && stageData.bounds) || {};
    const db = (stageData && stageData.depthBand) || {};
    state.minX = b.minX !== undefined ? b.minX : -8;
    state.maxX = b.maxX !== undefined ? b.maxX : 76;
    state.minZ = db.minZ !== undefined ? db.minZ : (b.minZ !== undefined ? b.minZ : -2.8);
    state.maxZ = db.maxZ !== undefined ? db.maxZ : (b.maxZ !== undefined ? b.maxZ : 2.8);
    state.groundY = db.groundY !== undefined ? db.groundY : 0;
    state.locked = false;
    state.lockMinX = state.minX;
    state.lockMaxX = state.maxX;
  }

  function lockScreen(minX, maxX) {
    state.locked = true;
    state.lockMinX = Math.max(state.minX, minX);
    state.lockMaxX = Math.min(state.maxX, maxX);
  }

  function unlockScreen() {
    state.locked = false;
    state.lockMinX = state.minX;
    state.lockMaxX = state.maxX;
  }

  function getActiveXBounds() {
    if (state.locked) {
      return { minX: state.lockMinX, maxX: state.lockMaxX };
    }
    return { minX: state.minX, maxX: state.maxX };
  }

  function setHalfVisibleX(halfSpan) {
    state.halfVisibleX = Math.max(5.5, halfSpan);
  }

  function getVisibleXRange(camX) {
    return {
      minX: camX - state.halfVisibleX,
      maxX: camX + state.halfVisibleX
    };
  }

  function clampPlayer(P, padX = 0.55, padZ = 0.36) {
    const xb = getActiveXBounds();
    P.x = Math.max(xb.minX + padX, Math.min(xb.maxX - padX, P.x));
    P.z = Math.max(state.minZ + padZ, Math.min(state.maxZ - padZ, P.z));
  }

  function clampEntity(ent, padX = 0.45, padZ = 0.36, obeyLock = true) {
    const xb = obeyLock ? getActiveXBounds() : { minX: state.minX, maxX: state.maxX };
    ent.x = Math.max(xb.minX + padX, Math.min(xb.maxX - padX, ent.x));
    ent.z = Math.max(state.minZ + padZ, Math.min(state.maxZ - padZ, ent.z));
  }

  function clampZ(z, padZ = 0.36) {
    return Math.max(state.minZ + padZ, Math.min(state.maxZ - padZ, z));
  }

  return {
    state,
    configure,
    lockScreen,
    unlockScreen,
    isLocked: () => state.locked,
    getActiveXBounds,
    setHalfVisibleX,
    getVisibleXRange,
    clampPlayer,
    clampEntity,
    clampZ
  };
}
