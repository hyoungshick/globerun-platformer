// AI Crowd Director:
// - At most 6 enemies active on screen at once
// - At most 2 enemies attacking (windup / attack / holdingPlayer) at once
// - Never grants attack tokens to enemies outside the visible screen viewport
const MAX_ON_SCREEN = 6;
const MAX_ATTACKERS = 2;

export function createDirector() {
  const attackers = new Set();

  function reset() {
    attackers.clear();
  }

  function releaseAttackToken(enemy) {
    attackers.delete(enemy);
  }

  function pruneTokens(ctx) {
    const vis = ctx.belt.getVisibleXRange(ctx.camera.state.x);
    for (const e of Array.from(attackers)) {
      const activeAttackState = e.alive && (e.state === 'windup' || e.state === 'attack' || e.holdingPlayer);
      const onScreen = e.x >= vis.minX + 0.4 && e.x <= vis.maxX - 0.4;
      if (!activeAttackState || !onScreen) {
        attackers.delete(e);
      }
    }
  }

  function isEnemyStrictlyOnScreen(enemy, ctx, margin = 0.9) {
    const vis = ctx.belt.getVisibleXRange(ctx.camera.state.x);
    return enemy.x >= vis.minX + margin && enemy.x <= vis.maxX - margin;
  }

  function requestAttackToken(enemy, ctx) {
    pruneTokens(ctx);
    if (attackers.has(enemy)) return true;
    if (!isEnemyStrictlyOnScreen(enemy, ctx, 0.9)) return false;
    if (attackers.size >= MAX_ATTACKERS) return false;
    attackers.add(enemy);
    return true;
  }

  function countAliveEnemies(ctx) {
    let n = 0;
    for (const e of ctx.world.enemies) {
      if (e.alive) n++;
    }
    return n;
  }

  function canSpawnMore(ctx) {
    return countAliveEnemies(ctx) < MAX_ON_SCREEN;
  }

  function assignFlankSlot(enemy, ctx) {
    const P = ctx.player.state;
    const peers = ctx.world.enemies.filter((e) => e.alive && e !== enemy);
    let sameSideCount = 0;
    const mySide = enemy.x >= P.x ? 1 : -1;
    for (const other of peers) {
      if ((other.x >= P.x ? 1 : -1) === mySide) sameSideCount++;
    }
    // Spread waiting grunts across front/back Z offsets and both sides so they surround naturally
    const zBand = ((enemy.slotSeed || 0) % 3 - 1) * 0.65;
    const preferFlipSide = sameSideCount >= 3 ? -mySide : mySide;
    return {
      side: preferFlipSide,
      zOffset: zBand
    };
  }

  return {
    MAX_ON_SCREEN,
    MAX_ATTACKERS,
    reset,
    releaseAttackToken,
    pruneTokens,
    isEnemyStrictlyOnScreen,
    requestAttackToken,
    countAliveEnemies,
    canSpawnMore,
    assignFlankSlot
  };
}
