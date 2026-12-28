import { useCallback } from 'react';
import { useApp } from '@/store/app';
import { KN, KN_PATTERNS } from '@/data/kn';

export type Lang = 'en' | 'kn';
export const hasKannada = (s: string) => /[\u0C80-\u0CFF]/.test(s);

/**
 * English is the key. A phrase with no Kannada yet stays in English rather than
 * showing a code, so a missing translation is never a broken screen.
 * Variables go in braces: tr('{n} doses left', { n: 2 }).
 */
export function translate(lang: Lang, s: string, vars?: Record<string, string | number>): string {
  const out = lang === 'kn' ? KN[s] ?? pattern(s) ?? s : s;
  return vars ? out.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? '')) : out;
}

function pattern(s: string): string | undefined {
  for (const [re, out] of KN_PATTERNS) { const m = re.exec(s); if (m) return out.replace(/\{(\d)\}/g, (_, n: string) => KN[m[Number(n)]] ?? m[Number(n)] ?? ''); }
  return undefined;
}

/**
 * What a screen reader says for a button is often made of parts: "Yoga. Movement, breathing and rest".
 * The whole line first, then each part, so nothing is read out in English that is written in Kannada.
 */
export function spoken(lang: Lang, s: string): string {
  if (lang !== 'kn' || hasKannada(s)) return s;
  const whole = translate(lang, s);
  if (whole !== s) return whole;
  const cut = [/(\. )/, /( · |: )/, /(, )/].find((re) => re.test(s));
  return cut ? s.split(cut).map((x, i) => (i % 2 ? x : spoken(lang, x))).join('') : s;
}
export function useSpoken() {
  const lang = useApp((s) => s.prefs.language);
  return useCallback((s: string) => spoken(lang, s), [lang]);
}

export function useTr() {
  const lang = useApp((s) => s.prefs.language);
  return useCallback((s: string, vars?: Record<string, string | number>) => translate(lang, s, vars), [lang]);
}
