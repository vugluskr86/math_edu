/** Единый реестр WebGL-рендереров для 3D-задач. */

import { renderPaperRingWebgl } from './webgl-paper-ring.js';
import { renderMobiusWebgl } from './webgl-mobius.js';

const renderers = {
  'paper-ring': renderPaperRingWebgl,
  mobius: renderMobiusWebgl,
};

/**
 * Рендерит WebGL-слой выбранной задачи.
 * Старые задачи без webglRenderer продолжают использовать paper-ring.
 */
export function renderPuzzleWebgl(gl, puzzle, t, width, height, idleSeconds = 0) {
  const id = puzzle?.webglRenderer || 'paper-ring';
  const renderer = renderers[id];
  if (!renderer) throw new Error(`Неизвестный WebGL-рендерер: ${id}`);
  return renderer(gl, t, width, height, idleSeconds);
}
