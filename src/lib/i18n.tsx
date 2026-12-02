import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { dict, type DictKey } from "./i18n-dict";
import { enumLabels } from "./i18n-dict-p2";
import { p3 } from "./i18n-dict-p3";
import { p4 } from "./i18n-dict-p4";

export type Lang = "zh" | "en";
const Ctx = createContext<{ lang: Lang; setLang: (l: Lang) => void; t: (k: DictKey) => string; tr: (k: string, vars?: Record<string, string | number>) => string } | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("zh");
  useEffect(() => {
    const saved = window.localStorage.getItem("la-lang");
    if (saved === "en" || saved === "zh") setLangState(saved);
  }, []);
  useEffect(() => {
    document.documentElement.lang = lang === "zh" ? "zh-CN" : "en";
  }, [lang]);
  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    window.localStorage.setItem("la-lang", l);
  }, []);
  const t = useCallback((k: DictKey) => dict[k][lang], [lang]);
  /** Loose lookup for enum labels and templated strings; falls back to the raw key's last segment. */
  const tr = useCallback((k: string, vars?: Record<string, string | number>) => {
    const e = (dict as Record<string, { zh: string; en: string }>)[k] ?? enumLabels[k] ?? p3[k] ?? p4[k];
    let s = e ? e[lang] : k.slice(k.indexOf(".") + 1);
    if (vars) for (const [n, v] of Object.entries(vars)) s = s.replace(`{${n}}`, String(v));
    return s;
  }, [lang]);
  return <Ctx.Provider value={{ lang, setLang, t, tr }}>{children}</Ctx.Provider>;
}

export function useI18n() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useI18n must be used inside I18nProvider");
  return v;
}
