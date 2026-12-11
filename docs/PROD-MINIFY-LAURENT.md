# Боевая сборка minify (для Laurent)

**Задача:** CK-5 «Боевая сборка minify».  
**Что это даёт:** на хостинге в DevTools не лежат «человеческие» исходники с комментариями — JS сжат.  
**Что это не даёт:** полную секретность (браузер всё равно получает код). Следующий шаг — rename/обфускация имён (PlanPlace-DNA), **отдельно**.

## Как работать каждый день (dev — как сейчас)

```text
npm run dev
npm run dev:server
```

Исходники в `js/` читаемые. Ничего минифицировать не нужно.

## Как собрать бой

```text
npm run build:prod
```

Появится папка `dist-production/`:
- весь `js/` и `admin-*.js` — **minify**, без sourcemap;
- HTML / картинки / каталог / `server.js` — на месте;
- `docs/` и stale `src/` на хостинг **не** кладём.

Запуск собранного:

```text
cd dist-production
npm ci --omit=dev
set NODE_ENV=production
node server.js
```

(На Linux/Mac: `NODE_ENV=production node server.js`.)

Проверка: открыть комнату с боевого URL → F12 → Sources — файлы без нормальных комментариев, сильно короче.

## Команды

| Команда | Смысл |
|---------|--------|
| `npm run build:prod` | Бой с minify → `dist-production/` |
| `npm run stage:prod` | То же, что `build:prod` |
| `npm run stage:prod:copy-only` | Старое копирование **без** minify (не для IP) |
| `npm run dev` | Локалка, читаемый код |

## Дальше

1. ~~Rename pass~~ — см. `docs/PP-DNA-RENAME-LAURENT.md` (CK-6, исходники; в бою после `build:prod` тоже уходят сжатыми).  
2. Когда починим HTML/module для Vite MPA — можно добавить настоящий bundle; сейчас minify без смены архитектуры загрузки.
