/**
 * «Кит» рисования: единая точка импорта для файлов задач.
 *
 * Задача (src/puzzles/*.js) не должна знать структуру слоя рендера —
 * ей достаточно импортировать нужные примитивы отсюда.
 */

export { W, H, U, M } from './constants.js';
export { clamp, lerp, ease, rot } from '../utils/math.js';
export { notes, showSizes, showGap, showGrid } from '../state/settings.js';
export { text, paragraph, noteParagraph, wrap, setFont } from './text.js';
export { dimension, dimLabel, sizeLabel, dimArrow } from './dimensions.js';
export { later } from './overlay.js';
export { stepsPanel } from './steps.js';
export {
  poly,
  outline,
  panel,
  piecePoints,
  drawRigidPiece,
  drawGhost,
  matchstick,
  drawBackgroundGrid,
} from './shapes.js';
