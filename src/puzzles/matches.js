/**
 * Спички: 5 квадратов → 4.
 *
 * Шестнадцать спичек образуют крест из пяти квадратов. Две спички у нижнего
 * левого угла сдвигаются на клетку: горизонтальная вниз, вертикальная влево.
 * Остаются четыре квадрата — три малых и один большой 2×2.
 */

import {
  U, clamp, lerp, ease, notes, showGap,
  text, paragraph, dimension, matchstick,
} from '../render/kit.js';

export default {
  id: 'matches',
  label: 'Спички: 5 квадратов → 4',
  group: 'Задачи со спичками',
  description:
    'Шестнадцать спичек образуют крест из пяти квадратов. Две спички у нижнего левого угла сдвигаются на одну клетку: горизонтальная вниз, вертикальная влево. Остаются четыре квадрата — три маленьких и один большой 2×2, все шестнадцать спичек на месте и ни одного свободного конца.',
  startFact: '16 спичек, 5 квадратов',
  endFact: '4 квадрата: 3 малых + 1 большой',
  file: 'matches-five-to-four.gif',

  draw(c, t) {
    const unit = 4 * U, o = { x: 2 * U, y: 6 * U };
    const cells = [[1, 0], [0, 1], [1, 1], [2, 1], [1, 2]];
    // Ключ ребра не зависит от порядка концов — так дубликаты рёбер схлопываются.
    const key = ([a, b], [d, e]) => {
      const q = [[a, b], [d, e]].sort((u, v) => u[0] - v[0] || u[1] - v[1]);
      return q[0].join(',') + '|' + q[1].join(',');
    };
    const initial = new Map();
    for (const [x, y] of cells) {
      for (const pair of [
        [[x, y], [x + 1, y]],
        [[x, y + 1], [x + 1, y + 1]],
        [[x, y], [x, y + 1]],
        [[x + 1, y], [x + 1, y + 1]],
      ]) {
        initial.set(key(...pair), pair);
      }
    }
    const moves = [
      { from: [[0, 2], [1, 2]], to: [[0, 3], [1, 3]] },
      { from: [[1, 2], [1, 3]], to: [[0, 2], [0, 3]] },
    ];
    const movedKeys = new Set(moves.map((m) => key(...m.from)));
    const fixed = [...initial].filter(([k]) => !movedKeys.has(k)).map(([, e]) => e);
    const px = ([x, y]) => [o.x + x * unit, o.y + y * unit];
    // Псевдослучайная, но стабильная сторона головки спички.
    const headSide = ([[x1, y1], [x2, y2]]) => ((x1 * 3 + y1 * 7 + x2 * 5 + y2 * 11) % 2 ? 'start' : 'end');

    text(c, 'Спички: 5 квадратов → 4', 360, 64, 31, 800);
    paragraph(c, '16 спичек, переложены две — длина спички не меняется.', 360, 112, { z: 18 });
    text(c, t < 0.9 ? 'Пять квадратов' : 'Четыре квадрата', 360, 196, 25, 800, t < 0.9 ? '#334155' : '#b91c1c');

    const shown = showGap() ? clamp((t - 0.86) / 0.14, 0, 1) : 0;
    if (shown > 0) {
      c.save();
      c.globalAlpha = shown;
      [[1, 0, 1], [1, 1, 1], [2, 1, 1], [0, 1, 2]].forEach(([x, y, s]) => {
        const big = s === 2;
        c.fillStyle = big ? 'rgba(220,38,38,.13)' : 'rgba(37,99,235,.13)';
        c.fillRect(o.x + x * unit, o.y + y * unit, s * unit, s * unit);
        c.setLineDash(big ? [12, 9] : [7, 6]);
        c.lineWidth = big ? 3.5 : 2;
        c.strokeStyle = big ? '#dc2626' : '#2563eb';
        c.strokeRect(o.x + x * unit, o.y + y * unit, s * unit, s * unit);
        c.setLineDash([]);
      });
      c.restore();
    }

    // Пунктирные следы исходного положения переложенных спичек.
    c.save();
    c.globalAlpha = 0.3;
    c.setLineDash([8, 7]);
    c.strokeStyle = '#9ca3af';
    c.lineWidth = 3;
    moves.forEach((move) => {
      const [a, b] = move.from.map(px);
      c.beginPath();
      c.moveTo(a[0], a[1]);
      c.lineTo(b[0], b[1]);
      c.stroke();
    });
    c.restore();

    dimension(c, o.x + unit, o.y, o.x + 2 * unit, o.y, '1', -30);
    if (shown > 0) {
      dimension(c, o.x, o.y + unit, o.x, o.y + 3 * unit, '2', 34, 16, shown);
      dimension(c, o.x, o.y + 3 * unit, o.x + 2 * unit, o.y + 3 * unit, '2', 34, 16, shown);
    }

    fixed.forEach((edge) => {
      const [a, b] = edge.map(px);
      matchstick(c, a[0], a[1], b[0], b[1], { head: headSide(edge) });
    });

    const m = ease(clamp(t / 0.86, 0, 1));
    moves.forEach((move, i) => {
      const delay = i * 0.1, local = ease(clamp((m - delay) / (1 - delay), 0, 1)), lift = Math.sin(Math.PI * local);
      const [sa, sb] = move.from.map(px), [ea, eb] = move.to.map(px), off = lift * 78;
      matchstick(
        c,
        lerp(sa[0], ea[0], local), lerp(sa[1], ea[1], local) - off,
        lerp(sb[0], eb[0], local), lerp(sb[1], eb[1], local) - off,
        { head: headSide(move.from), accent: true, lift },
      );
    });

    if (notes() && m < 1) {
      moves.forEach((move, i) => {
        const [a, b] = move.from.map(px), cx = (a[0] + b[0]) / 2, cy = (a[1] + b[1]) / 2;
        c.save();
        c.globalAlpha = 1 - m;
        c.beginPath();
        c.arc(cx, cy, 19, 0, Math.PI * 2);
        c.fillStyle = 'rgba(255,255,255,.92)';
        c.fill();
        text(c, String(i + 1), cx, cy + 1, 19, 800, '#111827', 60);
        c.restore();
      });
    }

    if (shown > 0 && notes()) {
      c.save();
      c.globalAlpha = shown;
      text(c, '3 малых + 1 большой = 4', 360, 940, 26, 800, '#dc2626');
      c.restore();
    }
  },
};
