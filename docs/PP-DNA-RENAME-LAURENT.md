# Чистка имён PlanPlace (для Laurent)

**Задача:** CK-6.  
**Дата:** 11 декабря 2026 (Europe/Moscow).

## Что сделали (осторожно, с частыми коммитами)

В живом конструкторе (`js/constructor/constructor-clodis.js`):

| Было (похоже на PP) | Стало |
|---------------------|--------|
| `CabinetNode`, `CabinetWallNode`, … | `CldNode`, `CldWallNode`, … |
| `_build_rot` / `_build_pivot` / … | `_cldBuildRot` / `_cldBuildPivot` / … |
| Комментарии `pp.engine`, `part19`, `main_core` | нейтральные «legacy» пометки |

В комнате и хелперах — **только комментарии** подчистили (геометрию не трогали).

## Что специально НЕ трогали

- JSON карточек (`size` / `pos` / `pivot` / `rot`, `own_object`) — иначе разъедется админ≠комната.  
- Имена вроде `CabinetModel` (модели корпусов каталога) — это про шкаф, не класс PP.  
- Полный rename всего словаря — следующий слой, если понадобится.

## Dev

Как раньше: `npm run dev` + сервер на 8101.  
Комната: `http://127.0.0.1:8100/?v=20261211-oneBuild2b`  
Админ-превью той же карточки должно совпасть с комнатой (one-contract).

Откат: `git log` / `git revert` по коммитам `Rename constructor Cabinet*` / `_cldBuild*`.
