// Shared boss helpers for weak-point orbs, socket assignment, relocation, and cleanup.
export function buildWeakPointOrb() {
  const g = new THREE.Group();
  const core = new THREE.Mesh(
    new THREE.SphereGeometry(0.54, 16, 14),
    new THREE.MeshBasicMaterial({ color: 0xff2a55 })
  );
  const halo = new THREE.Mesh(
    new THREE.SphereGeometry(0.76, 16, 12),
    new THREE.MeshBasicMaterial({ color: 0xfb7185, transparent: true, opacity: 0.4 })
  );
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.84, 0.065, 8, 24),
    new THREE.MeshBasicMaterial({ color: 0xfef08a })
  );
  g.add(core, halo, ring);
  g.userData = { core, halo, ring };
  return g;
}

export function assignBossWeakPoints(boss, count, rand = Math.random) {
  if (!boss || !boss.mesh || !boss.mesh.userData.sockets) return;
  const sockets = boss.mesh.userData.sockets;
  const indices = sockets.map((_, idx) => idx);
  for (let i = indices.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = indices[i];
    indices[i] = indices[j];
    indices[j] = tmp;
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

export function relocateRemainingBossWeakPoints(boss, rand = Math.random) {
  if (!boss || !boss.mesh || !boss.mesh.userData.sockets) return;
  const sockets = boss.mesh.userData.sockets;
  const used = new Set();
  boss.wps.forEach((wp) => {
    if (!wp.alive) return;
    let next = Math.floor(rand() * sockets.length);
    let guard = 0;
    while ((used.has(next) || next === wp.socketIdx) && guard++ < 12) {
      next = (next + 1) % sockets.length;
    }
    used.add(next);
    wp.socketIdx = next;
    wp.orb.position.copy(sockets[next]);
  });
}

export function animateBossWeakPoints(boss, nowSec, dt) {
  const ud = boss.mesh.userData;
  boss.wps.forEach((wp) => {
    if (!wp.alive) return;
    wp.orb.userData.ring.rotation.x = nowSec * 3.6;
    wp.orb.userData.ring.rotation.y = nowSec * 2.5;
    wp.orb.scale.setScalar(1 + Math.sin(nowSec * 8.5) * 0.13);
  });

  if (boss.flashTimer > 0) {
    boss.flashTimer -= dt;
    if (ud.flashMat) {
      ud.flashMat.emissive.setHex(boss.flashTimer > 0 ? 0xffffff : 0x000000);
      ud.flashMat.emissiveIntensity = boss.flashTimer > 0 ? 0.55 : 0;
    }
  }
}

export function disposeBaseBoss(boss, ctx) {
  if (!boss) return;
  boss.dangerZone = null;
  const wg = ctx.world.worldGroup;
  if (boss.mesh) wg.remove(boss.mesh);
  if (boss.shadow) wg.remove(boss.shadow);
}
