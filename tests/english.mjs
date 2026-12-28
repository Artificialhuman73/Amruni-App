// Finds the English a screen can show, by reading its source. Used by kannada-screens.test.ts, and by hand:
//   node --import ./tests/resolve.mjs tests/english.mjs [file ...]
import ts from 'typescript';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const PROPS = new Set(['label', 'title', 'intro', 'subtitle', 'placeholder', 'hint', 'body', 'message', 'text', 'desc', 'detail', 'action', 'accessibilityLabel', 'accessibilityHint', 'error', 'note', 'cta', 'eyebrow', 'heading', 'sub', 'empty', 'headline', 'caption', 'question', 't', 'd', 'why', 'name', 'blurb', 'tag', 'unit', 'suffix', 'prefix', 'helper', 'trailing', 'value']);
const CALLS = /^(tr|show|apiError|setError|say|fail)$/;
/** What `x` in a template can look like, so patterns with numbers and with names both get a try. */
export const SAMPLES = ['7', 'Asha', '₹500', '10:30 am', 's', '', 'days', 'minutes', 'week', ' (2)'];
const tries = (parts) => parts.length > 5 ? SAMPLES.map((x) => parts.join(x)) : parts.slice(1).reduce((all, p) => all.flatMap((a) => SAMPLES.map((x) => a + x + p)), [parts[0]]);

export function englishIn(file) {
  const sf = ts.createSourceFile(file, fs.readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const out = new Map();
  const add = (parts, node) => {
    const key = parts.map((p) => p ?? '{}').join('').replace(/\s+/g, ' ').trim();
    if (!/[A-Za-z]{2}/.test(key.replace(/\{\}/g, '')) || /^(#|https?:|\/|[a-z0-9_-]+$|rgba?\()/.test(key)) return;
    if (!out.has(key)) out.set(key, sf.getLineAndCharacterOfPosition(node.getStart()).line + 1);
  };
  const grab = (e) => {
    if (!e) return;
    if (ts.isStringLiteralLike(e)) add([e.text], e);
    else if (ts.isTemplateExpression(e)) add([e.head.text, ...e.templateSpans.flatMap((s) => [null, s.literal.text])], e);
    else if (ts.isConditionalExpression(e)) { grab(e.whenTrue); grab(e.whenFalse); }
    else if (ts.isBinaryExpression(e)) { if (e.operatorToken.kind !== ts.SyntaxKind.EqualsEqualsEqualsToken && e.operatorToken.kind !== ts.SyntaxKind.ExclamationEqualsEqualsToken) { grab(e.left); grab(e.right); } }
    else if (ts.isParenthesizedExpression(e) || ts.isAsExpression(e)) grab(e.expression);
    else if (ts.isJsxExpression(e)) grab(e.expression);
  };
  const visit = (n) => {
    if (ts.isJsxElement(n) && /(Text|Label|Note)$/.test(n.openingElement.tagName.getText())) {
      const kids = n.children.filter((c) => !(ts.isJsxText(c) && c.containsOnlyTriviaWhiteSpaces));
      const plain = kids.every((c) => ts.isJsxText(c) || (ts.isJsxExpression(c) && !(c.expression && /</.test(c.expression.getText()))));
      if (kids.length > 1 && plain) add(kids.map((c) => (ts.isJsxText(c) ? c.text : c.expression && ts.isStringLiteralLike(c.expression) ? c.expression.text : null)), n);
      else for (const c of kids) { if (ts.isJsxText(c)) add([c.text], c); else grab(c); }
    } else if (ts.isJsxText(n) && !n.containsOnlyTriviaWhiteSpaces && !/(Text|Label|Note)$/.test(n.parent.openingElement?.tagName.getText() ?? '')) add([n.text], n);
    if (ts.isJsxAttribute(n) && PROPS.has(n.name.getText())) grab(n.initializer);
    if (ts.isPropertyAssignment(n) && PROPS.has(n.name.getText())) grab(n.initializer);
    if (ts.isCallExpression(n)) { const f = ts.isPropertyAccessExpression(n.expression) ? n.expression.name.text : n.expression.getText(); if (CALLS.test(f)) n.arguments.forEach(grab); }
    ts.forEachChild(n, visit);
  };
  visit(sf);
  return out;
}

const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : /\.tsx$/.test(e.name) ? [path.join(d, e.name)] : []));
export const screens = () => [...walk('app'), ...walk('src/features'), ...walk('src/ui')];

/** Lines of one file with no Kannada, as [line number, text]. */
export async function missingIn(file) {
  const { KN, KN_PATTERNS } = await import('../src/data/kn.ts');
  const has = (s) => KN[s] || KN_PATTERNS.some(([re]) => re.test(s));
  return [...englishIn(file)].filter(([s]) => !has(s) && !(s.includes('{}') && tries(s.split('{}')).some(has))).map(([s, l]) => [l, s]);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const files = process.argv.slice(2).length ? process.argv.slice(2) : screens();
  let total = 0;
  for (const f of files) { const m = await missingIn(f); total += m.length; if (m.length) console.log(`${f} (${m.length})\n${m.map(([l, s]) => `  ${l}: ${s}`).join('\n')}`); }
  console.log(`missing: ${total}`);
}
