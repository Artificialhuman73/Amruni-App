/**
 * Stops words thrown at a person before they are posted. Swearing about your own day is fine, and so is
 * telling what somebody called you: this place is for that. So an insult counts only when it is aimed at
 * the reader, and only threats and slurs count wherever they stand.
 *
 * The server has the same rules (app/kindness.py). Change both, and the examples in tests/kind.test.ts.
 * A list like this can be got round, so reporting a post still matters.
 */
const F = 'f(?:u|v|\\*|#)?(?:c|\\*|#|k)*k';
const STRONG = `(?:mother${F}(?:er|a)s?|${F}(?:er|wit|face)s?|b(?:i|\\*)(?:t|\\*)ch(?:es)?|biatch|slut+s?|sl\\*t|whores?|wh\\*re|cunts?|c\\*nt|ass?holes?|a\\*+hole|dick ?heads?|pricks?|bastards?|wankers?|twats?|idiots?|morons?|imbeciles?|losers?|scum|pigs?)`;
const SOFT = '(?:stupid|dumb|ugly|disgusting|pathetic|worthless|useless|trash|garbage)';
const FILL = `(?:(?:all|just|really|so|too|very|bloody|damn|absolute|total|complete|little|old|fat|${SOFT}|${F}(?:ing|in|n)?)\\s+)`;
const START = '(?:^|[^a-z])'; const END = '(?![a-z])';

/** Wherever they stand. */
const ALWAYS = [
  `${F}\\s+(?:you|u|ya|yourself|urself|off)`, `${F}\\s+(?:your|ur)\\s+(?:mom|mum|mother|mama|amma|family|face|sister|life)`,
  `shut\\s+the\\s+${F}\\s+up`, 'stfu', 'gtfo', 'kys', '(?:go\\s+)?kill\\s+(?:yourself|urself|your\\s+self)', 'go\\s+(?:and\\s+)?die', '(?:hope|wish)\\s+(?:you|u)\\s+(?:die|get\\s+raped)',
  "i(?:'?ll|\\s+will|'?m\\s+gonna|\\s+am\\s+going\\s+to|'?m\\s+going\\s+to|\\s+want\\s+to|\\s+wanna)\\s+(?:kill|rape|murder)\\s+(?:you|u)",
  'n(?:i|\\*)gg(?:a|er)s?', 'fagg?ots?', 'trann(?:y|ies)', 'retards?',
  'ma+dar?\\s?cho+d', 'mader\\s?cho+d', 'be?he?n\\s?cho+d', 'bhosdi(?:ke|wale|ka)?', 'chuti?y[ae]s?', 'ga+ndu', 'haram(?:zad[aei]|khor)',
  'su+le\\s?mag(?:a|ane|ne)', 'bo+li\\s?mag(?:a|ane|ne)', 'ninn?\\s?amm?an',
];
const SCRIPT = ['मादरचोद', 'बहनचोद', 'भोसडी', 'चूतिया', 'गांडू', 'हरामज़ाद', 'हरामजाद', 'ಸೂಳೆಮಗ', 'ಸೂಳೆ ಮಗ', 'ಸೂಳೇಮಗ', 'ಬೋಳಿಮಗ', 'ಬೋಳಿ ಮಗ', 'ನಿನ್ನಮ್ಮನ್', 'ನಿನ್ ಅಮ್ಮನ್'];
/** Told as something that happened, these belong here. Thrown alone, they do not. */
const ALONE = `(?:${STRONG}|randi|kutti|kutiya|harami|su+le|रंडी|कुतिया|हरामी|ಸೂಳೆ)`;

const ALWAYS_RE = new RegExp(`${START}(?:${ALWAYS.join('|')})${END}`);
const ARE = "(?:you'?re|you\\s+are|you\\s+r|ur|u\\s+are|u\\s+r)";
const AIMED = new RegExp(`${START}(?:(?:you|u)\\s+${FILL}{0,3}|${ARE}\\s+(?:such\\s+)?(?:an?\\s+|the\\s+)?${FILL}{0,4})${STRONG}${END}`);
const AIMED_SOFT = new RegExp(`(?:^|([a-z']+)\\s+|[^a-z\\s]\\s*)${ARE}\\s+(?:such\\s+)?(?:an?\\s+)?${FILL}{0,3}${SOFT}${END}`, 'g');
const ALONE_RE = new RegExp(`(?:^|\\s)${ALONE}(?:$|\\s)`);
/** "You feel you are worthless" is care, not an insult. */
const TOLD = new Set(['feel', 'feels', 'feeling', 'felt', 'think', 'thinks', 'thinking', 'believe', 'say', 'says', 'said', 'saying', 'tell', 'tells', 'told', 'telling', 'like', 'that', 'if', 'when', 'because', 'whether', 'mean', 'means', 'you', 'me']);

function plain(text: string): string {
  return text.normalize('NFKC').toLowerCase().replace(/[’‘`]/g, "'").replace(/[\u200b-\u200d\ufeff]/g, '')
    .replace(/@/g, 'a').replace(/\$/g, 's').replace(/0/g, 'o').replace(/3/g, 'e').replace(/[1!](?=[a-z])/g, 'i')
    .replace(/([a-z])\1{2,}/g, '$1').replace(/\s+/g, ' ').trim();
}
/** "f u c k" and "f.u.c.k" are one word. */
const joined = (s: string) => s.replace(/(^|[^a-z])((?:[a-z][\s._-]+){2,}[a-z])(?![a-z])/g, (_, a: string, w: string) => a + w.replace(/[\s._-]+/g, ''));

function hurts(s: string): boolean {
  const t = s
    .replace(new RegExp(`(?:the|wt)\\s*${F}${END}`, 'g'), (m) => (m.startsWith('the') ? 'the' : ''))
    .replace(/(?:don't|dont|do not|never|not to|please don't)\s+(?:[a-z']+\s+){0,2}kill\s+(?:yourself|urself)/g, '');
  if (ALWAYS_RE.test(t) || new RegExp(`shut\\s+the\\s+${F}\\s+up`).test(s) || AIMED.test(t)) return true;
  if ([...t.matchAll(AIMED_SOFT)].some((m) => !TOLD.has(m[1] ?? ''))) return true;
  const bare = t.replace(/[.,!?;:"]+/g, ' ').replace(/\s+/g, ' ').trim();
  return bare.split(' ').length <= 2 && ALONE_RE.test(bare);
}
export function isUnkind(...parts: (string | null | undefined)[]): boolean {
  return parts.some((p) => {
    if (!p) return false;
    const s = plain(p);
    return SCRIPT.some((w) => s.includes(w.normalize('NFKC'))) || hurts(s) || hurts(joined(s));
  });
}
