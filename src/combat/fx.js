import { buildWaveProjectile } from '../world/textures.js';

export function createFx({ camera, getWorldGroup }) {
  const screenFx = document.getElementById('screenFx');
  const fxLayer = document.getElementById('fxLayer');

  const particles = [];
  const shockwaves = [];
  const afterimages = [];
  const waveProjectiles = [];
  const activePopups = [];
  const _projVec = new THREE.Vector3();

  const cubeGeo = new THREE.BoxGeometry(0.27, 0.27, 0.27);
  const ringGeo = new THREE.RingGeometry(0.36, 0.65, 24).rotateX(-Math.PI / 2);

  function spawnPopup(wx, wy, wz, text, cls) {
    if (!fxLayer || activePopups.length > 18) return;
    const el = document.createElement('div');
    el.className = 'float-pop ' + (cls || '');
    el.textContent = text;
    fxLayer.appendChild(el);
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

  function flashScreen(cls, ms = 240) {
    if (!screenFx) return;
    screenFx.classList.remove('hurt', 'perfect', 'overdrive');
    void screenFx.offsetWidth;
    screenFx.classList.add(cls);
    setTimeout(() => screenFx && screenFx.classList.remove(cls), ms);
  }

  function spawnDebris(x, y, z, colors, count, speedScale = 1) {
    const wg = getWorldGroup();
    for (let i = 0; i < count; i++) {
      if (particles.length > 96) break;
      const col = colors[i % colors.length];
      const m = new THREE.Mesh(cubeGeo, new THREE.MeshStandardMaterial({ color: col, roughness: 0.3 }));
      m.position.set(x + (Math.random() - 0.5) * 0.5, y + Math.random() * 0.5, z + (Math.random() - 0.5) * 0.5);
      const ang = Math.random() * Math.PI * 2;
      const spd = (3.2 + Math.random() * 6.2) * speedScale;
      wg.add(m);
      particles.push({
        mesh: m,
        vx: Math.cos(ang) * spd,
        vy: (4.2 + Math.random() * 6.0) * speedScale,
        vz: Math.sin(ang) * spd,
        rx: (Math.random() - 0.5) * 15,
        rz: (Math.random() - 0.5) * 15,
        age: 0,
        life: 0.5 + Math.random() * 0.32
      });
    }
  }

  function spawnShockwave(x, y, z, colorHex = 0x38bdf8, maxScale = 3.4, dur = 0.26) {
    const wg = getWorldGroup();
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.88,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const m = new THREE.Mesh(ringGeo, mat);
    m.position.set(x, y + 0.06, z);
    wg.add(m);
    shockwaves.push({ mesh: m, mat, maxScale, age: 0, life: dur });
  }

  function spawnAfterimage(x, y, z, colorHex = 0x38bdf8) {
    if (afterimages.length > 12) return;
    const wg = getWorldGroup();
    const ghost = new THREE.Mesh(
      new THREE.SphereGeometry(0.55, 12, 10),
      new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.44, depthWrite: false })
    );
    ghost.scale.set(0.92, 1.35, 0.92);
    ghost.position.set(x, y + 0.78, z);
    wg.add(ghost);
    afterimages.push({ mesh: ghost, age: 0, life: 0.20 });
  }

  function spawnAeroWave(x, y, z, yaw, cfg) {
    const wg = getWorldGroup();
    const mesh = buildWaveProjectile();
    mesh.position.set(x, y + 0.85, z);
    mesh.rotation.y = yaw;
    wg.add(mesh);
    const spd = (cfg && cfg.speed) || 19.5;
    waveProjectiles.push({
      mesh,
      x,
      y: y + 0.85,
      z,
      vx: Math.sin(yaw) * spd,
      vz: Math.cos(yaw) * spd,
      speed: spd,
      damage: (cfg && cfg.damage) || 2,
      hitRadius: (cfg && cfg.hitRadius) || 1.2,
      age: 0,
      life: (cfg && cfg.lifeSec) || 0.38,
      hitSet: new Set()
    });
  }

  function clearAll() {
    particles.length = 0;
    shockwaves.length = 0;
    afterimages.length = 0;
    waveProjectiles.length = 0;
    while (activePopups.length) {
      const p = activePopups.pop();
      if (p.el) p.el.remove();
    }
  }

  function update(dt, ctx) {
    const wg = getWorldGroup();

    // Update 3rd-hit Aero-Wave projectiles & route hits through centralized hitbox/damage
    for (let i = waveProjectiles.length - 1; i >= 0; i--) {
      const wp = waveProjectiles[i];
      wp.age += dt;
      if (wp.age >= wp.life) {
        wg.remove(wp.mesh);
        waveProjectiles.splice(i, 1);
        continue;
      }
      wp.x += wp.vx * dt;
      wp.z += wp.vz * dt;
      wp.mesh.position.set(wp.x, wp.y, wp.z);
      wp.mesh.scale.setScalar(1 + (wp.age / wp.life) * 0.45);
      if (ctx && ctx.hitbox) {
        ctx.hitbox.stepAeroWaveHits(wp, ctx);
      }
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.age += dt;
      if (p.age >= p.life) {
        wg.remove(p.mesh);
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
        wg.remove(sw.mesh);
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
        wg.remove(ai.mesh);
        afterimages.splice(i, 1);
        continue;
      }
      ai.mesh.material.opacity = (1 - ai.age / ai.life) * 0.4;
      ai.mesh.scale.multiplyScalar(0.95);
    }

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

  return {
    spawnPopup,
    flashScreen,
    spawnDebris,
    spawnShockwave,
    spawnAfterimage,
    spawnAeroWave,
    clearAll,
    update
  };
}
