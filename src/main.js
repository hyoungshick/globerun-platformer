import { createEventBus } from './core/events.js';
import { createSaveStore } from './core/save.js';
import { createI18n } from './core/i18n.js';
import { createAudio } from './core/audio.js';
import { runHersoftIdent } from './ui/hersoft-ident.js';
import { createDebug } from './core/debug.js';
import { createInput } from './core/input.js';
import { createLoop } from './core/loop.js';
import { createBelt } from './world/belt.js';
import { createCameraController } from './world/camera.js';
import { createWorld } from './world/stage-loader.js';
import { createFx } from './combat/fx.js';
import { createHitbox } from './combat/hitbox.js';
import { createThrownSystem } from './combat/thrown.js';
import { createDamageSystem } from './combat/damage.js';
import { createDirector } from './encounters/director.js';
import { createEncounterSystem } from './encounters/encounter.js';
import { createItemSystem } from './items/registry.js';
import { createGrabSystem } from './player/grab.js';
import { createMovesSystem } from './player/moves.js';
import { createPlayer } from './player/player.js';
import { createHud } from './ui/hud.js';
import { createMenus } from './ui/menus.js';
import { createDialog } from './ui/dialog.js';
import { createResults } from './ui/results.js';

async function boot() {
  const [enemiesRes, movesRes, citiesRes, itemsRes] = await Promise.all([
    fetch('./data/enemies.json'),
    fetch('./data/moves.json'),
    fetch('./data/cities.json'),
    fetch('./data/items.json')
  ]);
  const data = {
    enemies: await enemiesRes.json(),
    moves: await movesRes.json(),
    cities: await citiesRes.json(),
    items: await itemsRes.json()
  };

  const events = createEventBus();
  const save = createSaveStore();
  const i18n = await createI18n(save.state.lang);
  const audio = createAudio();
  const identDone = runHersoftIdent({ audio });
  const debug = createDebug();

  const canvas = document.getElementById('gameCanvas');
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance'
  });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  if (THREE.ACESFilmicToneMapping !== undefined) {
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.14;
  }

  const scene = new THREE.Scene();
  const threeCamera = new THREE.PerspectiveCamera(34, 16 / 9, 0.1, 260);

  const hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x0f172a, 0.90);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfffbeb, 1.26);
  sunLight.position.set(11, 22, 14);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.width = 1024;
  sunLight.shadow.mapSize.height = 1024;
  sunLight.shadow.camera.near = 2;
  sunLight.shadow.camera.far = 70;
  const sCam = 18;
  sunLight.shadow.camera.left = -sCam;
  sunLight.shadow.camera.right = sCam;
  sunLight.shadow.camera.top = sCam;
  sunLight.shadow.camera.bottom = -sCam;
  sunLight.shadow.bias = -0.0008;
  scene.add(sunLight);
  scene.add(sunLight.target);

  const rimLight = new THREE.DirectionalLight(0x7dd3fc, 0.72);
  rimLight.position.set(-10, 12, -14);
  scene.add(rimLight);

  function onResize() {
    const w = window.innerWidth || 844;
    const h = window.innerHeight || 390;
    renderer.setSize(w, h, false);
    threeCamera.aspect = w / Math.max(1, h);
    threeCamera.updateProjectionMatrix();
  }
  window.addEventListener('resize', onResize);
  onResize();

  let ctx = null;
  const getCtx = () => ctx;

  const menus = createMenus(getCtx);
  const input = createInput({ audio, isPaused: menus.isPaused });
  const belt = createBelt();
  const camera = createCameraController({ camera: threeCamera, sunLight, belt });
  const world = createWorld(scene);
  const fx = createFx({ camera: threeCamera, getWorldGroup: () => world.worldGroup });
  const hitbox = createHitbox();
  const thrown = createThrownSystem();
  const damage = createDamageSystem(getCtx);
  const director = createDirector();
  const encounters = createEncounterSystem();
  const items = createItemSystem();
  const grab = createGrabSystem(getCtx);
  const moves = createMovesSystem(getCtx);
  const player = createPlayer({ scene, save });
  const hud = createHud(getCtx);
  const dialog = createDialog(getCtx);
  const results = createResults(getCtx, menus);

  const loop = createLoop({
    debug,
    onHitstopTick(scaledDt) {
      if (menus.isPaused() || !world.stageData) return;
      camera.update(scaledDt, player.state, world.boss);
      fx.update(scaledDt);
    },
    onUpdate(dt) {
      const inp = input.pollFrame();
      if (inp.pause) {
        menus.togglePause();
        return;
      }
      if (menus.isPaused() || !world.stageData) return;

      const nowSec = loop.getClockSec();
      encounters.update(dt, ctx);
      player.update(dt, nowSec, inp, ctx);
      items.update(dt, nowSec, ctx);
      thrown.update(dt, ctx);

      for (const e of world.enemies) {
        if (e.alive && e.module && e.module.update) {
          e.module.update(e, dt, ctx);
        }
      }

      if (world.gimmick && world.gimmickModule && world.gimmickModule.update) {
        world.gimmickModule.update(world.gimmick, dt, ctx);
      }

      if (world.boss && world.bossModule && world.bossModule.update) {
        world.bossModule.update(world.boss, dt, ctx);
      }

      hud.updateContextualHint(false);
      camera.update(dt, player.state, world.boss);
      fx.update(dt);
    },
    onRender() {
      renderer.render(scene, threeCamera);
    }
  });

  ctx = {
    scene,
    renderer,
    threeCamera,
    data,
    events,
    save,
    i18n,
    audio,
    debug,
    input,
    loop,
    belt,
    camera,
    world,
    fx,
    hitbox,
    thrown,
    damage,
    director,
    encounters,
    items,
    grab,
    moves,
    player,
    hud,
    menus,
    dialog,
    results,
    rand: Math.random
  };

  hud.bindEvents(events);
  dialog.bindEvents(events);
  results.init(events);
  menus.init(events);

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => hud.syncHud()).catch(() => {});
  }

  const initialStage = debug.stage || 'test-room';
  await world.loadStage(initialStage, ctx);
  await identDone;
  loop.start();

  window.__gameCtx = ctx;
  window.__gameReady = true;
}

boot().catch((err) => {
  console.error('[GlobeRun Side Story boot error]', err);
});
