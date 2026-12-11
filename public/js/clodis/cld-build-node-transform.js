/**
 * Один интерпретатор узла JSON (админ = комната).
 *
 * Канон constructor-clodis CabinetNode:
 *   world = T(pos) * R(−deg) * T(conv_pivot)
 *   conv_pivot(pivot, sizeMm) = −pivot * sizeMm / 2
 *
 * Единицы аргументов — мм (или те же scene units, что у хоста).
 * Админ сам делит translate на UNITS_MM=10; комната работает в мм сцены.
 *
 * Запрещено: второй смысл rot/pivot только в ClodisBuilder «под скрин».
 *
 * Подключение: classic <script> → window.CldBuildNodeTransform
 * (и index.html, и constructor-clodis.html — до билдера).
 */
(function (root) {
  'use strict';

  const VERSION = '20261211-oneBuild2b';

  function normalizePivotCode(pivot) {
    if (typeof pivot === 'string') {
      switch (String(pivot).trim().toLowerCase()) {
        case 'left':
        case 'bottom':
        case 'back':
          return -1;
        case 'right':
        case 'top':
        case 'front':
          return 1;
        case 'center':
        case 'middle':
          return 0;
        default: {
          const n = Number(pivot);
          return Number.isFinite(n) ? n : 0;
        }
      }
    }
    const n = Number(pivot);
    return Number.isFinite(n) ? n : 0;
  }

  /** conv_pivot: −pivot * sizeMm / 2 (constructor-clodis _conv_pivot). */
  function convPivotAxis(pivot, sizeMm) {
    const n = normalizePivotCode(pivot);
    const s = Number(sizeMm);
    const size = Number.isFinite(s) ? s : 0;
    return (-n * size) / 2;
  }

  function convPivotVec(pivotObj, sizeMm) {
    const p = pivotObj && typeof pivotObj === 'object' ? pivotObj : {};
    const s = sizeMm && typeof sizeMm === 'object' ? sizeMm : {};
    return {
      x: convPivotAxis(p.x ?? -1, s.x),
      y: convPivotAxis(p.y ?? -1, s.y),
      z: convPivotAxis(p.z ?? -1, s.z),
    };
  }

  function rotDegNumber(v) {
    if (typeof v === 'number' && Number.isFinite(v)) return v;
    if (typeof v === 'string') {
      const t = v.trim();
      if (!t || t === '0') return 0;
      const n = parseFloat(t);
      return Number.isFinite(n) ? n : 0;
    }
    return 0;
  }

  function resolveRotDeg(rotObj) {
    const r = rotObj && typeof rotObj === 'object' ? rotObj : {};
    return {
      x: rotDegNumber(r.x),
      y: rotDegNumber(r.y),
      z: rotDegNumber(r.z),
    };
  }

  /**
   * Канон админа для Group с centered-mesh детьми (комната buildWall).
   * group.position = pos; rotation R(−deg); дети += conv_pivot.
   */
  function applyAdminNodeTransform(group, opts) {
    if (!group) return null;
    const o = opts && typeof opts === 'object' ? opts : {};
    const THREE_REF = o.THREE || root.THREE;
    if (!THREE_REF || !THREE_REF.MathUtils) {
      throw new Error('[CldBuildNodeTransform] THREE.MathUtils required');
    }

    const pos = o.pos && typeof o.pos === 'object' ? o.pos : {};
    const sizeMm = o.sizeMm && typeof o.sizeMm === 'object' ? o.sizeMm : {};
    const pivotObj = o.pivot && typeof o.pivot === 'object' ? o.pivot : { x: -1, y: -1, z: -1 };
    const rotDeg = resolveRotDeg(o.rotDeg || o.rot);

    group.position.set(Number(pos.x) || 0, Number(pos.y) || 0, Number(pos.z) || 0);
    group.rotation.set(0, 0, 0);
    if (rotDeg.x) group.rotateX(-THREE_REF.MathUtils.degToRad(rotDeg.x));
    if (rotDeg.y) group.rotateY(-THREE_REF.MathUtils.degToRad(rotDeg.y));
    if (rotDeg.z) group.rotateZ(-THREE_REF.MathUtils.degToRad(rotDeg.z));

    const off = convPivotVec(pivotObj, sizeMm);
    group.userData = group.userData || {};
    group.userData._cldBlbPivotRaw = {
      x: normalizePivotCode(pivotObj.x ?? -1),
      y: normalizePivotCode(pivotObj.y ?? -1),
      z: normalizePivotCode(pivotObj.z ?? -1),
    };
    group.userData._cldBlbContentOffset = { x: off.x, y: off.y, z: off.z };
    group.userData._cldAdminNodeTransform = VERSION;

    if (o.offsetChildren !== false && group.children) {
      for (let i = 0; i < group.children.length; i++) {
        const child = group.children[i];
        if (!child || !child.position) continue;
        child.position.x += off.x;
        child.position.y += off.y;
        child.position.z += off.z;
      }
    }

    return { contentOffset: off, rotDeg };
  }

  /** R(−deg) на own_object — админ _build_rot. */
  function applyAdminNegRot(object3d, rotDeg, THREE_REF) {
    if (!object3d) return;
    const T = THREE_REF || root.THREE;
    if (!T || !T.MathUtils) return;
    const r = resolveRotDeg(rotDeg);
    object3d.rotation.set(0, 0, 0);
    if (r.x) object3d.rotateX(-T.MathUtils.degToRad(r.x));
    if (r.y) object3d.rotateY(-T.MathUtils.degToRad(r.y));
    if (r.z) object3d.rotateZ(-T.MathUtils.degToRad(r.z));
  }

  /** Translate conv_pivot — админ _build_pivot. unitsMm=10 в iframe. */
  function applyAdminConvPivotTranslate(object3d, pivotObj, sizeMm, unitsMm) {
    if (!object3d) return null;
    const u = Number(unitsMm) > 0 ? Number(unitsMm) : 1;
    const off = convPivotVec(pivotObj, sizeMm);
    object3d.translateX(off.x / u);
    object3d.translateY(off.y / u);
    object3d.translateZ(off.z / u);
    return off;
  }

  root.CldBuildNodeTransform = {
    VERSION,
    normalizePivotCode,
    convPivotAxis,
    convPivotVec,
    rotDegNumber,
    resolveRotDeg,
    applyAdminNodeTransform,
    applyAdminNegRot,
    applyAdminConvPivotTranslate,
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
