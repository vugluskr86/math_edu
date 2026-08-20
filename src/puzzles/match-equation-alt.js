/**
 * Спички: 9 + 3 = 5 → 9 − 3 = 6.
 *
 * Вертикальная спичка из знака «плюс» достраивает пятёрку до шестёрки,
 * а плюс превращается в минус.
 */

import { clamp, ease, notes, text, paragraph, stepsPanel, dimLabel } from '../render/kit.js';
import { digits, edge, drawEdge, plusEdges, equalsEdges, animateMove, drawTrace } from './shared/seven-segment.js';

export default {
  id: 'matchEquationAlt',
  label: 'Спички: 9 + 3 = 5',
  group: 'Задачи со спичками',
  description:
    'Переложите одну спичку, чтобы неверное равенство 9 + 3 = 5 стало верным. Вертикальная спичка из знака «плюс» превращает пятёрку в шестёрку, а плюс — в минус.',
  startFact: '9 + 3 = 5 — неверно',
  endFact: '9 − 3 = 6 — верно',
  file: 'matches-equation-nine-plus-three.gif',

  draw(c, t) {
    const seg = 70, oy = 350;
    const bases = {
      nine: { x: 58, y: oy },
      plus: { x: 218, y: oy + seg },
      three: { x: 304, y: oy },
      eq: { x: 460, y: oy + seg },
      five: { x: 548, y: oy },
    };

    text(c, 'Исправьте равенство', 360, 64, 31, 800);
    paragraph(c, 'Переложите одну спичку, чтобы запись стала верной.', 360, 112, { z: 19 });
    text(c, t < 0.78 ? '9 + 3 = 5' : '9 − 3 = 6', 360, 220, 27, 800, t < 0.78 ? '#334155' : '#b91c1c');

    digits[9].forEach((s) => drawEdge(c, edge(bases.nine, s, seg)));
    digits[3].forEach((s) => drawEdge(c, edge(bases.three, s, seg)));

    const plus = plusEdges(bases.plus, seg);
    const eq = equalsEdges(bases.eq, seg);
    drawEdge(c, plus.h);
    eq.forEach((e) => drawEdge(c, e));

    // Пятёрка без сегмента e: именно его добавит переложенная спичка.
    digits[5].forEach((s) => drawEdge(c, edge(bases.five, s, seg)));

    const target = edge(bases.five, 'e', seg);
    const m = ease(clamp((t - 0.24) / 0.48, 0, 1));
    drawTrace(c, plus.v);
    animateMove(c, plus.v, target, m);
    if (notes() && m < 1) dimLabel(c, bases.plus.x + 34, bases.plus.y, 'переложить', 16, 1 - m);

    const solved = clamp((t - 0.76) / 0.16, 0, 1);
    const steps = [
      '1. Берём вертикальную спичку из знака «плюс».',
      '2. Ставим её слева внизу у цифры 5.',
      '3. Получаем верное равенство: 9 − 3 = 6.',
    ];
    stepsPanel(c, steps, t < 0.24 ? 0 : t < 0.76 ? 1 : 2, { y: 690, firstY: 730 });
    if (solved > 0 && notes()) {
      text(c, 'Одна спичка превратила знак действия и изменила результат.', 360, 1020, 20, 750, '#334155');
    }
  },
};
