import { buildStreetSlab } from './textures.js';
import { loadSceneryModule } from './scenery/registry.js';
import { ensureEnemyModule } from '../enemies/registry.js';
import { ensureBossModule } from '../bosses/registry.js';
import { ensureGimmickModule } from '../gimmicks/registry.js';

export function createWorld(scene) {
  const worldGroup = new THREE.Group();
  scene.add(worldGroup);

  const state = {
    currentStageId: 'test-room',
    stageData: null,
    sceneryGrp: null,
    worldGroup,
    enemies: [],
    breakables: [],
    pickups: [],
    orbs: [],
    cores: [],
    stagePortal: null,
    boss: null,
    bossModule: null,
    gimmick: null,
    gimmickModule: null
  };

  function clear(ctx) {
    state.enemies.forEach((e) => e.module && e.module.dispose && e.module.dispose(e, ctx));
    if (state.boss && state.bossModule && state.bossModule.dispose) {
      state.bossModule.dispose(state.boss, ctx);
    }
    if (state.gimmick && state.gimmickModule && state.gimmickModule.dispose) {
      state.gimmickModule.dispose(state.gimmick, ctx);
    }
    if (ctx.thrown) ctx.thrown.clearAll(ctx);
    if (ctx.director) ctx.director.reset();

    scene.remove(state.worldGroup);
    state.worldGroup = new THREE.Group();
    scene.add(state.worldGroup);

    if (state.sceneryGrp) {
      scene.remove(state.sceneryGrp);
      state.sceneryGrp = null;
    }

    state.enemies.length = 0;
    state.breakables.length = 0;
    state.pickups.length = 0;
    state.orbs.length = 0;
    state.cores.length = 0;
    state.stagePortal = null;
    state.boss = null;
    state.bossModule = null;
    state.gimmick = null;
    state.gimmickModule = null;
  }

  async function populateDynamicEntities(data, ctx) {
    state.enemies.forEach((e) => e.module && e.module.dispose && e.module.dispose(e, ctx));
    state.orbs.forEach((o) => o.mesh && state.worldGroup.remove(o.mesh));
    state.cores.forEach((c) => c.mesh && state.worldGroup.remove(c.mesh));
    state.enemies.length = 0;
    state.orbs.length = 0;
    state.cores.length = 0;

    if (ctx.items) {
      ctx.items.populateStageItems(data, ctx);
    }

    for (const ed of (data.enemies || [])) {
      const mod = await ensureEnemyModule(ed.type);
      const inst = mod.build(ctx, ed);
      inst.module = mod;
      state.enemies.push(inst);
    }

    const orbGeo = new THREE.OctahedronGeometry(0.32, 0);
    const orbMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.7,
      roughness: 0.12
    });
    (data.orbs || []).forEach((od) => {
      const m = new THREE.Mesh(orbGeo, orbMat);
      const z = ctx.belt.clampZ(od.z || 0);
      m.position.set(od.x, od.y || 0.85, z);
      state.worldGroup.add(m);
      state.orbs.push({ x: od.x, y: od.y || 0.85, z, alive: true, mesh: m });
    });

    const coreGeo = new THREE.OctahedronGeometry(0.50, 0);
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0xfde047,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.85,
      roughness: 0.1
    });
    (data.cores || []).forEach((cd) => {
      const grp = new THREE.Group();
      const gem = new THREE.Mesh(coreGeo, coreMat);
      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(0.68, 0.045, 8, 24),
        new THREE.MeshBasicMaterial({ color: 0xfef08a })
      );
      grp.add(gem, halo);
      const z = ctx.belt.clampZ(cd.z || 0);
      grp.position.set(cd.x, cd.y || 0.95, z);
      state.worldGroup.add(grp);
      state.cores.push({ x: cd.x, y: cd.y || 0.95, z, alive: true, mesh: grp });
    });
  }

  async function loadStage(stageId, ctx) {
    const res = await fetch(`./data/stages/${stageId}.json`);
    if (!res.ok) throw new Error(`Failed to load stage: ${stageId}`);
    const data = await res.json();

    clear(ctx);
    ctx.fx.clearAll();
    state.currentStageId = stageId;
    state.stageData = data;

    ctx.belt.configure(data);
    if (ctx.encounters) ctx.encounters.configure(data);

    const sceneryMod = await loadSceneryModule(data.theme || 'training');
    state.sceneryGrp = sceneryMod.build(scene, data.bounds, data);

    const streetSlab = buildStreetSlab(data.bounds, data.depthBand || ctx.belt.state, data.theme);
    state.worldGroup.add(streetSlab);

    if (data.portal) {
      const pg = new THREE.Group();
      const torus = new THREE.Mesh(
        new THREE.TorusGeometry(1.35, 0.15, 12, 30),
        new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xf97316, emissiveIntensity: 0.85 })
      );
      torus.position.y = 1.45;
      torus.rotation.y = Math.PI / 2;
      const portalDisc = new THREE.Mesh(
        new THREE.CircleGeometry(1.22, 26),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.5, side: THREE.DoubleSide })
      );
      portalDisc.position.y = 1.45;
      portalDisc.rotation.y = Math.PI / 2;
      pg.add(torus, portalDisc);
      pg.position.set(data.portal.x, 0, data.portal.z || 0);
      state.worldGroup.add(pg);
      state.stagePortal = Object.assign({}, data.portal, { mesh: pg, disc: portalDisc });
    }

    if (data.boss) {
      const bossId = data.boss.type || 'seoul';
      const bMod = await ensureBossModule(bossId);
      state.bossModule = bMod;
      state.boss = bMod.build(ctx, data.boss);
    }

    if (data.gimmick) {
      const gMod = await ensureGimmickModule(data.gimmick);
      state.gimmickModule = gMod;
      state.gimmick = gMod.build(ctx, { id: data.gimmick });
    }

    const sp = data.spawn || { x: 0, y: 0, z: 0 };
    ctx.player.resetForStage(sp);
    await populateDynamicEntities(data, ctx);

    ctx.camera.snapTo(ctx.player.state, state.boss);
    ctx.debug.applyInitialStageOptions(ctx);
    ctx.audio.startBgm(data.bgm || 'training-ground');
    ctx.events.emit('hud:go', false);
    ctx.events.emit('stage:loaded', { stageId, data });
  }

  return {
    state,
    get currentStageId() { return state.currentStageId; },
    get stageData() { return state.stageData; },
    get sceneryGrp() { return state.sceneryGrp; },
    get worldGroup() { return state.worldGroup; },
    get enemies() { return state.enemies; },
    get breakables() { return state.breakables; },
    get pickups() { return state.pickups; },
    get orbs() { return state.orbs; },
    get cores() { return state.cores; },
    get stagePortal() { return state.stagePortal; },
    get boss() { return state.boss; },
    get bossModule() { return state.bossModule; },
    get gimmick() { return state.gimmick; },
    get gimmickModule() { return state.gimmickModule; },
    loadStage,
    populateDynamicEntities,
    getSurfaceHeightAt: () => 0
  };
}
