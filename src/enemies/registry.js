const registry = new Map();

export function registerEnemy(mod) {
  if (mod && mod.id) registry.set(mod.id, mod);
  return mod;
}

export async function ensureEnemyModule(rawId) {
  const id = String(rawId || '').replaceAll('_', '-');
  if (!registry.has(id)) {
    const mod = await import(`./${id}.js`);
    registerEnemy(mod.default);
  }
  return registry.get(id);
}

export function getEnemyModule(rawId) {
  const id = String(rawId || '').replaceAll('_', '-');
  return registry.get(id) || null;
}
