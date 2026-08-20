/**
 * Блок «шаги решения» — панель со списком шагов и подсветкой активного.
 *
 * Раньше этот код был скопирован почти во всех сценах с разными числами.
 * Теперь это один примитив с параметрами геометрии; значения по умолчанию
 * совпадают с самым частым вариантом (три шага, панель 596×244).
 */

import { panel } from './shapes.js';
import { paragraph } from './text.js';
import { notes } from '../state/settings.js';

/**
 * @param {CanvasRenderingContext2D} c
 * @param {string[]} steps тексты шагов
 * @param {number} active индекс активного шага
 * @param {object} opt геометрия панели и строк
 */
export function stepsPanel(c, steps, active, opt = {}) {
  if (!notes()) return;
  const {
    x = 62, y, w = 596, h = 244,
    firstY = y + 40, gap = 76,
    boxH = 60, boxDY = 30, boxR = 12, boxX = 78, boxW = 564,
    textDY = 12, z = 19, lh = 28, maxW = 540,
    activeColor = '#7f1d1d', color = '#475569',
    dimAlpha = 0.4,
  } = opt;

  panel(c, x, y, w, h);
  steps.forEach((s, i) => {
    const isActive = i === active;
    const yy = firstY + i * gap;
    c.save();
    c.globalAlpha = isActive ? 1 : dimAlpha;
    if (isActive) {
      c.beginPath();
      c.roundRect(boxX, yy - boxDY, boxW, boxH, boxR);
      c.fillStyle = 'rgba(220,38,38,.07)';
      c.fill();
    }
    paragraph(c, s, 360, yy - textDY, {
      z,
      weight: isActive ? 800 : 650,
      color: isActive ? activeColor : color,
      maxW,
      lh,
    });
    c.restore();
  });
}
