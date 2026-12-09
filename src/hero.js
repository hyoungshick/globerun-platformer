// GlobeRun hero model, copied from hyoungshick/globerun src/03_textures_globe_mascots.js.
// buildHero() returns a THREE.Group (about 1.5 units tall, facing +Z). userData holds the parts
// used for animation: armL, armR, footL, footR, hornL/hornR (ears), scarfPivot, goggleGrp, faceMat.
// Faces: Hero.faces.normal / happy / hurt (CanvasTextures); swap faceMat.map to change expression.
const Hero = (() => {
    const allRiderRoots = [];
    function makePinkMascotFaceTexture(mood) {
      const c = document.createElement('canvas');
      c.width = 512; c.height = 256;
      const ctx = c.getContext('2d');
      // Sky-azure base coat (#38bdf8) with soft creamy-white lower cheek/muzzle mask (#fffbeb)
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(0, 0, 512, 256);
      ctx.fillStyle = '#fffbeb';
      ctx.beginPath();
      ctx.ellipse(256, 174, 122, 62, 0, 0, Math.PI * 2);
      ctx.fill();
      // Soft coral-peach cheek blushes
      ctx.fillStyle = 'rgba(251, 113, 133, 0.58)';
      ctx.beginPath(); ctx.ellipse(158, 156, 26, 13, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(354, 156, 26, 13, 0, 0, Math.PI * 2); ctx.fill();

      // Glossy dark-navy fennec button nose
      ctx.fillStyle = '#0f172a';
      ctx.beginPath(); ctx.ellipse(256, 136, 11, 7.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.beginPath(); ctx.ellipse(253, 134, 3.5, 2, 0, 0, Math.PI * 2); ctx.fill();

      if (mood === 'happy') {
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 10; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.arc(196, 118, 18, Math.PI * 1.12, Math.PI * 1.88, false);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(316, 118, 18, Math.PI * 1.12, Math.PI * 1.88, false);
        ctx.stroke();
        ctx.fillStyle = '#fb7185';
        ctx.lineWidth = 7;
        ctx.beginPath(); ctx.arc(256, 148, 21, 0, Math.PI, false); ctx.closePath(); ctx.fill(); ctx.stroke();
      } else if (mood === 'hurt') {
        ctx.fillStyle = 'rgba(100, 116, 139, 0.34)';
        ctx.beginPath(); ctx.ellipse(145, 92, 18, 8, -0.35, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(368, 166, 20, 9, 0.25, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#7dd3fc';
        ctx.beginPath(); ctx.ellipse(156, 136, 10, 15, -0.3, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(356, 136, 10, 15, 0.3, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 10; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(172, 98); ctx.lineTo(212, 118); ctx.lineTo(172, 138);
        ctx.moveTo(340, 98); ctx.lineTo(300, 118); ctx.lineTo(340, 138);
        ctx.stroke();
        ctx.lineWidth = 7.5;
        ctx.beginPath();
        ctx.moveTo(224, 160);
        ctx.quadraticCurveTo(236, 148, 248, 160);
        ctx.quadraticCurveTo(260, 172, 272, 160);
        ctx.quadraticCurveTo(284, 148, 292, 160);
        ctx.stroke();
      } else {
        // Big glossy eyes with a level, determined upper lid and short brows: brave but still round and cute.
        [[194, 1], [318, -1]].forEach(([ex, side]) => {
          const ey = 116;
          ctx.fillStyle = '#ffffff';
          ctx.beginPath(); ctx.ellipse(ex, ey, 25, 27, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#0f172a';
          ctx.beginPath(); ctx.ellipse(ex + side * 2, ey + 2, 19.5, 22, 0, 0, Math.PI * 2); ctx.fill();
          const ig = ctx.createRadialGradient(ex + side * 2, ey + 12, 2, ex + side * 2, ey + 8, 15);
          ig.addColorStop(0, '#38bdf8'); ig.addColorStop(1, 'rgba(30,58,138,0)');
          ctx.fillStyle = ig;
          ctx.beginPath(); ctx.ellipse(ex + side * 2, ey + 6, 15, 15, 0, 0, Math.PI * 2); ctx.fill();
          // upper lid: slightly lowered toward the nose
          ctx.fillStyle = '#38bdf8';
          ctx.beginPath();
          ctx.moveTo(ex - 32, ey - 34); ctx.lineTo(ex + 32, ey - 34);
          ctx.lineTo(ex + 32, ey - 18 + side * 5); ctx.lineTo(ex - 32, ey - 18 - side * 5);
          ctx.closePath(); ctx.fill();
          ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 6; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(ex - 25, ey - 18 - side * 4); ctx.lineTo(ex + 25, ey - 18 + side * 4); ctx.stroke();
          // sparkles
          ctx.fillStyle = '#ffffff';
          ctx.beginPath(); ctx.arc(ex - 6, ey - 4, 7, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.arc(ex + 7, ey + 11, 3.2, 0, Math.PI * 2); ctx.fill();
          // short brave brows
          ctx.lineWidth = 9;
          ctx.beginPath(); ctx.moveTo(ex - 19, ey - 43 - side * 3); ctx.lineTo(ex + 17, ey - 39 + side * 3); ctx.stroke();
        });
        // small confident smile
        ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 6.5; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(238, 150);
        ctx.quadraticCurveTo(247, 159, 256, 149);
        ctx.quadraticCurveTo(265, 159, 274, 150);
        ctx.stroke();
      }
      return new THREE.CanvasTexture(c);
    }

    function makeGlossyMat(hex, faceMap) {
      const Cls = THREE.MeshPhysicalMaterial || THREE.MeshStandardMaterial;
      const cfg = { color: faceMap ? 0xffffff : hex, map: faceMap || null, roughness: 0.20, metalness: 0.05 };
      if (THREE.MeshPhysicalMaterial) { cfg.clearcoat = 0.90; cfg.clearcoatRoughness = 0.10; }
      return new Cls(cfg);
    }

    function buildSinglePinkMascot() {
      const g = new THREE.Group();
      const creamGloss = makeGlossyMat(0xfffbeb);
      const innerEarMat = makeGlossyMat(0xfed7aa);
      const pinkFaceMat = makeGlossyMat(0xffffff, Tex.facePinkbean);
      const pinkPlainMat = makeGlossyMat(0x38bdf8);
      const goggleFrameMat = makeGlossyMat(0xfacc15);
      const strapMat = makeGlossyMat(0x1e293b);
      const goggleLensMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.75, roughness: 0.12 });

      // Chubby pear-shaped torso + large expressive fennec head
      const torso = new THREE.Mesh(new THREE.SphereGeometry(0.43, 22, 18), pinkPlainMat);
      torso.scale.set(0.96, 1.08, 0.90); torso.position.set(0, 0.42, 0);
      g.add(torso);

      const belly = new THREE.Mesh(new THREE.SphereGeometry(0.33, 18, 14), creamGloss);
      belly.scale.set(0.86, 0.96, 0.42); belly.position.set(0, 0.40, 0.31);
      g.add(belly);

      const bodyGeo = new THREE.SphereGeometry(0.49, 28, 22); bodyGeo.rotateY(-Math.PI / 2);
      const body = new THREE.Mesh(bodyGeo, pinkFaceMat);
      body.scale.set(1.08, 0.98, 0.98); body.position.set(0, 0.88, 0.04);
      g.add(body);

      // Racing goggles: leather strap around the head, chunky brass cups, tinted domed lenses with a glint.
      const goggleGrp = new THREE.Group();
      goggleGrp.position.set(0, 1.12, 0.0);
      goggleGrp.rotation.x = -0.30;
      const leatherMat = makeGlossyMat(0x7c2d12); leatherMat.roughness = 0.55; if (leatherMat.clearcoat !== undefined) leatherMat.clearcoat = 0.3;
      const brassMat = new THREE.MeshStandardMaterial({ color: 0xf2b83a, metalness: 0.85, roughness: 0.28 });
      const cupMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.5, roughness: 0.4 });
      const lensMat = new (THREE.MeshPhysicalMaterial || THREE.MeshStandardMaterial)({ color: 0xff9f1c, metalness: 0.2, roughness: 0.05, emissive: 0x7c2d12, emissiveIntensity: 0.25, clearcoat: 1, clearcoatRoughness: 0.03 });
      const glintMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 });
      const strap = new THREE.Mesh(new THREE.TorusGeometry(0.47, 0.05, 8, 40), leatherMat);
      strap.rotation.x = Math.PI / 2; strap.scale.set(1.06, 0.93, 1.25);
      goggleGrp.add(strap);
      const front = new THREE.Group(); front.position.set(0, 0.0, 0.43);
      const bridge = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.12, 8), brassMat);
      bridge.rotation.z = Math.PI / 2; bridge.position.z = 0.03;
      front.add(bridge);
      [-0.165, 0.165].forEach((gx) => {
        const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.13, 0.12, 20), cupMat);
        cup.rotation.x = Math.PI / 2; cup.position.set(gx, 0, 0.02);
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.036, 10, 24), brassMat);
        rim.position.set(gx, 0, 0.085);
        const lens = new THREE.Mesh(new THREE.SphereGeometry(0.135, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.32), lensMat);
        lens.rotation.x = Math.PI / 2; lens.position.set(gx, 0, 0.03);
        const glint = new THREE.Mesh(new THREE.CircleGeometry(0.03, 10), glintMat);
        glint.scale.set(1.6, 0.7, 1); glint.rotation.z = 0.6; glint.position.set(gx - 0.05, 0.05, 0.10);
        [0, 1, 2, 3].forEach((k) => {
          const a = Math.PI / 4 + k * Math.PI / 2;
          const rv = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 5), brassMat);
          rv.position.set(gx + Math.cos(a) * 0.15, Math.sin(a) * 0.15, 0.11);
          front.add(rv);
        });
        front.add(cup, rim, lens, glint);
      });
      goggleGrp.add(front);
      g.add(goggleGrp);

      // Expressive Rounded Aero-Fennec Fox Ears (outer sky-blue, warm apricot-cream inner ear pad; droop when Hearts drop!)
      function makeFennecEar(side) {
        const earG = new THREE.Group();
        const outer = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 14), pinkPlainMat);
        outer.scale.set(0.72, 1.48, 0.36);
        outer.position.y = 0.18;
        const inner = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 12), innerEarMat);
        inner.scale.set(0.68, 1.32, 0.28);
        inner.position.set(0, 0.17, 0.045);
        earG.add(outer, inner);
        earG.position.set(side * 0.34, 1.18, 0.02);
        earG.rotation.z = -side * 0.46;
        earG.rotation.y = -side * 0.18;
        return earG;
      }
      const hornL = makeFennecEar(-1);
      const hornR = makeFennecEar(1);
      g.add(hornL, hornR);

      // Fluffy Two-Tone Fennec Fox Tail (sky-blue base + creamy-white tip!)
      const tailPuff = new THREE.Group();
      tailPuff.position.set(0, 0.36, -0.38);
      const tailBase = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 12), pinkPlainMat);
      tailBase.scale.set(0.82, 0.88, 1.45); tailBase.position.set(0, 0.06, -0.14); tailBase.rotation.x = 0.42;
      const tailTip = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), creamGloss);
      tailTip.scale.set(0.78, 0.85, 1.10); tailTip.position.set(0, 0.16, -0.28); tailTip.rotation.x = 0.55;
      tailPuff.add(tailBase, tailTip);
      g.add(tailPuff);

      // 3D Crisscross Band-Aids (`🩹` — Shown when Hearts drop!)
      const bandMat = new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.65 });
      const padMat = new THREE.MeshStandardMaterial({ color: 0xfef9c3, roughness: 0.7 });
      function makeBandAid() {
        const ba = new THREE.Group();
        const strip1 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.075, 0.02), bandMat); strip1.rotation.z = 0.45;
        const strip2 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.075, 0.02), bandMat); strip2.rotation.z = -0.45;
        const pad = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.026), padMat);
        ba.add(strip1, strip2, pad);
        ba.visible = false;
        return ba;
      }
      const bandAid1 = makeBandAid();
      bandAid1.position.set(0.34, 0.66, 0.46); bandAid1.rotation.y = 0.58;
      const bandAid2 = makeBandAid();
      bandAid2.position.set(-0.28, 0.92, 0.44); bandAid2.rotation.y = -0.45;
      g.add(bandAid1, bandAid2);

      // 3D Orbiting Golden Dizzy Stars (`💫` — Spins above head at Low Hearts!)
      const dizzyCrown = new THREE.Group();
      dizzyCrown.position.set(0, 1.52, 0.0);
      const starMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
      const ringHalo = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.018, 8, 24).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.7 }));
      dizzyCrown.add(ringHalo);
      for (let s = 0; s < 3; s++) {
        const ang = (s / 3) * Math.PI * 2;
        const st = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), starMat);
        st.position.set(Math.cos(ang) * 0.42, 0, Math.sin(ang) * 0.42);
        dizzyCrown.add(st);
      }
      dizzyCrown.visible = false;
      g.add(dizzyCrown);

      const armL = new THREE.Group(); armL.position.set(-0.52, 0.68, 0.08);
      const mAL = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 12), pinkPlainMat);
      mAL.scale.set(0.75, 1.45, 0.85); mAL.position.y = -0.10;
      armL.add(mAL); armL.rotation.z = 0.55; armL.rotation.x = -0.55;
      const armR = new THREE.Group(); armR.position.set(0.52, 0.68, 0.08);
      armR.add(mAL.clone()); armR.rotation.z = -0.55; armR.rotation.x = -0.55;

      const footL = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), pinkPlainMat);
      footL.scale.set(0.9, 0.65, 1.25); footL.position.set(-0.26, 0.12, 0.14);
      const footR = footL.clone(); footR.position.x = 0.26;
      g.add(armL, armR, footL, footR);

      const scarfPivot = new THREE.Group();
      scarfPivot.position.set(0, 0.56, -0.36);
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.30, 0.055, 10, 20).rotateX(Math.PI / 2), makeGlossyMat(0xf97316)); collar.position.set(0, 0.06, 0.34);
      const sL = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.045, 0.52), makeGlossyMat(0xf97316)); sL.position.set(-0.09, -0.02, -0.22);
      const sR = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.045, 0.44), makeGlossyMat(0xfffbeb)); sR.position.set(0.09, -0.05, -0.18);
      scarfPivot.add(collar);
      scarfPivot.add(sL, sR);
      g.add(scarfPivot);

      g.userData = { faceMat: pinkFaceMat, armL, armR, footL, footR, scarfPivot, hornL, hornR, bandAid1, bandAid2, dizzyCrown, goggleGrp };
      return g;
    }

    // Rider limbs: tube arms and legs that run from the mascot's shoulders and hips to grip and
    // foot anchors on the mount (steering wheel, handlebar, reins, pedals, stirrups), so the
    // rider holds on and pedals instead of sitting on top like a figurine.
    const _limbUp = new THREE.Vector3(0, 1, 0), _limbA = new THREE.Vector3(), _limbB = new THREE.Vector3(), _limbD = new THREE.Vector3();
    function _makeLimb(mat, radius, endMat, endRadius) {
      const geo = new THREE.CylinderGeometry(radius, radius * 0.9, 1, 10); geo.translate(0, 0.5, 0);
      const tube = new THREE.Mesh(geo, mat), tube2 = new THREE.Mesh(geo, mat);
      const joint = new THREE.Mesh(new THREE.SphereGeometry(radius * 1.05, 10, 8), mat);
      const end = new THREE.Mesh(new THREE.SphereGeometry(endRadius, 12, 10), endMat);
      return { tube, tube2, joint, end };
    }
    function _placeTube(t, a, b) {
      _limbD.subVectors(b, a);
      const len = Math.max(0.02, _limbD.length());
      t.position.copy(a);
      t.quaternion.setFromUnitVectors(_limbUp, _limbD.multiplyScalar(1 / len));
      t.scale.set(1, len, 1);
    }
    const _limbK = new THREE.Vector3(), _limbBend = new THREE.Vector3();

    function createRiderCharacter(opts) {
      const o = opts || {};
      const root = new THREE.Group();
      const bouncePivot = new THREE.Group();
      root.add(bouncePivot);
      const pink = buildSinglePinkMascot();
      bouncePivot.add(pink);
      const scaleS = o.mascotScale || 1.0;
      bouncePivot.scale.setScalar(scaleS);
      const skin = makeGlossyMat(0x38bdf8);
      const glove = makeGlossyMat(0xffffff);
      const boot = makeGlossyMat(0x7c2d12);
      const limbs = {
        armL: _makeLimb(skin, 0.075, glove, 0.105), armR: _makeLimb(skin, 0.075, glove, 0.105),
        legL: _makeLimb(skin, 0.085, boot, 0.12), legR: _makeLimb(skin, 0.085, boot, 0.12)
      };
      Object.values(limbs).forEach((l) => { l.tube.visible = l.tube2.visible = l.joint.visible = l.end.visible = false; root.add(l.tube, l.tube2, l.joint, l.end); });
      root.userData = { bouncePivot, pink, baseScale: scaleS, scarfPivot: pink.userData.scarfPivot, limbs, anchors: null };
      allRiderRoots.push(root);
      return root;
    }

    function setRiderAnchors(rider, anchors) { rider.userData.anchors = anchors; }

    // Shoulder / hip points in the mascot's own space (before the bounce pivot scale).
    const RIDER_JOINTS = { armL: [-0.42, 0.74, 0.18], armR: [0.42, 0.74, 0.18], legL: [-0.24, 0.24, 0.08], legR: [0.24, 0.24, 0.08] };
    function updateRiderLimbs(rider, cheer) {
      const ud = rider.userData, an = ud.anchors;
      if (!an) return;
      const pud = ud.pink.userData;
      rider.updateMatrixWorld(true);
      Object.keys(ud.limbs).forEach((k) => {
        const l = ud.limbs[k], target = an[k], isArm = k[0] === 'a';
        const on = !!target && !(isArm && cheer);
        l.tube.visible = l.tube2.visible = l.joint.visible = l.end.visible = on;
        if (!on) return;
        const j = RIDER_JOINTS[k];
        ud.bouncePivot.localToWorld(_limbA.set(j[0], j[1], j[2]));
        rider.worldToLocal(_limbA);
        target.getWorldPosition(_limbB);
        rider.worldToLocal(_limbB);
        // Two segments with an elbow / knee: bend out and down for arms, forward and out for legs.
        const natural = (isArm ? 0.82 : 0.95) * (ud.baseScale || 1);
        const d = _limbA.distanceTo(_limbB);
        const bendAmt = d < natural ? Math.sqrt(Math.max(0, natural * natural - d * d)) * 0.5 : 0;
        const side = k[3] === 'L' ? -1 : 1;
        if (isArm) _limbBend.set(side * 0.7, -0.7, 0); else _limbBend.set(side * 0.35, 0, 0.94);
        _limbK.addVectors(_limbA, _limbB).multiplyScalar(0.5).addScaledVector(_limbBend.normalize(), bendAmt);
        _placeTube(l.tube, _limbA, _limbK);
        _placeTube(l.tube2, _limbK, _limbB);
        l.joint.position.copy(_limbK);
        l.end.position.copy(_limbB);
      });
      // The stubby mascot arms only show for the cheer pose; feet hide when legs reach the mount.
      pud.armL.visible = pud.armR.visible = !!cheer || !an.armL;
      pud.footL.visible = pud.footR.visible = !an.legL;
    }

    function _anchor(parent, x, y, z) { const a = new THREE.Object3D(); a.position.set(x, y, z); parent.add(a); return a; }

    // Updates Mascot Face (`Normal` / `Happy` / `Hurt >﹏<`), Band-Aids, Drooping Horns & Dizzy Stars!
    function syncMascotExpressionAndHeartDamage(isCheering, nowSec) {
      const hpRatio = (typeof app !== 'undefined' && app.maxHearts > 0) ? (app.hearts / app.maxHearts) : 1.0;
      const isWincing = (typeof app !== 'undefined' && app.hurtWinceTimer > 0);
      const isBruised = hpRatio < 0.99;
      const isBattered = hpRatio <= 0.55;
      const isCritical = hpRatio <= 0.36 || (typeof app !== 'undefined' && app.hearts <= 1.0);

      let targetTex = Tex.facePinkbean;
      if (isWincing || isBattered) targetTex = Tex.facePinkbeanHurt;
      else if (isCheering) targetTex = Tex.facePinkbeanHappy;

      allRiderRoots.forEach((r) => {
        const p = r.userData.pink;
        if (!p || !p.userData) return;
        const ud = p.userData;
        if (ud.faceMat && ud.faceMat.map !== targetTex) {
          ud.faceMat.map = targetTex;
          ud.faceMat.needsUpdate = true;
        }
        ud.bandAid1.visible = isBruised;
        ud.bandAid2.visible = isBattered;
        ud.dizzyCrown.visible = isCritical && app.mode === 'driving';
        if (ud.dizzyCrown.visible) {
          ud.dizzyCrown.rotation.y = (nowSec || 0) * 6.5;
          ud.dizzyCrown.rotation.z = Math.sin((nowSec || 0) * 5.0) * 0.16;
        }
        // Crooked drooping ear horns & tilted goggles as Hearts drop!
        ud.hornL.rotation.z = isBattered ? 0.92 : (isBruised ? 0.68 : 0.46);
        ud.hornR.rotation.z = isBattered ? -1.02 : (isBruised ? -0.52 : -0.46);
        ud.goggleGrp.rotation.z = isBattered ? 0.22 : (isBruised ? 0.09 : 0);
      });
    }

    const Tex = {};
    function ensureFaces() { if (Tex.facePinkbean) return; Tex.facePinkbean = makePinkMascotFaceTexture('normal'); Tex.facePinkbeanHappy = makePinkMascotFaceTexture('happy'); Tex.facePinkbeanHurt = makePinkMascotFaceTexture('hurt'); }
    return {
      build() { ensureFaces(); return buildSinglePinkMascot(); },
      get faces() { ensureFaces(); return { normal: Tex.facePinkbean, happy: Tex.facePinkbeanHappy, hurt: Tex.facePinkbeanHurt }; }
    };
})();
