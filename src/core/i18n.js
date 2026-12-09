export async function createI18n(initialLang = 'ko') {
  const [koRes, enRes] = await Promise.all([
    fetch('./data/strings/ko.json'),
    fetch('./data/strings/en.json')
  ]);
  const tables = {
    ko: await koRes.json(),
    en: await enRes.json()
  };

  let lang = initialLang === 'en' ? 'en' : 'ko';

  function t(key, vars) {
    const dict = tables[lang] || tables.ko;
    let str = dict[key] !== undefined ? dict[key] : (tables.ko[key] !== undefined ? tables.ko[key] : key);
    if (vars) {
      for (const [k, v] of Object.entries(vars)) {
        str = str.replaceAll(`{${k}}`, String(v));
      }
    }
    return str;
  }

  function setLang(nextLang) {
    lang = nextLang === 'en' ? 'en' : 'ko';
    return lang;
  }

  function getLang() {
    return lang;
  }

  return { t, setLang, getLang };
}
