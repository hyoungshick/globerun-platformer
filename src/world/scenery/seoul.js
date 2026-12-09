import { Tex, ensureTextures, glossyMat } from '../textures.js';

export default {
  id: 'seoul',
  build(scene, bounds) {
    ensureTextures();
    const grp = new THREE.Group();

    scene.background = new THREE.Color(0x151136);
    scene.fog = new THREE.FogExp2(0x1e1646, 0.0082);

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

    const abyss = new THREE.Mesh(
      new THREE.PlaneGeometry(340, 200).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0x0b0a20 })
    );
    abyss.position.set(45, -5.5, 0);
    grp.add(abyss);

    const minX = (bounds && bounds.minX) || -14;
    const maxX = (bounds && bounds.maxX) || 100;
    for (let x = minX - 20; x <= maxX + 28; x += 7.0) {
      const idx = Math.abs(Math.floor(x * 13));
      const h = 11 + (idx % 17);
      const w = 4.5 + (idx % 3) * 0.8;
      const baseTex = idx % 2 === 0 ? Tex.facadeSeoul : Tex.facadeTeal;
      const tClone = baseTex.clone();
      tClone.needsUpdate = true;
      tClone.repeat.set(1, Math.max(1, Math.round(h / 9)));
      const bMat = new THREE.MeshStandardMaterial({
        map: tClone,
        roughness: 0.55,
        emissive: 0x2e1065,
        emissiveIntensity: 0.25
      });
      const zOff = -16.0 - (idx % 8);
      const tower = new THREE.Mesh(new THREE.BoxGeometry(w, h, 5.2), bMat);
      tower.position.set(x, h / 2 - 4.5, zOff);
      grp.add(tower);

      const neonColors = [0xf43f5e, 0xfacc15, 0x38bdf8];
      const sign = new THREE.Mesh(
        new THREE.BoxGeometry(w * 0.72, 0.45, 0.22),
        new THREE.MeshBasicMaterial({ color: neonColors[idx % 3] })
      );
      sign.position.set(x, h - 4.2, zOff + 2.7);
      grp.add(sign);
    }

    const backZ = ((bounds && bounds.minZ) || -10.2) - 0.15;
    const postMat = glossyMat(0x78350f);
    const beamMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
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

    scene.add(grp);
    return grp;
  }
};
