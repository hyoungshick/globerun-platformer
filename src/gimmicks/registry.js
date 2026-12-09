const registry = new Map();

export function registerGimmick(mod) {
  if (mod && mod.id) registry.set(mod.id, mod);
  return mod;
}

export async function ensureGimmickModule(rawId) {
  const id = String(rawId || '').replaceAll('_', '-');
  if (!registry.has(id)) {
    const mod = await import(`./${id}.js`);
    registerGimmick(mod.default);
  }
  return registry.get(id);
}

export function getGimmickModule(rawId) {
  const id = String(rawId || '').replaceAll('_', '-');
  return registry.get(id) || null;
}
