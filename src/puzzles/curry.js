/**
 * Пропавший квадрат Карри.
 *
 * Одни и те же четыре детали складываются в две «одинаковые» фигуры 13×5.
 * Гипотенуза на самом деле ломаная: наверху излом вогнут внутрь, внизу
 * выгнут наружу. Разница ровно в одну клетку — внизу она становится дыркой.
 */

import {
  U, clamp, ease, lerp, notes, showGap,
  text, paragraph, dimension, dimLabel, drawRigidPiece, drawGhost,
} from '../render/kit.js';

export default {
  id: 'curry',
  label: 'Пропавший квадрат Карри',
  group: 'Геометрические и площадные парадоксы',
  description:
    'Одни и те же четыре детали складываются в две «одинаковые» фигуры 13×5. Гипотенуза на самом деле ломаная: наверху излом вогнут внутрь, внизу выгнут наружу. Разница ровно в одну клетку, и внизу она превращается в дырку.',
  startFact: '4 детали, площадь 32',
  endFact: 'Появляется пустая клетка 1×1',
  file: 'curry-missing-square.gif',

  draw(c, t) {
    const unit = U, top = { x: 46, y: 230 }, bottom = { x: 46, y: 782 };
    const pieces = [
      { id: '1', color: '#ef4444', points: [[0, 3], [8, 3], [8, 0]], start: { x: 0, y: 2 }, end: { x: 5, y: 0 } },
      { id: '2', color: '#3b82f6', points: [[0, 2], [5, 2], [5, 0]], start: { x: 8, y: 0 }, end: { x: 0, y: 3 } },
      { id: '3', color: '#f59e0b', points: [[0, 0], [0, 2], [2, 2], [2, 1], [5, 1], [5, 0]], start: { x: 8, y: 2 }, end: { x: 5, y: 3 } },
      { id: '4', color: '#22c55e', points: [[2, 0], [5, 0], [5, 2], [0, 2], [0, 1], [2, 1]], start: { x: 8, y: 3 }, end: { x: 8, y: 3 } },
    ];

    /** Рамка фигуры: прямая-обманка пунктиром и настоящая ломаная красным. */
    function frame(o, kink) {
      c.save();
      c.strokeStyle = '#111827';
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(o.x, o.y + 5 * unit);
      c.lineTo(o.x + 13 * unit, o.y + 5 * unit);
      c.lineTo(o.x + 13 * unit, o.y);
      c.stroke();
      c.setLineDash([7, 6]);
      c.lineWidth = 2;
      c.strokeStyle = '#9ca3af';
      c.beginPath();
      c.moveTo(o.x, o.y + 5 * unit);
      c.lineTo(o.x + 13 * unit, o.y);
      c.stroke();
      c.restore();
      c.save();
      c.strokeStyle = '#dc2626';
      c.lineWidth = 2.5;
      c.beginPath();
      c.moveTo(o.x, o.y + 5 * unit);
      c.lineTo(o.x + kink[0] * unit, o.y + kink[1] * unit);
      c.lineTo(o.x + 13 * unit, o.y);
      c.stroke();
      c.beginPath();
      c.arc(o.x + kink[0] * unit, o.y + kink[1] * unit, 5, 0, Math.PI * 2);
      c.fillStyle = '#dc2626';
      c.fill();
      c.restore();
    }

    text(c, 'Пропавший квадрат Карри', 360, 64, 31, 800);
    paragraph(c, 'Гипотенуза — не прямая, а ломаная из двух разных наклонов.', 360, 112, { z: 18 });
    text(c, 'Излом вогнут внутрь: площадь 32', 360, 196, 23, 800, '#334155');
    text(c, 'Излом выгнут наружу: место под 33', 360, 748, 23, 800, '#b91c1c');
    frame(top, [8, 2]);
    frame(bottom, [5, 3]);

    [[top, 8, 2], [bottom, 5, 3]].forEach(([o, kx, ky]) => {
      dimension(c, o.x, o.y + 5 * unit, o.x + kx * unit, o.y + 5 * unit, String(kx), 28, 17);
      dimension(c, o.x + kx * unit, o.y + 5 * unit, o.x + 13 * unit, o.y + 5 * unit, String(13 - kx), 28, 17);
      dimension(c, o.x, o.y + 5 * unit, o.x + 13 * unit, o.y + 5 * unit, '13', 70, 17);
      dimension(c, o.x + 13 * unit, o.y, o.x + 13 * unit, o.y + ky * unit, String(ky), -28, 17);
      dimension(c, o.x + 13 * unit, o.y + ky * unit, o.x + 13 * unit, o.y + 5 * unit, String(5 - ky), -28, 17);
    });

    if (notes()) paragraph(c, 'Наклоны 3:8 и 2:5 почти равны, поэтому подмена незаметна.', 360, 1200, { z: 18, weight: 700, color: '#475569' });

    pieces.forEach((piece) => drawGhost(c, piece, { x: top.x + piece.start.x * unit, y: top.y + piece.start.y * unit, a: 0 }, unit));
    const m = ease(clamp(t / 0.86, 0, 1));
    pieces.forEach((piece, i) => {
      const delay = i * 0.055, local = ease(clamp((m - delay) / (1 - delay), 0, 1)), lift = Math.sin(Math.PI * local);
      drawRigidPiece(c, piece, {
        x: lerp(top.x + piece.start.x * unit, bottom.x + piece.end.x * unit, local),
        y: lerp(top.y + piece.start.y * unit, bottom.y + piece.end.y * unit, local) - lift * (38 + i * 7),
        a: 0,
        lift,
      }, unit);
    });

    if (notes()) {
      dimLabel(c, top.x + 4 * unit, top.y + 3.06 * unit, 'наклон 3:8', 16);
      dimLabel(c, top.x + 10.5 * unit, top.y + 0.58 * unit, 'наклон 2:5', 16);
      dimLabel(c, bottom.x + 2.5 * unit, bottom.y + 3.55 * unit, 'наклон 2:5', 16);
      dimLabel(c, bottom.x + 9 * unit, bottom.y + 1.05 * unit, 'наклон 3:8', 16);
    }

    if (showGap()) {
      const a = clamp((t - 0.86) / 0.14, 0, 1);
      if (a > 0) {
        c.save();
        c.globalAlpha = a;
        c.fillStyle = '#fff';
        c.fillRect(bottom.x + 7 * unit, bottom.y + 4 * unit, unit, unit);
        c.strokeStyle = '#dc2626';
        c.lineWidth = 4;
        c.strokeRect(bottom.x + 7 * unit, bottom.y + 4 * unit, unit, unit);
        const lx = bottom.x + 8 * unit, ly = bottom.y + 4.5 * unit;
        const tx = bottom.x + 10 * unit, ty = bottom.y + 7.4 * unit;
        if (notes()) {
          c.lineCap = 'round';
          c.strokeStyle = '#fff';
          c.lineWidth = 6;
          c.beginPath();
          c.moveTo(lx, ly);
          c.lineTo(tx - 30, ty - 16);
          c.stroke();
          c.strokeStyle = '#dc2626';
          c.lineWidth = 2;
          c.beginPath();
          c.moveTo(lx, ly);
          c.lineTo(tx - 30, ty - 16);
          c.stroke();
        }
        c.restore();
        if (notes()) text(c, 'пустая клетка 1×1', 430, ty, 22, 800, '#dc2626');
      }
    }
  },
};
