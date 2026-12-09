const SAVE_KEY = 'globerun_sidestory_save';
const LEGACY_KEYS = ['globerun_sidestory_action_v4', 'globerun_sidestory_action_v3'];
const CURRENT_VERSION = 1;

function defaultSave() {
  return {
    version: CURRENT_VERSION,
    lang: 'ko',
    scarfTheme: 0,
    stars: { 'test-room': 0, 'seoul-gwanghwamun': 0 },
    bestTime: {}
  };
}

function migrate(rawObj) {
  const base = defaultSave();
  if (!rawObj || typeof rawObj !== 'object') return base;
  base.lang = rawObj.lang === 'en' ? 'en' : 'ko';
  if (typeof rawObj.scarfTheme === 'number') base.scarfTheme = rawObj.scarfTheme;
  if (rawObj.stars && typeof rawObj.stars === 'object') {
    Object.assign(base.stars, rawObj.stars);
  }
  if (rawObj.bestTime && typeof rawObj.bestTime === 'object') {
    Object.assign(base.bestTime, rawObj.bestTime);
  }
  base.version = CURRENT_VERSION;
  return base;
}

export function createSaveStore() {
  let state = defaultSave();
  try {
    let raw = localStorage.getItem(SAVE_KEY);
    if (!raw) {
      for (const k of LEGACY_KEYS) {
        const legacy = localStorage.getItem(k);
        if (legacy) {
          raw = legacy;
          break;
        }
      }
    }
    if (raw) {
      state = migrate(JSON.parse(raw));
      localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    }
  } catch (_) {}

  function persist() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    } catch (_) {}
  }

  return {
    state,
    persist
  };
}
