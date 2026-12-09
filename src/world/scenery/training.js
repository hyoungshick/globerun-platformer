import { Tex, ensureTextures, glossyMat } from '../textures.js';

export default {
  id: 'training',
  build(scene, bounds) {
    ensureTextures();
    const grp = new THREE.Group();

    scene.background = new THREE.Color(0x091936);
    scene.fog = new THREE.FogExp2(0x0d2247, 0.0082);

    const skyBackdrop = new THREE.Mesh(
      new THREE.SphereGeometry(155, 24, 16),
      new THREE.MeshBasicMaterial({
        map: Tex.skyTraining,
        side: THREE.BackSide,
        fog: false,
        depthWrite: false
      })
    );
    skyBackdrop.position.set(45, 10, 0);
    grp.add(skyBackdrop);

    const abyss = new THREE.Mesh(
      new THREE.PlaneGeometry(340, 200).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0x050e1f })
    );
    abyss.position.set(45, -5.5, 0);
    grp.add(abyss);

    const minX = (bounds && bounds.minX) || -14;
    const maxX = (bounds && bounds.maxX) || 100;
    for (let x = minX - 20; x <= maxX + 28; x += 7.0) {
      const idx = Math.abs(Math.floor(x * 13));
      const h = 11 + (idx % 17);
      const w = 4.5 + (idx % 3) * 0.8;
      const baseTex = idx % 2 === 0 ? Tex.facadeCyan : Tex.facadeTeal;
      const tClone = baseTex.clone();
      tClone.needsUpdate = true;
      tClone.repeat.set(1, Math.max(1, Math.round(h / 9)));
      const bMat = new THREE.MeshStandardMaterial({
        map: tClone,
        roughness: 0.55,
        emissive: 0x0c4a6e,
        emissiveIntensity: 0.25
      });
      const zOff = -16.0 - (idx % 8);
      const tower = new THREE.Mesh(new THREE.BoxGeometry(w, h, 5.2), bMat);
      tower.position.set(x, h / 2 - 4.5, zOff);
      grp.add(tower);

      const neonColors = [0x38bdf8, 0xfacc15, 0xf472b6];
      const sign = new THREE.Mesh(
        new THREE.BoxGeometry(w * 0.72, 0.45, 0.22),
        new THREE.MeshBasicMaterial({ color: neonColors[idx % 3] })
      );
      sign.position.set(x, h - 4.2, zOff + 2.7);
      grp.add(sign);
    }

    const backZ = ((bounds && bounds.minZ) || -9.2) - 0.15;
    const postMat = glossyMat(0x1e293b);
    const beamMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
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

    for (let bx = -2; bx <= 76; bx += 14) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 4.6, 10), glossyMat(0x334155));
      pole.position.set(bx, 2.2, -10.0);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.15, 0.9), glossyMat(0x475569));
      arm.position.set(bx, 4.45, -9.65);
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.22, 0.36), new THREE.MeshBasicMaterial({ color: 0x7dd3fc }));
      lamp.position.set(bx, 4.38, -9.3);
      grp.add(pole, arm, lamp);
    }

    scene.add(grp);
    return grp;
  }
};
