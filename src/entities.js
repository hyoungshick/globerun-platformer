// 3D Entities, High-Detail Procedural Textures, Sky Dome, Guardrails, Textured Ramps, Monsters, Boss & VFX
// Iteration 3 Commercial Polish: Architectural 3D ramps with boost-chevron treads & side rails,
// Promenade back-edge neon/stone guardrails, dynamic alert markers, and vivid PBR contrast.
const Entities = (() => {
  const Tex = {};

  function glossyMat(hex, extra) {
    const Cls = THREE.MeshPhysicalMaterial || THREE.MeshStandardMaterial;
    const cfg = Object.assign({
      color: hex,
      roughness: 0.22,
      metalness: 0.08
    }, extra || {});
    if (THREE.MeshPhysicalMaterial && cfg.clearcoat === undefined) {
      cfg.clearcoat = 0.76;
      cfg.clearcoatRoughness = 0.12;
    }
    return new Cls(cfg);
  }

  function ensureTextures() {
    if (Tex.ready) return;
    Tex.ready = true;

    // 1. Soft radial contact shadow disc
    {
      const c = document.createElement('canvas');
      c.width = 128; c.height = 128;
      const g = c.getContext('2d');
      const grd = g.createRadialGradient(64, 64, 6, 64, 64, 60);
      grd.addColorStop(0, 'rgba(2, 6, 23, 0.74)');
      grd.addColorStop(0.6, 'rgba(2, 6, 23, 0.36)');
      grd.addColorStop(1, 'rgba(2, 6, 23, 0)');
      g.fillStyle = grd;
      g.fillRect(0, 0, 128, 128);
      Tex.shadow = new THREE.CanvasTexture(c);
    }

    // 2. 512x512 Neon Action Arena Floor Tile
    {
      const c = document.createElement('canvas');
      c.width = 512; c.height = 512;
      const g = c.getContext('2d');
      g.fillStyle = '#111d35';
      g.fillRect(0, 0, 512, 512);

      for (let y = 0; y < 4; y++) {
        for (let x = 0; x < 4; x++) {
          g.fillStyle = (x + y) % 2 === 0 ? '#1a2c4c' : '#152440';
          g.fillRect(x * 128 + 4, y * 128 + 4, 120, 120);
          g.strokeStyle = 'rgba(125, 211, 252, 0.14)';
          g.lineWidth = 2;
          g.strokeRect(x * 128 + 8, y * 128 + 8, 112, 112);
        }
      }
      g.fillStyle = 'rgba(56, 189, 248, 0.28)';
      g.fillRect(24, 248, 180, 16);
      g.fillRect(280, 248, 180, 16);
      g.fillStyle = 'rgba(250, 204, 21, 0.48)';
      g.beginPath();
      g.moveTo(220, 224); g.lineTo(262, 256); g.lineTo(220, 288);
      g.lineTo(238, 288); g.lineTo(280, 256); g.lineTo(238, 224);
      g.closePath();
      g.fill();

      const t = new THREE.CanvasTexture(c);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      Tex.plaza = t;
    }

    // 3. 512x512 Seoul Gwanghwamun Royal Stone Paving
    {
      const c = document.createElement('canvas');
      c.width = 512; c.height = 512;
      const g = c.getContext('2d');
      g.fillStyle = '#252e42';
      g.fillRect(0, 0, 512, 512);
      const rows = 8;
      const rh = 512 / rows;
      for (let r = 0; r < rows; r++) {
        const off = (r % 2) * 64;
        for (let x = -64; x < 520; x += 128) {
          g.fillStyle = (r + x) % 3 === 0 ? '#3a4660' : '#303b52';
          g.fillRect(x + off + 3, r * rh + 3, 122, rh - 6);
          g.fillStyle = 'rgba(255, 247, 214, 0.08)';
          g.fillRect(x + off + 6, r * rh + 5, 116, 4);
        }
      }
      g.fillStyle = 'rgba(244, 63, 94, 0.28)';
      g.fillRect(0, 240, 512, 32);
      g.fillStyle = 'rgba(250, 204, 21, 0.42)';
      g.fillRect(0, 236, 512, 4);
      g.fillRect(0, 272, 512, 4);

      const t = new THREE.CanvasTexture(c);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      Tex.seoulStone = t;
    }

    // 4. Ramp Boost-Chevron Grip Tread Texture
    {
      const c = document.createElement('canvas');
      c.width = 256; c.height = 256;
      const g = c.getContext('2d');
      g.fillStyle = '#1e3a5f';
      g.fillRect(0, 0, 256, 256);
      for (let x = 0; x < 256; x += 32) {
        g.fillStyle = (x / 32) % 2 === 0 ? '#234772' : '#1b3558';
        g.fillRect(x, 0, 28, 256);
      }
      // Bright yellow-cyan directional chevrons pointing +X up the slope
      for (let cx = 36; cx < 240; cx += 72) {
        g.fillStyle = '#38bdf8';
        g.beginPath();
        g.moveTo(cx, 54); g.lineTo(cx + 34, 128); g.lineTo(cx, 202);
        g.lineTo(cx + 18, 202); g.lineTo(cx + 52, 128); g.lineTo(cx + 18, 54);
        g.closePath();
        g.fill();
      }
      Tex.rampTread = new THREE.CanvasTexture(c);
    }

    // 5. Elevated Terrace Deck Texture
    {
      const c = document.createElement('canvas');
      c.width = 256; c.height = 256;
      const g = c.getContext('2d');
      g.fillStyle = '#1e324a';
      g.fillRect(0, 0, 256, 256);
      g.strokeStyle = 'rgba(56, 189, 248, 0.32)';
      g.lineWidth = 4;
      g.strokeRect(8, 8, 240, 240);
      for (let i = 32; i < 256; i += 32) {
        g.fillStyle = 'rgba(255,255,255,0.07)';
        g.fillRect(12, i, 232, 3);
      }
      const t = new THREE.CanvasTexture(c);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      Tex.deck = t;
    }

    // 6. Breakable Wooden Hazard Crate Texture
    {
      const c = document.createElement('canvas');
      c.width = 256; c.height = 256;
      const g = c.getContext('2d');
      g.fillStyle = '#d97706';
      g.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 4; i++) {
        g.fillStyle = i % 2 === 0 ? '#f59e0b' : '#e08608';
        g.fillRect(16, 18 + i * 56, 224, 50);
      }
      g.strokeStyle = '#92400e';
      g.lineWidth = 22;
      g.beginPath(); g.moveTo(22, 22); g.lineTo(234, 234); g.stroke();
      g.strokeStyle = '#fde047';
      g.lineWidth = 13;
      g.beginPath(); g.moveTo(22, 22); g.lineTo(234, 234); g.stroke();
      g.strokeStyle = '#78350f';
      g.lineWidth = 22;
      g.strokeRect(11, 11, 234, 234);
      g.fillStyle = '#fef3c7';
      [[26, 26], [230, 26], [26, 230], [230, 230]].forEach(([rx, ry]) => {
        g.beginPath(); g.arc(rx, ry, 7, 0, Math.PI * 2); g.fill();
      });
      Tex.crate = new THREE.CanvasTexture(c);
    }

    // 7. Sky Gradient Dome Textures
    function makeSkyTex(topHex, midHex, horizonHex) {
      const c = document.createElement('canvas');
      c.width = 32; c.height = 256;
      const g = c.getContext('2d');
      const grd = g.createLinearGradient(0, 0, 0, 256);
      grd.addColorStop(0.0, topHex);
      grd.addColorStop(0.55, midHex);
      grd.addColorStop(1.0, horizonHex);
      g.fillStyle = grd;
      g.fillRect(0, 0, 32, 256);
      return new THREE.CanvasTexture(c);
    }
    Tex.skyTraining = makeSkyTex('#061024', '#102a56', '#0ea5e9');
    Tex.skySeoul = makeSkyTex('#110c2e', '#3a1b5c', '#f97316');

    // 8. City Facades
    function makeCityFacade(wallHex, glassDark, glassLit, trimHex, cols, rows, awningHex) {
      const c = document.createElement('canvas');
      c.width = 256; c.height = 512;
      const ctx = c.getContext('2d');
      ctx.fillStyle = wallHex; ctx.fillRect(0, 0, 256, 512);
      const cw = 256 / cols, rh = 464 / rows;
      for (let r = 0; r < rows; r++) {
        for (let col = 0; col < cols; col++) {
          const lit = ((r * 17 + col * 13) % 3 === 0);
          ctx.fillStyle = lit ? glassLit : glassDark;
          ctx.fillRect(col * cw + 6, r * rh + 7, cw - 12, rh - 13);
        }
        ctx.fillStyle = trimHex; ctx.fillRect(0, r * rh, 256, 3);
      }
      ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 464, 256, 48);
      ctx.fillStyle = awningHex || '#38bdf8'; ctx.fillRect(0, 458, 256, 12);
      const t = new THREE.CanvasTexture(c);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      return t;
    }
    Tex.facadeCyan = makeCityFacade('#172554', '#0f172a', '#7dd3fc', '#1e3a8a', 5, 11, '#38bdf8');
    Tex.facadeTeal = makeCityFacade('#1e293b', '#0f172a', '#fde047', '#334155', 6, 12, '#f97316');
    Tex.facadeSeoul = makeCityFacade('#2e1065', '#1e1b4b', '#fde047', '#4c1d95', 5, 11, '#f43f5e');
  }

  function makeShadowDisc(radius) {
    ensureTextures();
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(radius * 2.1, radius * 2.1).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ map: Tex.shadow, transparent: true, depthWrite: false })
    );
    m.renderOrder = 1;
    return m;
  }

  function makeAngryEyes(widthSpread, y, z, scale) {
    const g = new THREE.Group();
    const s = scale || 1;
    const whiteMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const pupilMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
    const browMat = glossyMat(0x0f172a);
    [-1, 1].forEach((side) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.13 * s, 12, 10), whiteMat);
      eye.position.set(side * widthSpread, y, z);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.068 * s, 10, 8), pupilMat);
      pupil.position.set(side * widthSpread, y - 0.01 * s, z + 0.095 * s);
      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.28 * s, 0.068 * s, 0.09 * s), browMat);
      brow.position.set(side * widthSpread, y + 0.13 * s, z + 0.07 * s);
      brow.rotation.z = side * 0.35;
      g.add(eye, pupil, brow);
    });
    return g;
  }

  function makeWheel(r, w) {
    const grp = new THREE.Group();
    const tire = new THREE.Mesh(
      new THREE.CylinderGeometry(r, r, w, 16).rotateZ(Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.62 })
    );
    const rim = new THREE.Mesh(
      new THREE.CylinderGeometry(r * 0.56, r * 0.56, w * 1.06, 12).rotateZ(Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0xf1f5f9, metalness: 0.78, roughness: 0.22 })
    );
    tire.castShadow = true;
    grp.add(tire, rim);
    return grp;
  }

  function makeEnemyHpBar(yOffset, width) {
    const grp = new THREE.Group();
    grp.position.y = yOffset;
    const w = width || 1.1;
    const bg = new THREE.Mesh(
      new THREE.PlaneGeometry(w, 0.16),
      new THREE.MeshBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.85, side: THREE.DoubleSide })
    );
    const fill = new THREE.Mesh(
      new THREE.PlaneGeometry(w - 0.06, 0.10),
      new THREE.MeshBasicMaterial({ color: 0xfb7185, side: THREE.DoubleSide })
    );
    fill.position.z = 0.01;
    grp.add(bg, fill);
    grp.visible = false;
    grp.userData = { fill, fullW: w - 0.06 };
    return grp;
  }

  // 1. Patrol Monster Car (with bumper lunge telegraph carpet!)
  function buildPatrolCar() {
    ensureTextures();
    const root = new THREE.Group();
    const bodyGrp = new THREE.Group();
    root.add(bodyGrp);

    const redMat = glossyMat(0xef4444);
    const yellowMat = glossyMat(0xfacc15);
    const cabMat = glossyMat(0x38bdf8, { metalness: 0.45, roughness: 0.14 });
    const chrome = new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.82, roughness: 0.18 });
    const headLightMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.46, 1.52), redMat);
    chassis.position.y = 0.44;
    chassis.castShadow = true;

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.42, 0.84), yellowMat);
    cabin.position.set(0, 0.84, -0.06);
    cabin.castShadow = true;

    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.93, 0.24, 0.46), cabMat);
    visor.position.set(0, 0.84, 0.2);

    const roofHat = new THREE.Mesh(new THREE.ConeGeometry(0.68, 0.34, 4), glossyMat(0x1e293b));
    roofHat.rotation.y = Math.PI / 4;
    roofHat.position.set(0, 1.2, -0.06);

    const bumper = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.18, 0.22), chrome);
    bumper.position.set(0, 0.3, 0.8);

    [-0.36, 0.36].forEach((hx) => {
      const hl = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), headLightMat);
      hl.position.set(hx, 0.44, 0.78);
      bodyGrp.add(hl);
    });

    const eyes = makeAngryEyes(0.24, 0.62, 0.76, 1.02);
    bodyGrp.add(chassis, cabin, visor, roofHat, bumper, eyes);

    const wheels = [];
    [[-0.56, 0.24, 0.48], [0.56, 0.24, 0.48], [-0.56, 0.24, -0.48], [0.56, 0.24, -0.48]].forEach(([wx, wy, wz]) => {
      const w = makeWheel(0.24, 0.2);
      w.position.set(wx, wy, wz);
      bodyGrp.add(w);
      wheels.push(w);
    });

    // Short Lunge Telegraph Strip
    const laneMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1.25, 4.6).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.36, side: THREE.DoubleSide, depthWrite: false })
    );
    laneMesh.geometry.translate(0, 0, 2.5);
    laneMesh.position.y = 0.05;
    laneMesh.visible = false;
    root.add(laneMesh);

    const hpBar = makeEnemyHpBar(1.55, 1.05);
    root.add(hpBar);

    root.userData = { bodyGrp, wheels, laneMesh, hpBar, flashMat: redMat, baseHex: 0xef4444 };
    return root;
  }

  // 2. Hopper Monster Bike
  function buildHopperBike() {
    ensureTextures();
    const root = new THREE.Group();
    const bodyGrp = new THREE.Group();
    root.add(bodyGrp);

    const cyanMat = glossyMat(0x06b6d4);
    const pinkMat = glossyMat(0xf43f5e);
    const goldMat = glossyMat(0xfacc15);

    const hull = new THREE.Mesh(new THREE.ConeGeometry(0.48, 1.48, 12).rotateX(Math.PI / 2), cyanMat);
    hull.scale.set(1.0, 0.85, 1.0);
    hull.position.set(0, 0.56, 0.05);
    hull.castShadow = true;

    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.54, 10), pinkMat);
    horn.position.set(0, 1.04, 0.18);
    horn.rotation.x = 0.22;

    [-1, 1].forEach((s) => {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.1, 0.38), pinkMat);
      wing.position.set(s * 0.48, 0.58, -0.05);
      wing.rotation.z = -s * 0.2;
      bodyGrp.add(wing);
    });

    const spring = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.36, 10), goldMat);
    spring.position.set(0, 0.28, 0);

    const eyes = makeAngryEyes(0.18, 0.72, 0.54, 0.94);
    bodyGrp.add(hull, horn, spring, eyes);

    const wheels = [];
    [[0, 0.24, 0.52], [0, 0.24, -0.52]].forEach(([wx, wy, wz]) => {
      const w = makeWheel(0.24, 0.22);
      w.position.set(wx, wy, wz);
      bodyGrp.add(w);
      wheels.push(w);
    });

    const hpBar = makeEnemyHpBar(1.52, 1.0);
    root.add(hpBar);

    root.userData = { bodyGrp, wheels, spring, hpBar, flashMat: cyanMat, baseHex: 0x06b6d4 };
    return root;
  }

  // 3. Drop Security Drone
  function buildDropDrone() {
    ensureTextures();
    const root = new THREE.Group();
    const bodyGrp = new THREE.Group();
    root.add(bodyGrp);

    const amberMat = glossyMat(0xf59e0b);
    const darkMat = glossyMat(0x1e293b);
    const lensMat = new THREE.MeshBasicMaterial({ color: 0xff2a55 });

    const core = new THREE.Mesh(new THREE.SphereGeometry(0.48, 18, 14), amberMat);
    core.scale.set(1.16, 0.8, 1.16);
    core.castShadow = true;

    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.14, 18), darkMat);
    const eyeRing = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.04, 10, 20), darkMat);
    eyeRing.position.set(0, -0.02, 0.48);
    const lens = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), lensMat);
    lens.position.set(0, -0.02, 0.48);

    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.08, 0.1), darkMat);
    brow.position.set(0, 0.16, 0.5);
    bodyGrp.add(core, belt, eyeRing, lens, brow);

    const rotors = [];
    [[-0.58, 0.58], [0.58, 0.58], [-0.58, -0.58], [0.58, -0.58]].forEach(([rx, rz]) => {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 0.68), darkMat);
      arm.position.set(rx * 0.55, 0.1, rz * 0.55);
      arm.rotation.y = Math.atan2(rx, rz);
      const bladeGrp = new THREE.Group();
      bladeGrp.position.set(rx, 0.18, rz);
      const b1 = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.025, 0.08), new THREE.MeshBasicMaterial({ color: 0xbae6fd }));
      const b2 = b1.clone(); b2.rotation.y = Math.PI / 2;
      bladeGrp.add(b1, b2);
      bodyGrp.add(arm, bladeGrp);
      rotors.push(bladeGrp);
    });

    const warnGrp = new THREE.Group();
    const outerRing = new THREE.Mesh(
      new THREE.RingGeometry(0.98, 1.2, 32).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false })
    );
    const fillDisc = new THREE.Mesh(
      new THREE.CircleGeometry(0.98, 32).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.3, depthWrite: false })
    );
    warnGrp.add(outerRing, fillDisc);
    warnGrp.visible = false;

    const hpBar = makeEnemyHpBar(0.92, 1.0);
    root.add(hpBar);

    root.userData = { bodyGrp, rotors, warnGrp, fillDisc, hpBar, flashMat: amberMat, baseHex: 0xf59e0b };
    return root;
  }

  // 4. Armored Charger Double-Decker Bus
  function buildChargerBus() {
    ensureTextures();
    const root = new THREE.Group();
    const bodyGrp = new THREE.Group();
    root.add(bodyGrp);

    const crimson = glossyMat(0xdc2626);
    const gold = glossyMat(0xfacc15);
    const glass = glossyMat(0x38bdf8, { metalness: 0.6, roughness: 0.12 });
    const steel = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.82, roughness: 0.22 });

    const box = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.56, 2.36), crimson);
    box.position.y = 0.98;
    box.castShadow = true;

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.16, 2.4), gold);
    stripe.position.y = 0.98;

    const win1 = new THREE.Mesh(new THREE.BoxGeometry(1.53, 0.34, 1.96), glass);
    win1.position.y = 0.66;
    const win2 = new THREE.Mesh(new THREE.BoxGeometry(1.53, 0.34, 1.96), glass);
    win2.position.y = 1.36;

    const plow = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.44, 0.34), steel);
    plow.position.set(0, 0.42, 1.26);

    const eyes = makeAngryEyes(0.34, 0.68, 1.2, 1.22);
    bodyGrp.add(box, stripe, win1, win2, plow, eyes);

    const wheels = [];
    [[-0.76, 0.28, 0.72], [0.76, 0.28, 0.72], [-0.76, 0.28, -0.72], [0.76, 0.28, -0.72]].forEach(([wx, wy, wz]) => {
      const w = makeWheel(0.28, 0.24);
      w.position.set(wx, wy, wz);
      bodyGrp.add(w);
      wheels.push(w);
    });

    const laneMat = new THREE.MeshBasicMaterial({
      color: 0xf43f5e,
      transparent: true,
      opacity: 0.4,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const laneMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.88, 8.5).rotateX(-Math.PI / 2), laneMat);
    laneMesh.geometry.translate(0, 0, 4.5);
    laneMesh.position.y = 0.06;
    laneMesh.visible = false;
    root.add(laneMesh);

    const hpBar = makeEnemyHpBar(2.15, 1.55);
    root.add(hpBar);

    root.userData = { bodyGrp, wheels, laneMesh, hpBar, flashMat: crimson, baseHex: 0xdc2626 };
    return root;
  }

  // 5. Colossal Seoul Boss: Gwanghwamun Tiger Pavilion Chariot
  function buildSeoulTigerBoss() {
    ensureTextures();
    const root = new THREE.Group();
    const chassis = new THREE.Group();
    root.add(chassis);

    const goldMat = glossyMat(0xf59e0b);
    const crimsonMat = glossyMat(0xdc2626);
    const jadeMat = glossyMat(0x10b981);
    const roofMat = glossyMat(0x1e293b);
    const whiteTigerMat = glossyMat(0xf8fafc);
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, metalness: 0.85, roughness: 0.18 });

    const deck = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.25, 5.4), goldMat);
    deck.position.y = 1.25;
    deck.castShadow = true;

    const skirt = new THREE.Mesh(new THREE.BoxGeometry(3.65, 0.34, 5.65), jadeMat);
    skirt.position.y = 0.72;

    const pavilion = new THREE.Mesh(new THREE.BoxGeometry(2.75, 1.55, 3.15), crimsonMat);
    pavilion.position.set(0, 2.55, -0.35);
    pavilion.castShadow = true;

    [[-1.25, -1.75], [1.25, -1.75], [-1.25, 1.05], [1.25, 1.05]].forEach(([px, pz]) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 1.6, 10), crimsonMat);
      col.position.set(px, 2.55, pz);
      chassis.add(col);
    });

    const roof1 = new THREE.Mesh(new THREE.ConeGeometry(2.85, 1.15, 4), roofMat);
    roof1.rotation.y = Math.PI / 4;
    roof1.scale.set(1.15, 1.0, 1.32);
    roof1.position.set(0, 3.85, -0.35);
    roof1.castShadow = true;

    const finial = new THREE.Mesh(new THREE.OctahedronGeometry(0.34, 0), chromeMat);
    finial.position.set(0, 4.55, -0.35);

    const tigerGrp = new THREE.Group();
    tigerGrp.position.set(0, 1.6, 2.85);
    const tHead = new THREE.Mesh(new THREE.SphereGeometry(0.95, 18, 14), whiteTigerMat);
    tHead.scale.set(1.08, 0.95, 1.05);
    tHead.castShadow = true;
    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.48, 0.65), whiteTigerMat);
    snout.position.set(0, -0.22, 0.72);
    [-0.3, 0.3].forEach((fx) => {
      const fang = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.36, 8), chromeMat);
      fang.rotation.x = Math.PI;
      fang.position.set(fx, -0.5, 0.88);
      tigerGrp.add(fang);
    });
    const tEyes = makeAngryEyes(0.38, 0.16, 0.82, 1.45);
    tigerGrp.add(tHead, snout, tEyes);

    chassis.add(deck, skirt, pavilion, roof1, finial, tigerGrp);

    const wheels = [];
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.55 });
    [[-1.92, 0.82, 1.65], [1.92, 0.82, 1.65], [-1.92, 0.82, -1.65], [1.92, 0.82, -1.65]].forEach(([wx, wy, wz]) => {
      const wg = new THREE.Group();
      const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.82, 0.52, 18).rotateZ(Math.PI / 2), tireMat);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.56, 12).rotateZ(Math.PI / 2), chromeMat);
      tire.castShadow = true;
      wg.add(tire, hub);
      for (let s = 0; s < 3; s++) {
        const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.58, 1.25, 0.13), chromeMat);
        spoke.rotation.x = (s * Math.PI) / 3;
        wg.add(spoke);
      }
      wg.position.set(wx, wy, wz);
      chassis.add(wg);
      wheels.push(wg);
    });

    const sockets = [
      new THREE.Vector3(-1.85, 1.45, 0.2),
      new THREE.Vector3(1.85, 1.45, 0.2),
      new THREE.Vector3(0, 1.48, -2.85),
      new THREE.Vector3(-1.55, 2.45, -1.65),
      new THREE.Vector3(1.55, 2.45, -1.65),
      new THREE.Vector3(0, 2.35, 1.45)
    ];

    const chargeLane = new THREE.Mesh(
      new THREE.PlaneGeometry(3.8, 16).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.38, side: THREE.DoubleSide, depthWrite: false })
    );
    chargeLane.geometry.translate(0, 0, 8.5);
    chargeLane.position.y = 0.08;
    chargeLane.visible = false;
    root.add(chargeLane);

    const slamRing = new THREE.Mesh(
      new THREE.RingGeometry(0.8, 6.2, 40).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.36, side: THREE.DoubleSide, depthWrite: false })
    );
    slamRing.position.y = 0.09;
    slamRing.visible = false;
    root.add(slamRing);

    root.userData = { chassis, wheels, tigerGrp, sockets, chargeLane, slamRing, pavilion, flashMat: crimsonMat, baseHex: 0xdc2626 };
    return root;
  }

  function buildWeakPointOrb() {
    const g = new THREE.Group();
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.54, 16, 14), new THREE.MeshBasicMaterial({ color: 0xff2a55 }));
    const halo = new THREE.Mesh(new THREE.SphereGeometry(0.76, 16, 12), new THREE.MeshBasicMaterial({ color: 0xfb7185, transparent: true, opacity: 0.4 }));
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.065, 8, 24), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
    g.add(core, halo, ring);
    g.userData = { core, halo, ring };
    return g;
  }

  function buildCrate(w, h, d) {
    ensureTextures();
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      new THREE.MeshStandardMaterial({ map: Tex.crate, roughness: 0.48, metalness: 0.08 })
    );
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }

  function buildLadder(y0, y1) {
    const height = Math.max(1, y1 - y0);
    const g = new THREE.Group();
    const railMat = glossyMat(0xfacc15);
    const rungMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.75, roughness: 0.25 });

    [-0.42, 0.42].forEach((zp) => {
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, height + 0.35, 10), railMat);
      rail.position.set(0, height / 2 + 0.12, zp);
      rail.castShadow = true;
      g.add(rail);
    });

    const rungs = Math.max(3, Math.floor(height / 0.55));
    for (let i = 1; i <= rungs; i++) {
      const ry = (i / (rungs + 0.4)) * height;
      const rung = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.84, 8).rotateX(Math.PI / 2), rungMat);
      rung.position.set(0, ry, 0);
      g.add(rung);
    }
    return g;
  }

  // Scenic Backdrop & Architectural Landmarks
  function buildScenery(scene, theme, bounds) {
    ensureTextures();
    const grp = new THREE.Group();
    const isSeoul = theme === 'seoul';

    scene.background = new THREE.Color(isSeoul ? 0x151136 : 0x091936);
    scene.fog = new THREE.FogExp2(isSeoul ? 0x1e1646 : 0x0d2247, 0.0082);

    const skyBackdrop = new THREE.Mesh(
      new THREE.SphereGeometry(155, 24, 16),
      new THREE.MeshBasicMaterial({
        map: isSeoul ? Tex.skySeoul : Tex.skyTraining,
        side: THREE.BackSide,
        fog: false,
        depthWrite: false
      })
    );
    skyBackdrop.position.set(45, 10, 0);
    grp.add(skyBackdrop);

    const abyss = new THREE.Mesh(
      new THREE.PlaneGeometry(340, 200).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: isSeoul ? 0x0b0a20 : 0x050e1f })
    );
    abyss.position.set(45, -5.5, 0);
    grp.add(abyss);

    // Background Skyline Towers strictly along -Z
    const minX = (bounds && bounds.minX) || -14;
    const maxX = (bounds && bounds.maxX) || 100;
    for (let x = minX - 20; x <= maxX + 28; x += 7.0) {
      const idx = Math.abs(Math.floor(x * 13));
      const h = 11 + (idx % 17);
      const w = 4.5 + (idx % 3) * 0.8;
      const baseTex = isSeoul
        ? (idx % 2 === 0 ? Tex.facadeSeoul : Tex.facadeTeal)
        : (idx % 2 === 0 ? Tex.facadeCyan : Tex.facadeTeal);
      const tClone = baseTex.clone();
      tClone.needsUpdate = true;
      tClone.repeat.set(1, Math.max(1, Math.round(h / 9)));
      const bMat = new THREE.MeshStandardMaterial({
        map: tClone,
        roughness: 0.55,
        emissive: isSeoul ? 0x2e1065 : 0x0c4a6e,
        emissiveIntensity: 0.25
      });
      const zOff = -16.0 - (idx % 8);
      const tower = new THREE.Mesh(new THREE.BoxGeometry(w, h, 5.2), bMat);
      tower.position.set(x, h / 2 - 4.5, zOff);
      grp.add(tower);

      const neonColors = isSeoul ? [0xf43f5e, 0xfacc15, 0x38bdf8] : [0x38bdf8, 0xfacc15, 0xf472b6];
      const sign = new THREE.Mesh(
        new THREE.BoxGeometry(w * 0.72, 0.45, 0.22),
        new THREE.MeshBasicMaterial({ color: neonColors[idx % 3] })
      );
      sign.position.set(x, h - 4.2, zOff + 2.7);
      grp.add(sign);
    }

    // Back-Promenade Safety Posts & Energy Rail along z = minZ (grounds the arena horizon!)
    const backZ = ((bounds && bounds.minZ) || -9.2) - 0.15;
    const postMat = glossyMat(isSeoul ? 0x78350f : 0x1e293b);
    const beamColor = isSeoul ? 0xf59e0b : 0x38bdf8;
    const beamMat = new THREE.MeshBasicMaterial({ color: beamColor });
    for (let px = minX; px <= maxX; px += 5.5) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.15, 0.32), postMat);
      post.position.set(px, 0.58, backZ);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), beamMat);
      cap.position.set(px, 1.22, backZ);
      grp.add(post, cap);
      if (px + 5.5 <= maxX) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.08, 0.08), beamMat);
        rail.position.set(px + 2.75, 0.88, backZ);
        grp.add(rail);
      }
    }

    if (isSeoul) {
      const gate = new THREE.Group();
      gate.position.set(102, 0, -13.2);
      const stoneMat = new THREE.MeshStandardMaterial({ map: Tex.seoulStone, roughness: 0.68 });
      const wall = new THREE.Mesh(new THREE.BoxGeometry(26, 5.2, 3.6), stoneMat);
      wall.position.y = 2.6;
      gate.add(wall);

      [-5.2, 0, 5.2].forEach((ax, idx) => {
        const archW = idx === 1 ? 3.2 : 2.3;
        const archH = idx === 1 ? 3.5 : 2.8;
        const arch = new THREE.Mesh(new THREE.BoxGeometry(archW, archH, 3.75), new THREE.MeshBasicMaterial({ color: 0x090d16 }));
        arch.position.set(ax, archH / 2, 0);
        gate.add(arch);
      });

      const danRed = glossyMat(0xb91c1c);
      const danJade = glossyMat(0x047857);
      const roofSlate = glossyMat(0x1e293b);

      const tier1 = new THREE.Mesh(new THREE.BoxGeometry(16, 2.4, 3.2), danRed);
      tier1.position.y = 6.4;
      const trim1 = new THREE.Mesh(new THREE.BoxGeometry(16.6, 0.35, 3.5), danJade);
      trim1.position.y = 7.5;
      const roof1 = new THREE.Mesh(new THREE.ConeGeometry(12.2, 2.2, 4), roofSlate);
      roof1.rotation.y = Math.PI / 4;
      roof1.scale.set(1.15, 1, 0.38);
      roof1.position.y = 8.7;

      const tier2 = new THREE.Mesh(new THREE.BoxGeometry(11.5, 1.9, 2.6), danRed);
      tier2.position.y = 10.1;
      const roof2 = new THREE.Mesh(new THREE.ConeGeometry(9.2, 2.1, 4), roofSlate);
      roof2.rotation.y = Math.PI / 4;
      roof2.scale.set(1.15, 1, 0.36);
      roof2.position.y = 11.9;

      const plaque = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.1, 0.25), glossyMat(0xfef3c7));
      plaque.position.set(0, 10.2, 1.38);

      gate.add(tier1, trim1, roof1, tier2, roof2, plaque);
      grp.add(gate);

      const namsan = new THREE.Group();
      namsan.position.set(52, 8, -32);
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.85, 18, 12), glossyMat(0xe2e8f0));
      const pod = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 1.7, 2.4, 16), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
      pod.position.y = 5.5;
      const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.3, 7, 8), new THREE.MeshBasicMaterial({ color: 0xf43f5e }));
      spire.position.y = 11.5;
      namsan.add(mast, pod, spire);
      grp.add(namsan);

      for (let lx = -6; lx <= 116; lx += 12) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 3.6, 8), glossyMat(0x334155));
        post.position.set(lx, 1.8, -10.5);
        const lanternTop = new THREE.Mesh(new THREE.SphereGeometry(0.38, 12, 10), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
        lanternTop.position.set(lx, 3.55, -10.0);
        const lanternBot = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.22, 0.45, 12), new THREE.MeshBasicMaterial({ color: 0x2563eb }));
        lanternBot.position.set(lx, 3.2, -10.0);
        grp.add(post, lanternTop, lanternBot);
      }
    } else {
      for (let bx = -2; bx <= 76; bx += 14) {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 4.6, 10), glossyMat(0x334155));
        pole.position.set(bx, 2.2, -10.0);
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.15, 0.9), glossyMat(0x475569));
        arm.position.set(bx, 4.45, -9.65);
        const lamp = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.22, 0.36), new THREE.MeshBasicMaterial({ color: 0x7dd3fc }));
        lamp.position.set(bx, 4.38, -9.3);
        grp.add(pole, arm, lamp);
      }
    }

    scene.add(grp);
    return grp;
  }

  // Solid 3D Platform / Plaza / Architectural Ramp Builder
  function buildSolidMesh(s, theme) {
    ensureTextures();
    const isSeoul = theme === 'seoul';

    if (s.kind === 'ramp_px') {
      const grp = new THREE.Group();
      // Dark steel wedge base
      const shape = new THREE.Shape();
      shape.moveTo(0, 0);
      shape.lineTo(s.w, 0);
      shape.lineTo(s.w, s.h);
      shape.closePath();
      const wedgeGeo = new THREE.ExtrudeGeometry(shape, { depth: s.d, bevelEnabled: false });
      const wedgeMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55, metalness: 0.2 });
      const wedge = new THREE.Mesh(wedgeGeo, wedgeMat);
      wedge.position.set(s.x, s.y - s.h, s.z);
      wedge.receiveShadow = true;
      wedge.castShadow = true;
      grp.add(wedge);

      // Sloped Textured Boost-Chevron Top Deck + Glowing Side Rails!
      const slopeLen = Math.hypot(s.w, s.h);
      const slopeAng = Math.atan2(s.h, s.w);
      const treadPlate = new THREE.Mesh(
        new THREE.BoxGeometry(slopeLen, 0.12, s.d - 0.12),
        new THREE.MeshStandardMaterial({ map: Tex.rampTread, roughness: 0.38, metalness: 0.12 })
      );
      treadPlate.position.set(s.x + s.w / 2, s.y - s.h / 2 + 0.04, s.z + s.d / 2);
      treadPlate.rotation.z = slopeAng;
      treadPlate.receiveShadow = true;
      grp.add(treadPlate);

      const railColor = isSeoul ? 0xf59e0b : 0x38bdf8;
      const railMat = new THREE.MeshStandardMaterial({ color: railColor, emissive: railColor, emissiveIntensity: 0.5 });
      [s.z + 0.08, s.z + s.d - 0.08].forEach((rz) => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(slopeLen + 0.08, 0.18, 0.14), railMat);
        rail.position.set(s.x + s.w / 2, s.y - s.h / 2 + 0.10, rz);
        rail.rotation.z = slopeAng;
        grp.add(rail);
      });

      return grp;
    }

    const g = new THREE.Group();
    let topMat;
    if (s.kind === 'plaza' || s.kind === 'seoul_street' || s.kind === 'boss_plaza') {
      const baseTex = isSeoul ? Tex.seoulStone : Tex.plaza;
      const tc = baseTex.clone();
      tc.needsUpdate = true;
      tc.repeat.set(Math.max(1, Math.round(s.w / 6)), Math.max(1, Math.round(s.d / 6)));
      topMat = new THREE.MeshStandardMaterial({ map: tc, roughness: 0.55, metalness: 0.1 });
    } else if (s.kind === 'oneway') {
      topMat = glossyMat(isSeoul ? 0x059669 : 0xd97706, { roughness: 0.28 });
    } else {
      const tc = Tex.deck.clone();
      tc.needsUpdate = true;
      tc.repeat.set(Math.max(1, Math.round(s.w / 4)), Math.max(1, Math.round(s.d / 4)));
      topMat = new THREE.MeshStandardMaterial({
        map: tc,
        color: isSeoul ? 0xfca5a5 : 0xe0f2fe,
        roughness: 0.42,
        metalness: 0.12
      });
    }

    const block = new THREE.Mesh(new THREE.BoxGeometry(s.w, s.h, s.d), topMat);
    block.position.set(s.x + s.w / 2, s.y - s.h / 2, s.z + s.d / 2);
    block.receiveShadow = true;
    block.castShadow = s.h < 2.35;
    g.add(block);

    const trimColor = s.kind === 'oneway' ? 0xfef08a : (isSeoul ? 0xf59e0b : 0x38bdf8);
    const trimMat = new THREE.MeshStandardMaterial({
      color: trimColor,
      emissive: trimColor,
      emissiveIntensity: 0.42,
      roughness: 0.25
    });
    const tW = 0.16;
    const tH = 0.12;
    const cx = s.x + s.w / 2;
    const cz = s.z + s.d / 2;

    const frontBar = new THREE.Mesh(new THREE.BoxGeometry(s.w + tW, tH, tW), trimMat);
    frontBar.position.set(cx, s.y + 0.01, s.z + s.d);
    const backBar = new THREE.Mesh(new THREE.BoxGeometry(s.w + tW, tH, tW), trimMat);
    backBar.position.set(cx, s.y + 0.01, s.z);
    const leftBar = new THREE.Mesh(new THREE.BoxGeometry(tW, tH, s.d), trimMat);
    leftBar.position.set(s.x, s.y + 0.01, cz);
    const rightBar = new THREE.Mesh(new THREE.BoxGeometry(tW, tH, s.d), trimMat);
    rightBar.position.set(s.x + s.w, s.y + 0.01, cz);

    g.add(frontBar, backBar, leftBar, rightBar);
    return g;
  }

  function buildSlashArc() {
    const grp = new THREE.Group();
    const outer = new THREE.Mesh(
      new THREE.RingGeometry(1.05, 2.25, 28, 1, -Math.PI * 0.7, Math.PI * 1.4).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false })
    );
    const core = new THREE.Mesh(
      new THREE.RingGeometry(1.55, 2.15, 28, 1, -Math.PI * 0.62, Math.PI * 1.24).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false })
    );
    core.position.y = 0.02;
    grp.add(outer, core);
    grp.userData = { outer, core };
    grp.visible = false;
    return grp;
  }

  function buildWaveProjectile() {
    const grp = new THREE.Group();
    const crescent = new THREE.Mesh(
      new THREE.RingGeometry(0.65, 1.45, 20, 1, -Math.PI * 0.45, Math.PI * 0.9).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.92, side: THREE.DoubleSide, depthWrite: false })
    );
    crescent.rotation.y = Math.PI / 2;
    grp.add(crescent);
    return grp;
  }

  function buildDashCone() {
    const geo = new THREE.ConeGeometry(0.92, 2.35, 16, 1, true).rotateX(Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({
      color: 0xf97316,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.visible = false;
    return mesh;
  }

  function buildTargetReticle() {
    const g = new THREE.Group();
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.84, 1.02, 28).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.88, side: THREE.DoubleSide, depthWrite: false })
    );
    g.add(ring);
    g.visible = false;
    return g;
  }

  return {
    glossyMat,
    ensureTextures,
    makeShadowDisc,
    buildPatrolCar,
    buildHopperBike,
    buildDropDrone,
    buildChargerBus,
    buildSeoulTigerBoss,
    buildWeakPointOrb,
    buildCrate,
    buildLadder,
    buildScenery,
    buildSolidMesh,
    buildSlashArc,
    buildWaveProjectile,
    buildDashCone,
    buildTargetReticle
  };
})();
