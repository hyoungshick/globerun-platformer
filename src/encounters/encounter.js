import { ensureEnemyModule } from '../enemies/registry.js';

// Encounter wave manager:
// x trigger -> lock screen -> spawn waves (screen edges, shop doors, parked vehicles) -> GO arrow!
export function createEncounterSystem() {
  let encounters = [];
  let activeIndex = -1;
  let waveIndex = 0;
  let pendingSpawns = [];
  let nextWaveDelay = 0;
  let spawning = false;
  const clearedSet = new Set();
  const failCounts = new Map();

  function configure(stageData) {
    encounters = Array.isArray(stageData && stageData.encounters) ? stageData.encounters : [];
    activeIndex = -1;
    waveIndex = 0;
    pendingSpawns = [];
    nextWaveDelay = 0;
    spawning = false;
    clearedSet.clear();
  }

  function skipBeforeIndex(idx) {
    for (let i = 0; i < idx && i < encounters.length; i++) {
      clearedSet.add(i);
    }
  }

  function markAllCleared() {
    for (let i = 0; i < encounters.length; i++) {
      clearedSet.add(i);
    }
    activeIndex = -1;
    pendingSpawns = [];
  }

  function recordFailure(ctx) {
    if (activeIndex < 0) return;
    const enc = encounters[activeIndex];
    const key = `${ctx.world.currentStageId}:${enc ? enc.id || activeIndex : activeIndex}`;
    failCounts.set(key, (failCounts.get(key) || 0) + 1);
  }

  function restartCurrentEncounter(ctx) {
    if (activeIndex < 0) return;
    const enc = encounters[activeIndex];
    // Clear remaining enemies from the failed attempt and re-trigger cleanly
    for (const e of ctx.world.enemies) {
      if (e.alive && e.module && e.module.dispose) e.module.dispose(e, ctx);
    }
    ctx.world.enemies.length = 0;
    ctx.director.reset();

    // Mercy assist after 3 consecutive failures in the same encounter (GAME_DESIGN.md 6.2)
    const key = `${ctx.world.currentStageId}:${enc.id || activeIndex}`;
    if ((failCounts.get(key) || 0) >= 3 && ctx.items) {
      ctx.items.spawnFoodPickup(ctx, {
        id: 'tteokbokki',
        x: enc.triggerX + 1.5,
        z: 0
      });
    }

    const idxToStart = activeIndex;
    activeIndex = -1;
    startEncounter(idxToStart, ctx);
  }

  function startEncounter(idx, ctx) {
    const enc = encounters[idx];
    if (!enc) return;
    activeIndex = idx;
    waveIndex = 0;
    ctx.belt.lockScreen(enc.lockMinX, enc.lockMaxX);
    ctx.player.state.checkpoint = { x: enc.triggerX, y: 0, z: 0 };
    ctx.events.emit('hud:go', false);
    queueWave(enc, 0, ctx);
  }

  function queueWave(enc, wIdx, ctx) {
    const rawWave = (enc.waves && enc.waves[wIdx]) || [];
    const key = `${ctx.world.currentStageId}:${enc.id || activeIndex}`;
    const assistActive = (failCounts.get(key) || 0) >= 3;
    // Reduce enemy count by 1 per wave (min 1) when mercy assist is active
    const list = assistActive && rawWave.length > 2 ? rawWave.slice(0, rawWave.length - 1) : rawWave;
    pendingSpawns = list.map((spec, i) => Object.assign({ slotSeed: i + wIdx * 3 }, spec));
    nextWaveDelay = 0.15;
  }

  function openNearestDoor(ctx, targetX) {
    const scenery = ctx.world.sceneryGrp;
    const doors = scenery && scenery.userData && scenery.userData.doors;
    if (!Array.isArray(doors) || doors.length === 0) return null;
    let best = doors[0];
    let bestDist = Math.abs(doors[0].x - targetX);
    for (const d of doors) {
      const dist = Math.abs(d.x - targetX);
      if (dist < bestDist) {
        best = d;
        bestDist = dist;
      }
    }
    best.openTimer = 0.85;
    return best;
  }

  async function spawnOne(spec, enc, ctx) {
    spawning = true;
    try {
      const mod = await ensureEnemyModule(spec.type);
      const vis = ctx.belt.getVisibleXRange(ctx.camera.state.x);
      let sx = spec.x !== undefined ? spec.x : enc.lockMaxX - 1.2;
      let sz = ctx.belt.clampZ(spec.z !== undefined ? spec.z : 0);
      let enterMode = 'edge';

      if (spec.spawnFrom === 'left') {
        sx = Math.max(enc.lockMinX + 0.4, vis.minX - 0.8);
      } else if (spec.spawnFrom === 'right') {
        sx = Math.min(enc.lockMaxX - 0.4, vis.maxX + 0.8);
      } else if (spec.spawnFrom === 'door') {
        const door = openNearestDoor(ctx, spec.doorX !== undefined ? spec.doorX : (enc.lockMinX + enc.lockMaxX) * 0.5);
        if (door) {
          sx = door.x;
          sz = ctx.belt.state.minZ + 0.4;
          enterMode = 'door';
        }
      } else if (spec.spawnFrom === 'vehicle') {
        sx = spec.vehicleX !== undefined ? spec.vehicleX : (enc.lockMinX + enc.lockMaxX) * 0.5;
        sz = ctx.belt.state.minZ + 0.5;
        enterMode = 'vehicle';
      }

      const inst = mod.build(ctx, {
        type: spec.type,
        x: sx,
        y: enterMode === 'vehicle' ? 0.9 : 0,
        z: sz,
        enterMode,
        slotSeed: spec.slotSeed || 0
      });
      inst.module = mod;
      ctx.world.enemies.push(inst);
    } finally {
      spawning = false;
    }
  }

  function update(dt, ctx) {
    // Animate swinging storefront doors
    const scenery = ctx.world.sceneryGrp;
    const doors = scenery && scenery.userData && scenery.userData.doors;
    if (Array.isArray(doors)) {
      for (const d of doors) {
        if (d.openTimer > 0) {
          d.openTimer -= dt;
          d.leaf.rotation.y += (-1.25 - d.leaf.rotation.y) * Math.min(1, dt * 14);
        } else if (Math.abs(d.leaf.rotation.y) > 0.01) {
          d.leaf.rotation.y += (0 - d.leaf.rotation.y) * Math.min(1, dt * 8);
        }
      }
    }

    const P = ctx.player.state;

    // Trigger next unvisited encounter when player walks to triggerX
    if (activeIndex < 0) {
      for (let i = 0; i < encounters.length; i++) {
        if (clearedSet.has(i)) continue;
        if (P.x >= encounters[i].triggerX) {
          startEncounter(i, ctx);
          break;
        }
      }
      return;
    }

    const enc = encounters[activeIndex];
    if (!enc) return;

    if (nextWaveDelay > 0) {
      nextWaveDelay -= dt;
      return;
    }

    if (pendingSpawns.length > 0 && !spawning && ctx.director.canSpawnMore(ctx)) {
      const nextSpec = pendingSpawns.shift();
      spawnOne(nextSpec, enc, ctx);
      nextWaveDelay = 0.22;
      return;
    }

    // Check if current wave is cleared
    if (pendingSpawns.length === 0 && !spawning && ctx.director.countAliveEnemies(ctx) === 0) {
      if (waveIndex + 1 < (enc.waves ? enc.waves.length : 0)) {
        waveIndex += 1;
        queueWave(enc, waveIndex, ctx);
        nextWaveDelay = 0.55;
      } else {
        // Encounter complete! Unlock screen & flash GO -> arrow!
        clearedSet.add(activeIndex);
        activeIndex = -1;
        ctx.belt.unlockScreen();
        ctx.audio.play('orb');
        ctx.damage.addScore(300);
        ctx.events.emit('hud:go', true);
      }
    }
  }

  return {
    configure,
    skipBeforeIndex,
    markAllCleared,
    recordFailure,
    restartCurrentEncounter,
    isActive: () => activeIndex >= 0,
    getActiveEncounter: () => (activeIndex >= 0 ? encounters[activeIndex] : null),
    update
  };
}
