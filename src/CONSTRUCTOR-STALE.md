# STALE — не канон конструктора

**Канон (фаза 0 = A, 2026-12-11):**  
`js/constructor/constructor-clodis.js` — то, что грузит `constructor-clodis.html`, с one-build (`CldBuildNodeTransform`).

**Этот каталог / `src/constructor-clodis.js`:** устаревшая копия.  
`npm run sync:constructor-clodis` **заблокирован** (см. `scripts/sync-constructor-clodis.mjs`), чтобы не затереть one-build.

Править конструктор → только `js/constructor/constructor-clodis.js`.  
Обратный sync js → src — отдельная задача, не «по привычке».
