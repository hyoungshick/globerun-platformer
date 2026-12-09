import { glossyMat, buildSolidMesh, buildLadder, buildCrate } from './textures.js';
import { loadSceneryModule } from './scenery/registry.js';
import { ensureEnemyModule } from '../enemies/registry.js';
import { ensureBossModule } from '../bosses/registry.js';
import { ensureGimmickModule } from '../gimmicks/registry.js';

export function createWorld(scene) {
  let worldGroup = new THREE.Group();
  scene.add(worldGroup);

  const state = {
    currentStageId: 'test-room',
    stageData: null,
    sceneryGrp: null,
    worldGroup,
    solids: [],
    ladders: [],
    crates: [],
    enemies: [],
    orbs: [],
    cores: [],
    respawnPad: null,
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

    scene.remove(state.worldGroup);
    state.worldGroup = new THREE.Group();
    scene.add(state.worldGroup);

    if (state.sceneryGrp) {
      scene.remove(state.sceneryGrp);
      state.sceneryGrp = null;
    }

    state.solids.length = 0;
    state.ladders.length = 0;
    state.crates.length = 0;
    state.enemies.length = 0;
    state.orbs.length = 0;
    state.cores.length = 0;
    state.respawnPad = null;
    state.stagePortal = null;
    state.boss = null;
    state.bossModule = null;
    state.gimmick = null;
    state.gimmickModule = null;
  }

  async function populateDynamicEntities(data, ctx) {
    state.crates.forEach((c) => c.mesh && state.worldGroup.remove(c.mesh));
    state.enemies.forEach((e) => e.module && e.module.dispose && e.module.dispose(e, ctx));
    state.orbs.forEach((o) => o.mesh && state.worldGroup.remove(o.mesh));
    state.cores.forEach((c) => c.mesh && state.worldGroup.remove(c.mesh));
    state.crates.length = 0;
    state.enemies.length = 0;
    state.orbs.length = 0;
    state.cores.length = 0;

    (data.crates || []).forEach((cd) => {
      const m = buildCrate(cd.w, cd.h, cd.d);
      m.position.set(cd.x + cd.w / 2, cd.y - cd.h / 2, cd.z + cd.d / 2);
      state.worldGroup.add(m);
      state.crates.push({
        x: cd.x, y: cd.y, z: cd.z,
        w: cd.w, h: cd.h, d: cd.d,
        cx: cd.x + cd.w / 2,
        cy: cd.y - cd.h / 2,
        cz: cd.z + cd.d / 2,
        alive: true,
        cracked: false,
        mesh: m
      });
    });

    for (const ed of (data.enemies || [])) {
      const mod = await ensureEnemyModule(ed.type);
      const inst = mod.build(ctx, ed);
      inst.module = mod;
      state.enemies.push(inst);
    }

    const orbGeo = new THREE.OctahedronGeometry(0.36, 0);
    const orbMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.7, roughness: 0.12 });
    (data.orbs || []).forEach((od) => {
      const m = new THREE.Mesh(orbGeo, orbMat);
      m.position.set(od.x, od.y, od.z);
      state.worldGroup.add(m);
      state.orbs.push({ x: od.x, y: od.y, z: od.z, alive: true, mesh: m });
    });

    const coreGeo = new THREE.OctahedronGeometry(0.56, 0);
    const coreMat = new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xf59e0b, emissiveIntensity: 0.85, roughness: 0.1 });
    (data.cores || []).forEach((cd) => {
      const grp = new THREE.Group();
      const gem = new THREE.Mesh(coreGeo, coreMat);
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.74, 0.05, 8, 24), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
      grp.add(gem, halo);
      grp.position.set(cd.x, cd.y, cd.z);
      state.worldGroup.add(grp);
      state.cores.push({ x: cd.x, y: cd.y, z: cd.z, alive: true, mesh: grp });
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

    const sceneryMod = await loadSceneryModule(data.theme || 'training');
    state.sceneryGrp = sceneryMod.build(scene, data.bounds);

    (data.solids || []).forEach((s) => {
      const m = buildSolidMesh(s, data.theme);
      state.worldGroup.add(m);
      state.solids.push(Object.assign({}, s, { mesh: m }));
    });

    (data.ladders || []).forEach((ld) => {
      const m = buildLadder(ld.y0, ld.y1);
      m.position.set(ld.x, ld.y0, ld.z);
      state.worldGroup.add(m);
      state.ladders.push(Object.assign({}, ld, { mesh: m }));
    });

    if (data.respawnPad) {
      const pg = new THREE.Group();
      const base = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.45, 0.22, 24), glossyMat(0x0ea5e9));
      base.position.y = 0.11;
      const crystal = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.52, 0),
        new THREE.MeshStandardMaterial({ color: 0x6ee7b7, emissive: 0x10b981, emissiveIntensity: 0.75 })
      );
      crystal.position.y = 1.05;
      pg.add(base, crystal);
      pg.position.set(data.respawnPad.x, data.respawnPad.y, data.respawnPad.z);
      state.worldGroup.add(pg);
      state.respawnPad = { x: data.respawnPad.x, y: data.respawnPad.y, z: data.respawnPad.z, crystal, cd: 0 };
    }

    if (data.portal) {
      const pg = new THREE.Group();
      const torus = new THREE.Mesh(
        new THREE.TorusGeometry(1.5, 0.17, 12, 32),
        new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xf97316, emissiveIntensity: 0.85 })
      );
      torus.position.y = 1.65;
      torus.rotation.y = Math.PI / 2;
      const portalDisc = new THREE.Mesh(
        new THREE.CircleGeometry(1.36, 28),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.5, side: THREE.DoubleSide })
      );
      portalDisc.position.y = 1.65;
      portalDisc.rotation.y = Math.PI / 2;
      pg.add(torus, portalDisc);
      pg.position.set(data.portal.x, data.portal.y, data.portal.z);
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

    await populateDynamicEntities(data, ctx);

    const sp = data.spawn || { x: 0, y: 0.05, z: 0 };
    ctx.player.resetForStage(sp);
    ctx.camera.snapTo(ctx.player.state, state.boss);

    ctx.debug.applyInitialStageOptions(ctx);
    ctx.audio.startBgm(data.bgm || 'training-ground');
    ctx.events.emit('stage:loaded', { stageId, data });
  }

  function getSurfaceHeightAt(x, z, maxRefY) {
    let bestY = -Infinity;
    for (const s of state.solids) {
      if (x < s.x - 0.32 || x > s.x + s.w + 0.32 || z < s.z - 0.32 || z > s.z + s.d + 0.32) continue;
      let topY = s.y;
      if (s.kind === 'ramp_px') {
        const t = Math.max(0, Math.min(1, (x - s.x) / Math.max(0.01, s.w)));
        topY = (s.y - s.h) + t * s.h;
      }
      if (topY <= maxRefY + 0.65 && topY > bestY) bestY = topY;
    }
    for (const c of state.crates) {
      if (!c.alive) continue;
      if (x >= c.x - 0.3 && x <= c.x + c.w + 0.3 && z >= c.z - 0.3 && z <= c.z + c.d + 0.3) {
        if (c.y <= maxRefY + 0.35 && c.y > bestY) bestY = c.y;
      }
    }
    return bestY;
  }

  return {
    state,
    get currentStageId() { return state.currentStageId; },
    get stageData() { return state.stageData; },
    get worldGroup() { return state.worldGroup; },
    get solids() { return state.solids; },
    get ladders() { return state.ladders; },
    get crates() { return state.crates; },
    get enemies() { return state.enemies; },
    get orbs() { return state.orbs; },
    get cores() { return state.cores; },
    get respawnPad() { return state.respawnPad; },
    get stagePortal() { return state.stagePortal; },
    get boss() { return state.boss; },
    get bossModule() { return state.bossModule; },
    get gimmick() { return state.gimmick; },
    get gimmickModule() { return state.gimmickModule; },
    loadStage,
    populateDynamicEntities,
    getSurfaceHeightAt
  };
}
