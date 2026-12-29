import { useCallback } from 'react';
import { useApp } from '@/store/app';
import { spoken, translate } from './words';

export { hasKannada, spoken, translate, type Lang } from './words';

export function useSpoken() {
  const lang = useApp((s) => s.prefs.language);
  return useCallback((s: string) => spoken(lang, s), [lang]);
}

export function useTr() {
  const lang = useApp((s) => s.prefs.language);
  return useCallback((s: string, vars?: Record<string, string | number>) => translate(lang, s, vars), [lang]);
}
