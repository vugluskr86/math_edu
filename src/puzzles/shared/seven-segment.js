/**
 * Общая «раскладка» спичечных равенств: семисегментные цифры и знаки.
 *
 * Используется задачами «6 + 4 = 4» и «9 + 3 = 5». Сегменты названы
 * по стандартной схеме: a — верх, g — середина, d — низ, b/c — правые,
 * f/e — левые.
 */

import { matchstick } from '../../render/kit.js';

/** Отрезки сегментов в клетках сегментной сетки (1×2). */
export const digitSeg = {
  a: [[0, 0], [1, 0]],
  b: [[1, 0], [1, 1]],
  c: [[1, 1], [1, 2]],
  d: [[0, 2], [1, 2]],
  e: [[0, 1], [0, 2]],
  f: [[0, 0], [0, 1]],
  g: [[0, 1], [1, 1]],
};

/** Какие сегменты горят у каждой цифры. */
export const digits = {
  3: ['a', 'b', 'g', 'c', 'd'],
  4: ['f', 'g', 'b', 'c'],
  5: ['a', 'f', 'g', 'c', 'd'],
  6: ['a', 'f', 'g', 'e', 'd', 'c'],
  8: ['a', 'b', 'c', 'd', 'e', 'f', 'g'],
  9: ['a', 'b', 'c', 'd', 'f', 'g'],
};

/**
 * Сторона головки спички. Зависит только от координат, поэтому
 * при перерисовке кадра картинка не «мигает».
 */
export const headSide = ([[x1, y1], [x2, y2]]) => (Math.round(x1 + y1 + x2 + y2) % 2 ? 'start' : 'end');

/** Точка сегментной сетки в экранных координатах. */
export const at = (base, p, seg) => [base.x + p[0] * seg, base.y + p[1] * seg];

/** Отрезок сегмента цифры в экранных координатах. */
export const edge = (base, name, seg) => digitSeg[name].map((p) => at(base, p, seg));

/** Нарисовать один отрезок как спичку. */
export function drawEdge(c, e, opt = {}) {
  matchstick(c, e[0][0], e[0][1], e[1][0], e[1][1], { head: headSide(e), ...opt });
}

/** Горизонтальная и вертикальная спички знака «плюс». */
export function plusEdges(base, seg) {
  return {
    h: [[base.x - seg * 0.48, base.y], [base.x + seg * 0.48, base.y]],
    v: [[base.x, base.y - seg * 0.48], [base.x, base.y + seg * 0.48]],
  };
}

/** Две спички знака «равно». */
export function equalsEdges(base, seg) {
  return [
    [[base.x - seg * 0.48, base.y - seg * 0.28], [base.x + seg * 0.48, base.y - seg * 0.28]],
    [[base.x - seg * 0.48, base.y + seg * 0.28], [base.x + seg * 0.48, base.y + seg * 0.28]],
  ];
}

/**
 * Анимация переноса одной спички из точки A в точку B с «подъёмом».
 * @param progress 0..1 — уже сглаженное значение
 */
export function animateMove(c, from, to, progress, raise = 70) {
  const lift = Math.sin(Math.PI * progress);
  matchstick(
    c,
    from[0][0] + (to[0][0] - from[0][0]) * progress,
    from[0][1] + (to[0][1] - from[0][1]) * progress - lift * raise,
    from[1][0] + (to[1][0] - from[1][0]) * progress,
    from[1][1] + (to[1][1] - from[1][1]) * progress - lift * raise,
    { head: 'end', accent: true, lift },
  );
}

/** Пунктирный след на месте спички, которую переносят. */
export function drawTrace(c, e) {
  c.save();
  c.globalAlpha = 0.3;
  c.setLineDash([8, 7]);
  c.strokeStyle = '#9ca3af';
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(e[0][0], e[0][1]);
  c.lineTo(e[1][0], e[1][1]);
  c.stroke();
  c.restore();
}
