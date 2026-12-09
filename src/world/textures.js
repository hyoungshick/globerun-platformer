// Shared procedural textures, material helpers, and world prop/VFX meshes (three.js r128).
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

export function ensureTextures() {
  if (Tex.ready) return;
  Tex.ready = true;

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

export function makeShadowDisc(radius) {
  ensureTextures();
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(radius * 2.1, radius * 2.1).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: Tex.shadow, transparent: true, depthWrite: false })
  );
  m.renderOrder = 1;
  return m;
}

export function buildCrate(w, h, d) {
  ensureTextures();
  const m = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshStandardMaterial({ map: Tex.crate, roughness: 0.48, metalness: 0.08 })
  );
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

export function buildLadder(y0, y1) {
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

export function buildSolidMesh(s, theme) {
  ensureTextures();
  const isSeoul = theme === 'seoul';

  if (s.kind === 'ramp_px') {
    const grp = new THREE.Group();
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

export function buildSlashArc() {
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

export function buildWaveProjectile() {
  const grp = new THREE.Group();
  const crescent = new THREE.Mesh(
    new THREE.RingGeometry(0.65, 1.45, 20, 1, -Math.PI * 0.45, Math.PI * 0.9).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.92, side: THREE.DoubleSide, depthWrite: false })
  );
  crescent.rotation.y = Math.PI / 2;
  grp.add(crescent);
  return grp;
}

export function buildDashCone() {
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

export function buildTargetReticle() {
  const g = new THREE.Group();
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.84, 1.02, 28).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.88, side: THREE.DoubleSide, depthWrite: false })
  );
  g.add(ring);
  g.visible = false;
  return g;
}
