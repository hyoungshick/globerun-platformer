import { glossyMat, makeShadowDisc } from '../world/textures.js';

export function buildFoodMesh(id = 'tteokbokki') {
  const g = new THREE.Group();

  if (id === 'bento') {
    const tray = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.16, 0.46), glossyMat(0x1e293b));
    tray.position.y = 0.09;
    const rice = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.34), glossyMat(0xfffbeb));
    rice.position.set(-0.14, 0.16, 0);
    const cutlet = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.09, 0.34), glossyMat(0xf59e0b));
    cutlet.position.set(0.14, 0.16, 0);
    g.add(tray, rice, cutlet);
  } else {
    // Seoul spicy Tteokbokki street cup!
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.34, 14), glossyMat(0xfffbeb));
    cup.position.y = 0.17;
    cup.castShadow = true;
    const sauce = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.06, 14), glossyMat(0xef4444));
    sauce.position.y = 0.33;
    const cake1 = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.22, 8), glossyMat(0xf97316));
    cake1.position.set(-0.06, 0.38, 0.02);
    cake1.rotation.z = 0.35;
    const cake2 = cake1.clone();
    cake2.position.set(0.07, 0.39, -0.03);
    cake2.rotation.z = -0.32;
    g.add(cup, sauce, cake1, cake2);
  }

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.36, 0.46, 20).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0x4ade80, side: THREE.DoubleSide })
  );
  ring.position.y = 0.03;
  g.add(ring);

  return g;
}

export function createFoodPickup(ctx, spec) {
  const id = spec.id || 'tteokbokki';
  const cfg = (ctx.data.items && ctx.data.items.foods && ctx.data.items.foods[id]) || {
    nameKey: 'item.food.tteokbokki',
    heal: 35,
    score: 150
  };
  const z = ctx.belt.clampZ(spec.z !== undefined ? spec.z : 0, 0.3);
  const mesh = buildFoodMesh(id);
  mesh.position.set(spec.x, 0, z);
  ctx.world.worldGroup.add(mesh);

  const shadow = makeShadowDisc(0.34);
  shadow.position.set(spec.x, 0.02, z);
  ctx.world.worldGroup.add(shadow);

  return {
    category: 'food',
    id,
    cfg,
    x: spec.x,
    y: 0,
    z,
    alive: true,
    mesh,
    shadow
  };
}
