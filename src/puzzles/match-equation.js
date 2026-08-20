/**
 * Спички: 6 + 4 = 4 → 8 − 4 = 4.
 *
 * Вертикальная спичка из знака «плюс» достраивает шестёрку до восьмёрки,
 * а сам плюс превращается в минус.
 */

import { clamp, ease, notes, text, paragraph, stepsPanel, dimLabel } from '../render/kit.js';
import { digits, edge, drawEdge, plusEdges, equalsEdges, animateMove, drawTrace } from './shared/seven-segment.js';

export default {
  id: 'matchEquation',
  label: 'Спички: 6 + 4 = 4',
  group: 'Задачи со спичками',
  description:
    'Переложите одну спичку, чтобы неверное равенство 6 + 4 = 4 стало верным. Вертикальная спичка из знака «плюс» превращает шестёрку в восьмёрку, а плюс — в минус.',
  startFact: '6 + 4 = 4 — неверно',
  endFact: '8 − 4 = 4 — верно',
  file: 'matches-equation-six-plus-four.gif',

  draw(c, t) {
    const seg = 70, oy = 350;
    const bases = {
      six: { x: 58, y: oy },
      plus: { x: 218, y: oy + seg },
      four1: { x: 304, y: oy },
      eq: { x: 460, y: oy + seg },
      four2: { x: 548, y: oy },
    };

    text(c, 'Исправьте равенство', 360, 64, 31, 800);
    paragraph(c, 'Переложите одну спичку, чтобы запись стала верной.', 360, 112, { z: 19 });
    text(c, t < 0.78 ? '6 + 4 = 4' : '8 − 4 = 4', 360, 220, 27, 800, t < 0.78 ? '#334155' : '#b91c1c');

    // Неподвижные цифры. Шестёрка рисуется без сегмента b — его добавит анимация.
    digits[6].forEach((s) => drawEdge(c, edge(bases.six, s, seg)));
    digits[4].forEach((s) => drawEdge(c, edge(bases.four1, s, seg)));
    digits[4].forEach((s) => drawEdge(c, edge(bases.four2, s, seg)));

    const plus = plusEdges(bases.plus, seg);
    const eq = equalsEdges(bases.eq, seg);
    drawEdge(c, plus.h);
    eq.forEach((e) => drawEdge(c, e));

    const target = edge(bases.six, 'b', seg);
    const m = ease(clamp((t - 0.24) / 0.48, 0, 1));
    drawTrace(c, plus.v);
    animateMove(c, plus.v, target, m);
    if (notes() && m < 1) dimLabel(c, bases.plus.x + 34, bases.plus.y, 'переложить', 16, 1 - m);

    const solved = clamp((t - 0.76) / 0.16, 0, 1);
    const steps = [
      '1. Берём вертикальную спичку из знака «плюс».',
      '2. Ставим её в правую верхнюю часть цифры 6.',
      '3. Получаем верное равенство: 8 − 4 = 4.',
    ];
    stepsPanel(c, steps, t < 0.24 ? 0 : t < 0.76 ? 1 : 2, { y: 690, firstY: 730 });
    if (solved > 0 && notes()) {
      text(c, 'Одна спичка одновременно изменила цифру и знак действия.', 360, 1020, 20, 750, '#334155');
    }
  },
};
