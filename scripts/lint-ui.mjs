#!/usr/bin/env node
/**
 * Goat UI gate — the deterministic half of docs/design-review.md.
 *
 * The visual half needs eyes on screenshots. This half needs nobody: it fails
 * on the four things that rot a design system silently, and it is cheap enough
 * to run on every verify.
 *
 * Rules:
 *   R1  No hex colour literal outside the token file.
 *   R2  No SQLite or Drizzle import inside the UI roots.
 *   R3  No raw numeric geometry in a style declaration (0 is allowed).
 *   R4  Every Pressable carries accessibilityRole, accessibilityLabel and testID.
 */
import fs from 'node:fs';
import path from 'node:path';

const UI_ROOTS = ['src/ui', 'src/features', 'app'];

const HEX = /#[0-9A-Fa-f]{3,8}\b/;
const DATA_IMPORT = /from ['"](?:expo-sqlite|drizzle-orm)(?:['"/])/;
const GEOMETRY =
  /\b(borderRadius|borderWidth|borderTopWidth|borderBottomWidth|borderLeftWidth|borderRightWidth|gap|rowGap|columnGap|padding|paddingTop|paddingBottom|paddingLeft|paddingRight|paddingHorizontal|paddingVertical|margin|marginTop|marginBottom|marginLeft|marginRight|marginHorizontal|marginVertical|height|width|minHeight|minWidth|maxHeight|maxWidth|top|bottom|left|right):\s*(\d+(?:\.\d+)?)\b/g;

function collect(dir, out) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const next = path.join(dir, entry.name);
    if (entry.isDirectory()) collect(next, out);
    else if (/\.tsx?$/.test(entry.name) && !entry.name.endsWith('.d.ts')) out.push(next);
  }
  return out;
}

function lineOf(source, index) {
  return source.slice(0, index).split('\n').length;
}

const violations = [];

for (const file of UI_ROOTS.flatMap((root) => collect(root, []))) {
  const source = fs.readFileSync(file, 'utf8');

  const hexMatch = source.match(HEX);
  if (hexMatch) {
    violations.push({
      rule: 'R1',
      file,
      line: lineOf(source, hexMatch.index),
      message: `hex colour ${hexMatch[0]} — import a token from @/ui/theme`,
    });
  }

  const dataMatch = source.match(DATA_IMPORT);
  if (dataMatch) {
    violations.push({
      rule: 'R2',
      file,
      line: lineOf(source, dataMatch.index),
      message: 'SQLite/Drizzle imported in the UI — consume a repository interface',
    });
  }

  for (const match of source.matchAll(GEOMETRY)) {
    const value = Number(match[2]);
    if (value === 0) continue;
    violations.push({
      rule: 'R3',
      file,
      line: lineOf(source, match.index),
      message: `${match[1]}: ${match[2]} — use a token from @/ui/theme (space, size, radius)`,
    });
  }

  const pressables = source.match(/<Pressable\b/g) ?? [];
  if (pressables.length > 0) {
    const counts = {
      accessibilityRole: (source.match(/accessibilityRole=/g) ?? []).length,
      accessibilityLabel: (source.match(/accessibilityLabel=/g) ?? []).length,
      testID: (source.match(/testID=/g) ?? []).length,
    };
    for (const [attribute, count] of Object.entries(counts)) {
      if (count < pressables.length) {
        violations.push({
          rule: 'R4',
          file,
          line: 1,
          message: `${pressables.length} Pressable, ${count} ${attribute} — every one needs a role, a Spanish label and a kebab-case testID`,
        });
      }
    }
  }
}

if (violations.length === 0) {
  console.log('UI gate: clean.');
  process.exit(0);
}

console.error(`UI gate: ${violations.length} violation(s).\n`);
for (const v of violations) {
  console.error(`  ${v.rule} ${v.file}:${v.line}  ${v.message}`);
}
console.error('\nSee docs/design-review.md for the reason behind each rule.');
process.exit(1);
