/**
 * Парадокс шахматной доски (Фибоначчи): 8×8 = 64 → 13×5 = 65.
 *
 * Четыре детали доски перекладываются в прямоугольник. «Лишняя» клетка
 * появляется из-за незаметного диагонального зазора между деталями.
 */

import {
  U, clamp, lerp, ease, notes, showGap,
  text, paragraph, poly, outline, dimension, drawRigidPiece, drawGhost,
} from '../render/kit.js';

export default {
  id: 'square',
  label: 'Парадокс шахматной доски (Фибоначчи)',
  group: 'Геометрические и площадные парадоксы',
  description:
    'Возьмите шахматную доску 8×8 и разрежьте её на 4 части. Те же части можно переложить в прямоугольник 5×13, который кажется площадью 65. Лишняя клетка возникает из-за крошечного диагонального зазора между деталями.',
  startFact: '8×8 = 64',
  endFact: '13×5 = 65',
  file: 'paradox-8x8-13x5.gif',

  draw(c, t) {
    const S = { x: 184, y: 230 }, R = { x: 92, y: 828 };
    const pieces = [
      { id: 'A', color: '#ef4444', points: [[0, 0], [3, 0], [5, 5], [0, 5]], start: { x: 0, y: 0, a: 0 }, end: { x: 5, y: 0, a: 90 } },
      { id: 'B', color: '#3b82f6', points: [[0, 0], [5, 0], [5, 5], [2, 5]], start: { x: 3, y: 0, a: 0 }, end: { x: 13, y: 0, a: 90 } },
      { id: 'C', color: '#22c55e', points: [[0, 0], [8, 0], [0, 3]], start: { x: 0, y: 5, a: 0 }, end: { x: 5, y: 0, a: 0 } },
      { id: 'D', color: '#f59e0b', points: [[0, 0], [8, -3], [8, 0]], start: { x: 0, y: 8, a: 0 }, end: { x: 0, y: 5, a: 0 } },
    ];

    text(c, 'Парадокс шахматной доски (Фибоначчи)', 360, 64, 30, 800);
    paragraph(c, 'Те же 4 детали из доски 8×8 складываются в прямоугольник 5×13. «Лишняя» клетка появляется из-за незаметного диагонального зазора.', 360, 112, { z: 18, maxW: 620, lh: 27 });
    text(c, 'Шахматная доска: 8 × 8 = 64', 360, 190, 24, 800, '#334155');
    text(c, 'Прямоугольник: 13 × 5 = 65', 360, 770, 24, 800, '#334155');
    outline(c, S, 8, 8);
    outline(c, R, 13, 5);
    dimension(c, S.x, S.y + 8 * U, S.x + 8 * U, S.y + 8 * U, '8', 30);
    dimension(c, S.x, S.y + 8 * U, S.x, S.y, '8', -30);
    dimension(c, R.x, R.y, R.x + 13 * U, R.y, '13', -30);
    dimension(c, R.x, R.y + 5 * U, R.x, R.y, '5', -30);

    // Пунктирные «призраки» исходного положения деталей.
    pieces.forEach((piece) => drawGhost(c, piece, { x: S.x + piece.start.x * U, y: S.y + piece.start.y * U, a: piece.start.a }));

    const m = clamp(t / 0.86, 0, 1);
    pieces.forEach((piece, i) => {
      const d = i * 0.055, l = ease(clamp((m - d) / (1 - d), 0, 1)), lift = Math.sin(Math.PI * l);
      drawRigidPiece(c, piece, {
        x: lerp(S.x + piece.start.x * U, R.x + piece.end.x * U, l),
        y: lerp(S.y + piece.start.y * U, R.y + piece.end.y * U, l) - lift * (32 + i * 7),
        a: lerp(piece.start.a, piece.end.a, l),
        lift,
      });
    });

    if (showGap()) {
      const a = clamp((t - 0.86) / 0.14, 0, 1);
      if (a > 0) {
        const pts = [[R.x, R.y + 5 * U], [R.x + 5 * U, R.y + 3 * U], [R.x + 13 * U, R.y], [R.x + 8 * U, R.y + 2 * U]];
        c.save();
        c.globalAlpha = a;
        poly(c, pts);
        c.fillStyle = '#dc2626';
        c.fill();
        c.strokeStyle = '#fff';
        c.lineWidth = 2;
        c.stroke();
        if (notes()) {
          c.strokeStyle = '#dc2626';
          c.lineWidth = 2;
          c.lineCap = 'round';
          c.beginPath();
          c.moveTo(R.x + 2 * U, R.y + 4.2 * U);
          c.lineTo(R.x + 2.4 * U, R.y + 6.1 * U);
          c.stroke();
        }
        c.restore();
        if (notes()) text(c, 'зазор площадью 1 клетка', 360, R.y + 6.9 * U, 23, 800, '#dc2626');
      }
    }
  },
};
