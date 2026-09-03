/**
 * Отрисовка одного кадра задачи.
 *
 * Единая точка входа и для экранного канваса, и для буфера GIF:
 * сцена всегда рисуется в логических координатах 720×1280,
 * а затем масштабируется под фактический размер.
 */

import { W, H } from './constants.js';
import { drawBackgroundGrid } from './shapes.js';
import { resetOverlay, flushOverlay } from './overlay.js';

/**
 * @param {CanvasRenderingContext2D} c контекст
 * @param {object} puzzle объект задачи с методом draw(c, t)
 * @param {number} t позиция на таймлайне, 0..1
 * @param {number} w ширина целевого канваса
 * @param {number} h высота целевого канваса
 */
export function drawScene(c, puzzle, t, w, h, options = {}) {
  resetOverlay();
  c.save();
  c.scale(w / W, h / H);
  drawBackgroundGrid(c, W, H);
  puzzle.draw(c, t, options);
  // Размерные линии и плашки — строго поверх всего остального.
  flushOverlay();
  c.restore();
}
