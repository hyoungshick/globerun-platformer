const cache = new Map();

export async function loadSceneryModule(theme = 'training') {
  const key = theme || 'training';
  if (!cache.has(key)) {
    const mod = await import(`./${key}.js`);
    cache.set(key, mod.default);
  }
  return cache.get(key);
}
