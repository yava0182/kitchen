#!/usr/bin/env node
/**
 * BLOCKED — фаза 4 one-contract (2026-12-11).
 *
 * Копирование js/admin → public/js/admin не нужно и вредно:
 * Vite publicDir мог отдавать зеркало как /js/… вместо живого кода.
 * Канон: корневой js/admin/…
 *
 * См. public/README-CANON.md
 * Принудительно: CLODIS_FORCE_SYNC_PUBLIC_ADMIN=1
 */
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const force = String(process.env.CLODIS_FORCE_SYNC_PUBLIC_ADMIN || '').trim() === '1';
if (!force) {
  console.error(`
[sync-public-admin] BLOCKED (phase 4).

  Не восстанавливать public/js зеркала.
  Канон: js/admin/*

Принудительно (не рекомендуется): CLODIS_FORCE_SYNC_PUBLIC_ADMIN=1 npm run sync:public:admin
`);
  process.exit(1);
}

console.warn('[sync-public-admin] FORCE sync — discouraged. Prefer editing js/admin only.');

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, '..');
const srcDir = path.join(projectRoot, 'js', 'admin');
const outDir = path.join(projectRoot, 'public', 'js', 'admin');

const files = [
  'admin-new-bundle.js',
  'admin-new-main.js',
  'admin-new-part1.js',
  'admin-new-part2.js',
  'admin-new-part3.js',
  'admin-debug-probe.js',
];

fs.mkdirSync(outDir, { recursive: true });
let copied = 0;
for (const name of files) {
  const src = path.join(srcDir, name);
  const dst = path.join(outDir, name);
  if (!fs.existsSync(src)) {
    console.warn('[sync-public-admin] skip missing', name);
    continue;
  }
  fs.copyFileSync(src, dst);
  copied += 1;
}
console.log('[sync-public-admin] copied:', copied);
