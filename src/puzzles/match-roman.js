/**
 * Спички: X + I = X → X − I = IX.
 *
 * Вертикальная спичка из плюса переносится перед правым X: плюс становится
 * минусом, а X превращается в IX.
 */

import { clamp, ease, notes, text, paragraph, stepsPanel, dimLabel } from '../render/kit.js';
import { drawEdge, animateMove, drawTrace } from './shared/seven-segment.js';

export default {
  id: 'matchRoman',
  label: 'Спички: X + I = X',
  group: 'Задачи со спичками',
  description:
    'Переложите одну спичку, чтобы неверное римское равенство X + I = X стало верным. Вертикальная спичка из плюса переносится перед правым X.',
  startFact: 'X + I = X — неверно',
  endFact: 'X − I = IX — верно',
  file: 'matches-roman-x-plus-i.gif',

  draw(c, t) {
    const cx1 = 130, cx2 = 252, cx3 = 388, cx4 = 570, y = 438, h = 148, w = 54;
    /** Римская X из двух перекрещенных спичек. */
    const romanX = (cx) => [
      [[cx - w, y - h / 2], [cx + w, y + h / 2]],
      [[cx - w, y + h / 2], [cx + w, y - h / 2]],
    ];
    /** Римская I — одна вертикальная спичка. */
    const romanI = (cx) => [[[cx, y - h / 2], [cx, y + h / 2]]];
    const plusH = [[cx2 - 38, y], [cx2 + 38, y]];
    const plusV = [[cx2, y - 38], [cx2, y + 38]];
    const eq1 = [[cx3 - 38, y - 24], [cx3 + 38, y - 24]];
    const eq2 = [[cx3 - 38, y + 24], [cx3 + 38, y + 24]];

    text(c, 'Исправьте римское равенство', 360, 64, 31, 800);
    paragraph(c, 'Переложите одну спичку. Римские цифры тоже можно исправлять спичками.', 360, 112, { z: 19 });
    text(c, t < 0.78 ? 'X + I = X' : 'X − I = IX', 360, 220, 27, 800, t < 0.78 ? '#334155' : '#b91c1c');

    romanX(cx1).forEach((e) => drawEdge(c, e));
    romanI(cx3 - 84).forEach((e) => drawEdge(c, e));
    romanX(cx4).forEach((e) => drawEdge(c, e));
    drawEdge(c, plusH);
    drawEdge(c, eq1);
    drawEdge(c, eq2);

    // Место для I перед правым X.
    const target = [[cx4 - 86, y - h / 2], [cx4 - 86, y + h / 2]];
    const m = ease(clamp((t - 0.24) / 0.48, 0, 1));
    drawTrace(c, plusV);
    animateMove(c, plusV, target, m);
    if (notes() && m < 1) dimLabel(c, cx2 + 34, y, 'переложить', 16, 1 - m);

    const solved = clamp((t - 0.76) / 0.16, 0, 1);
    const steps = [
      '1. Забираем вертикальную спичку из знака «плюс».',
      '2. Ставим её перед правым X, получая IX.',
      '3. Плюс превращается в минус: X − I = IX.',
    ];
    stepsPanel(c, steps, t < 0.24 ? 0 : t < 0.76 ? 1 : 2, { y: 700, firstY: 740 });
    if (solved > 0 && notes()) {
      text(c, 'Одна спичка изменила и знак операции, и римскую запись результата.', 360, 1020, 20, 750, '#334155');
    }
  },
};
