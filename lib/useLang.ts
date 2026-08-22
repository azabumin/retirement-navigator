import { useEffect, useState } from 'react';

import { detectDefaultLang, resolveStrings } from './i18n';
import { loadLangPref, saveLangPref } from './langPref';
import type { Lang } from '../types';

// Shared across every screen so the language choice survives navigating between the hub
// and the calculator screens (each is a separate route/unmount, same lesson learned on the
// sibling apps: a language picked mid-session must not silently reset).
export function useLang() {
  const [lang, setLangState] = useState<Lang>(detectDefaultLang());

  useEffect(() => {
    loadLangPref().then((saved) => {
      if (saved) setLangState(saved);
    });
  }, []);

  function setLang(next: Lang) {
    setLangState(next);
    saveLangPref(next);
  }

  return { lang, setLang, t: resolveStrings(lang) };
}
