#!/usr/bin/env node
/**
 * Боевая сборка (IP step 1): minify JS → dist-production/
 * Dev (`npm run dev`) не трогаем — исходники остаются читаемыми.
 *
 * Запуск: npm run build:prod
 * Просмотр: cd dist-production && npm ci --omit=dev && NODE_ENV=production node server.js
 *
 * Игнор мёртвого/реф-груза: .deployignore (+ HARD_SKIP_DIRS).
 * Только сжатие / без sourcemap (не bundle).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as esbuild from 'esbuild';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..');
const OUT = path.resolve(ROOT, process.argv[2] || 'dist-production');
const IGNORE_FILE = path.join(ROOT, '.deployignore');

const HARD_SKIP_DIRS = new Set([
  'node_modules',
  '.git',
  'dist',
  'dist-production',
  path.basename(OUT),
  '.cursor',
  '.rollback',
  '_rollback',
  '_rf',
  '_incoming_icons',
  '.tmp-ikea-chunks',
  '.tmp-ikea-kitchen-chunks',
  'clodis-kitchen-ibl',
  'ikea-kitchen-ibl',
  'scripts', // build/dev helpers — не нужны на хосте
  'docs', // не отдаём владельческие заметки/аудит на хостинг
  'src', // STALE constructor
]);

/** Top-level dirs that are local checkpoints / scratch — never ship. */
function isHardSkipName(name) {
  if (HARD_SKIP_DIRS.has(name)) return true;
  if (name.startsWith('_checkpoint_')) return true;
  if (name.startsWith('_rf_cur')) return true;
  return false;
}

function loadIgnorePatterns() {
  if (!fs.existsSync(IGNORE_FILE)) return [];
  return fs
    .readFileSync(IGNORE_FILE, 'utf8')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('#'));
}

function relPosix(p) {
  return p.split(path.sep).join('/');
}

function shouldIgnore(rel, patterns) {
  const r = relPosix(rel).toLowerCase();
  for (const pat of patterns) {
    const p = pat.toLowerCase().replace(/\\/g, '/');
    if (!p) continue;
    if (p.endsWith('/')) {
      if (r.startsWith(p) || r.includes('/' + p)) return true;
      continue;
    }
    if (p.includes('*')) {
      const re = new RegExp(
        '^' +
          p
            .replace(/[.+^${}()|[\]\\]/g, '\\$&')
            .replace(/\*\*/g, '§§')
            .replace(/\*/g, '[^/]*')
            .replace(/§§/g, '.*') +
          '$',
        'i'
      );
      if (re.test(r) || r.split('/').some((seg) => re.test(seg))) return true;
      continue;
    }
    if (r === p || r.startsWith(p + '/') || r.endsWith('/' + p) || r.includes('/' + p + '/')) {
      return true;
    }
  }
  return false;
}

function isJsToMinify(rel) {
  const r = relPosix(rel).toLowerCase();
  if (!r.endsWith('.js')) return false;
  if (r.endsWith('.min.js')) return false;
  // Уже минифицированный vendor — не трогаем
  if (r.startsWith('vendor/') && /\.min\.js$/i.test(r)) return false;
  // Боевые исходники комнаты/админки/конструктора
  if (r.startsWith('js/')) return true;
  if (/^admin-.*\.js$/.test(path.basename(r))) return true;
  return false;
}

/**
 * Phase4 (CK-9): minify + mangle local identifiers (esbuild).
 * Не bundle / не mangleProps — иначе ломаются import и userData-поля.
 * CLD_OBFUSCATE=0 → только whitespace/syntax (отладка сборки).
 */
async function minifyJsFile(srcPath, destPath) {
  const code = fs.readFileSync(srcPath, 'utf8');
  const obfuscate = String(process.env.CLD_OBFUSCATE || '1') !== '0';
  const result = await esbuild.transform(code, {
    minify: true,
    minifyWhitespace: true,
    minifySyntax: true,
    minifyIdentifiers: obfuscate,
    legalComments: 'none',
    sourcemap: false,
    target: 'es2020',
    // Не bundle: сохраняем import/export и глобальные classic-скрипты как есть.
  });
  fs.mkdirSync(path.dirname(destPath), { recursive: true });
  fs.writeFileSync(destPath, result.code, 'utf8');
  return { inBytes: Buffer.byteLength(code), outBytes: Buffer.byteLength(result.code) };
}

async function processTree(srcDir, destDir, baseRel, patterns, stats) {
  const entries = fs.readdirSync(srcDir, { withFileTypes: true });
  for (const ent of entries) {
    if (isHardSkipName(ent.name)) continue;
    // .deployignore только для сборки — на хост не копируем (в нём имена ignore-путей).
    if (ent.name === '.deployignore' || ent.name === '.gitignore') continue;
    if (ent.name.startsWith('.')) continue;
    const rel = path.join(baseRel, ent.name);
    if (shouldIgnore(rel, patterns)) continue;
    const src = path.join(srcDir, ent.name);
    const dest = path.join(destDir, ent.name);
    if (ent.isDirectory()) {
      fs.mkdirSync(dest, { recursive: true });
      await processTree(src, dest, rel, patterns, stats);
    } else if (ent.isFile()) {
      if (isJsToMinify(rel)) {
        try {
          const m = await minifyJsFile(src, dest);
          stats.jsFiles += 1;
          stats.inBytes += m.inBytes;
          stats.outBytes += m.outBytes;
        } catch (e) {
          console.warn('[build-prod-minify] minify failed, copy raw:', rel, e?.message || e);
          fs.mkdirSync(path.dirname(dest), { recursive: true });
          fs.copyFileSync(src, dest);
          stats.copyFallback += 1;
        }
      } else {
        fs.mkdirSync(path.dirname(dest), { recursive: true });
        fs.copyFileSync(src, dest);
        stats.copied += 1;
      }
    }
  }
}

const patterns = loadIgnorePatterns();
if (fs.existsSync(OUT)) {
  fs.rmSync(OUT, { recursive: true, force: true });
}
fs.mkdirSync(OUT, { recursive: true });

const stats = { jsFiles: 0, inBytes: 0, outBytes: 0, copied: 0, copyFallback: 0 };
const t0 = Date.now();
await processTree(ROOT, OUT, '', patterns, stats);

const obfuscateOn = String(process.env.CLD_OBFUSCATE || '1') !== '0';
const readme = `# Clodis — боевая папка (minify + mangle)

Собрано: npm run build:prod → scripts/build-prod-minify.mjs
JS в js/ и admin-*.js — minify, без sourcemap; identifiers mangled (phase4, CLD_OBFUSCATE=${obfuscateOn ? '1' : '0'}).
Локальная разработка: npm run dev (исходники читаемые, эта папка не нужна).

Запуск на сервере:
  cd dist-production
  npm ci --omit=dev
  set NODE_ENV=production
  node server.js

Проверка: DevTools → Sources — сжатый JS; Search legacy brand tokens → 0 в js/.
Мёртвые зеркала, checkpoints и реф-скрипты отфильтрованы.
`;
fs.writeFileSync(path.join(OUT, 'STAGING_README.txt'), readme, 'utf8');

const ratio = stats.inBytes ? (stats.outBytes / stats.inBytes).toFixed(2) : 'n/a';
console.log(`✅ build:prod → ${OUT}`);
console.log(
  `   minified JS: ${stats.jsFiles} files, ${(stats.inBytes / 1e6).toFixed(1)}MB → ${(stats.outBytes / 1e6).toFixed(1)}MB (×${ratio}); mangle=${obfuscateOn ? 'on' : 'off'}`
);
console.log(`   copied other: ${stats.copied}; minify fallback: ${stats.copyFallback}; ${Date.now() - t0}ms`);
