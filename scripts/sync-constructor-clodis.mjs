#!/usr/bin/env node
/**
 * ⚠️  ЗАМОРОЖЕНО (фаза 1 one-contract, канон A, 2026-12-11).
 *
 * Канон конструктора: `js/constructor/constructor-clodis.js` (то, что грузит
 * constructor-clodis.html + one-build / CldBuildNodeTransform).
 *
 * `src/constructor-clodis.js` — УСТАРЕВШАЯ копия БЕЗ one-build.
 * Раньше этот скрипт копировал src → js/constructor и мог ЗАТЕРЕТЬ one-build.
 *
 * НЕ ЗАПУСКАТЬ «на автомате». Обратный безопасный sync (js → src) — отдельная задача.
 *
 * Принудительно (только если осознанно восстанавливаете старое поведение и
 * понимаете риск затирания): CLODIS_FORCE_SYNC_SRC_TO_JS=1
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');
const src = path.join(root, 'src', 'constructor-clodis.js');
const destDir = path.join(root, 'js', 'constructor');
const dest = path.join(destDir, 'constructor-clodis.js');

const force = String(process.env.CLODIS_FORCE_SYNC_SRC_TO_JS || '').trim() === '1';

if (!force) {
  console.error(`
[sync-constructor-clodis] BLOCKED — канон A (фаза 1 one-contract).

  Канон:  js/constructor/constructor-clodis.js  (живой + one-build)
  Устарел: src/constructor-clodis.js            (без CldBuildNodeTransform)

Копирование src → js/constructor ЗАПРЕЩЕНО: затрёт one-build в админ-превью.

Правило: .cursor/rules/foundation-sources.mdc
План: admin-room-one-contract (фаза 0 = A).

Принудительно (опасно): CLODIS_FORCE_SYNC_SRC_TO_JS=1 npm run sync:constructor-clodis
`);
  process.exit(1);
}

function assertNoSetTemplateTreeEcho(filePath, label) {
  const text = fs.readFileSync(filePath, 'utf8');
  const marker = "data.type === 'cld:setTemplateTree'";
  const setTreeIdx = text.indexOf(marker);
  if (setTreeIdx < 0) return;
  const after = text.slice(setTreeIdx + marker.length);
  const nextType = after.search(/\n\s*\} else if \(data\.type === '/);
  const chunk = nextType >= 0 ? after.slice(0, nextType) : after.slice(0, 16000);
  if (/postMessage\(\s*\{\s*type:\s*['"]cld:clodisJSONReady['"]/.test(chunk)) {
    console.error(
      `[sync-constructor-clodis] BLOCKED: ${label} шлёт cld:clodisJSONReady внутри setTemplateTree.\n` +
        'Это возвращает цикл зависания админки. Используйте только cld:pullClodisJSON.'
    );
    process.exit(1);
  }
}

if (!fs.existsSync(src)) {
  console.error('Missing:', src);
  process.exit(1);
}

console.warn(
  '[sync-constructor-clodis] WARNING: CLODIS_FORCE_SYNC_SRC_TO_JS=1 — копирую устаревший src → js/constructor (риск затереть one-build).'
);

assertNoSetTemplateTreeEcho(src, 'src/constructor-clodis.js');

fs.mkdirSync(destDir, { recursive: true });
fs.copyFileSync(src, dest);

assertNoSetTemplateTreeEcho(dest, 'js/constructor/constructor-clodis.js');

console.log('⚠️ forced', path.relative(root, src), '→', path.relative(root, dest));
