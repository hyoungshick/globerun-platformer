import { glossyMat, makeShadowDisc } from '../world/textures.js';

export function buildBreakableMesh(kind = 'trash-can') {
  const root = new THREE.Group();
  let flashMat;

  if (kind === 'vending-machine') {
    flashMat = glossyMat(0xdc2626, { roughness: 0.28 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.68, 0.72), flashMat);
    body.position.y = 0.84;
    body.castShadow = true;

    const display = new THREE.Mesh(
      new THREE.BoxGeometry(0.72, 0.86, 0.08),
      new THREE.MeshBasicMaterial({ color: 0x7dd3fc })
    );
    display.position.set(-0.08, 1.05, 0.35);

    const slot = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 0.22, 0.08),
      glossyMat(0x0f172a)
    );
    slot.position.set(0, 0.30, 0.35);

    const panel = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.86, 0.08),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    panel.position.set(0.38, 1.05, 0.35);

    root.add(body, display, slot, panel);
  } else {
    // Default: metallic street trash-can
    flashMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.68, roughness: 0.32 });
    const can = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.33, 0.86, 14), flashMat);
    can.position.y = 0.43;
    can.castShadow = true;

    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(0.395, 0.395, 0.10, 14),
      glossyMat(0x38bdf8, { roughness: 0.3 })
    );
    band.position.y = 0.56;

    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.41, 0.41, 0.09, 14), flashMat);
    lid.position.y = 0.90;

    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.06, 0.06), flashMat);
    handle.position.y = 0.97;

    root.add(can, band, lid, handle);
  }

  root.userData = { flashMat };
  return root;
}

export function createBreakableInstance(ctx, spec) {
  const kind = spec.kind || 'trash-can';
  const cfg = (ctx.data.items && ctx.data.items.breakables && ctx.data.items.breakables[kind]) || {
    hp: 18,
    hitR: 0.62,
    height: 1.05,
    score: 80,
    debrisColors: [0x94a3b8, 0xcbd5e1, 0x38bdf8]
  };

  const mesh = buildBreakableMesh(kind);
  const z = ctx.belt.clampZ(spec.z !== undefined ? spec.z : -1.8, 0.25);
  mesh.position.set(spec.x, 0, z);
  ctx.world.worldGroup.add(mesh);

  const shadow = makeShadowDisc(kind === 'vending-machine' ? 0.72 : 0.48);
  shadow.position.set(spec.x, 0.02, z);
  ctx.world.worldGroup.add(shadow);

  return {
    kind,
    cfg,
    x: spec.x,
    y: 0,
    z,
    hp: cfg.hp,
    hitR: cfg.hitR || 0.62,
    drop: spec.drop || null,
    wobbleTimer: 0,
    alive: true,
    mesh,
    shadow
  };
}
