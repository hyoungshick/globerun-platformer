import { glossyMat, makeOutlineMesh } from '../world/textures.js';

// Post-Hero.build() enhancements (src/hero.js stays 100% unmodified):
// - Scales hands & feet 1.3x, head slightly smaller (0.88x) so punches/kicks read cleanly in side view
// - Adds thin dark-navy BackSide silhouette outline
// - Attaches Bumper Knuckles (with weapon-grip mount) and Nitro Boots (with dynamic exhaust flames)
export function applyHeroSideStoryGear(heroModel) {
  const ud = heroModel.userData || {};

  // 1. Slightly smaller head (0.88x) + matching goggles/ears adjustment
  const headMesh = heroModel.children.find((c) => c.isMesh && c.material === ud.faceMat);
  if (headMesh) {
    headMesh.scale.multiplyScalar(0.88);
    headMesh.position.y = 0.85;
    const headOutline = makeOutlineMesh(headMesh.geometry, 1.045, 0x082f49);
    headMesh.add(headOutline);
  }
  if (ud.goggleGrp) {
    ud.goggleGrp.scale.setScalar(0.88);
    ud.goggleGrp.position.y = 1.05;
  }
  if (ud.hornL && ud.hornR) {
    ud.hornL.scale.setScalar(0.90);
    ud.hornR.scale.setScalar(0.90);
    ud.hornL.position.set(-0.30, 1.10, 0.02);
    ud.hornR.position.set(0.30, 1.10, 0.02);
  }

  // Thin silhouette outline on torso (children[0])
  const torsoMesh = heroModel.children[0];
  if (torsoMesh && torsoMesh.isMesh) {
    torsoMesh.add(makeOutlineMesh(torsoMesh.geometry, 1.05, 0x082f49));
  }

  // 2. Hands 1.3x bigger + Bumper Knuckles gauntlets
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.85, roughness: 0.18 });
  const bumperMat = glossyMat(0xf97316, { roughness: 0.22 });
  const studMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

  function buildBumperKnuckle(side) {
    const kGrp = new THREE.Group();
    kGrp.position.set(0, -0.20, 0.05);

    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.13, 0.11, 12), glossyMat(0x1e293b));
    cuff.position.y = 0.07;

    const shell = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.20, 0.26), bumperMat);
    shell.castShadow = true;

    const guardBar = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.08, 0.10), chromeMat);
    guardBar.position.set(0, -0.02, 0.12);

    [-0.065, 0.065].forEach((sx) => {
      const hl = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 6), studMat);
      hl.position.set(sx, 0.04, 0.13);
      kGrp.add(hl);
    });

    kGrp.add(cuff, shell, guardBar);
    kGrp.position.x = side * 0.01;
    return kGrp;
  }

  let weaponMount = null;
  [[-1, ud.armL], [1, ud.armR]].forEach(([side, arm]) => {
    if (!arm) return;
    arm.scale.setScalar(1.3);
    const armMesh = arm.children[0];
    if (armMesh && armMesh.isMesh) {
      armMesh.add(makeOutlineMesh(armMesh.geometry, 1.06, 0x082f49));
    }
    const knuckle = buildBumperKnuckle(side);
    arm.add(knuckle);
    if (side === 1) {
      weaponMount = new THREE.Group();
      weaponMount.position.set(0, -0.22, 0.14);
      arm.add(weaponMount);
    }
  });

  // 3. Feet 1.3x bigger + Nitro Boots with rear exhaust thrusters & dynamic flames
  const bootRed = glossyMat(0xe11d48, { roughness: 0.24 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.78, roughness: 0.25 });
  const flameOuterMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.88,
    depthWrite: false
  });
  const flameCoreMat = new THREE.MeshBasicMaterial({
    color: 0xfef08a,
    transparent: true,
    opacity: 0.95,
    depthWrite: false
  });

  const bootFlames = [];
  [ud.footL, ud.footR].forEach((foot) => {
    if (!foot) return;
    foot.scale.multiplyScalar(1.3);
    foot.add(makeOutlineMesh(foot.geometry, 1.06, 0x082f49));

    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.07, 0.30), chromeMat);
    sole.position.set(0, -0.09, 0.01);

    const toeCap = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.10, 0.14), bootRed);
    toeCap.position.set(0, -0.02, 0.10);

    const nozzle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.068, 0.13, 10).rotateX(Math.PI / 2),
      brassMat
    );
    nozzle.position.set(0, 0.01, -0.17);

    const flameGrp = new THREE.Group();
    flameGrp.position.set(0, 0.01, -0.24);
    const outerCone = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.34, 10).rotateX(-Math.PI / 2), flameOuterMat);
    outerCone.position.z = -0.14;
    const innerCone = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.22, 8).rotateX(-Math.PI / 2), flameCoreMat);
    innerCone.position.z = -0.10;
    flameGrp.add(outerCone, innerCone);
    flameGrp.visible = false;

    foot.add(sole, toeCap, nozzle, flameGrp);
    bootFlames.push(flameGrp);
  });

  function setNitroFlames(active, scale = 1.0, nowSec = 0) {
    const flicker = 0.85 + Math.sin(nowSec * 42) * 0.22;
    bootFlames.forEach((fg) => {
      fg.visible = !!active;
      if (active) {
        fg.scale.set(scale, scale, scale * flicker);
      }
    });
  }

  return {
    weaponMount,
    setNitroFlames
  };
}
