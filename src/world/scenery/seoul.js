import { Tex, ensureTextures, glossyMat, buildStorefrontRow, buildParkedVanProp } from '../textures.js';

export default {
  id: 'seoul',
  build(scene, bounds, stageData) {
    ensureTextures();
    const grp = new THREE.Group();

    scene.background = new THREE.Color(0x151136);
    scene.fog = new THREE.FogExp2(0x1e1646, 0.0072);

    const skyBackdrop = new THREE.Mesh(
      new THREE.SphereGeometry(155, 24, 16),
      new THREE.MeshBasicMaterial({
        map: Tex.skySeoul,
        side: THREE.BackSide,
        fog: false,
        depthWrite: false
      })
    );
    skyBackdrop.position.set(45, 10, 0);
    grp.add(skyBackdrop);

    const minX = (bounds && bounds.minX) !== undefined ? bounds.minX : -10;
    const maxX = (bounds && bounds.maxX) !== undefined ? bounds.maxX : 112;
    const depthBand = (stageData && stageData.depthBand) || { minZ: -2.8, maxZ: 2.8 };
    const doorXs = (stageData && stageData.doors) || [12, 34, 58];

    // Storefront buildings up to Gwanghwamun open plaza (x < 72)
    const streetBounds = { minX, maxX: Math.min(maxX, 70) };
    const storefronts = buildStorefrontRow(streetBounds, depthBand, 'seoul', doorXs);
    grp.add(storefronts);
    grp.userData.doors = storefronts.userData.doors;

    ((stageData && stageData.vehicles) || [{ x: 23, z: depthBand.minZ - 0.9, colorHex: 0x991b1b }]).forEach((v) => {
      grp.add(buildParkedVanProp(v.x, v.z !== undefined ? v.z : depthBand.minZ - 0.9, v.colorHex || 0x991b1b));
    });

    // Skyline towers
    for (let x = minX - 18; x <= maxX + 24; x += 8.0) {
      const idx = Math.abs(Math.floor(x * 13));
      const h = 12 + (idx % 16);
      const w = 4.8 + (idx % 3) * 0.8;
      const baseTex = idx % 2 === 0 ? Tex.facadeSeoul : Tex.facadeTeal;
      const tClone = baseTex.clone();
      tClone.needsUpdate = true;
      tClone.repeat.set(1, Math.max(1, Math.round(h / 9)));
      const tower = new THREE.Mesh(
        new THREE.BoxGeometry(w, h, 5.0),
        new THREE.MeshStandardMaterial({
          map: tClone,
          roughness: 0.55,
          emissive: 0x2e1065,
          emissiveIntensity: 0.25
        })
      );
      tower.position.set(x, h * 0.5 - 2.5, -16.5 - (idx % 7));
      grp.add(tower);
    }

    // Gwanghwamun Gate landmark overlooking the boss plaza
    const gate = new THREE.Group();
    gate.position.set(92, 0, depthBand.minZ - 5.2);
    const stoneMat = new THREE.MeshStandardMaterial({ map: Tex.seoulStone, roughness: 0.68 });
    const wall = new THREE.Mesh(new THREE.BoxGeometry(26, 4.8, 3.2), stoneMat);
    wall.position.y = 2.4;
    gate.add(wall);

    [-5.2, 0, 5.2].forEach((ax, idx) => {
      const archW = idx === 1 ? 3.2 : 2.3;
      const archH = idx === 1 ? 3.3 : 2.6;
      const arch = new THREE.Mesh(new THREE.BoxGeometry(archW, archH, 3.4), new THREE.MeshBasicMaterial({ color: 0x090d16 }));
      arch.position.set(ax, archH * 0.5, 0);
      gate.add(arch);
    });

    const danRed = glossyMat(0xb91c1c);
    const danJade = glossyMat(0x047857);
    const roofSlate = glossyMat(0x1e293b);

    const tier1 = new THREE.Mesh(new THREE.BoxGeometry(16, 2.2, 3.0), danRed);
    tier1.position.y = 5.9;
    const trim1 = new THREE.Mesh(new THREE.BoxGeometry(16.6, 0.35, 3.3), danJade);
    trim1.position.y = 6.95;
    const roof1 = new THREE.Mesh(new THREE.ConeGeometry(12.0, 2.1, 4), roofSlate);
    roof1.rotation.y = Math.PI / 4;
    roof1.scale.set(1.15, 1, 0.38);
    roof1.position.y = 8.1;

    const tier2 = new THREE.Mesh(new THREE.BoxGeometry(11.5, 1.8, 2.5), danRed);
    tier2.position.y = 9.4;
    const roof2 = new THREE.Mesh(new THREE.ConeGeometry(9.0, 2.0, 4), roofSlate);
    roof2.rotation.y = Math.PI / 4;
    roof2.scale.set(1.15, 1, 0.36);
    roof2.position.y = 11.1;

    const plaque = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.0, 0.24), glossyMat(0xfef3c7));
    plaque.position.set(0, 9.5, 1.32);

    gate.add(tier1, trim1, roof1, tier2, roof2, plaque);
    grp.add(gate);

    // Namsan Seoul Tower in the background
    const namsan = new THREE.Group();
    namsan.position.set(48, 7, -28);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.85, 17, 12), glossyMat(0xe2e8f0));
    const pod = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 1.6, 2.3, 16), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
    pod.position.y = 5.2;
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.28, 6.5, 8), new THREE.MeshBasicMaterial({ color: 0xf43f5e }));
    spire.position.y = 11.0;
    namsan.add(mast, pod, spire);
    grp.add(namsan);

    // Traditional Cheongsa-chorong lanterns along the back curb
    for (let lx = minX + 4; lx <= maxX; lx += 11) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 3.5, 8), glossyMat(0x334155));
      post.position.set(lx, 1.75, depthBand.minZ - 0.35);
      const lanternTop = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
      lanternTop.position.set(lx, 3.4, depthBand.minZ - 0.1);
      const lanternBot = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.19, 0.4, 12), new THREE.MeshBasicMaterial({ color: 0x2563eb }));
      lanternBot.position.set(lx, 3.08, depthBand.minZ - 0.1);
      grp.add(post, lanternTop, lanternBot);
    }

    scene.add(grp);
    return grp;
  }
};
