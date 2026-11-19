#!/usr/bin/env node
// Codebase map: what already exists, so "reuse first" costs no search.
//
// Lists the top-level classes, functions and exports of the project's source files, one line per
// folder, inside a character budget. No model, no dependencies: `git ls-files` (or a short directory
// walk) plus a regex per language. Tests, generated and vendored files are skipped; shared code
// (widgets, utils, services, repositories...) is listed first when the budget is tight.
// Regex, not a parser: nested or dynamic definitions are missed.
//
// Usage: node codebase-map.js [project root]   (budget: CODEBASE_MAP_CHARS, default 3000)
// Adapted from ponytail's hooks/ponytail-map.js: Copyright (c) 2026 DietrichGebert, MIT License.

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const BUDGET = Number(process.env.CODEBASE_MAP_CHARS || 3000);
const MAX_FILES = 4000;
const SRC = /\.(py|js|jsx|mjs|cjs|ts|tsx|go|rs|rb|java|kt|php|swift|cs|dart)$/;
const SKIP_DIR = /(^|\/)(node_modules|\.git|\.dart_tool|dist|build|out|vendor|venv|\.venv|__pycache__|coverage|\.next|target|Pods|migrations|versions|fixtures|tests?|__tests__|spec|integration_test)(\/|$)/;
const SKIP_FILE = /(^|\/)(test_[^/]*|[^/]*(_test|\.test|\.spec|\.gen|\.min|\.d|\.g|\.freezed|\.chopper|\.gr|\.mocks|\.steps)\.[a-z]+)$/;
const NAME = /^(?:type\s+)?(?:[\w$]+\s+as\s+)?([A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)?)$/;
const SAFE_PATH = /^[\w.@+$()[\]\/-]+$/;
const SHARED = /(util|helper|common|shared|service|component|widget|hook|core|model|schema|api|repositor|provider|extension)/i;

const PATTERNS = {
  py: [/^(?:async\s+)?def\s+([A-Za-z]\w*)/gm, /^class\s+([A-Za-z]\w*)/gm],
  js: [/^export\s+(?:default\s+)?(?:async\s+)?(?:function\*?|class|const|let|var|interface|type|enum)\s+([A-Za-z_$][\w$]*)/gm,
       /^export\s*\{([^}]*)\}/gm, /^module\.exports\s*=\s*\{([^}]*)\}/gm],
  go: [/^func\s+(?:\([^)]*\)\s*)?([A-Z]\w*)/gm, /^type\s+([A-Z]\w*)/gm],
  rs: [/^pub\s+(?:async\s+)?(?:fn|struct|enum|trait|type)\s+(\w+)/gm],
  rb: [/^\s*(?:def|class|module)\s+([A-Za-z][\w.]*)/gm],
  jvm: [/^\s*(?:(?:public|internal|static|final|abstract|open|data|sealed|enum|annotation)\s+)*(?:class|interface|enum|record|object)\s+(\w+)/gm],
  // Dart: only column-0 declarations are top level; names starting with _ are private and skipped below.
  dart: [/^(?:(?:abstract|sealed|base|final|interface|mixin)\s+)*(?:class|enum|mixin|typedef)\s+([A-Za-z]\w*)/gm,
         /^extension\s+([A-Za-z]\w*)\s+on\b/gm,
         /^(?!(?:import|export|part|library|return|class|enum|mixin|typedef|extension)\b)[A-Za-z][\w<>?, ]*?\s+([A-Za-z]\w*)\s*(?:<[^>()]*>)?\s*\(/gm,
         /^(?:final|const|var|late\s+final)\s+(?:[\w<>?, ]+\s+)?([A-Za-z]\w*)\s*=/gm],
};
const LANG = { py: 'py', js: 'js', jsx: 'js', mjs: 'js', cjs: 'js', ts: 'js', tsx: 'js', go: 'go', rs: 'rs',
               rb: 'rb', java: 'jvm', kt: 'jvm', swift: 'jvm', cs: 'jvm', php: 'jvm', dart: 'dart' };

function listFiles(root) {
  try {
    // 64 MiB: in repos with many tracked files `git ls-files` overflows Node's 1 MiB default, and the
    // catch below would read that as "not a git repo" and fall back to a walk that ignores .gitignore.
    const tracked = execFileSync('git', ['ls-files'], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 3000, maxBuffer: 64 * 1024 * 1024 })
      .split('\n').filter(Boolean).slice(0, MAX_FILES * 5);
    if (tracked.length) return tracked;
  } catch (e) { /* not a git repo: walk below */ }
  // No git, or an untracked folder inside a parent repo (git ls-files is then empty, not an error).
  const out = [];
  (function walk(dir, depth) {
    if (depth > 6 || out.length > MAX_FILES * 5) return;
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      if (ent.name.startsWith('.')) continue;
      const rel = path.relative(root, path.join(dir, ent.name)).replace(/\\/g, '/');
      if (ent.isDirectory()) { if (!SKIP_DIR.test(rel + '/')) walk(path.join(dir, ent.name), depth + 1); }
      else out.push(rel);
    }
  })(root, 0);
  return out;
}

function namesIn(file, text) {
  const lang = LANG[path.extname(file).slice(1)];
  const names = [];
  for (const re of PATTERNS[lang] || []) {
    for (const m of text.matchAll(re)) {
      for (const n of m[1].split(',').map((s) => (s.trim().match(NAME) || [])[1]).filter(Boolean)) {
        if (!n.startsWith('_') && !names.includes(n)) names.push(n);
      }
    }
  }
  return names;
}

// Rank by folder, not file name: feature folders are full of *_provider and *_service files.
// lib/ and src/ hold everything in many stacks, so only what comes after them counts.
const isShared = (file) => SHARED.test(path.posix.dirname(file).replace(/^(lib|src)(\/|$)/, ''));

// In a Flutter project the platform folders hold runner boilerplate, not code to reuse from Dart.
const FLUTTER_PLATFORM_DIR = /^(android|ios|macos|linux|windows|web)\//;

function buildMap(root = process.cwd()) {
  const flutter = fs.existsSync(path.join(root, 'pubspec.yaml'));
  const files = listFiles(root)
    .filter((f) => SAFE_PATH.test(f) && SRC.test(f) && !SKIP_DIR.test(f) && !SKIP_FILE.test(f))
    .filter((f) => !(flutter && FLUTTER_PLATFORM_DIR.test(f)))
    .slice(0, MAX_FILES)
    .sort((a, b) => (isShared(b) - isShared(a)) || a.localeCompare(b));
  // One line per directory: names are enough to know something exists; grep finds the file.
  const dirs = new Map();
  for (const f of files) {
    let text;
    try {
      if (!fs.lstatSync(path.join(root, f)).isFile()) continue;
      text = fs.readFileSync(path.join(root, f), 'utf8').slice(0, 65536);
    } catch (e) { continue; }
    const names = namesIn(f, text);
    if (!names.length) continue;
    const dir = path.dirname(f) === '.' ? '.' : path.dirname(f);
    dirs.set(dir, [...(dirs.get(dir) || []), names]);
  }
  const lines = [];
  let used = 0;
  let skipped = 0;
  for (const [dir, perFile] of dirs) {
    // The first names say what a file is; in a folder of many files (a UI kit) one name each.
    const names = [...new Set(perFile.flatMap((n) => n.slice(0, perFile.length > 8 ? 1 : 3)))];
    const line = `${dir}/: ${names.slice(0, 30).join(', ')}${names.length > 30 ? ', ...' : ''}`;
    if (used + line.length > BUDGET) { skipped++; continue; }
    lines.push(line);
    used += line.length + 1;
  }
  if (!lines.length) return '';
  return 'Codebase map (top-level names of what already exists; a shortcut, not a limit: search and read files for anything it doesn\'t show):\n' +
    lines.join('\n') + (skipped ? `\n(${skipped} more folders not listed)` : '');
}

module.exports = { buildMap, namesIn };

if (require.main === module) process.stdout.write(buildMap(process.argv[2] || process.cwd()) + '\n');
