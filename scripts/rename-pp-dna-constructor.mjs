#!/usr/bin/env node
/**
 * Phased PlanPlace DNA rename in live constructor (canon A).
 * Usage:
 *   node scripts/rename-pp-dna-constructor.mjs classes
 *   node scripts/rename-pp-dna-constructor.mjs methods
 *   node scripts/rename-pp-dna-constructor.mjs comments
 *
 * comments mode touches ONLY // and block comments — never identifiers.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FILE = path.join(__dirname, '..', 'js', 'constructor', 'constructor-clodis.js');

const CLASS_MAP = [
  ['CabinetFillSectionNode', 'CldFillSectionNode'],
  ['CabinetFurnitureNode', 'CldFurnitureNode'],
  ['CabinetAnimatorNode', 'CldAnimatorNode'],
  ['CabinetSectionNode', 'CldSectionNode'],
  ['CabinetFacadeNode', 'CldFacadeNode'],
  ['CabinetModelNode', 'CldModelNode'],
  ['CabinetWallNode', 'CldWallNode'],
  ['CabinetFillNode', 'CldFillNode'],
  ['CabinetHoleNode', 'CldHoleNode'],
  ['CabinetPathNode', 'CldPathNode'],
  ['CabinetNode', 'CldNode'],
];

const HELPER_MAP = [
  ['__cldFindAncestorCabinetSectionNode', '__cldFindAncestorSectionNode'],
  ['__cldFindAncestorSectionCabinetOwn', '__cldFindAncestorSectionOwn'],
];

function renameBuildMethods(text) {
  // Allow underscores inside the suffix (_build_comp_obj, _build_c_rot).
  return text.replace(/\b_build_([a-zA-Z0-9_]+)\b/g, (_, name) => {
    const parts = name.split('_').filter(Boolean);
    const camel = parts
      .map((part, i) => (i === 0 ? part : part.charAt(0).toUpperCase() + part.slice(1)))
      .join('');
    return `_cldBuild${camel.charAt(0).toUpperCase()}${camel.slice(1)}`;
  });
}

function scrubCommentText(s) {
  return s
    .replace(/\bpp\.engine\.[a-zA-Z0-9_.]+/g, 'engine')
    .replace(/\bpart19\b/gi, 'legacy-ref')
    .replace(/\bpart21\b/gi, 'legacy-ref')
    .replace(/\bpart7\b/gi, 'legacy-ref')
    .replace(/\bpart13\b/gi, 'legacy-ref')
    .replace(/\bPlanPlace\b/g, 'legacy')
    .replace(/\bplanplace\b/gi, 'legacy')
    .replace(/\bmain_core_v2\b/g, 'legacy-core')
    .replace(/\bmain_core\b/g, 'legacy-core')
    .replace(/\bCabinetLegN\b/g, 'leg-node');
}

function scrubCommentsOnly(text) {
  let out = '';
  let i = 0;
  const n = text.length;
  while (i < n) {
    if (text[i] === '/' && text[i + 1] === '/') {
      let j = i + 2;
      while (j < n && text[j] !== '\n') j += 1;
      out += scrubCommentText(text.slice(i, j));
      i = j;
      continue;
    }
    if (text[i] === '/' && text[i + 1] === '*') {
      let j = i + 2;
      while (j < n - 1 && !(text[j] === '*' && text[j + 1] === '/')) j += 1;
      j = Math.min(n, j + 2);
      out += scrubCommentText(text.slice(i, j));
      i = j;
      continue;
    }
    const q = text[i];
    if (q === "'" || q === '"' || q === '`') {
      let j = i + 1;
      while (j < n) {
        if (text[j] === '\\') {
          j += 2;
          continue;
        }
        if (text[j] === q) {
          j += 1;
          break;
        }
        j += 1;
      }
      out += text.slice(i, j);
      i = j;
      continue;
    }
    out += text[i];
    i += 1;
  }
  return out;
}

const mode = String(process.argv[2] || '').trim();
if (!['classes', 'methods', 'comments'].includes(mode)) {
  console.error('Usage: node scripts/rename-pp-dna-constructor.mjs <classes|methods|comments>');
  process.exit(1);
}

let text = fs.readFileSync(FILE, 'utf8');
const before = text;

if (mode === 'classes') {
  // Helpers first — otherwise CabinetSectionNode inside helper names becomes CldSectionNode mid-token.
  for (const [from, to] of HELPER_MAP) text = text.split(from).join(to);
  for (const [from, to] of CLASS_MAP) text = text.split(from).join(to);
}
if (mode === 'methods') text = renameBuildMethods(text);
if (mode === 'comments') text = scrubCommentsOnly(text);

if (text === before) {
  console.log(`[rename-pp-dna] no changes (${mode})`);
  process.exit(0);
}

fs.writeFileSync(FILE, text, 'utf8');
console.log(`[rename-pp-dna] wrote ${mode}`);
console.log(`[rename-pp-dna] bytes ${before.length} → ${text.length}`);
