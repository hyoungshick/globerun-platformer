// GlobeRun Side Story — Pure High-Octane 3D Smartphone Action Engine (Iteration 2)
// 360° Circular Analog Stick + 4-Button SVG Arcade Action Arc (3-Hit Slash + Golden Aero-Wave Projectile,
// Aerial Dive-Slam, Instant Rocket Dash-Ram / 100% Hyper Overdrive, Double-Jump Stomp, Bullet-Time Evade),
// Action Style Rank (C -> B -> A -> S -> SS), Enemy Billboard HP & Squash-Stretch, Seoul Boss Duel.
(() => {
  'use strict';

  const FALLBACK_LEVELS = {};
  if (window.GLOBERUN_INLINE_LEVELS) {
    Object.assign(FALLBACK_LEVELS, window.GLOBERUN_INLINE_LEVELS);
  }

  const SAVE_KEY = 'globerun_sidestory_action_v4';
  const save = {
    lang: 'ko',
    scarfTheme: 0,
    stars: { 'test-room': 0, 'seoul-gwanghwamun': 0 },
    bestTime: {}
  };
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        save.lang = parsed.lang === 'en' ? 'en' : 'ko';
        if (typeof parsed.scarfTheme === 'number') save.scarfTheme = parsed.scarfTheme;
        if (parsed.stars) Object.assign(save.stars, parsed.stars);
        if (parsed.bestTime) Object.assign(save.bestTime, parsed.bestTime);
      }
    }
  } catch (_) {}

  function persistSave() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (_) {}
  }

  const SCARF_THEMES = [
    { ko: '선셋 오렌지', en: 'Sunset Orange', primary: 0xf97316, secondary: 0xfffbeb },
    { ko: '네온 시안', en: 'Neon Cyan', primary: 0x06b6d4, secondary: 0xfef08a },
    { ko: '로열 골드', en: 'Royal Gold', primary: 0xfacc15, secondary: 0xf43f5e }
  ];

  // ============================================================================
  // THREE.JS RENDERER, SCENE, PUNCHY 3/4 ACTION CAMERA & LIGHTING
  // ============================================================================
  const canvas = document.getElementById('gameCanvas');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  if (THREE.ACESFilmicToneMapping !== undefined) {
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
  }

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 16 / 9, 0.1, 260);

  const hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x0f172a, 0.88);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfffbeb, 1.24);
  sunLight.position.set(14, 24, 16);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.width = 1024;
  sunLight.shadow.mapSize.height = 1024;
  sunLight.shadow.camera.near = 2;
  sunLight.shadow.camera.far = 75;
  const sCam = 22;
  sunLight.shadow.camera.left = -sCam;
  sunLight.shadow.camera.right = sCam;
  sunLight.shadow.camera.top = sCam;
  sunLight.shadow.camera.bottom = -sCam;
  sunLight.shadow.bias = -0.0008;
  scene.add(sunLight);
  scene.add(sunLight.target);

  const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.55);
  rimLight.position.set(-12, 11, -14);
  scene.add(rimLight);

  function onResize() {
    const w = window.innerWidth || 844;
    const h = window.innerHeight || 390;
    renderer.setSize(w, h, false);
    camera.aspect = w / Math.max(1, h);
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', onResize);
  onResize();

  // ============================================================================
  // HERO RIG (Reusing Hero.build() from src/hero.js unchanged)
  // ============================================================================
  const heroRig = new THREE.Group();
  const heroTiltPivot = new THREE.Group();
  heroTiltPivot.position.y = 0.72;
  heroRig.add(heroTiltPivot);

  const heroModel = Hero.build();
  heroModel.position.y = -0.72;
  heroModel.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  heroTiltPivot.add(heroModel);
  heroRig.scale.setScalar(1.26);
  scene.add(heroRig);

  const heroShadow = Entities.makeShadowDisc(0.75);
  scene.add(heroShadow);

  const slashArc = Entities.buildSlashArc();
  scene.add(slashArc);

  const dashCone = Entities.buildDashCone();
  scene.add(dashCone);

  const targetReticle = Entities.buildTargetReticle();
  scene.add(targetReticle);

  function applyScarfTheme() {
    const ud = heroModel.userData;
    if (!ud || !ud.scarfPivot) return;
    const th = SCARF_THEMES[save.scarfTheme % SCARF_THEMES.length];
    const kids = ud.scarfPivot.children;
    if (kids[0] && kids[0].material) kids[0].material.color.setHex(th.primary);
    if (kids[1] && kids[1].material) kids[1].material.color.setHex(th.primary);
    if (kids[2] && kids[2].material) kids[2].material.color.setHex(th.secondary);
  }
  applyScarfTheme();

  // ============================================================================
  // WORLD STATE
  // ============================================================================
  let worldGroup = new THREE.Group();
  scene.add(worldGroup);

  let currentLevelId = 'test-room';
  let levelData = null;
  let sceneryGrp = null;

  const solids = [];
  const ladders = [];
  const crates = [];
  const enemies = [];
  const orbs = [];
  const cores = [];
  const particles = [];
  const shockwaves = [];
  const afterimages = [];
  const waveProjectiles = [];
  const fireArrows = [];
  let respawnPad = null;
  let stagePortal = null;
  let boss = null;

  const P = {
    x: 0, y: 0, z: 0,
    vx: 0, vy: 0, vz: 0,
    yaw: Math.PI / 2,
    grounded: true,
    groundY: 0,
    coyoteTimer: 0,
    jumpBufferTimer: 0,
    jumpsLeft: 2,
    canAirDash: true,
    onLadder: null,
    ladderExitCd: 0,

    slashTimer: 0,
    slashCd: 0,
    comboStep: 0,
    comboChainWindow: 0,
    diveSlamming: false,

    dashTimer: 0,
    dashCd: 0,
    dashDirX: 1,
    dashDirZ: 0,
    isOverdriveDash: false,

    rollTimer: 0,
    rollCd: 0,
    rollDirX: 1,
    rollDirZ: 0,

    invulnTimer: 0,
    hurtTimer: 0,
    happyTimer: 0,
    doubleJumpSpin: 0,

    overdriveTimer: 0,
    gauge: 40,

    maxHearts: 4,
    hearts: 4,
    tookBossHit: false,
    checkpoint: { x: 0, y: 0, z: 0 },
    lastSafePos: { x: 0, y: 0, z: 0 },

    combo: 0,
    comboTimer: 0,
    coresFound: 0,
    stageTime: 0
  };

  const Cam = {
    x: 0, y: 8.6, z: 13.4,
    lookX: 0, lookY: 1.2, lookZ: 0,
    leadX: 2.2, leadZ: 0,
    fov: 40,
    shakeTime: 0,
    shakeAmp: 0
  };

  let hitstopTimer = 0;
  let slowmoTimer = 0;
  let paused = false;
  let fireArrowTimer = 2.6;
  let lockedTarget = null;

  // ============================================================================
  // DOM & POPUPS
  // ============================================================================
  const dom = {
    screenFx: document.getElementById('screenFx'),
    fxLayer: document.getElementById('fxLayer'),
    heartsRow: document.getElementById('heartsRow'),
    odFill: document.getElementById('odFill'),
    odText: document.getElementById('odText'),
    corePill: document.getElementById('corePill'),
    coreVal: document.getElementById('coreVal'),
    cityChip: document.getElementById('cityChip'),
    btnStage: document.getElementById('btnStage'),
    btnSound: document.getElementById('btnSound'),
    btnPause: document.getElementById('btnPause'),
    comboBox: document.getElementById('comboBox'),
    styleRank: document.getElementById('styleRank'),
    comboNum: document.getElementById('comboNum'),
    comboBarFill: document.getElementById('comboBarFill'),
    bossHud: document.getElementById('bossHud'),
    bossName: document.getElementById('bossName'),
    bossPhaseTag: document.getElementById('bossPhaseTag'),
    bossWpRow: document.getElementById('bossWpRow'),
    hintBar: document.getElementById('hintBar'),
    stickZone: document.getElementById('stickZone'),
    stickBase: document.getElementById('stickBase'),
    stickKnob: document.getElementById('stickKnob'),
    bAtk: document.getElementById('bAtk'),
    bDash: document.getElementById('bDash'),
    lblDash: document.getElementById('lblDash'),
    lblAtk: document.getElementById('lblAtk'),
    lblJump: document.getElementById('lblJump'),
    lblRoll: document.getElementById('lblRoll'),
    bJump: document.getElementById('bJump'),
    bRoll: document.getElementById('bRoll'),
    pauseModal: document.getElementById('pauseModal'),
    victoryModal: document.getElementById('victoryModal'),
    vicTitle: document.getElementById('vicTitle'),
    vicStars: document.getElementById('vicStars'),
    vicSummary: document.getElementById('vicSummary')
  };

  const activePopups = [];
  const _projVec = new THREE.Vector3();

  function spawnPopup(wx, wy, wz, text, cls) {
    if (!dom.fxLayer || activePopups.length > 18) return;
    const el = document.createElement('div');
    el.className = 'float-pop ' + (cls || '');
    el.textContent = text;
    dom.fxLayer.appendChild(el);
    activePopups.push({
      el,
      wx: wx + (Math.random() - 0.5) * 0.35,
      wy: wy + 0.45,
      wz,
      vy: 2.3,
      age: 0,
      life: 0.68
    });
  }

  function updatePopups(dt) {
    const w = window.innerWidth;
    const h = window.innerHeight;
    for (let i = activePopups.length - 1; i >= 0; i--) {
      const p = activePopups[i];
      p.age += dt;
      if (p.age >= p.life) {
        p.el.remove();
        activePopups.splice(i, 1);
        continue;
      }
      p.wy += p.vy * dt;
      p.vy *= 0.93;
      _projVec.set(p.wx, p.wy, p.wz).project(camera);
      if (_projVec.z > 1) {
        p.el.style.opacity = '0';
        continue;
      }
      const sx = (_projVec.x * 0.5 + 0.5) * w;
      const sy = (-_projVec.y * 0.5 + 0.5) * h;
      const alpha = p.age > p.life * 0.58 ? 1 - (p.age - p.life * 0.58) / (p.life * 0.42) : 1;
      const sc = p.age < 0.09 ? 0.72 + (p.age / 0.09) * 0.42 : 1.0;
      p.el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -50%) scale(${sc.toFixed(2)})`;
      p.el.style.opacity = alpha.toFixed(2);
    }
  }

  function flashScreen(cls, ms) {
    if (!dom.screenFx) return;
    dom.screenFx.classList.remove('hurt', 'perfect', 'overdrive');
    void dom.screenFx.offsetWidth;
    dom.screenFx.classList.add(cls);
    setTimeout(() => dom.screenFx && dom.screenFx.classList.remove(cls), ms || 240);
  }

  // ============================================================================
  // 3D VFX: DEBRIS CUBES, SHOCKWAVE RINGS, WAVE PROJECTILES & AFTERIMAGES
  // ============================================================================
  const cubeGeo = new THREE.BoxGeometry(0.27, 0.27, 0.27);
  const ringGeo = new THREE.RingGeometry(0.36, 0.65, 24).rotateX(-Math.PI / 2);

  function spawnDebris(x, y, z, colors, count, speedScale) {
    const sc = speedScale || 1;
    for (let i = 0; i < count; i++) {
      if (particles.length > 96) break;
      const col = colors[i % colors.length];
      const m = new THREE.Mesh(cubeGeo, new THREE.MeshStandardMaterial({ color: col, roughness: 0.3 }));
      m.position.set(x + (Math.random() - 0.5) * 0.5, y + Math.random() * 0.5, z + (Math.random() - 0.5) * 0.5);
      const ang = Math.random() * Math.PI * 2;
      const spd = (3.2 + Math.random() * 6.2) * sc;
      worldGroup.add(m);
      particles.push({
        mesh: m,
        vx: Math.cos(ang) * spd,
        vy: (4.2 + Math.random() * 6.0) * sc,
        vz: Math.sin(ang) * spd,
        rx: (Math.random() - 0.5) * 15,
        rz: (Math.random() - 0.5) * 15,
        age: 0,
        life: 0.5 + Math.random() * 0.32
      });
    }
  }

  function spawnShockwave(x, y, z, colorHex, maxScale, dur) {
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex || 0x38bdf8,
      transparent: true,
      opacity: 0.88,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const m = new THREE.Mesh(ringGeo, mat);
    m.position.set(x, y + 0.06, z);
    worldGroup.add(m);
    shockwaves.push({ mesh: m, mat, maxScale: maxScale || 3.4, age: 0, life: dur || 0.26 });
  }

  function spawnAfterimage(colorHex) {
    if (afterimages.length > 12) return;
    const ghost = new THREE.Mesh(
      new THREE.SphereGeometry(0.55, 12, 10),
      new THREE.MeshBasicMaterial({ color: colorHex || 0x38bdf8, transparent: true, opacity: 0.44, depthWrite: false })
    );
    ghost.scale.set(0.92, 1.35, 0.92);
    ghost.position.set(P.x, P.y + 0.78, P.z);
    worldGroup.add(ghost);
    afterimages.push({ mesh: ghost, age: 0, life: 0.20 });
  }

  function spawnAeroWave(x, y, z, yaw) {
    const mesh = Entities.buildWaveProjectile();
    mesh.position.set(x, y + 0.85, z);
    mesh.rotation.y = yaw;
    worldGroup.add(mesh);
    waveProjectiles.push({
      mesh,
      x, y: y + 0.85, z,
      vx: Math.sin(yaw) * 19.5,
      vz: Math.cos(yaw) * 19.5,
      age: 0,
      life: 0.38,
      hitSet: new Set()
    });
  }

  // ============================================================================
  // HUD UPDATERS
  // ============================================================================
  function tStr(ko, en) {
    return save.lang === 'en' ? en : ko;
  }

  function syncHud() {
    if (dom.heartsRow) {
      let html = '';
      for (let i = 0; i < P.maxHearts; i++) {
        const rem = P.hearts - i;
        if (rem >= 1) html += '<span class="heart-ico full">♥</span>';
        else if (rem >= 0.5) html += '<span class="heart-ico half">♥</span>';
        else html += '<span class="heart-ico empty">♥</span>';
      }
      dom.heartsRow.innerHTML = html;
    }

    if (dom.corePill) {
      const hasCores = cores.length > 0;
      dom.corePill.style.display = hasCores ? 'inline-flex' : 'none';
      if (hasCores && dom.coreVal) dom.coreVal.textContent = `${P.coresFound}/${cores.length}`;
    }

    const pct = Math.min(100, Math.floor(P.gauge));
    const isMax = pct >= 100;
    if (dom.odFill) {
      dom.odFill.style.width = `${pct}%`;
      dom.odFill.classList.toggle('max', isMax);
    }
    if (dom.odText) dom.odText.textContent = isMax ? 'MAX' : `${pct}%`;
    if (dom.bDash) dom.bDash.classList.toggle('overdrive-ready', isMax);
    if (dom.lblDash) dom.lblDash.textContent = isMax ? tStr('필살!', 'HYPER') : tStr('돌진', 'DASH');
    if (dom.lblAtk) dom.lblAtk.textContent = tStr('공격', 'SLASH');
    if (dom.lblJump) dom.lblJump.textContent = tStr('점프', 'JUMP');
    if (dom.lblRoll) dom.lblRoll.textContent = tStr('회피', 'DODGE');

    if (dom.btnStage) {
      dom.btnStage.textContent = currentLevelId === 'test-room'
        ? tStr('서울 광화문 출격', 'Seoul Stage')
        : tStr('트레이닝 아레나', 'Training Arena');
    }
    if (dom.btnSound) dom.btnSound.textContent = Sound.isMuted() ? 'MUTE' : 'SOUND';
    updateCityChip();
  }

  function updateCityChip() {
    if (!dom.cityChip || !levelData) return;
    if (levelData.cityChip) {
      const now = new Date();
      const utcMs = now.getTime() + now.getTimezoneOffset() * 60000;
      const cityDate = new Date(utcMs + (levelData.cityChip.utcOffset || 9) * 3600000);
      const hh = String(cityDate.getHours()).padStart(2, '0');
      const mm = String(cityDate.getMinutes()).padStart(2, '0');
      dom.cityChip.innerHTML = `${levelData.cityChip.city} <span class="num">${hh}:${mm}</span>`;
    } else {
      dom.cityChip.innerHTML = `ACTION · <span class="num">60</span>FPS`;
    }
  }

  function addCombo(n) {
    P.combo += (n || 1);
    P.comboTimer = 3.8;
    if (dom.comboBox && dom.comboNum) {
      dom.comboNum.textContent = `x${P.combo}`;
      dom.comboBox.classList.toggle('active', P.combo >= 2);
      if (dom.styleRank) {
        let r = 'C', col = '#7dd3fc';
        if (P.combo >= 18) { r = 'SS'; col = '#fb7185'; }
        else if (P.combo >= 12) { r = 'S'; col = '#fde047'; }
        else if (P.combo >= 7) { r = 'A'; col = '#f97316'; }
        else if (P.combo >= 4) { r = 'B'; col = '#38bdf8'; }
        dom.styleRank.textContent = r;
        dom.styleRank.style.color = col;
      }
    }
  }

  function addGauge(amount) {
    const prev = P.gauge;
    P.gauge = Math.min(100, P.gauge + amount);
    if (prev < 100 && P.gauge >= 100) {
      spawnPopup(P.x, P.y + 1.85, P.z, tStr('필살 돌진 MAX!', 'OVERDRIVE MAX!'), 'smash');
    }
    syncHud();
  }

  function syncBossHud() {
    if (!dom.bossHud) return;
    if (!boss || !boss.active || boss.defeated) {
      dom.bossHud.classList.remove('show');
      return;
    }
    dom.bossHud.classList.add('show');
    if (dom.bossName) dom.bossName.textContent = save.lang === 'en' ? boss.nameEn : boss.nameKo;
    if (dom.bossPhaseTag) dom.bossPhaseTag.textContent = boss.phase === 2 ? tStr('2페이즈 폭주', 'PHASE 2') : tStr('1페이즈', 'PHASE 1');
    if (dom.bossWpRow) {
      let html = '';
      for (let i = 0; i < boss.totalWps; i++) {
        html += `<div class="wp-pip ${i < boss.aliveWpsCount ? 'alive' : ''}"></div>`;
      }
      dom.bossWpRow.innerHTML = html;
    }
  }

  // ============================================================================
  // LEVEL LOADER (levels/<id>.json)
  // ============================================================================
  async function loadLevel(levelId) {
    currentLevelId = levelId;
    let data = null;
    if (!window.GLOBERUN_FORCE_INLINE_LEVELS) {
      try {
        const res = await fetch(`./levels/${levelId}.json`);
        if (res.ok) data = await res.json();
      } catch (_) {}
    }
    if (!data && FALLBACK_LEVELS[levelId]) {
      data = JSON.parse(JSON.stringify(FALLBACK_LEVELS[levelId]));
    }
    if (!data) return;
    buildWorldFromData(data);
  }

  function clearWorld() {
    scene.remove(worldGroup);
    worldGroup = new THREE.Group();
    scene.add(worldGroup);
    if (sceneryGrp) {
      scene.remove(sceneryGrp);
      sceneryGrp = null;
    }
    solids.length = 0;
    ladders.length = 0;
    crates.length = 0;
    enemies.length = 0;
    orbs.length = 0;
    cores.length = 0;
    particles.length = 0;
    shockwaves.length = 0;
    afterimages.length = 0;
    waveProjectiles.length = 0;
    fireArrows.length = 0;
    respawnPad = null;
    stagePortal = null;
    boss = null;
    lockedTarget = null;
  }

  function populateDynamicEntities(data) {
    crates.forEach((c) => c.mesh && worldGroup.remove(c.mesh));
    enemies.forEach((e) => {
      if (e.mesh) worldGroup.remove(e.mesh);
      if (e.shadow) worldGroup.remove(e.shadow);
      if (e.warnGrp) worldGroup.remove(e.warnGrp);
    });
    orbs.forEach((o) => o.mesh && worldGroup.remove(o.mesh));
    cores.forEach((c) => c.mesh && worldGroup.remove(c.mesh));
    crates.length = 0;
    enemies.length = 0;
    orbs.length = 0;
    cores.length = 0;

    (data.crates || []).forEach((cd) => {
      const m = Entities.buildCrate(cd.w, cd.h, cd.d);
      m.position.set(cd.x + cd.w / 2, cd.y - cd.h / 2, cd.z + cd.d / 2);
      worldGroup.add(m);
      crates.push({
        x: cd.x, y: cd.y, z: cd.z,
        w: cd.w, h: cd.h, d: cd.d,
        cx: cd.x + cd.w / 2,
        cy: cd.y - cd.h / 2,
        cz: cd.z + cd.d / 2,
        alive: true,
        mesh: m
      });
    });

    (data.enemies || []).forEach((ed) => {
      let mesh;
      let hitR = 0.86, height = 1.15, hp = 2, stompable = true;
      if (ed.type === 'hopper_bike') {
        mesh = Entities.buildHopperBike();
        hitR = 0.84; height = 1.15; hp = 2;
      } else if (ed.type === 'drop_drone') {
        mesh = Entities.buildDropDrone();
        hitR = 0.86; height = 1.05; hp = 2;
      } else if (ed.type === 'charger_bus') {
        mesh = Entities.buildChargerBus();
        hitR = 1.32; height = 1.85; hp = 4; stompable = false;
      } else {
        mesh = Entities.buildPatrolCar();
        hitR = 0.88; height = 1.1; hp = 2;
      }
      mesh.position.set(ed.x, ed.y, ed.z);
      worldGroup.add(mesh);

      const shadow = Entities.makeShadowDisc(ed.type === 'charger_bus' ? 1.35 : 0.78);
      worldGroup.add(shadow);

      let warnGrp = null;
      if (mesh.userData && mesh.userData.warnGrp) {
        warnGrp = mesh.userData.warnGrp;
        worldGroup.add(warnGrp);
      }

      enemies.push({
        type: ed.type,
        x: ed.x, y: ed.y, z: ed.z,
        homeX: ed.x, homeY: ed.y, homeZ: ed.z,
        groundY: ed.groundY !== undefined ? ed.groundY : ed.y,
        radius: ed.radius || 5.0,
        vx: 0, vy: 0, vz: 0,
        yaw: -Math.PI / 2,
        hp, maxHp: hp,
        hitR, height, stompable,
        state: 'patrol',
        timer: Math.random() * 0.9,
        flashTimer: 0,
        squashTimer: 0,
        launched: false,
        alive: true,
        dangerZone: null,
        mesh, shadow, warnGrp
      });
    });

    const orbGeo = new THREE.OctahedronGeometry(0.36, 0);
    const orbMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.7, roughness: 0.12 });
    (data.orbs || []).forEach((od) => {
      const m = new THREE.Mesh(orbGeo, orbMat);
      m.position.set(od.x, od.y, od.z);
      worldGroup.add(m);
      orbs.push({ x: od.x, y: od.y, z: od.z, alive: true, mesh: m });
    });

    const coreGeo = new THREE.OctahedronGeometry(0.56, 0);
    const coreMat = new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xf59e0b, emissiveIntensity: 0.85, roughness: 0.1 });
    (data.cores || []).forEach((cd) => {
      const grp = new THREE.Group();
      const gem = new THREE.Mesh(coreGeo, coreMat);
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.74, 0.05, 8, 24), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
      grp.add(gem, halo);
      grp.position.set(cd.x, cd.y, cd.z);
      worldGroup.add(grp);
      cores.push({ x: cd.x, y: cd.y, z: cd.z, alive: true, mesh: grp });
    });
  }

  function buildWorldFromData(data) {
    clearWorld();
    levelData = data;
    sceneryGrp = Entities.buildScenery(scene, data.theme, data.bounds);

    (data.solids || []).forEach((s) => {
      const m = Entities.buildSolidMesh(s, data.theme);
      worldGroup.add(m);
      solids.push(Object.assign({}, s, { mesh: m }));
    });

    (data.ladders || []).forEach((ld) => {
      const m = Entities.buildLadder(ld.y0, ld.y1);
      m.position.set(ld.x, ld.y0, ld.z);
      worldGroup.add(m);
      ladders.push(Object.assign({}, ld, { mesh: m }));
    });

    if (data.respawnPad) {
      const pg = new THREE.Group();
      const base = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.45, 0.22, 24), Entities.glossyMat(0x0ea5e9));
      base.position.y = 0.11;
      const crystal = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.52, 0),
        new THREE.MeshStandardMaterial({ color: 0x6ee7b7, emissive: 0x10b981, emissiveIntensity: 0.75 })
      );
      crystal.position.y = 1.05;
      pg.add(base, crystal);
      pg.position.set(data.respawnPad.x, data.respawnPad.y, data.respawnPad.z);
      worldGroup.add(pg);
      respawnPad = { x: data.respawnPad.x, y: data.respawnPad.y, z: data.respawnPad.z, crystal, cd: 0 };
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
      worldGroup.add(pg);
      stagePortal = Object.assign({}, data.portal, { mesh: pg, disc: portalDisc });
    }

    if (data.boss) {
      const bMesh = Entities.buildSeoulTigerBoss();
      bMesh.position.set(data.boss.x, data.boss.y, data.boss.z);
      bMesh.rotation.y = -Math.PI / 2;
      worldGroup.add(bMesh);

      const bShadow = Entities.makeShadowDisc(2.95);
      bShadow.position.set(data.boss.x, data.boss.y + 0.04, data.boss.z);
      worldGroup.add(bShadow);

      const wps = [];
      for (let i = 0; i < 4; i++) {
        const orb = Entities.buildWeakPointOrb();
        orb.visible = false;
        bMesh.add(orb);
        wps.push({ orb, socketIdx: i, alive: false });
      }

      boss = {
        spec: data.boss,
        nameKo: data.boss.nameKo,
        nameEn: data.boss.nameEn,
        x: data.boss.x, y: data.boss.y, z: data.boss.z,
        yaw: -Math.PI / 2,
        hitR: 2.65,
        active: false,
        defeated: false,
        phase: 1,
        state: 'idle',
        timer: 1.4,
        flashTimer: 0,
        totalWps: data.boss.weakPointsPhase1 || 3,
        aliveWpsCount: data.boss.weakPointsPhase1 || 3,
        wps,
        dangerZone: null,
        mesh: bMesh,
        shadow: bShadow
      };
      assignBossWeakPoints(boss.totalWps);
    }

    populateDynamicEntities(data);

    const sp = data.spawn || { x: 0, y: 0.05, z: 0 };
    P.hearts = P.maxHearts;
    P.x = sp.x; P.y = sp.y; P.z = sp.z || 0;
    P.vx = P.vy = P.vz = 0;
    P.yaw = Math.PI / 2;
    P.grounded = true;
    P.jumpsLeft = 2;
    P.canAirDash = true;
    P.onLadder = null;
    P.dashTimer = 0; P.rollTimer = 0; P.slashTimer = 0; P.overdriveTimer = 0; P.diveSlamming = false;
    P.invulnTimer = 0; P.hurtTimer = 0;
    P.combo = 0; P.comboTimer = 0;
    P.coresFound = 0;
    P.stageTime = 0;
    P.tookBossHit = false;
    P.checkpoint = { x: sp.x, y: sp.y, z: sp.z || 0 };
    P.lastSafePos = { x: sp.x, y: sp.y, z: sp.z || 0 };

    Cam.leadX = 2.4;
    Cam.x = P.x + Cam.leadX;
    Cam.y = P.y + 8.6;
    Cam.z = P.z + 13.4;
    Cam.lookX = P.x + Cam.leadX;
    Cam.lookY = P.y + 1.2;
    Cam.lookZ = P.z * 0.5;

    Sound.startBgm(data.bgm || 'training-ground');
    syncHud();
    syncBossHud();
  }

  function assignBossWeakPoints(count) {
    if (!boss) return;
    const sockets = boss.mesh.userData.sockets;
    const indices = [0, 1, 2, 3, 4, 5];
    for (let i = indices.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = indices[i]; indices[i] = indices[j]; indices[j] = tmp;
    }
    boss.totalWps = count;
    boss.aliveWpsCount = count;
    boss.wps.forEach((wp, idx) => {
      if (idx < count) {
        wp.alive = true;
        wp.socketIdx = indices[idx];
        wp.orb.position.copy(sockets[wp.socketIdx]);
        wp.orb.visible = true;
      } else {
        wp.alive = false;
        wp.orb.visible = false;
      }
    });
  }

  function relocateRemainingBossWeakPoints() {
    if (!boss) return;
    const sockets = boss.mesh.userData.sockets;
    const used = new Set();
    boss.wps.forEach((wp) => {
      if (!wp.alive) return;
      let next = Math.floor(Math.random() * sockets.length);
      let guard = 0;
      while ((used.has(next) || next === wp.socketIdx) && guard++ < 12) {
        next = (next + 1) % sockets.length;
      }
      used.add(next);
      wp.socketIdx = next;
      wp.orb.position.copy(sockets[next]);
    });
  }

  // ============================================================================
  // 360° CIRCULAR THUMBSTICK & 4-BUTTON ARCADE ACTION CONTROLS
  // ============================================================================
  const input = {
    stickX: 0,
    stickZ: 0,
    stickMag: 0,
    keys: { w: false, s: false, a: false, d: false }
  };

  let stickPtrId = null;
  let stickOriginX = 90;
  let stickOriginY = 0;
  const STICK_MAX_R = 44;
  let lastFlickTime = 0;
  let lastFlickAngle = 0;
  let flickArmed = true;

  function resetStickVisual() {
    stickPtrId = null;
    input.stickX = 0;
    input.stickZ = 0;
    input.stickMag = 0;
    if (dom.stickBase) {
      dom.stickBase.classList.remove('active');
      dom.stickBase.style.left = '';
      dom.stickBase.style.bottom = '';
      dom.stickBase.style.top = '';
    }
    if (dom.stickKnob) {
      dom.stickKnob.style.transform = 'translate3d(0px, 0px, 0px)';
    }
  }

  if (dom.stickZone && dom.stickBase && dom.stickKnob) {
    dom.stickZone.addEventListener('pointerdown', (e) => {
      if (paused || stickPtrId !== null) return;
      e.preventDefault();
      Sound.unlock();
      stickPtrId = e.pointerId;
      try { dom.stickZone.setPointerCapture(e.pointerId); } catch (_) {}

      const half = dom.stickBase.offsetWidth / 2 || 69;
      const cx = Math.max(half + 10, Math.min(window.innerWidth * 0.36, e.clientX));
      const cy = Math.max(window.innerHeight * 0.42, Math.min(window.innerHeight - half - 10, e.clientY));
      stickOriginX = cx;
      stickOriginY = cy;

      dom.stickBase.style.left = `${cx - half}px`;
      dom.stickBase.style.top = `${cy - half}px`;
      dom.stickBase.style.bottom = 'auto';
      dom.stickBase.classList.add('active');
      dom.stickKnob.style.transform = 'translate3d(0px, 0px, 0px)';
    });

    dom.stickZone.addEventListener('pointermove', (e) => {
      if (e.pointerId !== stickPtrId) return;
      e.preventDefault();
      const dx = e.clientX - stickOriginX;
      const dy = e.clientY - stickOriginY;
      const dist = Math.hypot(dx, dy);
      const clamped = Math.min(STICK_MAX_R, dist);
      const ang = Math.atan2(dy, dx);
      dom.stickKnob.style.transform = `translate3d(${(Math.cos(ang) * clamped).toFixed(1)}px, ${(Math.sin(ang) * clamped).toFixed(1)}px, 0px)`;

      const norm = dist / STICK_MAX_R;
      if (norm < 0.12) {
        input.stickX = 0;
        input.stickZ = 0;
        input.stickMag = 0;
        flickArmed = true;
      } else {
        const eff = Math.min(1, (norm - 0.12) / 0.88);
        input.stickX = Math.cos(ang) * eff;
        input.stickZ = Math.sin(ang) * eff;
        input.stickMag = eff;

        if (eff > 0.86 && flickArmed) {
          flickArmed = false;
          const now = performance.now();
          let aDiff = Math.abs(ang - lastFlickAngle);
          if (aDiff > Math.PI) aDiff = Math.PI * 2 - aDiff;
          if (now - lastFlickTime < 240 && aDiff < 0.72) {
            triggerRoll();
            lastFlickTime = 0;
          } else {
            lastFlickTime = now;
            lastFlickAngle = ang;
          }
        }
      }
    });

    ['pointerup', 'pointercancel'].forEach((ev) => {
      dom.stickZone.addEventListener(ev, (e) => {
        if (e.pointerId === stickPtrId) resetStickVisual();
      });
    });
  }

  function getMoveVector() {
    let mx = input.stickX;
    let mz = input.stickZ;
    const kx = (input.keys.d ? 1 : 0) - (input.keys.a ? 1 : 0);
    const kz = (input.keys.s ? 1 : 0) - (input.keys.w ? 1 : 0);
    if (kx !== 0 || kz !== 0) {
      const kl = Math.hypot(kx, kz);
      mx = kx / kl;
      mz = kz / kl;
    }
    const mag = Math.min(1, Math.hypot(mx, mz));
    return { x: mx, z: mz, mag };
  }

  function bindActionBtn(el, onDown) {
    if (!el) return;
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      Sound.unlock();
      el.classList.add('on');
      onDown();
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach((ev) => {
      el.addEventListener(ev, () => el.classList.remove('on'));
    });
  }

  bindActionBtn(dom.bAtk, () => {
    if (!paused) triggerAttackComboOrDive();
  });
  bindActionBtn(dom.bDash, () => {
    if (paused) return;
    if (P.gauge >= 100) triggerOverdrive();
    else triggerRocketDash(false);
  });
  bindActionBtn(dom.bJump, () => triggerJumpPress());
  bindActionBtn(dom.bRoll, () => triggerRoll());

  const lastKeyTap = {};
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    Sound.unlock();
    const k = e.key.toLowerCase();

    if (e.key === 'Escape') {
      togglePause();
      return;
    }
    if (paused) return;

    const checkDoubleDir = (dirName, dx, dz) => {
      const now = performance.now();
      if (lastKeyTap[dirName] && now - lastKeyTap[dirName] < 240) {
        lastKeyTap[dirName] = 0;
        triggerRoll(dx, dz);
      } else {
        lastKeyTap[dirName] = now;
      }
    };

    if (e.key === 'ArrowLeft' || k === 'a') { input.keys.a = true; checkDoubleDir('L', -1, 0); }
    if (e.key === 'ArrowRight' || k === 'd') { input.keys.d = true; checkDoubleDir('R', 1, 0); }
    if (e.key === 'ArrowUp' || k === 'w') { input.keys.w = true; checkDoubleDir('U', 0, -1); }
    if (e.key === 'ArrowDown' || k === 's') { input.keys.s = true; checkDoubleDir('D', 0, 1); }

    if (e.key === ' ') {
      e.preventDefault();
      const now = performance.now();
      if (lastKeyTap.space && now - lastKeyTap.space < 230) {
        lastKeyTap.space = 0;
        if (P.gauge >= 100) triggerOverdrive();
        else triggerRocketDash(false);
      } else {
        lastKeyTap.space = now;
        triggerJumpPress();
      }
    }
    if (k === 'j' || k === 'z' || e.key === 'Enter') triggerAttackComboOrDive();
    if (k === 'e' || k === 'x') {
      if (P.gauge >= 100) triggerOverdrive();
      else triggerRocketDash(false);
    }
    if (e.key === 'Shift' || k === 'c' || k === 'k') triggerRoll();
    if (k === 'q') triggerOverdrive();
  });

  window.addEventListener('keyup', (e) => {
    const k = e.key.toLowerCase();
    if (e.key === 'ArrowLeft' || k === 'a') input.keys.a = false;
    if (e.key === 'ArrowRight' || k === 'd') input.keys.d = false;
    if (e.key === 'ArrowUp' || k === 'w') input.keys.w = false;
    if (e.key === 'ArrowDown' || k === 's') input.keys.s = false;
  });

  // ============================================================================
  // PURE ACTION MOVESET: 3-HIT COMBO + GOLDEN WAVE, AIR DIVE-SLAM, DASH, EVADE
  // ============================================================================
  function findBestTarget(maxRange) {
    const range = maxRange || 5.5;
    let best = null;
    let bestScore = Infinity;
    const fx = Math.sin(P.yaw);
    const fz = Math.cos(P.yaw);

    if (boss && boss.active && !boss.defeated) {
      const wpPos = new THREE.Vector3();
      boss.wps.forEach((wp) => {
        if (!wp.alive) return;
        wp.orb.getWorldPosition(wpPos);
        const dx = wpPos.x - P.x;
        const dz = wpPos.z - P.z;
        const dy = Math.abs(wpPos.y - (P.y + 0.9));
        const d = Math.hypot(dx, dz);
        if (d <= range + 2.0 && dy < 2.6) {
          const dot = d > 0.01 ? (dx * fx + dz * fz) / d : 1;
          const score = d - dot * 1.7;
          if (score < bestScore) {
            bestScore = score;
            best = { x: wpPos.x, y: wpPos.y - 0.5, z: wpPos.z, kind: 'weakpoint' };
          }
        }
      });
    }

    enemies.forEach((e) => {
      if (!e.alive || e.launched) return;
      const dx = e.x - P.x;
      const dz = e.z - P.z;
      const dy = Math.abs(e.y - P.y);
      const d = Math.hypot(dx, dz);
      if (d <= range && dy < 2.4) {
        const dot = d > 0.01 ? (dx * fx + dz * fz) / d : 1;
        if (dot > -0.4 || d < 2.6) {
          const score = d - dot * 1.5;
          if (score < bestScore) {
            bestScore = score;
            best = { x: e.x, y: e.y, z: e.z, kind: 'enemy', ref: e };
          }
        }
      }
    });
    return best;
  }

  function triggerAttackComboOrDive() {
    if (P.slashCd > 0 || P.dashTimer > 0) return;
    P.onLadder = null;

    if (!P.grounded && P.y - P.groundY > 1.35 && !P.diveSlamming) {
      P.diveSlamming = true;
      P.vy = -21.5;
      P.vx = Math.sin(P.yaw) * 7.8;
      P.vz = Math.cos(P.yaw) * 7.8;
      Sound.play('dash');
      return;
    }

    const mv = getMoveVector();
    const tgt = findBestTarget(4.8);
    if (tgt) {
      P.yaw = Math.atan2(tgt.x - P.x, tgt.z - P.z);
    } else if (mv.mag > 0.14) {
      P.yaw = Math.atan2(mv.x, mv.z);
    }

    if (P.comboChainWindow > 0) {
      P.comboStep = (P.comboStep + 1) % 3;
    } else {
      P.comboStep = 0;
    }
    const isFinisher = P.comboStep === 2;
    P.comboChainWindow = 0.75;
    P.slashTimer = isFinisher ? 0.25 : 0.17;
    P.slashCd = isFinisher ? 0.21 : 0.12;

    const stepSpd = isFinisher ? 9.6 : 7.2;
    P.vx = Math.sin(P.yaw) * stepSpd;
    P.vz = Math.cos(P.yaw) * stepSpd;

    if (slashArc.userData && slashArc.userData.outer) {
      slashArc.userData.outer.material.color.setHex(
        isFinisher ? 0xfde047 : (P.comboStep === 1 ? 0xfb7185 : 0x38bdf8)
      );
    }
    Sound.play(isFinisher ? 'stomp' : 'slash', { combo: P.combo });

    if (isFinisher) {
      spawnShockwave(P.x, P.y, P.z, 0xfde047, 3.2, 0.24);
      spawnAeroWave(P.x, P.y, P.z, P.yaw);
    }

    const reach = isFinisher ? 3.1 : 2.55;
    const fx = Math.sin(P.yaw);
    const fz = Math.cos(P.yaw);

    crates.forEach((c) => {
      if (!c.alive) return;
      const dx = c.cx - (P.x + fx * 0.65);
      const dz = c.cz - (P.z + fz * 0.65);
      if (Math.hypot(dx, dz) < (isFinisher ? 2.2 : 1.8) && Math.abs(c.cy - (P.y + 0.85)) < 1.5) {
        if (isFinisher || c.cracked) {
          smashCrate(c, isFinisher);
        } else {
          c.cracked = true;
          c.mesh.scale.set(1.14, 0.86, 1.14);
          setTimeout(() => c.mesh && c.mesh.scale.set(1, 1, 1), 85);
          Sound.play('crate');
        }
      }
    });

    enemies.forEach((e) => {
      if (!e.alive || e.launched) return;
      const d = Math.hypot(e.x - P.x, e.z - P.z);
      if (d <= reach + e.hitR * 0.65 && Math.abs(e.y - P.y) < 1.9) {
        damageEnemy(e, isFinisher ? 2 : 1, fx, fz, isFinisher, isFinisher ? '회전 검기!' : null, isFinisher ? 'CYCLONE!' : null);
      }
    });

    if (boss && boss.active && !boss.defeated) {
      if (Math.hypot(boss.x - P.x, boss.z - P.z) <= boss.hitR + 1.9) {
        Sound.play('armorClang');
        spawnPopup(
          (P.x + boss.x) * 0.5, P.y + 1.6, (P.z + boss.z) * 0.5,
          tStr('장갑! [돌진]으로 빨간 약점 격파!', 'ARMORED! [DASH] Red Weak Points!'),
          ''
        );
      }
    }
  }

  function triggerRocketDash(isOverdrive) {
    if (!isOverdrive && P.dashCd > 0) return;
    if (!P.grounded && !P.canAirDash && !isOverdrive) return;
    if (!P.grounded && !isOverdrive) P.canAirDash = false;

    P.onLadder = null;
    P.rollTimer = 0;
    P.diveSlamming = false;

    if (P.y - P.groundY > 0.1 && P.y - P.groundY < 1.4 && P.vy > 0) {
      P.vy = 0;
      P.y = Math.min(P.y, P.groundY + 0.32);
    } else {
      P.vy = 0;
    }

    const mv = getMoveVector();
    const tgt = findBestTarget(isOverdrive ? 9.0 : 6.8);
    if (tgt) {
      P.yaw = Math.atan2(tgt.x - P.x, tgt.z - P.z);
    } else if (mv.mag > 0.18) {
      P.yaw = Math.atan2(mv.x, mv.z);
    }

    P.dashDirX = Math.sin(P.yaw);
    P.dashDirZ = Math.cos(P.yaw);
    P.dashTimer = isOverdrive ? 0.36 : 0.25;
    P.dashCd = isOverdrive ? 0.12 : 0.30;
    P.isOverdriveDash = !!isOverdrive;
    P.invulnTimer = Math.max(P.invulnTimer, P.dashTimer + 0.1);
    P.happyTimer = 0.45;

    Sound.play(isOverdrive ? 'ult' : 'dash', { combo: P.combo });
    spawnShockwave(P.x, P.y, P.z, isOverdrive ? 0xfacc15 : 0xf97316, isOverdrive ? 4.2 : 2.6, 0.22);
  }

  function triggerJumpPress() {
    if (paused) return;
    P.jumpBufferTimer = 0.12;
    tryConsumeJump();
  }

  function tryConsumeJump() {
    if (P.jumpBufferTimer <= 0) return false;

    if (P.onLadder) {
      P.onLadder = null;
      P.ladderExitCd = 0.25;
      P.vy = 13.0;
      P.jumpsLeft = 1;
      P.jumpBufferTimer = 0;
      Sound.play('jump');
      return true;
    }

    if (P.grounded || P.coyoteTimer > 0) {
      P.grounded = false;
      P.coyoteTimer = 0;
      P.jumpBufferTimer = 0;
      P.vy = 13.8;
      P.jumpsLeft = 1;
      P.rollTimer = 0;
      Sound.play('jump');
      spawnShockwave(P.x, P.y, P.z, 0xbae6fd, 1.6, 0.18);
      return true;
    }

    if (P.jumpsLeft > 0) {
      P.jumpsLeft = 0;
      P.jumpBufferTimer = 0;
      P.vy = 12.8;
      P.rollTimer = 0;
      P.diveSlamming = false;
      P.doubleJumpSpin = 0.35;
      Sound.play('doubleJump');
      spawnShockwave(P.x, P.y, P.z, 0x38bdf8, 2.2, 0.22);
      return true;
    }
    return false;
  }

  function triggerRoll(overrideDx, overrideDz) {
    if (paused || P.rollCd > 0 || P.rollTimer > 0) return;
    P.onLadder = null;
    P.dashTimer = 0;
    P.diveSlamming = false;

    const mv = getMoveVector();
    if (overrideDx !== undefined && (overrideDx !== 0 || overrideDz !== 0)) {
      const l = Math.hypot(overrideDx, overrideDz);
      P.rollDirX = overrideDx / l;
      P.rollDirZ = overrideDz / l;
    } else if (mv.mag > 0.14) {
      P.rollDirX = mv.x / mv.mag;
      P.rollDirZ = mv.z / mv.mag;
    } else {
      P.rollDirX = Math.sin(P.yaw);
      P.rollDirZ = Math.cos(P.yaw);
    }
    P.yaw = Math.atan2(P.rollDirX, P.rollDirZ);
    P.rollTimer = 0.32;
    P.rollCd = 0.40;
    P.invulnTimer = Math.max(P.invulnTimer, 0.42);
    Sound.play('roll');

    if (isPlayerInsideRedTelegraph()) {
      slowmoTimer = 0.26;
      P.dashCd = 0;
      P.canAirDash = true;
      Sound.play('perfectDodge');
      flashScreen('perfect', 280);
      addGauge(40);
      addCombo(2);
      spawnShockwave(P.x, P.y, P.z, 0x38bdf8, 4.4, 0.32);
      spawnPopup(P.x, P.y + 1.75, P.z, tStr('극한 회피! 돌진 즉시 충전!', 'PERFECT EVADE!'), 'dodge');
    }
  }

  function triggerOverdrive() {
    if (paused || P.gauge < 100) return;
    P.gauge = 0;
    P.overdriveTimer = 0.95;
    P.invulnTimer = 1.1;
    P.happyTimer = 1.0;
    flashScreen('overdrive', 380);
    Cam.shakeTime = 0.34;
    Cam.shakeAmp = 0.40;
    triggerRocketDash(true);
    spawnShockwave(P.x, P.y, P.z, 0xfde047, 6.2, 0.4);
    spawnPopup(P.x, P.y + 2.0, P.z, tStr('하이퍼 메테오 돌진!', 'HYPER METEOR DASH!'), 'crit');
    syncHud();
  }

  function isPlayerInsideRedTelegraph() {
    for (const fa of fireArrows) {
      if (fa.state === 'warn' && Math.hypot(P.x - fa.x, P.z - fa.z) < fa.r + 0.6) return true;
    }
    for (const e of enemies) {
      if (!e.alive || !e.dangerZone) continue;
      const dz = e.dangerZone;
      if (dz.kind === 'circle' && Math.hypot(P.x - dz.x, P.z - dz.z) < dz.r + 0.55) return true;
      if (dz.kind === 'lane') {
        const dx = P.x - dz.x, dzp = P.z - dz.z;
        const fwd = dx * dz.fx + dzp * dz.fz;
        const lat = Math.abs(-dx * dz.fz + dzp * dz.fx);
        if (fwd >= -0.5 && fwd <= dz.len && lat <= dz.halfW + 0.5) return true;
      }
    }
    if (boss && boss.active && !boss.defeated && boss.dangerZone) {
      const dz = boss.dangerZone;
      if (dz.kind === 'circle' && Math.hypot(P.x - dz.x, P.z - dz.z) < dz.r + 0.65) return true;
      if (dz.kind === 'lane') {
        const dx = P.x - dz.x, dzp = P.z - dz.z;
        const fwd = dx * dz.fx + dzp * dz.fz;
        const lat = Math.abs(-dx * dz.fz + dzp * dz.fx);
        if (fwd >= -0.5 && fwd <= dz.len && lat <= dz.halfW + 0.65) return true;
      }
    }
    return false;
  }

  // ============================================================================
  // HITSTOP, SCREEN SHAKE, CRATE SMASH & BOWLING LAUNCH
  // ============================================================================
  function triggerHitstopAndShake(ms, amp) {
    hitstopTimer = Math.max(hitstopTimer, (ms || 75) / 1000);
    Cam.shakeTime = Math.max(Cam.shakeTime, 0.25);
    Cam.shakeAmp = Math.max(Cam.shakeAmp, amp || 0.36);
  }

  function smashCrate(c, heavy) {
    if (!c.alive) return;
    c.alive = false;
    worldGroup.remove(c.mesh);
    Sound.play('crate', { combo: P.combo });
    if (heavy) triggerHitstopAndShake(66, 0.28);
    spawnDebris(c.cx, c.cy, c.cz, [0xf59e0b, 0x92400e, 0xfef08a], 10, 1.05);
    addGauge(9);
    addCombo(1);
  }

  function damageEnemy(e, dmg, dirX, dirZ, heavyBlow, calloutKo, calloutEn) {
    if (!e.alive) return;
    e.hp -= dmg;
    e.flashTimer = 0.14;
    e.squashTimer = 0.16;
    addCombo(1);
    addGauge(heavyBlow ? 18 : 11);

    // Update enemy floating micro-HP bar
    const hpBar = e.mesh.userData && e.mesh.userData.hpBar;
    if (hpBar && e.hp > 0) {
      hpBar.visible = true;
      const ratio = Math.max(0.05, e.hp / e.maxHp);
      hpBar.userData.fill.scale.x = ratio;
      hpBar.userData.fill.position.x = -(1 - ratio) * hpBar.userData.fullW * 0.5;
    }

    if (calloutKo) {
      spawnPopup(e.x, e.y + e.height + 0.55, e.z, tStr(calloutKo, calloutEn || calloutKo), heavyBlow ? 'smash' : '');
    }

    if (e.hp <= 0 || (heavyBlow && e.stompable && dmg >= 2)) {
      if (hpBar) hpBar.visible = false;
      if (heavyBlow && (dirX !== 0 || dirZ !== 0)) {
        e.launched = true;
        e.dangerZone = null;
        if (e.warnGrp) e.warnGrp.visible = false;
        if (e.mesh.userData.laneMesh) e.mesh.userData.laneMesh.visible = false;
        const l = Math.max(0.01, Math.hypot(dirX, dirZ));
        e.vx = (dirX / l) * 23.5;
        e.vz = (dirZ / l) * 23.5;
        e.vy = 8.0;
        e.timer = 0.5;
        triggerHitstopAndShake(80, 0.40);
        Sound.play('dashHit', { combo: P.combo });
        spawnShockwave(e.x, e.y + 0.4, e.z, 0xf97316, 3.4, 0.25);
      } else {
        triggerHitstopAndShake(62, 0.26);
        finalizeEnemyDefeat(e);
      }
    } else {
      e.x += dirX * 0.85;
      e.z += dirZ * 0.85;
      spawnDebris(e.x, e.y + 0.6, e.z, [0xfef08a, 0xffffff], 4, 0.8);
      Sound.play('stomp', { combo: P.combo });
    }
  }

  function finalizeEnemyDefeat(e) {
    if (!e.alive) return;
    e.alive = false;
    e.dangerZone = null;
    worldGroup.remove(e.mesh);
    if (e.shadow) worldGroup.remove(e.shadow);
    if (e.warnGrp) worldGroup.remove(e.warnGrp);
    spawnDebris(e.x, e.y + 0.5, e.z, [e.mesh.userData.baseHex || 0xef4444, 0xfacc15, 0x38bdf8, 0xf8fafc], 13, 1.2);
    spawnShockwave(e.x, e.y, e.z, 0xfde047, 2.9, 0.25);
  }

  function hurtPlayer(amount, srcX, srcZ) {
    if (P.invulnTimer > 0 || P.rollTimer > 0 || P.overdriveTimer > 0) return;
    P.invulnTimer = 1.1;
    P.hurtTimer = 0.5;
    P.diveSlamming = false;
    P.combo = 0;
    if (dom.comboBox) dom.comboBox.classList.remove('active');
    Sound.play('hurt');
    flashScreen('hurt', 280);
    Cam.shakeTime = 0.26;
    Cam.shakeAmp = 0.36;

    const dx = P.x - (srcX !== undefined ? srcX : P.x - 1);
    const dz = P.z - (srcZ !== undefined ? srcZ : P.z);
    const d = Math.max(0.01, Math.hypot(dx, dz));
    P.vx = (dx / d) * 9.0;
    P.vz = (dz / d) * 9.0;
    P.vy = 6.5;
    P.grounded = false;

    if (currentLevelId === 'test-room') {
      P.hearts = Math.max(1, P.hearts - (amount || 0.5));
      spawnPopup(P.x, P.y + 1.6, P.z, tStr('[회피]로 공격을 피하세요!', 'Tap [DODGE]!'), 'crit');
    } else {
      P.hearts = Math.max(0, P.hearts - (amount || 0.5));
      if (boss && boss.active) P.tookBossHit = true;
      if (P.hearts <= 0) {
        P.hearts = P.maxHearts;
        P.x = P.checkpoint.x;
        P.y = P.checkpoint.y + 0.5;
        P.z = P.checkpoint.z;
        P.vx = P.vy = P.vz = 0;
        spawnPopup(P.x, P.y + 1.8, P.z, tStr('체크포인트 재출격!', 'CHECKPOINT!'), 'dodge');
      }
    }
    syncHud();
  }

  // ============================================================================
  // 3D COLLISION & SURFACE HEIGHT
  // ============================================================================
  function getSurfaceHeightAt(x, z, maxRefY) {
    let bestY = -Infinity;
    for (const s of solids) {
      if (x < s.x - 0.32 || x > s.x + s.w + 0.32 || z < s.z - 0.32 || z > s.z + s.d + 0.32) continue;
      let topY = s.y;
      if (s.kind === 'ramp_px') {
        const t = Math.max(0, Math.min(1, (x - s.x) / Math.max(0.01, s.w)));
        topY = (s.y - s.h) + t * s.h;
      }
      if (topY <= maxRefY + 0.65 && topY > bestY) bestY = topY;
    }
    for (const c of crates) {
      if (!c.alive) continue;
      if (x >= c.x - 0.3 && x <= c.x + c.w + 0.3 && z >= c.z - 0.3 && z <= c.z + c.d + 0.3) {
        if (c.y <= maxRefY + 0.35 && c.y > bestY) bestY = c.y;
      }
    }
    return bestY;
  }

  function resolveHorizontalBlockers(radius) {
    for (const s of solids) {
      if (s.kind === 'oneway' || s.kind === 'ramp_px') continue;
      const bottom = s.y - s.h;
      if (P.y + 0.42 < s.y && P.y + 1.5 > bottom) {
        const minX = s.x - radius, maxX = s.x + s.w + radius;
        const minZ = s.z - radius, maxZ = s.z + s.d + radius;
        if (P.x > minX && P.x < maxX && P.z > minZ && P.z < maxZ) {
          const penL = P.x - minX, penR = maxX - P.x;
          const penF = P.z - minZ, penB = maxZ - P.z;
          const m = Math.min(penL, penR, penF, penB);
          if (m === penL) { P.x = minX; P.vx = Math.min(0, P.vx); }
          else if (m === penR) { P.x = maxX; P.vx = Math.max(0, P.vx); }
          else if (m === penF) { P.z = minZ; P.vz = Math.min(0, P.vz); }
          else { P.z = maxZ; P.vz = Math.max(0, P.vz); }
        }
      }
    }

    const dashing = P.dashTimer > 0 || P.overdriveTimer > 0;
    for (const c of crates) {
      if (!c.alive) continue;
      const bottom = c.y - c.h;
      if (P.y + 0.25 < c.y && P.y + 1.55 > bottom) {
        const pad = dashing ? radius + 0.48 : radius;
        const minX = c.x - pad, maxX = c.x + c.w + pad;
        const minZ = c.z - pad, maxZ = c.z + c.d + pad;
        if (P.x > minX && P.x < maxX && P.z > minZ && P.z < maxZ) {
          if (dashing) {
            smashCrate(c, true);
          } else {
            const penL = P.x - minX, penR = maxX - P.x;
            const penF = P.z - minZ, penB = maxZ - P.z;
            const m = Math.min(penL, penR, penF, penB);
            if (m === penL) P.x = minX;
            else if (m === penR) P.x = maxX;
            else if (m === penF) P.z = minZ;
            else P.z = maxZ;
          }
        }
      }
    }
  }

  // ============================================================================
  // MAIN HERO & COMBAT SIMULATION
  // ============================================================================
  function updateHero(dt, nowSec) {
    if (P.slashCd > 0) P.slashCd -= dt;
    if (P.slashTimer > 0) P.slashTimer -= dt;
    if (P.comboChainWindow > 0) P.comboChainWindow -= dt;
    if (P.dashCd > 0) P.dashCd -= dt;
    if (P.rollCd > 0) P.rollCd -= dt;
    if (P.invulnTimer > 0) P.invulnTimer -= dt;
    if (P.hurtTimer > 0) P.hurtTimer -= dt;
    if (P.happyTimer > 0) P.happyTimer -= dt;
    if (P.ladderExitCd > 0) P.ladderExitCd -= dt;
    if (P.jumpBufferTimer > 0) P.jumpBufferTimer -= dt;
    if (P.doubleJumpSpin > 0) P.doubleJumpSpin -= dt;

    if (P.comboTimer > 0) {
      P.comboTimer -= dt;
      if (dom.comboBarFill) dom.comboBarFill.style.width = `${Math.max(0, (P.comboTimer / 3.8) * 100).toFixed(0)}%`;
      if (P.comboTimer <= 0) {
        P.combo = 0;
        if (dom.comboBox) dom.comboBox.classList.remove('active');
      }
    }

    if (P.overdriveTimer > 0) {
      P.overdriveTimer -= dt;
      if (Math.random() < 0.55) spawnAfterimage(0xfacc15);
      crates.forEach((c) => {
        if (c.alive && Math.hypot(c.cx - P.x, c.cz - P.z) < 2.8 && Math.abs(c.cy - (P.y + 0.8)) < 2.0) {
          smashCrate(c, true);
        }
      });
      enemies.forEach((e) => {
        if (e.alive && !e.launched && Math.hypot(e.x - P.x, e.z - P.z) < 3.0) {
          const dx = e.x - P.x, dz = e.z - P.z;
          const l = Math.max(0.01, Math.hypot(dx, dz));
          damageEnemy(e, 4, dx / l, dz / l, true, '메테오 격파!', 'METEOR CRASH!');
        }
      });
    }

    const mv = getMoveVector();

    if (!P.onLadder && P.ladderExitCd <= 0 && P.dashTimer <= 0 && P.rollTimer <= 0 && mv.mag > 0.25) {
      for (const ld of ladders) {
        if (Math.abs(P.x - ld.x) < 0.85 && Math.abs(P.z - ld.z) < 0.95) {
          if (mv.x > 0.25 && P.y >= ld.y0 - 0.2 && P.y < ld.y1 - 0.15) {
            P.onLadder = ld;
            P.vx = P.vy = P.vz = 0;
            P.jumpsLeft = 2;
            P.canAirDash = true;
            P.diveSlamming = false;
            break;
          }
        }
      }
    }

    const prevY = P.y;

    if (P.onLadder) {
      const ld = P.onLadder;
      P.x += (ld.x - 0.35 - P.x) * Math.min(1, dt * 12);
      P.z += (ld.z - P.z) * Math.min(1, dt * 12);
      P.yaw = Math.PI / 2;
      const climbInput = Math.abs(mv.z) > Math.abs(mv.x) ? -mv.z : mv.x;
      P.y += climbInput * 6.5 * dt;
      if (P.y >= ld.y1) {
        P.y = ld.y1;
        P.x = ld.x + 0.55;
        P.grounded = true;
        P.onLadder = null;
      } else if (P.y <= ld.y0) {
        P.y = ld.y0;
        P.grounded = true;
        P.onLadder = null;
        P.ladderExitCd = 0.2;
      }
    } else if (P.dashTimer > 0) {
      P.dashTimer -= dt;
      const spd = P.isOverdriveDash ? 25.0 : 22.0;
      P.vx = P.dashDirX * spd;
      P.vz = P.dashDirZ * spd;
      P.vy = 0;
      P.x += P.vx * dt;
      P.z += P.vz * dt;
      if (Math.random() < 0.65) spawnAfterimage(P.isOverdriveDash ? 0xfacc15 : 0xf97316);
    } else if (P.rollTimer > 0) {
      P.rollTimer -= dt;
      P.vx = P.rollDirX * 16.2;
      P.vz = P.rollDirZ * 16.2;
      P.vy -= 35 * dt;
      P.x += P.vx * dt;
      P.z += P.vz * dt;
      P.y += P.vy * dt;
      if (Math.random() < 0.55) spawnAfterimage(0x38bdf8);
    } else {
      const maxSpd = 11.2;
      const accel = P.grounded ? 23 : 15;
      if (!P.diveSlamming) {
        P.vx += (mv.x * maxSpd - P.vx) * Math.min(1, dt * accel);
        P.vz += (mv.z * maxSpd - P.vz) * Math.min(1, dt * accel);
      }
      if (mv.mag > 0.12 && P.slashTimer <= 0) {
        const targetYaw = Math.atan2(mv.x, mv.z);
        let diff = targetYaw - P.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        P.yaw += diff * Math.min(1, dt * 22);
      }
      P.vy -= 36 * dt;
      P.x += P.vx * dt;
      P.z += P.vz * dt;
      P.y += P.vy * dt;
    }

    if (levelData && levelData.bounds) {
      const b = levelData.bounds;
      let minX = b.minX, maxX = b.maxX;
      if (boss && boss.active && !boss.defeated) {
        minX = Math.max(minX, boss.spec.arenaMinX || minX);
        maxX = Math.min(maxX, boss.spec.arenaMaxX || maxX);
      }
      P.x = Math.max(minX + 0.5, Math.min(maxX - 0.5, P.x));
      P.z = Math.max(b.minZ + 0.5, Math.min(b.maxZ - 0.5, P.z));
    }

    if (!P.onLadder) {
      resolveHorizontalBlockers(0.44);

      let landed = false;
      let supportY = -Infinity;
      for (const s of solids) {
        if (P.x < s.x - 0.34 || P.x > s.x + s.w + 0.34 || P.z < s.z - 0.34 || P.z > s.z + s.d + 0.34) continue;
        if (s.kind === 'ramp_px') {
          const t = Math.max(0, Math.min(1, (P.x - s.x) / Math.max(0.01, s.w)));
          const rTop = (s.y - s.h) + t * s.h;
          if (P.vy <= 2.8 && P.y <= rTop + 0.3 && prevY >= rTop - 0.7) {
            if (rTop > supportY) supportY = rTop;
          }
        } else {
          if (P.vy <= 0 && P.y <= s.y + 0.08 && prevY >= s.y - 0.6) {
            if (s.y > supportY) supportY = s.y;
          }
        }
      }
      if (P.dashTimer <= 0 && !P.diveSlamming) {
        for (const c of crates) {
          if (!c.alive) continue;
          if (P.x >= c.x - 0.3 && P.x <= c.x + c.w + 0.3 && P.z >= c.z - 0.3 && P.z <= c.z + c.d + 0.3) {
            if (P.vy <= 0 && P.y <= c.y + 0.08 && prevY >= c.y - 0.5) {
              if (c.y > supportY) supportY = c.y;
            }
          }
        }
      }

      if (supportY > -Infinity) {
        P.y = supportY;
        P.vy = 0;
        landed = true;
      }

      if (landed) {
        if (P.diveSlamming) {
          P.diveSlamming = false;
          Sound.play('dashHit');
          triggerHitstopAndShake(68, 0.35);
          spawnShockwave(P.x, P.y, P.z, 0x38bdf8, 4.0, 0.28);
          crates.forEach((c) => {
            if (c.alive && Math.hypot(c.cx - P.x, c.cz - P.z) < 2.6 && Math.abs(c.cy - (P.y + 0.8)) < 1.8) {
              smashCrate(c, true);
            }
          });
          enemies.forEach((e) => {
            if (e.alive && !e.launched && Math.hypot(e.x - P.x, e.z - P.z) < 3.1 && Math.abs(e.y - P.y) < 1.8) {
              const dx = e.x - P.x, dz = e.z - P.z;
              const l = Math.max(0.01, Math.hypot(dx, dz));
              damageEnemy(e, 3, dx / l, dz / l, true, '급강하 강타!', 'DIVE SLAM!');
            }
          });
        }

        P.grounded = true;
        P.groundY = P.y;
        P.coyoteTimer = 0.10;
        P.jumpsLeft = 2;
        P.canAirDash = true;
        P.lastSafePos.x = P.x;
        P.lastSafePos.y = P.y;
        P.lastSafePos.z = P.z;
        if (P.jumpBufferTimer > 0) tryConsumeJump();
      } else {
        if (P.grounded) P.coyoteTimer = 0.10;
        else if (P.coyoteTimer > 0) P.coyoteTimer -= dt;
        P.grounded = false;
      }

      const pitY = (levelData && levelData.bounds && levelData.bounds.pitY) || -9;
      if (P.y < pitY) {
        P.x = P.lastSafePos.x;
        P.y = P.lastSafePos.y + 0.8;
        P.z = P.lastSafePos.z;
        P.vx = P.vy = P.vz = 0;
        P.diveSlamming = false;
        hurtPlayer(1.0, P.x, P.z);
      }
    }

    if (levelData && levelData.checkpoints) {
      levelData.checkpoints.forEach((cp) => {
        if (P.x >= cp.x && cp.x > P.checkpoint.x) {
          P.checkpoint = { x: cp.x, y: cp.y, z: cp.z || 0 };
          spawnPopup(P.x, P.y + 1.9, P.z, tStr('체크포인트!', 'CHECKPOINT!'), 'dodge');
        }
      });
    }

    enemies.forEach((e) => {
      if (!e.alive || e.launched) return;
      const distXZ = Math.hypot(e.x - P.x, e.z - P.z);

      if (P.dashTimer > 0 && distXZ < e.hitR + 0.9 && Math.abs((e.y + e.height * 0.5) - (P.y + 0.75)) < 1.4) {
        damageEnemy(e, 3, P.dashDirX, P.dashDirZ, true, '들이받기!', 'CRASH!');
        return;
      }

      if ((e.stompable || P.diveSlamming) && P.vy < -0.5 && distXZ < e.hitR + 0.5 && P.y >= e.y + e.height * 0.42 && P.y <= e.y + e.height + 0.6) {
        P.diveSlamming = false;
        P.vy = 12.2;
        P.jumpsLeft = 1;
        P.canAirDash = true;
        P.happyTimer = 0.45;
        Sound.play('stomp', { combo: P.combo });
        damageEnemy(e, 3, 0, 0, true, '밟기!', 'STOMP!');
        return;
      }

      if (distXZ < e.hitR + 0.36 && P.y < e.y + e.height - 0.15 && P.y + 1.35 > e.y) {
        hurtPlayer(0.5, e.x, e.z);
      }
    });

    orbs.forEach((o) => {
      if (!o.alive) return;
      o.mesh.rotation.y += dt * 3.0;
      o.mesh.position.y = o.y + Math.sin(nowSec * 3.8 + o.x) * 0.14;
      if (Math.hypot(o.x - P.x, o.z - P.z) < 1.2 && Math.abs(o.y - (P.y + 0.8)) < 1.4) {
        o.alive = false;
        worldGroup.remove(o.mesh);
        addGauge(12);
        Sound.play('orb', { combo: P.combo });
      }
    });

    cores.forEach((c) => {
      if (!c.alive) return;
      c.mesh.rotation.y += dt * 2.4;
      c.mesh.position.y = c.y + Math.sin(nowSec * 3.2 + c.x) * 0.18;
      if (Math.hypot(c.x - P.x, c.z - P.z) < 1.35 && Math.abs(c.y - (P.y + 0.85)) < 1.5) {
        c.alive = false;
        worldGroup.remove(c.mesh);
        P.coresFound++;
        addGauge(25);
        Sound.play('weakBreak');
        spawnShockwave(c.x, c.y, c.z, 0xfde047, 3.4, 0.3);
        spawnPopup(c.x, c.y + 0.7, c.z, tStr(`코어 ${P.coresFound}/${cores.length}`, `CORE ${P.coresFound}/${cores.length}`), 'smash');
        syncHud();
      }
    });

    if (respawnPad) {
      respawnPad.crystal.rotation.y += dt * 2.5;
      if (respawnPad.cd > 0) respawnPad.cd -= dt;
      if (respawnPad.cd <= 0 && Math.hypot(P.x - respawnPad.x, P.z - respawnPad.z) < 1.5 && Math.abs(P.y - respawnPad.y) < 1.0) {
        respawnPad.cd = 2.8;
        populateDynamicEntities(levelData);
        Sound.play('victory');
        spawnShockwave(respawnPad.x, respawnPad.y, respawnPad.z, 0x6ee7b7, 4.6, 0.34);
        spawnPopup(respawnPad.x, respawnPad.y + 1.8, respawnPad.z, tStr('몬스터·상자 재소환!', 'TARGETS RESPAWNED!'), 'dodge');
      }
    }

    if (stagePortal) {
      stagePortal.disc.rotation.z += dt * 2.8;
      if (Math.hypot(P.x - stagePortal.x, P.z - stagePortal.z) < 1.6 && Math.abs(P.y - stagePortal.y) < 1.4) {
        loadLevel(stagePortal.nextLevel);
        return;
      }
    }

    if (levelData && levelData.hints && dom.hintBar) {
      const h = levelData.hints.find((item) => P.x >= item.x0 && P.x < item.x1);
      if (h) dom.hintBar.textContent = save.lang === 'en' ? h.en : h.ko;
    }

    lockedTarget = findBestTarget(5.8);
    if (lockedTarget && (lockedTarget.kind === 'enemy' || lockedTarget.kind === 'weakpoint')) {
      targetReticle.visible = true;
      const gy = getSurfaceHeightAt(lockedTarget.x, lockedTarget.z, lockedTarget.y + 1.0);
      targetReticle.position.set(lockedTarget.x, (gy > -Infinity ? gy : P.groundY) + 0.05, lockedTarget.z);
      targetReticle.rotation.y = nowSec * 3.5;
      targetReticle.scale.setScalar(1 + Math.sin(nowSec * 10) * 0.09);
    } else {
      targetReticle.visible = false;
    }

    animateHeroParts(dt, nowSec);
  }

  function animateHeroParts(dt, nowSec) {
    heroRig.position.set(P.x, P.y, P.z);
    heroRig.rotation.y = P.yaw;

    const floorY = getSurfaceHeightAt(P.x, P.z, P.y + 0.1);
    const shY = floorY > -Infinity ? floorY : 0;
    heroShadow.position.set(P.x, shY + 0.03, P.z);
    const heightAbove = Math.max(0, P.y - shY);
    heroShadow.scale.setScalar(Math.max(0.38, 1 - heightAbove * 0.08));
    heroShadow.visible = floorY > -50;

    if (P.rollTimer > 0) {
      heroTiltPivot.rotation.x = (1 - P.rollTimer / 0.32) * Math.PI * 2;
      heroTiltPivot.rotation.y = 0;
    } else if (P.doubleJumpSpin > 0) {
      heroTiltPivot.rotation.x = (1 - P.doubleJumpSpin / 0.35) * Math.PI * 2;
      heroTiltPivot.rotation.y = 0;
    } else if (P.diveSlamming) {
      heroTiltPivot.rotation.x = 0.72;
      heroTiltPivot.rotation.y = 0;
    } else if (P.dashTimer > 0) {
      heroTiltPivot.rotation.x = 0.50;
      heroTiltPivot.rotation.y = 0;
    } else if (P.slashTimer > 0) {
      const dur = P.comboStep === 2 ? 0.25 : 0.17;
      const prog = 1 - P.slashTimer / dur;
      heroTiltPivot.rotation.x = 0.22;
      heroTiltPivot.rotation.y = prog * Math.PI * 2 * (P.comboStep === 1 ? -1 : 1);
    } else {
      heroTiltPivot.rotation.x += (0 - heroTiltPivot.rotation.x) * Math.min(1, dt * 16);
      heroTiltPivot.rotation.y += (0 - heroTiltPivot.rotation.y) * Math.min(1, dt * 16);
    }

    heroModel.visible = !(P.hurtTimer <= 0 && P.invulnTimer > 0 && P.rollTimer <= 0 && P.dashTimer <= 0 && Math.floor(nowSec * 24) % 2 === 0);

    const ud = heroModel.userData;
    if (!ud) return;

    const spd = Math.hypot(P.vx, P.vz);
    const running = spd > 0.7 && P.grounded;
    const cyc = Math.sin(nowSec * 18);

    if (P.onLadder) {
      const climbCyc = Math.sin(P.y * 5.2);
      if (ud.armL) { ud.armL.rotation.x = -2.1 + climbCyc * 0.55; ud.armR.rotation.x = -2.1 - climbCyc * 0.55; }
      if (ud.footL) { ud.footL.position.y = 0.14 + Math.max(0, climbCyc) * 0.14; ud.footR.position.y = 0.14 + Math.max(0, -climbCyc) * 0.14; }
    } else {
      if (ud.footL && ud.footR) {
        ud.footL.position.z = 0.14 + (running ? cyc * 0.22 : 0);
        ud.footR.position.z = 0.14 - (running ? cyc * 0.22 : 0);
        ud.footL.position.y = 0.12 + (running ? Math.max(0, -cyc) * 0.09 : 0);
        ud.footR.position.y = 0.12 + (running ? Math.max(0, cyc) * 0.09 : 0);
      }
      if (ud.armL && ud.armR) {
        if (P.slashTimer > 0) {
          ud.armL.rotation.x = -1.45;
          ud.armR.rotation.x = -1.45;
        } else if (!P.grounded) {
          ud.armL.rotation.x = -1.2;
          ud.armR.rotation.x = -1.2;
        } else {
          ud.armL.rotation.x = -0.55 - (running ? cyc * 0.7 : Math.sin(nowSec * 2.8) * 0.06);
          ud.armR.rotation.x = -0.55 + (running ? cyc * 0.7 : Math.sin(nowSec * 2.8) * 0.06);
        }
      }
    }

    if (ud.scarfPivot) {
      const wind = Math.min(1.3, spd * 0.08 + (P.dashTimer > 0 ? 0.7 : 0));
      ud.scarfPivot.rotation.x = 0.12 + wind * 0.58 + Math.sin(nowSec * 20) * (0.05 + wind * 0.13);
      ud.scarfPivot.rotation.y = Math.sin(nowSec * 13) * 0.13;
    }

    const hpRatio = P.hearts / Math.max(1, P.maxHearts);
    let face = Hero.faces.normal;
    if (P.hurtTimer > 0) face = Hero.faces.hurt;
    else if (P.happyTimer > 0 || P.dashTimer > 0 || P.overdriveTimer > 0) face = Hero.faces.happy;

    if (ud.faceMat && ud.faceMat.map !== face) {
      ud.faceMat.map = face;
      ud.faceMat.needsUpdate = true;
    }
    if (ud.bandAid1) ud.bandAid1.visible = hpRatio < 0.76;
    if (ud.bandAid2) ud.bandAid2.visible = hpRatio <= 0.5;
    if (ud.hornL && ud.hornR) {
      const droop = hpRatio <= 0.4 ? 0.28 : 0;
      const bounce = running ? Math.abs(cyc) * 0.09 : Math.sin(nowSec * 3) * 0.03;
      ud.hornL.rotation.z = 0.46 + droop + bounce;
      ud.hornR.rotation.z = -0.46 - droop - bounce;
    }
    if (ud.goggleGrp) {
      ud.goggleGrp.rotation.x = P.dashTimer > 0 ? -0.10 : -0.30;
    }

    if (P.slashTimer > 0) {
      const dur = P.comboStep === 2 ? 0.25 : 0.17;
      const alpha = P.slashTimer / dur;
      slashArc.visible = true;
      slashArc.position.set(P.x, P.y + 0.84, P.z);
      slashArc.rotation.y = P.yaw - Math.PI / 2 + (1 - alpha) * 1.35;
      if (slashArc.userData.outer) slashArc.userData.outer.material.opacity = alpha * 0.86;
      if (slashArc.userData.core) slashArc.userData.core.material.opacity = alpha * 0.94;
      slashArc.scale.setScalar((P.comboStep === 2 ? 1.25 : 1.0) + (1 - alpha) * 0.28);
    } else {
      slashArc.visible = false;
    }

    if (P.dashTimer > 0) {
      dashCone.visible = true;
      dashCone.position.set(P.x + P.dashDirX * 0.58, P.y + 0.85, P.z + P.dashDirZ * 0.58);
      dashCone.rotation.y = P.yaw;
      dashCone.material.color.setHex(P.isOverdriveDash ? 0xfacc15 : 0xf97316);
      dashCone.material.opacity = 0.58;
    } else {
      dashCone.visible = false;
    }
  }

  // ============================================================================
  // ENEMIES, WAVE PROJECTILES, FIRE-ARROWS & BOSS
  // ============================================================================
  function updateEnemies(dt, nowSec) {
    // Update 3rd-Hit Golden Aero-Wave Projectiles
    for (let i = waveProjectiles.length - 1; i >= 0; i--) {
      const wp = waveProjectiles[i];
      wp.age += dt;
      if (wp.age >= wp.life) {
        worldGroup.remove(wp.mesh);
        waveProjectiles.splice(i, 1);
        continue;
      }
      wp.x += wp.vx * dt;
      wp.z += wp.vz * dt;
      wp.mesh.position.set(wp.x, wp.y, wp.z);
      wp.mesh.scale.setScalar(1 + (wp.age / wp.life) * 0.45);

      crates.forEach((c) => {
        if (c.alive && Math.hypot(c.cx - wp.x, c.cz - wp.z) < 1.6 && Math.abs(c.cy - wp.y) < 1.5) {
          smashCrate(c, false);
        }
      });
      enemies.forEach((e) => {
        if (e.alive && !e.launched && !wp.hitSet.has(e) && Math.hypot(e.x - wp.x, e.z - wp.z) < e.hitR + 1.2 && Math.abs(e.y + 0.6 - wp.y) < 1.8) {
          wp.hitSet.add(e);
          damageEnemy(e, 2, wp.vx / 19.5, wp.vz / 19.5, true, '검기 격파!', 'AERO WAVE!');
        }
      });
    }

    enemies.forEach((e) => {
      if (!e.alive) return;

      if (e.flashTimer > 0) {
        e.flashTimer -= dt;
        if (e.mesh.userData.flashMat) {
          e.mesh.userData.flashMat.emissive.setHex(e.flashTimer > 0 ? 0xffffff : 0x000000);
          e.mesh.userData.flashMat.emissiveIntensity = e.flashTimer > 0 ? 0.58 : 0;
        }
      }

      if (e.squashTimer > 0) {
        e.squashTimer -= dt;
        const s = e.squashTimer > 0 ? 1.22 : 1.0;
        const sy = e.squashTimer > 0 ? 0.78 : 1.0;
        if (e.mesh.userData.bodyGrp) e.mesh.userData.bodyGrp.scale.set(s, sy, s);
      }

      const hpBar = e.mesh.userData && e.mesh.userData.hpBar;
      if (hpBar && hpBar.visible) {
        hpBar.rotation.y = -e.yaw;
      }

      if (e.launched) {
        e.timer -= dt;
        e.x += e.vx * dt;
        e.z += e.vz * dt;
        e.y += e.vy * dt;
        e.vy -= 26 * dt;
        e.mesh.position.set(e.x, e.y, e.z);
        e.mesh.rotation.x += dt * 17;
        e.mesh.rotation.z += dt * 13;

        crates.forEach((c) => {
          if (c.alive && Math.hypot(c.cx - e.x, c.cz - e.z) < 1.4 && Math.abs(c.cy - e.y) < 1.4) {
            smashCrate(c, true);
          }
        });
        enemies.forEach((other) => {
          if (other !== e && other.alive && !other.launched && Math.hypot(other.x - e.x, other.z - e.z) < other.hitR + 0.95) {
            damageEnemy(other, 3, e.vx / 23, e.vz / 23, true, '연쇄 폭발!', 'CHAIN CRASH!');
          }
        });

        if (e.timer <= 0 || e.y < e.groundY - 0.5) {
          finalizeEnemyDefeat(e);
        }
        return;
      }

      const dxP = P.x - e.x;
      const dzP = P.z - e.z;
      const distP = Math.hypot(dxP, dzP);

      if (e.type === 'patrol_car') {
        const lane = e.mesh.userData.laneMesh;
        if (e.state === 'patrol') {
          e.timer += dt;
          const targetX = e.homeX + Math.sin(e.timer * 1.45) * e.radius;
          const targetZ = e.homeZ + Math.cos(e.timer * 1.05) * Math.min(3.0, e.radius * 0.55);
          const vx = (targetX - e.x) * 2.5;
          const vz = (targetZ - e.z) * 2.5;
          e.x += vx * dt;
          e.z += vz * dt;
          if (distP < 6.8) {
            e.yaw = Math.atan2(dxP, dzP);
            e.lungeCd = (e.lungeCd || 0) - dt;
            if (e.lungeCd <= 0 && distP > 1.8) {
              e.state = 'lunge_warn';
              e.warnTimer = 0.62;
              if (lane) lane.visible = true;
              e.dangerZone = { kind: 'lane', x: e.x, z: e.z, fx: Math.sin(e.yaw), fz: Math.cos(e.yaw), len: 4.6, halfW: 0.72 };
            }
          } else if (Math.hypot(vx, vz) > 0.1) {
            e.yaw = Math.atan2(vx, vz);
          }
          (e.mesh.userData.wheels || []).forEach((w) => { w.rotation.x += dt * 8; });
        } else if (e.state === 'lunge_warn') {
          e.warnTimer -= dt;
          if (lane) lane.material.opacity = 0.25 + Math.sin(nowSec * 24) * 0.15;
          if (e.warnTimer <= 0) {
            e.state = 'lunge';
            e.warnTimer = 0.44;
            if (lane) lane.visible = false;
          }
        } else if (e.state === 'lunge') {
          e.warnTimer -= dt;
          e.x += Math.sin(e.yaw) * 10.5 * dt;
          e.z += Math.cos(e.yaw) * 10.5 * dt;
          if (levelData && levelData.bounds) {
            e.z = Math.max(levelData.bounds.minZ + 0.9, Math.min(levelData.bounds.maxZ - 0.9, e.z));
          }
          (e.mesh.userData.wheels || []).forEach((w) => { w.rotation.x += dt * 15; });
          if (e.warnTimer <= 0) {
            e.state = 'patrol';
            e.lungeCd = 2.0;
            e.dangerZone = null;
          }
        }
      } else if (e.type === 'hopper_bike') {
        e.timer -= dt;
        if (e.state === 'patrol') {
          if (e.timer <= 0) {
            e.state = 'crouch';
            e.timer = 0.40;
            const ang = distP < 10 ? Math.atan2(dxP, dzP) : Math.random() * Math.PI * 2;
            e.yaw = ang;
            e.dangerZone = { kind: 'circle', x: e.x + Math.sin(ang) * 3.1, z: e.z + Math.cos(ang) * 3.1, r: 1.5 };
          }
        } else if (e.state === 'crouch') {
          e.mesh.userData.bodyGrp.scale.set(1.16, 0.70, 1.16);
          if (e.timer <= 0) {
            e.state = 'hop';
            e.mesh.userData.bodyGrp.scale.set(0.9, 1.18, 0.9);
            e.vy = 10.4;
            e.vx = Math.sin(e.yaw) * 6.5;
            e.vz = Math.cos(e.yaw) * 6.5;
          }
        } else if (e.state === 'hop') {
          e.x += e.vx * dt;
          e.z += e.vz * dt;
          e.y += e.vy * dt;
          e.vy -= 28 * dt;
          if (Math.hypot(e.x - e.homeX, e.z - e.homeZ) > e.radius + 2.5) {
            e.vx *= -0.5; e.vz *= -0.5;
          }
          if (e.y <= e.homeY) {
            e.y = e.homeY;
            e.vy = 0;
            e.mesh.userData.bodyGrp.scale.set(1, 1, 1);
            e.state = 'patrol';
            e.timer = 1.1;
            e.dangerZone = null;
          }
        }
      } else if (e.type === 'drop_drone') {
        (e.mesh.userData.rotors || []).forEach((r) => { r.rotation.y += dt * 28; });
        e.timer -= dt;
        if (e.state === 'patrol') {
          const ang = nowSec * 1.2 + e.homeX;
          e.x = e.homeX + Math.cos(ang) * (e.radius * 0.65);
          e.z = e.homeZ + Math.sin(ang) * Math.min(3.2, e.radius * 0.5);
          e.y += (e.homeY - e.y) * Math.min(1, dt * 4);
          if (distP < 3.8 && e.timer <= 0) {
            e.state = 'warn';
            e.timer = 0.70;
            e.dangerZone = { kind: 'circle', x: e.x, z: e.z, r: 1.3 };
            if (e.warnGrp) {
              e.warnGrp.visible = true;
              e.warnGrp.position.set(e.x, e.groundY + 0.05, e.z);
            }
          }
        } else if (e.state === 'warn') {
          if (e.warnGrp && e.mesh.userData.fillDisc) {
            const p = 1 - Math.max(0, e.timer / 0.70);
            e.mesh.userData.fillDisc.scale.setScalar(0.25 + p * 0.75);
          }
          if (e.timer <= 0) e.state = 'dive';
        } else if (e.state === 'dive') {
          e.y -= 18.0 * dt;
          if (e.y <= e.groundY + 0.45) {
            e.y = e.groundY + 0.45;
            e.state = 'recover';
            e.timer = 1.05;
            e.dangerZone = null;
            if (e.warnGrp) e.warnGrp.visible = false;
            spawnShockwave(e.x, e.groundY, e.z, 0xf43f5e, 2.3, 0.22);
          }
        } else if (e.state === 'recover') {
          if (e.timer <= 0) {
            e.state = 'patrol';
            e.timer = 1.3;
          }
        }
      } else if (e.type === 'charger_bus') {
        const lane = e.mesh.userData.laneMesh;
        e.timer -= dt;
        if (e.state === 'patrol') {
          if (distP < 11.5) {
            const targetYaw = Math.atan2(dxP, dzP);
            let dYaw = targetYaw - e.yaw;
            while (dYaw > Math.PI) dYaw -= Math.PI * 2;
            while (dYaw < -Math.PI) dYaw += Math.PI * 2;
            e.yaw += dYaw * Math.min(1, dt * 3.8);
          }
          if (distP < 10 && e.timer <= 0) {
            e.state = 'telegraph';
            e.timer = 0.88;
            if (lane) lane.visible = true;
            e.dangerZone = { kind: 'lane', x: e.x, z: e.z, fx: Math.sin(e.yaw), fz: Math.cos(e.yaw), len: 8.5, halfW: 1.0 };
          }
        } else if (e.state === 'telegraph') {
          if (lane) lane.material.opacity = 0.28 + Math.sin(nowSec * 22) * 0.16;
          if (e.timer <= 0) {
            e.state = 'charge';
            e.timer = 0.62;
            if (lane) lane.visible = false;
          }
        } else if (e.state === 'charge') {
          e.x += Math.sin(e.yaw) * 14.0 * dt;
          e.z += Math.cos(e.yaw) * 14.0 * dt;
          if (levelData && levelData.bounds) {
            e.z = Math.max(levelData.bounds.minZ + 1.2, Math.min(levelData.bounds.maxZ - 1.2, e.z));
          }
          (e.mesh.userData.wheels || []).forEach((w) => { w.rotation.x += dt * 16; });
          if (e.timer <= 0) {
            e.state = 'cooldown';
            e.timer = 1.35;
            e.dangerZone = null;
          }
        } else if (e.state === 'cooldown') {
          if (e.timer <= 0) {
            e.state = 'patrol';
            e.timer = 1.1;
          }
        }
      }

      e.mesh.position.set(e.x, e.y, e.z);
      e.mesh.rotation.y = e.yaw;
      if (e.shadow) {
        e.shadow.position.set(e.x, e.groundY + 0.03, e.z);
        e.shadow.scale.setScalar(Math.max(0.4, 1 - Math.max(0, e.y - e.groundY) * 0.08));
      }
    });
  }

  function spawnFireArrow(tx, ty, tz) {
    const grp = new THREE.Group();
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(1.15, 1.38, 28).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false })
    );
    const fill = new THREE.Mesh(
      new THREE.CircleGeometry(1.15, 28).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.32, depthWrite: false })
    );
    fill.scale.setScalar(0.1);
    const arrow = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 1.8, 8), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
    arrow.position.set(-2.5, 12, 0);
    arrow.rotation.z = -0.22;
    arrow.visible = false;
    grp.add(ring, fill, arrow);
    grp.position.set(tx, ty + 0.05, tz);
    worldGroup.add(grp);
    fireArrows.push({ x: tx, y: ty, z: tz, r: 1.35, state: 'warn', timer: 1.12, grp, fill, arrow });
  }

  function updateFireArrows(dt) {
    if (levelData && levelData.gimmick === 'fire_arrows' && (!boss || !boss.defeated)) {
      fireArrowTimer -= dt;
      if (fireArrowTimer <= 0) {
        fireArrowTimer = boss && boss.active ? (boss.phase === 2 ? 2.3 : 3.2) : 3.0;
        const count = boss && boss.phase === 2 ? 2 : 1;
        for (let i = 0; i < count; i++) {
          const tx = P.x + P.vx * 0.35 + (Math.random() - 0.5) * 4.5;
          const tz = Math.max(-8, Math.min(8, P.z + (Math.random() - 0.5) * 4.0));
          const gy = getSurfaceHeightAt(tx, tz, P.y + 3);
          if (gy > -20) spawnFireArrow(tx, gy, tz);
        }
      }
    }

    for (let i = fireArrows.length - 1; i >= 0; i--) {
      const fa = fireArrows[i];
      fa.timer -= dt;
      if (fa.state === 'warn') {
        const p = 1 - Math.max(0, fa.timer / 1.12);
        fa.fill.scale.setScalar(0.15 + p * 0.85);
        if (fa.timer < 0.26) {
          fa.arrow.visible = true;
          const fall = 1 - Math.max(0, fa.timer / 0.26);
          fa.arrow.position.set(-2.5 * (1 - fall), 12 * (1 - fall), 0);
        }
        if (fa.timer <= 0) {
          fa.state = 'done';
          spawnShockwave(fa.x, fa.y, fa.z, 0xf97316, 2.8, 0.26);
          spawnDebris(fa.x, fa.y + 0.2, fa.z, [0xf97316, 0xfef08a, 0xef4444], 5, 0.85);
          if (Math.hypot(P.x - fa.x, P.z - fa.z) < fa.r && Math.abs(P.y - fa.y) < 1.5) {
            hurtPlayer(0.5, fa.x, fa.z);
          }
          worldGroup.remove(fa.grp);
          fireArrows.splice(i, 1);
        }
      }
    }
  }

  function updateBoss(dt, nowSec) {
    if (!boss || boss.defeated) return;

    if (!boss.active) {
      if (P.x >= (boss.spec.triggerX || 82)) {
        boss.active = true;
        syncBossHud();
        spawnPopup(boss.x, boss.y + 4.2, boss.z, tStr('광화문 보스 결전!', 'BOSS SHOWDOWN!'), 'crit');
      } else {
        return;
      }
    }

    const ud = boss.mesh.userData;
    boss.wps.forEach((wp) => {
      if (!wp.alive) return;
      wp.orb.userData.ring.rotation.x = nowSec * 3.6;
      wp.orb.userData.ring.rotation.y = nowSec * 2.5;
      wp.orb.scale.setScalar(1 + Math.sin(nowSec * 8.5) * 0.13);
    });

    if (boss.flashTimer > 0) {
      boss.flashTimer -= dt;
      ud.flashMat.emissive.setHex(boss.flashTimer > 0 ? 0xffffff : 0x000000);
      ud.flashMat.emissiveIntensity = boss.flashTimer > 0 ? 0.55 : 0;
    }

    if (P.dashTimer > 0 || P.overdriveTimer > 0) {
      const wpWorld = new THREE.Vector3();
      for (const wp of boss.wps) {
        if (!wp.alive) continue;
        wp.orb.getWorldPosition(wpWorld);
        const d = Math.hypot(wpWorld.x - P.x, wpWorld.z - P.z);
        if (d < 1.9 && Math.abs(wpWorld.y - (P.y + 0.95)) < 2.2) {
          wp.alive = false;
          wp.orb.visible = false;
          boss.aliveWpsCount--;
          boss.flashTimer = 0.22;
          P.dashTimer = 0;
          P.vx = -P.dashDirX * 8.2;
          P.vz = -P.dashDirZ * 8.2;
          P.vy = 6.4;
          P.grounded = false;
          P.canAirDash = true;

          triggerHitstopAndShake(90, 0.50);
          Sound.play('weakBreak');
          addCombo(3);
          addGauge(32);
          spawnShockwave(wpWorld.x, boss.y + 0.2, wpWorld.z, 0xf43f5e, 5.4, 0.34);
          spawnDebris(wpWorld.x, wpWorld.y, wpWorld.z, [0xff2a55, 0xfef08a, 0xf97316], 15, 1.35);
          spawnPopup(wpWorld.x, wpWorld.y + 0.9, wpWorld.z, tStr('약점 격파!', 'WEAK POINT SMASH!'), 'crit');

          if (boss.aliveWpsCount <= 0) {
            if (boss.phase === 1) {
              boss.phase = 2;
              boss.state = 'slam_warn';
              boss.timer = 1.05;
              ud.pavilion.material.color.setHex(0x7c3aed);
              assignBossWeakPoints(boss.spec.weakPointsPhase2 || 4);
              spawnShockwave(boss.x, boss.y, boss.z, 0xfacc15, 7.8, 0.45);
              spawnPopup(boss.x, boss.y + 4.4, boss.z, tStr('2페이즈 폭주!', 'PHASE 2 RAGE!'), 'crit');
            } else {
              defeatBoss();
              return;
            }
          } else {
            relocateRemainingBossWeakPoints();
          }
          syncBossHud();
          break;
        }
      }
    }

    const dxP = P.x - boss.x;
    const dzP = P.z - boss.z;
    const distP = Math.hypot(dxP, dzP);
    if (distP < boss.hitR + 0.45 && P.y < boss.y + 3.4) {
      const nx = dxP / Math.max(0.01, distP);
      const nz = dzP / Math.max(0.01, distP);
      P.x = boss.x + nx * (boss.hitR + 0.55);
      P.z = boss.z + nz * (boss.hitR + 0.55);
      if (boss.state === 'charge') {
        hurtPlayer(1.0, boss.x, boss.z);
      } else if (P.dashTimer > 0) {
        P.dashTimer = 0;
        P.vx = nx * 7.8;
        P.vz = nz * 7.8;
        Sound.play('armorClang');
        spawnPopup(P.x, P.y + 1.5, P.z, tStr('빨간 약점 구슬을 노리세요!', 'Hit the RED Weak Points!'), '');
      }
    }

    boss.timer -= dt;
    const spdMult = boss.phase === 2 ? 1.3 : 1.0;

    if (boss.state === 'idle' || boss.state === 'stalk') {
      const targetYaw = Math.atan2(dxP, dzP);
      let dYaw = targetYaw - boss.yaw;
      while (dYaw > Math.PI) dYaw -= Math.PI * 2;
      while (dYaw < -Math.PI) dYaw += Math.PI * 2;
      boss.yaw += dYaw * Math.min(1, dt * 2.5 * spdMult);

      if (distP > 6.4) {
        boss.x += Math.sin(boss.yaw) * 3.6 * spdMult * dt;
        boss.z += Math.cos(boss.yaw) * 3.6 * spdMult * dt;
        ud.wheels.forEach((w) => { w.rotation.x += dt * 5.0; });
      }

      if (boss.timer <= 0) {
        if (distP < 6.2 && Math.random() < 0.5) {
          boss.state = 'slam_warn';
          boss.timer = 0.92;
          ud.slamRing.visible = true;
          boss.dangerZone = { kind: 'circle', x: boss.x, z: boss.z, r: 6.2 };
        } else {
          boss.state = 'charge_warn';
          boss.timer = 0.96;
          ud.chargeLane.visible = true;
          boss.dangerZone = { kind: 'lane', x: boss.x, z: boss.z, fx: Math.sin(boss.yaw), fz: Math.cos(boss.yaw), len: 16, halfW: 2.0 };
        }
      }
    } else if (boss.state === 'charge_warn') {
      ud.chargeLane.material.opacity = 0.28 + Math.sin(nowSec * 24) * 0.16;
      if (boss.timer <= 0) {
        boss.state = 'charge';
        boss.timer = 0.82;
        ud.chargeLane.visible = false;
      }
    } else if (boss.state === 'charge') {
      boss.x += Math.sin(boss.yaw) * 17.0 * spdMult * dt;
      boss.z += Math.cos(boss.yaw) * 17.0 * spdMult * dt;
      boss.x = Math.max((boss.spec.arenaMinX || 80) + 3.2, Math.min((boss.spec.arenaMaxX || 122) - 3.2, boss.x));
      boss.z = Math.max(-7.8, Math.min(7.8, boss.z));
      ud.wheels.forEach((w) => { w.rotation.x += dt * 16; });
      if (boss.timer <= 0) {
        boss.state = 'breather';
        boss.timer = 1.6;
        boss.dangerZone = null;
      }
    } else if (boss.state === 'slam_warn') {
      ud.slamRing.material.opacity = 0.26 + Math.sin(nowSec * 22) * 0.16;
      boss.mesh.position.y = boss.y + Math.sin((1 - Math.max(0, boss.timer / 0.92)) * Math.PI) * 1.45;
      if (boss.timer <= 0) {
        boss.mesh.position.y = boss.y;
        ud.slamRing.visible = false;
        boss.dangerZone = null;
        spawnShockwave(boss.x, boss.y, boss.z, 0xf97316, 7.2, 0.35);
        Cam.shakeTime = 0.28;
        Cam.shakeAmp = 0.38;
        Sound.play('dashHit');
        if (distP < 6.2 && P.y < boss.y + 1.4) hurtPlayer(1.0, boss.x, boss.z);
        boss.state = 'breather';
        boss.timer = 1.4;
      }
    } else if (boss.state === 'breather') {
      if (boss.timer <= 0) {
        boss.state = 'stalk';
        boss.timer = boss.phase === 2 ? 1.6 : 2.2;
      }
    }

    if (boss.state !== 'slam_warn') boss.mesh.position.y = boss.y;
    boss.mesh.position.x = boss.x;
    boss.mesh.position.z = boss.z;
    boss.mesh.rotation.y = boss.yaw;
    boss.shadow.position.set(boss.x, boss.y + 0.04, boss.z);
  }

  function defeatBoss() {
    boss.defeated = true;
    boss.dangerZone = null;
    syncBossHud();
    triggerHitstopAndShake(95, 0.55);
    Sound.play('victory');
    spawnDebris(boss.x, boss.y + 2.0, boss.z, [0xf59e0b, 0xdc2626, 0x10b981, 0xfef08a], 30, 1.65);
    spawnShockwave(boss.x, boss.y, boss.z, 0xfde047, 9.5, 0.55);
    worldGroup.remove(boss.mesh);
    worldGroup.remove(boss.shadow);

    let stars = 1;
    if (cores.length > 0 && P.coresFound >= cores.length) stars++;
    if (!P.tookBossHit) stars++;

    save.stars[currentLevelId] = Math.max(save.stars[currentLevelId] || 0, stars);
    if (!save.bestTime[currentLevelId] || P.stageTime < save.bestTime[currentLevelId]) {
      save.bestTime[currentLevelId] = Number(P.stageTime.toFixed(1));
    }
    persistSave();
    syncHud();
    setTimeout(() => openVictoryModal(stars), 750);
  }

  // ============================================================================
  // ELEVATED 3/4 ACTION CAMERA & PARTICLE UPDATES
  // ============================================================================
  function updateCameraAndVfx(dt) {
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

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.age += dt;
      if (p.age >= p.life) {
        worldGroup.remove(p.mesh);
        particles.splice(i, 1);
        continue;
      }
      p.vy -= 25 * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.mesh.rotation.x += p.rx * dt;
      p.mesh.rotation.z += p.rz * dt;
      p.mesh.scale.setScalar(Math.max(0.05, 1 - p.age / p.life));
    }

    for (let i = shockwaves.length - 1; i >= 0; i--) {
      const sw = shockwaves[i];
      sw.age += dt;
      if (sw.age >= sw.life) {
        worldGroup.remove(sw.mesh);
        shockwaves.splice(i, 1);
        continue;
      }
      const t = sw.age / sw.life;
      sw.mesh.scale.setScalar(0.4 + t * sw.maxScale);
      sw.mat.opacity = (1 - t) * 0.84;
    }

    for (let i = afterimages.length - 1; i >= 0; i--) {
      const ai = afterimages[i];
      ai.age += dt;
      if (ai.age >= ai.life) {
        worldGroup.remove(ai.mesh);
        afterimages.splice(i, 1);
        continue;
      }
      ai.mesh.material.opacity = (1 - ai.age / ai.life) * 0.4;
      ai.mesh.scale.multiplyScalar(0.95);
    }

    updatePopups(dt);
  }

  // ============================================================================
  // PAUSE & VICTORY MODALS
  // ============================================================================
  function closeAllModals() {
    [dom.pauseModal, dom.victoryModal].forEach((m) => m && m.classList.remove('open'));
    paused = false;
  }

  function togglePause() {
    paused = !paused;
    resetStickVisual();
    if (dom.pauseModal) dom.pauseModal.classList.toggle('open', paused);
    Sound.play('click');
  }

  function openVictoryModal(stars) {
    paused = true;
    resetStickVisual();
    if (dom.vicTitle) dom.vicTitle.textContent = tStr('서울 광화문 보스 격파!', 'SEOUL BOSS DEFEATED!');
    if (dom.vicStars) {
      let sHtml = '';
      for (let i = 1; i <= 3; i++) sHtml += `<span class="${i <= stars ? 'earned' : 'missed'}">★</span>`;
      dom.vicStars.innerHTML = sHtml;
    }
    if (dom.vicSummary) {
      const best = save.bestTime[currentLevelId] || P.stageTime.toFixed(1);
      dom.vicSummary.innerHTML = tStr(
        `클리어 <span class="num">${P.stageTime.toFixed(1)}s</span> (최고 <span class="num">${best}s</span>) · 코어 조각 <span class="num">${P.coresFound}/${cores.length}</span>`,
        `Time <span class="num">${P.stageTime.toFixed(1)}s</span> (Best <span class="num">${best}s</span>) · Cores <span class="num">${P.coresFound}/${cores.length}</span>`
      );
    }
    if (dom.victoryModal) dom.victoryModal.classList.add('open');
  }

  if (dom.btnStage) {
    dom.btnStage.addEventListener('click', () => {
      Sound.unlock();
      Sound.play('click');
      closeAllModals();
      loadLevel(currentLevelId === 'test-room' ? 'seoul-gwanghwamun' : 'test-room');
    });
  }
  if (dom.btnSound) {
    dom.btnSound.addEventListener('click', () => {
      Sound.unlock();
      Sound.toggleMute();
      syncHud();
    });
  }
  if (dom.btnPause) dom.btnPause.addEventListener('click', () => { Sound.unlock(); togglePause(); });

  const bindClick = (id, fn) => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('click', fn);
  };
  bindClick('btnResume', () => { Sound.play('click'); closeAllModals(); });
  bindClick('btnRestartStage', () => { Sound.play('click'); closeAllModals(); loadLevel(currentLevelId); });
  bindClick('btnScarfColor', () => {
    save.scarfTheme = ((save.scarfTheme || 0) + 1) % SCARF_THEMES.length;
    applyScarfTheme();
    persistSave();
    Sound.play('orb');
  });
  bindClick('btnToggleLang', () => {
    save.lang = save.lang === 'en' ? 'ko' : 'en';
    persistSave();
    Sound.play('click');
    syncHud();
    syncBossHud();
  });
  bindClick('btnVicReplay', () => { Sound.play('click'); closeAllModals(); loadLevel('seoul-gwanghwamun'); });
  bindClick('btnVicTraining', () => { Sound.play('click'); closeAllModals(); loadLevel('test-room'); });

  let lastNow = performance.now();
  let clockSec = 0;

  function frame(now) {
    const rawDt = Math.min(0.035, Math.max(0.001, (now - lastNow) / 1000));
    lastNow = now;

    if (!paused && levelData) {
      if (hitstopTimer > 0) {
        hitstopTimer -= rawDt;
        updateCameraAndVfx(rawDt * 0.15);
      } else {
        let dt = rawDt;
        if (slowmoTimer > 0) {
          slowmoTimer -= rawDt;
          dt *= 0.34;
        }
        clockSec += dt;
        P.stageTime += dt;

        updateHero(dt, clockSec);
        updateEnemies(dt, clockSec);
        updateFireArrows(dt);
        updateBoss(dt, clockSec);
        updateCameraAndVfx(dt);
      }
    }

    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => syncHud()).catch(() => {});
  }
  loadLevel('test-room').then(() => {
    requestAnimationFrame(frame);
  });
})();
