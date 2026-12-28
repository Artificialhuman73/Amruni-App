import { useCallback } from 'react';
import { useApp } from '@/store/app';
import { KN } from '@/data/kn';

export type Lang = 'en' | 'kn';
export const hasKannada = (s: string) => /[\u0C80-\u0CFF]/.test(s);

/**
 * English is the key. A phrase with no Kannada yet stays in English rather than
 * showing a code, so a missing translation is never a broken screen.
 * Variables go in braces: tr('{n} doses left', { n: 2 }).
 */
export function translate(lang: Lang, s: string, vars?: Record<string, string | number>): string {
  const out = lang === 'kn' ? KN[s] ?? s : s;
  return vars ? out.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? '')) : out;
}

export function useTr() {
  const lang = useApp((s) => s.prefs.language);
  return useCallback((s: string, vars?: Record<string, string | number>) => translate(lang, s, vars), [lang]);
}
