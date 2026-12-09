import { glossyMat, makeShadowDisc } from '../world/textures.js';

export function buildTrafficConeMesh() {
  const g = new THREE.Group();
  const orangeMat = glossyMat(0xf97316, { roughness: 0.26 });
  const whiteMat = glossyMat(0xffffff, { roughness: 0.22 });

  const base = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.07, 0.52), orangeMat);
  base.position.y = 0.035;
  base.castShadow = true;

  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.20, 0.72, 14), orangeMat);
  cone.position.y = 0.42;
  cone.castShadow = true;

  const stripe1 = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.11, 14), whiteMat);
  stripe1.position.y = 0.46;

  const stripe2 = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.088, 0.09, 14), whiteMat);
  stripe2.position.y = 0.62;

  g.add(base, cone, stripe1, stripe2);
  return g;
}

export function buildWeaponMesh(kind = 'traffic-cone') {
  if (kind === 'traffic-cone') return buildTrafficConeMesh();
  return buildTrafficConeMesh();
}

export function createWeaponPickup(ctx, spec) {
  const kind = spec.kind || spec.id || 'traffic-cone';
  const cfg = (ctx.data.items && ctx.data.items.weapons && ctx.data.items.weapons[kind]) || {
    nameKey: 'item.weapon.cone',
    damage: 24,
    throwDamage: 30,
    durability: 4,
    reach: 2.35
  };

  const z = ctx.belt.clampZ(spec.z !== undefined ? spec.z : 0, 0.3);
  const root = new THREE.Group();
  const model = buildWeaponMesh(kind);
  root.add(model);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.40, 0.50, 20).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0xfde047, side: THREE.DoubleSide })
  );
  ring.position.y = 0.03;
  root.add(ring);

  root.position.set(spec.x, 0, z);
  ctx.world.worldGroup.add(root);

  const shadow = makeShadowDisc(0.36);
  shadow.position.set(spec.x, 0.02, z);
  ctx.world.worldGroup.add(shadow);

  return {
    category: 'weapon',
    kind,
    cfg,
    durability: spec.durability !== undefined ? spec.durability : (cfg.durability || 4),
    x: spec.x,
    y: 0,
    z,
    alive: true,
    mesh: root,
    shadow
  };
}
