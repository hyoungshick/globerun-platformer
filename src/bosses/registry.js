const registry = new Map();

export function registerBoss(mod) {
  if (mod && mod.id) registry.set(mod.id, mod);
  return mod;
}

export async function ensureBossModule(rawId) {
  const id = String(rawId || '').replaceAll('_', '-');
  if (!registry.has(id)) {
    const mod = await import(`./${id}.js`);
    registerBoss(mod.default);
  }
  return registry.get(id);
}

export function getBossModule(rawId) {
  const id = String(rawId || '').replaceAll('_', '-');
  return registry.get(id) || null;
}
