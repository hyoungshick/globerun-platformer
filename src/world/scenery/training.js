import { Tex, ensureTextures, glossyMat, buildStorefrontRow, buildParkedVanProp } from '../textures.js';

export default {
  id: 'training',
  build(scene, bounds, stageData) {
    ensureTextures();
    const grp = new THREE.Group();

    scene.background = new THREE.Color(0x0c162c);
    scene.fog = new THREE.FogExp2(0x111c36, 0.0075);

    const skyBackdrop = new THREE.Mesh(
      new THREE.SphereGeometry(155, 24, 16),
      new THREE.MeshBasicMaterial({
        map: Tex.skyTraining,
        side: THREE.BackSide,
        fog: false,
        depthWrite: false
      })
    );
    skyBackdrop.position.set(35, 10, 0);
    grp.add(skyBackdrop);

    const minX = (bounds && bounds.minX) !== undefined ? bounds.minX : -8;
    const maxX = (bounds && bounds.maxX) !== undefined ? bounds.maxX : 72;
    const depthBand = (stageData && stageData.depthBand) || { minZ: -2.8, maxZ: 2.8 };
    const doorXs = (stageData && stageData.doors) || [13, 33, 53];

    const storefronts = buildStorefrontRow(bounds, depthBand, 'training', doorXs);
    grp.add(storefronts);
    grp.userData.doors = storefronts.userData.doors;

    ((stageData && stageData.vehicles) || [{ x: 24, z: depthBand.minZ - 0.9 }]).forEach((v) => {
      grp.add(buildParkedVanProp(v.x, v.z !== undefined ? v.z : depthBand.minZ - 0.9, v.colorHex || 0x334155));
    });

    // Distant skyline silhouettes behind storefronts
    for (let x = minX - 18; x <= maxX + 24; x += 8.5) {
      const idx = Math.abs(Math.floor(x * 13));
      const h = 12 + (idx % 14);
      const w = 5.2 + (idx % 3) * 0.9;
      const baseTex = idx % 2 === 0 ? Tex.facadeCyan : Tex.facadeTeal;
      const tClone = baseTex.clone();
      tClone.needsUpdate = true;
      tClone.repeat.set(1, Math.max(1, Math.round(h / 9)));
      const tower = new THREE.Mesh(
        new THREE.BoxGeometry(w, h, 4.8),
        new THREE.MeshStandardMaterial({
          map: tClone,
          roughness: 0.6,
          emissive: 0x1e293b,
          emissiveIntensity: 0.22
        })
      );
      tower.position.set(x, h * 0.5 - 2.0, -14.5 - (idx % 6));
      grp.add(tower);
    }

    // Streetlights along the back curb
    for (let bx = minX + 4; bx <= maxX; bx += 12) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 4.3, 10), glossyMat(0x475569));
      pole.position.set(bx, 2.15, depthBand.minZ - 0.35);
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.18, 0.34), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
      lamp.position.set(bx, 4.25, depthBand.minZ + 0.05);
      grp.add(pole, lamp);
    }

    scene.add(grp);
    return grp;
  }
};
