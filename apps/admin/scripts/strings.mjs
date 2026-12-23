/* Collects every L('ar', 'fr', 'en') call of the mobile app, so the panel lists real interface strings. */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
const src = fileURLToPath(new URL('../../mobile/src', import.meta.url)); const out = new Map();
for (const f of readdirSync(src, { recursive: true })) {
  if (!/\.tsx?$/.test(f) || /__tests__/.test(f)) continue; const sf = ts.createSourceFile(f, readFileSync(join(src, f), 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const visit = (n) => { if (ts.isCallExpression(n) && ['L', 'translate'].includes(n.expression.getText())) { const a = n.arguments.slice(-3); if (a.length === 3 && a.every(ts.isStringLiteralLike)) out.set(a[2].text, a.map((x) => x.text)); } ts.forEachChild(n, visit); }; visit(sf);
}
const rows = [...out.values()].sort((a, b) => (a[2] < b[2] ? -1 : 1)); if (rows.length < 100) throw new Error('String extraction failed'); writeFileSync(new URL('../src/strings.json', import.meta.url), JSON.stringify(rows)); console.log(`${rows.length} interface strings`);
