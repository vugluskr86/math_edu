/**
 * Загадочное исчезновение палочки (задача 96 из советского сборника).
 *
 * 13 палочек в прямоугольнике. Разрез MN идёт через верхний конец первой
 * палочки и нижний конец последней; после сдвига половин вдоль разреза
 * остаётся 12 палочек, каждая длиннее исходной на 1/12.
 *
 * Таймлайн: прямоугольник → линия разреза → сдвиг половин → пересчёт палочек.
 */

import {
  U, clamp, lerp, ease, notes, showGap,
  text, paragraph, panel, stepsPanel, dimension, dimLabel,
} from '../render/kit.js';

export default {
  id: 'disappearing',
  label: 'Загадочное исчезновение палочки',
  group: 'Геометрические и площадные парадоксы',
  description:
    '13 палочек в прямоугольнике. Разрез MN проходит через верхний конец первой палочки и нижний конец последней; при сдвиге половин вдоль разреза остаётся 12 палочек, каждая длиннее на 1/12.',
  startFact: '13 палочек',
  endFact: '12 палочек, каждая +1/12',
  file: 'disappearing-stick.gif',

  draw(c, t) {
    const n = 13, s = U, padX = U, L = 4 * U, marg = U;
    const wRect = padX * 2 + (n - 1) * s, X0 = U; // 644 в ширину, всё по сетке
    const grow = L / (n - 1), slope = grow / s;   // прирост длины и наклон MN

    const cutA = clamp((t - 0.08) / 0.18, 0, 1);
    const moveA = ease(clamp((t - 0.34) / 0.26, 0, 1));
    const countA = clamp((t - 0.66) / 0.12, 0, 1);
    const noteA = clamp((t - 0.78) / 0.12, 0, 1);
    const stepIdx = t < 0.08 ? 0 : t < 0.34 ? 1 : 2;

    const aniY = 6 * U; // прямоугольник виден с первого кадра
    const aniTop = aniY + marg, aniBot = aniTop + L, first = X0 + padX;

    function figure(o, opt) {
      const yTop = o.y, yBot = o.y + L + 2 * marg, stTop = o.y + marg, stBot = stTop + L, x1 = o.x + wRect;
      const cy = (x) => stTop + (x - (o.x + padX)) * slope;
      const yL = cy(o.x), yR = cy(x1);
      const top = [[o.x, yTop], [x1, yTop], [x1, yR], [o.x, yL]];
      const bot = [[o.x, yL], [x1, yR], [x1, yBot], [o.x, yBot]];
      const dx = -s * opt.move, dy = -grow * opt.move, A = opt.alpha;

      function piece(pts, ddx, ddy, fill) {
        const q = pts.map(([px, py]) => [px + ddx, py + ddy]);
        c.save();
        c.beginPath();
        q.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
        c.closePath();
        c.globalAlpha = A * opt.cut;
        c.fillStyle = fill;
        c.fill();
        if (opt.cut > 0) { c.strokeStyle = '#475569'; c.lineWidth = 2.2; c.stroke(); }
        c.restore();
      }
      function sticks(pts, ddx, ddy) {
        c.save();
        c.globalAlpha = A;
        c.beginPath();
        pts.forEach(([px, py], i) => (i ? c.lineTo(px + ddx, py + ddy) : c.moveTo(px + ddx, py + ddy)));
        c.closePath();
        c.clip();
        c.strokeStyle = '#111827';
        c.lineWidth = 5;
        c.lineCap = 'butt';
        for (let i = 0; i < n; i++) {
          const xx = first + i * s + ddx;
          c.beginPath();
          c.moveTo(xx, stTop + ddy);
          c.lineTo(xx, stBot + ddy);
          c.stroke();
        }
        c.restore();
      }

      if (opt.move > 0) {
        c.save();
        c.globalAlpha = 0.55;
        c.setLineDash([8, 7]);
        c.strokeStyle = '#cbd5e1';
        c.lineWidth = 2;
        c.strokeRect(o.x, yTop, wRect, yBot - yTop);
        c.restore();
      }
      piece(bot, 0, 0, 'rgba(245,158,11,.16)');
      piece(top, dx, dy, 'rgba(59,130,246,.16)');
      sticks(bot, 0, 0);
      sticks(top, dx, dy);
      if (opt.move <= 0) {
        c.save();
        c.globalAlpha = A;
        c.strokeStyle = '#334155';
        c.lineWidth = 2.6;
        c.strokeRect(o.x, yTop, wRect, yBot - yTop);
        c.restore();
      }
      if (opt.cut > 0 && opt.move <= 0) {
        c.save();
        c.globalAlpha = A;
        c.strokeStyle = '#111827';
        c.lineWidth = 3.4;
        c.lineCap = 'round';
        c.beginPath();
        c.moveTo(o.x, yL);
        c.lineTo(lerp(o.x, x1, opt.cut), lerp(yL, yR, opt.cut));
        c.stroke();
        c.restore();
        if (notes()) {
          dimLabel(c, o.x + 4, yL - 28, 'M', 17, A);
          if (opt.cut > 0.85) dimLabel(c, x1 - 4, yR + 28, 'N', 17, A * clamp((opt.cut - 0.85) / 0.15, 0, 1));
        }
      }
      if (opt.move > 0) {
        c.save();
        c.globalAlpha = 0.5 * opt.move;
        c.setLineDash([6, 6]);
        c.strokeStyle = '#94a3b8';
        c.lineWidth = 1.6;
        c.beginPath();
        c.moveTo(o.x, stTop);
        c.lineTo(x1, stTop);
        c.stroke();
        c.restore();
      }
      if (opt.newNums > 0 && showGap()) {
        c.save();
        c.globalAlpha = opt.newNums;
        c.setLineDash([7, 6]);
        c.strokeStyle = 'rgba(37,99,235,.8)';
        c.lineWidth = 2;
        for (let i = 0; i < n - 1; i++) {
          const xx = first + i * s;
          c.beginPath();
          c.roundRect(xx - 14, stTop - grow - 9, 28, L + grow + 18, 8);
          c.stroke();
        }
        c.setLineDash([]);
        if (notes()) {
          // Перечёркнутый кружок на месте «исчезнувшей» тринадцатой палочки.
          const gx = first + 12 * s, gy = (stTop + stBot) / 2;
          c.strokeStyle = '#dc2626';
          c.lineWidth = 3;
          c.beginPath();
          c.arc(gx, gy, 19, 0, Math.PI * 2);
          c.stroke();
          c.beginPath();
          c.moveTo(gx - 12, gy - 12);
          c.lineTo(gx + 12, gy + 12);
          c.stroke();
        }
        c.restore();
      }
      if (opt.nums > 0) {
        c.save();
        c.globalAlpha = opt.nums * A;
        for (let i = 0; i < n; i++) text(c, String(i + 1), first + i * s, stBot + 26, 18, 700, '#475569', 60);
        c.restore();
      }
      if (opt.newNums > 0) {
        c.save();
        c.globalAlpha = opt.newNums;
        for (let i = 0; i < n - 1; i++) text(c, String(i + 1), first + i * s, stBot + 26, 19, 800, '#b91c1c', 60);
        c.restore();
      }
    }

    text(c, 'Загадочное исчезновение', 360, 64, 32, 800);
    paragraph(c, 'Разрежем прямоугольник по прямой MN и сдвинем половины вдоль разреза.', 360, 112, { z: 20 });

    const cap = moveA >= 1 ? 'Стало: 12 палочек' : cutA > 0 ? 'Разрезаем по MN и сдвигаем' : '13 палочек в прямоугольнике';
    text(c, cap, 360, 230, 24, 800, moveA >= 1 ? '#b91c1c' : '#334155');
    figure({ x: X0, y: aniY }, { cut: cutA, move: moveA, alpha: 1, nums: 1 - moveA, newNums: countA });

    if (moveA < 1) dimension(c, X0 + wRect - 23, aniTop, X0 + wRect - 23, aniBot, '1', 0, 17, 1 - moveA);
    if (countA > 0) {
      dimension(c, X0 + wRect - 23, aniTop - grow, X0 + wRect - 23, aniBot, '13/12', 0, 17, countA);
      dimension(c, first, aniTop - grow, first, aniTop, '+1/12', -28, 16, countA);
      if (notes()) text(c, '13 → 12: одна палочка «исчезла»', 360, 624, 25, 800, '#b91c1c');
    }
    if (notes()) {
      const steps = [
        '1. Прямоугольник, в нём 13 одинаковых палочек.',
        '2. Разрез MN: через верх первой палочки и низ последней.',
        '3. Половины сдвигаются вдоль разреза — палочек 12.',
      ];
      stepsPanel(c, steps, stepIdx, { y: 680 });
      if (noteA > 0) {
        panel(c, 62, 960, 596, 232, noteA);
        c.save();
        c.globalAlpha = noteA;
        let y = paragraph(c, 'MN отсекает от каждой следующей палочки на 1/12 больше её длины.', 360, 1002, { z: 19, weight: 800, color: '#334155', maxW: 548, lh: 30 });
        y = paragraph(c, 'При сдвиге отсечённый кусочек приставляется к нижней части соседней палочки слева.', 360, y + 8, { z: 18, color: '#475569', maxW: 548, lh: 29 });
        paragraph(c, 'Все 12 палочки стали длиннее на 1/12 — на глаз это незаметно.', 360, y + 8, { z: 18, weight: 700, color: '#7f1d1d', maxW: 548, lh: 29 });
        c.restore();
      }
    }
  },
};
