import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const ROOT = process.cwd();
const SKIP_DIRECTORIES = new Set(['.git', 'node_modules', 'dist', 'coverage', 'data']);
const TEXT_EXTENSIONS = new Set(['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs', '.css', '.html', '.json', '.md', '.yml', '.yaml']);
const SPECIAL_FILES = new Set(['.env.example', '.editorconfig']);

const MOJIBAKE_SEQUENCES = [
  ['corrupted box drawing', '\u00e2\u201d\u20ac'],
  ['corrupted double box drawing', '\u00e2\u2022\u0090'],
  ['corrupted rupee sign', '\u00e2\u201a\u00b9'],
  ['corrupted middle dot', '\u00c2\u00b7'],
  ['corrupted em dash', '\u00e2\u20ac\u201d'],
  ['corrupted en dash', '\u00e2\u20ac\u201c'],
  ['corrupted ellipsis', '\u00e2\u20ac\u00a6'],
  ['corrupted right quote', '\u00e2\u20ac\u2122'],
  ['corrupted bullet', '\u00e2\u20ac\u00a2'],
  ['corrupted check mark', '\u00e2\u0153\u201c'],
  ['corrupted cross mark', '\u00e2\u0153\u2022'],
  ['corrupted minus sign', '\u00e2\u02c6\u2019'],
  ['corrupted party emoji', '\u00f0\u0178\u017d\u2030'],
  ['corrupted house emoji', '\u00f0\u0178\u008f\u00a0'],
  ['corrupted office emoji', '\u00f0\u0178\u008f\u00a2'],
  ['corrupted copyright sign', '\u00c2\u00a9'],
  ['corrupted heart symbol', '\u00e2\u2122\u00a1'],
  ['corrupted star symbol', '\u00e2\u02dc\u2026'],
  ['corrupted info symbol', '\u00e2\u201e\u00b9'],
  ['corrupted variation selector', '\u00ef\u00b8\u008f'],
];

const problems = [];

function isTextFile(filePath) {
  const base = path.basename(filePath);
  if (SPECIAL_FILES.has(base)) return true;
  return TEXT_EXTENSIONS.has(path.extname(filePath).toLowerCase());
}

function scanFile(filePath) {
  const content = fs.readFileSync(filePath, 'utf8');
  const relativePath = path.relative(ROOT, filePath);

  if (content.charCodeAt(0) === 0xfeff) {
    problems.push({ file: relativePath, line: 1, column: 1, label: 'UTF-8 BOM' });
  }

  const lines = content.split(/\r?\n/);
  lines.forEach((line, lineIndex) => {
    for (const [label, sequence] of MOJIBAKE_SEQUENCES) {
      let columnIndex = line.indexOf(sequence);
      while (columnIndex !== -1) {
        problems.push({ file: relativePath, line: lineIndex + 1, column: columnIndex + 1, label });
        columnIndex = line.indexOf(sequence, columnIndex + sequence.length);
      }
    }
    if (line.includes('\ufffd')) {
      problems.push({ file: relativePath, line: lineIndex + 1, column: line.indexOf('\ufffd') + 1, label: 'Unicode replacement character' });
    }
  });
}

function walk(directory) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (SKIP_DIRECTORIES.has(entry.name)) continue;
      walk(path.join(directory, entry.name));
      continue;
    }
    const filePath = path.join(directory, entry.name);
    if (isTextFile(filePath)) scanFile(filePath);
  }
}

walk(ROOT);

if (problems.length > 0) {
  console.error(`Found ${problems.length} mojibake or encoding issue(s):`);
  for (const problem of problems.slice(0, 200)) {
    console.error(`- ${problem.file}:${problem.line}:${problem.column} ${problem.label}`);
  }
  if (problems.length > 200) console.error(`...and ${problems.length - 200} more.`);
  process.exit(1);
}

console.log('No mojibake or encoding issues found.');
