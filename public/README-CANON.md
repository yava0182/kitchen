# `public/` — что канон, что ловушка (фаза 4, 2026-12-11)

## Канон (сюда можно класть / отдавать static)

| Путь | Зачем |
|------|--------|
| `assets/`, `images/`, `models/`, `files/`, `fonts/`, `common_assets/` | Картинки, модели, иконки |
| `data/` | JSON данных конструктора (не карточки каталога модулей) |
| `vendor/`, `clodis-kitchen-ibl/`, `cld/` | Статика / IBL / vendor |

Vite `publicDir: 'public'` отдаёт это с корня URL (`/images/…`).  
Сервер (`server.js`) тоже раздаёт эти папки.

## Не канон (НЕ ПРАВИТЬ)

| Путь | Статус |
|------|--------|
| `server.js` | **DEAD MIRROR** — API только корневой `server.js` |
| `catalog_items/` | **STALE MIRROR** — канон `catalog_items/` в корне + API; Vite proxy → :8101 |
| `js/` | **удалено** — зеркала `/js/*` перекрывали живой `js/` (ломает bust) |
| `index.html`, `constructor-clodis.html`, `admin-new.html` | **удалены** — канон в корне репо; старый `public/index` держал чужой bust |
| `admin-*.js`, `room_furniture_by_room.json` в корне `public/` | **удалены** — канон в корне репо |

## Правило агенту

- Комната / конструктор / админ HTML+JS → **корень** (`index.html`, `js/…`).  
- Не восстанавливать `public/js/` и `public/index.html` «для удобства».  
- `npm run sync:public:admin` — не нужен (скрипт сам говорит не запускать).
