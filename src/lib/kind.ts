import type { Held } from '@/services/endpoints';
import { RULES as R } from './kindRules';

/**
 * Stops four things before they are posted: insults and cruelty aimed at the reader, threats, hate against
 * any community, and sexual pestering. Swearing about your own day is fine, and so is telling what somebody
 * said or did to you: this place is for that.
 *
 * The server has the same check (app/kindness.py, with a copy of kindRules.ts). Change both; both must pass
 * tests/kind.json. No list catches everything, so reporting a post still matters.
 */
const START = '(?:^|[^a-z])'; const END = '(?![a-z])';
const any = (l: string[]) => `(?:${l.join('|')})`;
/** b**ch and wh*re: any letter after the first may be a star. */
const starred = (w: string) => w[0] + [...w.slice(1)].map((ch) => (ch === ' ' ? '\\s?' : `[${ch}*#]`)).join('');
const names = (l: string[]) => `(?:mother\\s?${R.f}(?:er|a)s?|${R.f}(?:er|wit|face|tard)s?|${any(l.map(starred))}(?:e?s)?)`;
const NOUN = names(R.nouns); const ADJ = any(R.adjectives.map((a) => a.replace(/ /g, '\\s+')));
const LIST: Record<string, string> = {
  F: R.f, NOUN, ADJ, KIN: any(R.kin), GROUP: any(R.groups), ARE: "(?:you'?re|you\\s+are|you\\s+r|ur|u\\s+are|u\\s+r|you\\s+(?:all|people|guys|lot|women|girls|men)\\s+are)",
  FILL: `(?:(?:${any(R.fill)}|stupid|dumb|ugly|disgusting|pathetic|worthless|useless|fat|${R.f}(?:ing|in|n)?)\\s+)`,
};
const make = (l: string[]) => l.map((p) => new RegExp((p[0] === '^' ? '' : START) + `(?:${p.replace(/\{([A-Z]+)\}/g, (_, k: string) => LIST[k])})` + END));
const AIMED = make(R.aimed); const HURTFUL = make(R.hurtful); const HATE = make(R.groupHate); const REPORTED = make(R.reported);
const AFTER = R.reportedAfter.map((p) => new RegExp(p));
const BARE = new RegExp(`(?:^|\\s)(?:${names(R.bare)}|${any(R.scriptBare)})(?:$|\\s)`);
const COMFORT = new RegExp(`${START}${R.comfort}(?:\\s+[a-z']+){0,3}\\s*$`);
const EXPLETIVE = new RegExp(`(?:the|wt)\\s*${R.f}${END}`, 'g');
const SHUT = new RegExp(`shut\\s+the\\s+${R.f}`);

function plain(text: string): string {
  return text.normalize('NFKC').toLowerCase().replace(/[’‘`]/g, "'").replace(/[“”]/g, '"').replace(/[\u200b-\u200d\ufeff]/g, '')
    .replace(/[a-z0-9@$!*#]*[a-z][a-z0-9@$!*#]*/g, (w) => w.replace(/!+$/, '').replace(/@/g, 'a').replace(/[$5]/g, 's').replace(/0/g, 'o').replace(/3/g, 'e').replace(/4/g, 'a').replace(/7/g, 't').replace(/[1!]/g, 'i') + (/!$/.test(w) ? '!' : ''))
    .replace(/([a-z])\1{2,}/g, '$1');
}
/** "f u c k" and "f.u.c.k" are one word. */
const joined = (s: string) => s.replace(/(^|[^a-z])((?:[a-z][\s._-]+){2,}[a-z])(?![a-z])/g, (_, a: string, w: string) => a + w.replace(/[\s._-]+/g, ''));

function hurts(sentence: string): boolean {
  const s = sentence.replace(/\s+/g, ' ').trim();
  if (!s) return false;
  // "What the fuck" is about the day, "shut the fuck up" is not.
  const t = SHUT.test(s) ? s : s.replace(EXPLETIVE, (m) => (m.startsWith('the') ? 'the' : '')).replace(/\s+/g, ' ').trim();
  const before = (at: number) => t.slice(0, at + 1);
  const quoted = (at: number) => AFTER.some((r) => r.test(t)) || REPORTED.some((r) => r.test(before(at)));
  const hit = (l: RegExp[], care: boolean) => l.some((r) => { const m = r.exec(t); return !!m && !quoted(m.index) && !(care && COMFORT.test(before(m.index))); });
  if (R.script.some((w) => t.includes(w.normalize('NFKC'))) && !quoted(t.length)) return true;
  if (hit(AIMED, false) || hit(HURTFUL, true) || hit(HATE, false)) return true;
  const bare = t.replace(/[,;:"]+/g, ' ').replace(/\s+/g, ' ').trim();
  return bare.split(' ').length <= 2 && BARE.test(bare);
}
const CARE = make(R.care);
/** Why something should not be posted, or null. Someone who may be in danger gets help, whatever else they wrote. */
export function holdFor(...parts: (string | null | undefined)[]): Held | null {
  const all = plain(parts.filter(Boolean).join('\n')).replace(/\s+/g, ' ');
  if (CARE.some((r) => r.test(all)) || R.careScript.some((w) => all.includes(w.normalize('NFKC')))) return 'care';
  return isUnkind(...parts) ? 'unkind' : null;
}
export function isUnkind(...parts: (string | null | undefined)[]): boolean {
  return parts.some((p) => {
    if (!p) return false;
    const s = plain(p);
    return [s, joined(s)].some((x) => x.split(/[.!?\n।]+/).some(hurts));
  });
}
