// Shared procedural textures, material helpers, and belt-scroll street/prop meshes (three.js r128).
export const Tex = {};

export function glossyMat(hex, extra) {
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

export function makeOutlineMesh(sourceGeo, scale = 1.06, colorHex = 0x082f49) {
  const m = new THREE.Mesh(
    sourceGeo,
    new THREE.MeshBasicMaterial({ color: colorHex, side: THREE.BackSide })
  );
  m.scale.setScalar(scale);
  return m;
}

export function ensureTextures() {
  if (Tex.ready) return;
  Tex.ready = true;

  {
    const c = document.createElement('canvas');
    c.width = 128; c.height = 128;
    const g = c.getContext('2d');
    const grd = g.createRadialGradient(64, 64, 6, 64, 64, 60);
    grd.addColorStop(0, 'rgba(2, 6, 23, 0.76)');
    grd.addColorStop(0.6, 'rgba(2, 6, 23, 0.36)');
    grd.addColorStop(1, 'rgba(2, 6, 23, 0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, 128, 128);
    Tex.shadow = new THREE.CanvasTexture(c);
  }

  // Warm dark charcoal-slate asphalt with yellow center dashes & curb lines (high contrast vs sky-blue hero!)
  {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 512;
    const g = c.getContext('2d');
    g.fillStyle = '#232733';
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 420; i++) {
      const rx = (i * 73) % 512;
      const ry = (i * 137) % 512;
      g.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.08)';
      g.fillRect(rx, ry, 6, 4);
    }
    // Back & front curb hazard/edge lines
    g.fillStyle = '#3b4254';
    g.fillRect(0, 0, 512, 34);
    g.fillRect(0, 478, 512, 34);
    g.fillStyle = 'rgba(250, 204, 21, 0.72)';
    g.fillRect(44, 248, 172, 16);
    g.fillRect(296, 248, 172, 16);
    g.fillStyle = 'rgba(248, 250, 252, 0.22)';
    g.fillRect(0, 36, 512, 6);
    g.fillRect(0, 470, 512, 6);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    Tex.plaza = t;
  }

  {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 512;
    const g = c.getContext('2d');
    g.fillStyle = '#2a2736';
    g.fillRect(0, 0, 512, 512);
    const rows = 8;
    const rh = 512 / rows;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * 64;
      for (let x = -64; x < 520; x += 128) {
        g.fillStyle = (r + x) % 3 === 0 ? '#393548' : '#312e40';
        g.fillRect(x + off + 3, r * rh + 3, 122, rh - 6);
        g.fillStyle = 'rgba(255, 247, 214, 0.07)';
        g.fillRect(x + off + 6, r * rh + 5, 116, 4);
      }
    }
    g.fillStyle = 'rgba(244, 63, 94, 0.34)';
    g.fillRect(0, 242, 512, 28);
    g.fillStyle = 'rgba(250, 204, 21, 0.55)';
    g.fillRect(0, 238, 512, 4);
    g.fillRect(0, 270, 512, 4);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    Tex.seoulStone = t;
  }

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
    Tex.crate = new THREE.CanvasTexture(c);
  }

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
  Tex.skyTraining = makeSkyTex('#091326', '#1e293b', '#f97316');
  Tex.skySeoul = makeSkyTex('#110c2e', '#3a1b5c', '#f97316');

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
  Tex.facadeCyan = makeCityFacade('#1e293b', '#0f172a', '#fde047', '#334155', 5, 11, '#f97316');
  Tex.facadeTeal = makeCityFacade('#27272a', '#09090b', '#fb923c', '#3f3f46', 6, 12, '#eab308');
  Tex.facadeSeoul = makeCityFacade('#2e1065', '#1e1b4b', '#fde047', '#4c1d95', 5, 11, '#f43f5e');
}

export function makeShadowDisc(radius) {
  ensureTextures();
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(radius * 2.1, radius * 2.1).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: Tex.shadow, transparent: true, depthWrite: false })
  );
  m.renderOrder = 1;
  return m;
}

export function buildStreetSlab(bounds, depthBand, theme) {
  ensureTextures();
  const isSeoul = theme === 'seoul';
  const minX = (bounds && bounds.minX) !== undefined ? bounds.minX : -10;
  const maxX = (bounds && bounds.maxX) !== undefined ? bounds.maxX : 80;
  const minZ = (depthBand && depthBand.minZ) !== undefined ? depthBand.minZ : -2.8;
  const maxZ = (depthBand && depthBand.maxZ) !== undefined ? depthBand.maxZ : 2.8;

  const grp = new THREE.Group();
  const w = (maxX - minX) + 18;
  const cx = (minX + maxX) * 0.5;
  const roadD = (maxZ - minZ) + 0.7;
  const roadCz = (minZ + maxZ) * 0.5;

  const baseTex = isSeoul ? Tex.seoulStone : Tex.plaza;
  const tc = baseTex.clone();
  tc.needsUpdate = true;
  tc.repeat.set(Math.max(1, Math.round(w / 6.5)), 1);

  const road = new THREE.Mesh(
    new THREE.BoxGeometry(w, 1.4, roadD),
    new THREE.MeshStandardMaterial({ map: tc, roughness: 0.62, metalness: 0.08 })
  );
  road.position.set(cx, -0.7, roadCz);
  road.receiveShadow = true;
  grp.add(road);

  // Raised back sidewalk apron along z = minZ - 1.25
  const walkMat = new THREE.MeshStandardMaterial({
    color: isSeoul ? 0x473f54 : 0x3f4656,
    roughness: 0.68
  });
  const backWalk = new THREE.Mesh(new THREE.BoxGeometry(w, 1.56, 2.4), walkMat);
  backWalk.position.set(cx, -0.62, minZ - 1.35);
  backWalk.receiveShadow = true;
  grp.add(backWalk);

  const curbColor = isSeoul ? 0xf59e0b : 0xfacc15;
  const curb = new THREE.Mesh(
    new THREE.BoxGeometry(w, 0.2, 0.22),
    new THREE.MeshStandardMaterial({ color: curbColor, roughness: 0.42 })
  );
  curb.position.set(cx, 0.07, minZ - 0.16);
  grp.add(curb);

  // Subtle front gutter strip along z = maxZ + 0.35
  const frontCurb = new THREE.Mesh(
    new THREE.BoxGeometry(w, 1.25, 0.55),
    new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.75 })
  );
  frontCurb.position.set(cx, -0.61, maxZ + 0.45);
  grp.add(frontCurb);

  const foreApron = new THREE.Mesh(
    new THREE.PlaneGeometry(w + 40, 22).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: isSeoul ? 0x0d1021 : 0x0b1220 })
  );
  foreApron.position.set(cx, -0.62, maxZ + 11.5);
  grp.add(foreApron);

  return grp;
}

// Storefront row along the back sidewalk with interactive doors that enemies can emerge from!
export function buildStorefrontRow(bounds, depthBand, theme, doorXs = []) {
  ensureTextures();
  const isSeoul = theme === 'seoul';
  const minX = (bounds && bounds.minX) !== undefined ? bounds.minX : -10;
  const maxX = (bounds && bounds.maxX) !== undefined ? bounds.maxX : 80;
  const minZ = (depthBand && depthBand.minZ) !== undefined ? depthBand.minZ : -2.8;
  const wallZ = minZ - 2.35;

  const grp = new THREE.Group();
  const palette = isSeoul
    ? [0x3b1d4a, 0x4a2533, 0x2c354d, 0x422b23]
    : [0x2b3346, 0x3b2d38, 0x283a3f, 0x3a3228];
  const awningColors = isSeoul
    ? [0xe11d48, 0xd97706, 0x059669, 0x7c3aed]
    : [0xf97316, 0xe11d48, 0xeab308, 0x10b981];

  let idx = 0;
  for (let x = minX - 6; x <= maxX + 8; x += 8.0) {
    const bw = 7.7;
    const bh = 5.4 + (idx % 3) * 0.85;
    const bMat = new THREE.MeshStandardMaterial({
      color: palette[idx % palette.length],
      roughness: 0.65
    });
    const shop = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, 2.2), bMat);
    shop.position.set(x + bw * 0.5, bh * 0.5, wallZ - 1.1);
    shop.receiveShadow = true;
    grp.add(shop);

    // Awning & warm lit shop window
    const awn = new THREE.Mesh(
      new THREE.BoxGeometry(bw * 0.88, 0.34, 0.95),
      glossyMat(awningColors[idx % awningColors.length], { roughness: 0.35 })
    );
    awn.position.set(x + bw * 0.5, 2.75, wallZ + 0.32);
    awn.rotation.x = 0.22;
    grp.add(awn);

    const signBoard = new THREE.Mesh(
      new THREE.BoxGeometry(bw * 0.66, 0.62, 0.16),
      new THREE.MeshBasicMaterial({ color: idx % 2 === 0 ? 0xfef08a : 0xfda4af })
    );
    signBoard.position.set(x + bw * 0.5, 3.65, wallZ + 0.1);
    grp.add(signBoard);

    [-1.9, 1.9].forEach((wx) => {
      const win = new THREE.Mesh(
        new THREE.PlaneGeometry(1.5, 1.35),
        new THREE.MeshBasicMaterial({ color: 0xfde68a })
      );
      win.position.set(x + bw * 0.5 + wx, 1.55, wallZ + 0.03);
      grp.add(win);
    });
    idx++;
  }

  // Build explicit spawn doorways at requested X coordinates
  const doors = [];
  doorXs.forEach((dx) => {
    const dGrp = new THREE.Group();
    dGrp.position.set(dx, 0, wallZ + 0.05);
    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(1.75, 2.45, 0.24),
      glossyMat(0xfacc15, { roughness: 0.3 })
    );
    frame.position.y = 1.22;
    const recess = new THREE.Mesh(
      new THREE.BoxGeometry(1.42, 2.22, 0.28),
      new THREE.MeshBasicMaterial({ color: 0x090d16 })
    );
    recess.position.set(0, 1.11, 0.02);
    const leaf = new THREE.Mesh(
      new THREE.BoxGeometry(1.38, 2.18, 0.1),
      glossyMat(0x7c2d12, { roughness: 0.4 })
    );
    leaf.geometry.translate(0.68, 0, 0);
    leaf.position.set(-0.68, 1.1, 0.12);
    dGrp.add(frame, recess, leaf);
    grp.add(dGrp);
    doors.push({ x: dx, z: minZ - 0.5, leaf, openTimer: 0 });
  });

  grp.userData.doors = doors;
  return grp;
}

export function buildParkedVanProp(x, z, colorHex = 0x475569) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.55, 1.45), glossyMat(colorHex, { roughness: 0.32 }));
  body.position.y = 0.95;
  body.castShadow = true;
  const glass = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.52, 1.5), glossyMat(0x0f172a, { roughness: 0.12 }));
  glass.position.y = 1.26;
  g.add(body, glass);
  [[-1.1, -0.7], [1.1, -0.7], [-1.1, 0.7], [1.1, 0.7]].forEach(([wx, wz]) => {
    const w = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.32, 0.22, 14).rotateX(Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.7 })
    );
    w.position.set(wx, 0.32, wz);
    g.add(w);
  });
  g.position.set(x, 0, z);
  return g;
}

export function buildPunchArc() {
  const grp = new THREE.Group();
  const outer = new THREE.Mesh(
    new THREE.RingGeometry(0.45, 1.15, 20, 1, -Math.PI * 0.42, Math.PI * 0.84).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.88, side: THREE.DoubleSide, depthWrite: false })
  );
  const core = new THREE.Mesh(
    new THREE.RingGeometry(0.75, 1.08, 20, 1, -Math.PI * 0.36, Math.PI * 0.72).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.92, side: THREE.DoubleSide, depthWrite: false })
  );
  core.position.y = 0.02;
  grp.add(outer, core);
  grp.userData = { outer, core };
  grp.visible = false;
  return grp;
}

export function buildDashCone() {
  const geo = new THREE.ConeGeometry(0.78, 1.95, 16, 1, true).rotateX(Math.PI / 2);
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
