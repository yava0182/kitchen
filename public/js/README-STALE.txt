STALE / REMOVED — фаза 4 (2026-12-11).

Зеркала `public/js/*` удалены: Vite publicDir отдавал их как `/js/*`
раньше живого кода из корневого `js/` → агент правил мёртвую копию,
комната могла грузить stub (например room-cabinet-studio).

Канон: D:\Clodis-Kitchen\js\…
Не создавать сюда копии ClodisBuilder / constructor / furniture.
