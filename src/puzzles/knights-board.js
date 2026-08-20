/**
 * Шахматная доска: 4 коня.
 *
 * Задача с двумя решениями, поэтому у сцены есть промежуточная остановка
 * таймлайна на t = 0.5 (см. поле `stops`): первая половина показывает обычное
 * разбиение, вторая — спиральное, из четырёх одинаковых по форме частей.
 * Кадр полностью определяется значением t, состояние снаружи не хранится.
 */

import { U, clamp, ease, notes, text, paragraph, stepsPanel } from '../render/kit.js';

export default {
  id: 'knightsBoard',
  label: 'Шахматная доска: 4 коня',
  group: 'Шахматные задачи',
  description:
    'На шахматной доске стоят 4 коня: a8, b7, c6, d5. Сначала показывается обычное разбиение доски на 4 части — по одному коню в каждой. После повторного запуска показывается второе решение: 4 одинаковые по форме и площади части, образующие спираль.',
  startFact: 'Кони: a8, b7, c6, d5',
  endFact: 'Есть и обычное, и спиральное решение',
  file: 'chessboard-four-knights.gif',

  /** Остановка проигрывателя после первого решения. */
  stops: [0.5],
  stopButtonLabel: 'Показать решение 2',
  stopHint: 'Первое решение показано. Нажмите «Показать решение 2».',

  draw(c, t) {
    const cs = U, bx = 4 * U, by = 7 * U, letters = 'abcdefgh'.split('');
    const knights = [[0, 0], [1, 1], [2, 2], [3, 3]];

    // Решение 1: произвольное корректное разбиение.
    const regions1 = [
      { name: 'A', color: 'rgba(59,130,246,.25)', stroke: '#2563eb', cells: [[0, 0], [1, 0], [2, 0], [0, 1], [0, 2], [1, 2], [0, 3], [1, 3], [0, 4], [1, 4], [0, 5], [1, 5], [0, 6], [1, 6], [0, 7], [1, 7]] },
      { name: 'B', color: 'rgba(245,158,11,.24)', stroke: '#d97706', cells: [[3, 0], [4, 0], [5, 0], [6, 0], [7, 0], [1, 1], [2, 1], [3, 1], [4, 1], [5, 1], [6, 1], [7, 1], [4, 2], [5, 2], [4, 3], [5, 3]] },
      { name: 'C', color: 'rgba(34,197,94,.24)', stroke: '#15803d', cells: [[2, 2], [3, 2], [2, 3], [2, 4], [2, 5], [3, 5], [4, 5], [5, 5], [2, 6], [3, 6], [4, 6], [5, 6], [2, 7], [3, 7], [4, 7], [5, 7]] },
      { name: 'D', color: 'rgba(168,85,247,.22)', stroke: '#7c3aed', cells: [[6, 2], [7, 2], [3, 3], [6, 3], [7, 3], [3, 4], [4, 4], [5, 4], [6, 4], [7, 4], [6, 5], [7, 5], [6, 6], [7, 6], [6, 7], [7, 7]] },
    ];
    // Решение 2: спираль из четырёх конгруэнтных частей по 16 клеток.
    const regions2 = [
      { name: 'A', color: 'rgba(59,130,246,.25)', stroke: '#2563eb', cells: [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [5, 0], [6, 0], [6, 1], [6, 2], [6, 3], [6, 4], [6, 5], [5, 5], [4, 5], [3, 5], [3, 4]] },
      { name: 'B', color: 'rgba(245,158,11,.24)', stroke: '#d97706', cells: [[7, 0], [7, 1], [7, 2], [7, 3], [7, 4], [7, 5], [7, 6], [6, 6], [5, 6], [4, 6], [3, 6], [2, 6], [2, 5], [2, 4], [2, 3], [3, 3]] },
      { name: 'C', color: 'rgba(34,197,94,.24)', stroke: '#15803d', cells: [[7, 7], [6, 7], [5, 7], [4, 7], [3, 7], [2, 7], [1, 7], [1, 6], [1, 5], [1, 4], [1, 3], [1, 2], [2, 2], [3, 2], [4, 2], [4, 3]] },
      { name: 'D', color: 'rgba(168,85,247,.22)', stroke: '#7c3aed', cells: [[0, 7], [0, 6], [0, 5], [0, 4], [0, 3], [0, 2], [0, 1], [1, 1], [2, 1], [3, 1], [4, 1], [5, 1], [5, 2], [5, 3], [5, 4], [4, 4]] },
    ];

    const phase1 = clamp(t / 0.5, 0, 1), phase2 = clamp((t - 0.5) / 0.5, 0, 1), second = t > 0.5;
    const local = second ? phase2 : phase1;
    const step = local < 0.24 ? 0 : local < 0.78 ? 1 : 2;
    const cellRect = (x, y) => [bx + x * cs, by + y * cs, cs, cs];
    const activeRegions = second ? regions2 : regions1;

    function drawBoard(alpha = 1) {
      c.save();
      c.globalAlpha = alpha;
      for (let y = 0; y < 8; y++) {
        for (let x = 0; x < 8; x++) {
          const [px, py, w, h] = cellRect(x, y);
          c.fillStyle = (x + y) % 2 === 0 ? '#f8fafc' : '#e2e8f0';
          c.fillRect(px, py, w, h);
          c.strokeStyle = 'rgba(100,116,139,.45)';
          c.lineWidth = 1;
          c.strokeRect(px, py, w, h);
        }
      }
      c.lineWidth = 3;
      c.strokeStyle = '#475569';
      c.strokeRect(bx, by, cs * 8, cs * 8);
      if (notes()) {
        letters.forEach((ch, i) => {
          text(c, ch, bx + i * cs + cs / 2, by + cs * 8 + 22, 14, 700, '#475569');
          text(c, String(8 - i), bx - 20, by + i * cs + cs / 2 + 4, 14, 700, '#475569');
        });
      }
      c.restore();
    }
    function drawKnight(x, y, a = 1) {
      const [px, py, w, h] = cellRect(x, y);
      c.save();
      c.globalAlpha = a;
      text(c, '♞', px + w / 2, py + h * 0.68, 30, 800, '#111827');
      c.restore();
    }
    function drawRegion(region, a = 1) {
      c.save();
      c.globalAlpha = a;
      region.cells.forEach(([x, y]) => {
        const [px, py, w, h] = cellRect(x, y);
        c.fillStyle = region.color;
        c.fillRect(px + 1.5, py + 1.5, w - 3, h - 3);
      });
      c.restore();
    }
    /** Обводится только внешняя граница области: рисуем рёбра без соседа. */
    function drawOutline(region, a = 1) {
      const regionSet = new Set(region.cells.map(([x, y]) => x + ',' + y));
      const has = (x, y) => regionSet.has(x + ',' + y);
      c.save();
      c.globalAlpha = a;
      c.strokeStyle = region.stroke;
      c.lineWidth = 4;
      c.lineJoin = 'round';
      region.cells.forEach(([x, y]) => {
        const [px, py, w, h] = cellRect(x, y);
        c.beginPath();
        if (!has(x, y - 1)) { c.moveTo(px, py); c.lineTo(px + w, py); }
        if (!has(x + 1, y)) { c.moveTo(px + w, py); c.lineTo(px + w, py + h); }
        if (!has(x, y + 1)) { c.moveTo(px + w, py + h); c.lineTo(px, py + h); }
        if (!has(x - 1, y)) { c.moveTo(px, py + h); c.lineTo(px, py); }
        c.stroke();
      });
      c.restore();
    }

    text(c, 'Четыре коня на шахматной доске', 360, 64, 30, 800);
    text(c, second ? 'Решение 2: одинаковые фигуры и площади' : 'Решение 1: любое корректное разбиение', 360, 108, 22, 800, second ? '#7f1d1d' : '#334155');
    paragraph(
      c,
      second
        ? 'Теперь показываем более сильный вариант: 4 одинаковые по форме части. Самая наглядная схема — спиральное разбиение.'
        : 'Сначала разбиваем доску на 4 части так, чтобы в каждой части оказался ровно один конь.',
      360, 148, { z: 17, maxW: 620, lh: 27 },
    );

    const showBoard = clamp(local / 0.14, 0, 1);
    const showParts = ease(clamp((local - 0.26) / 0.34, 0, 1));
    const finalA = clamp((local - 0.8) / 0.12, 0, 1);
    drawBoard(showBoard);
    knights.forEach(([x, y], i) => drawKnight(x, y, clamp((local - 0.08 - i * 0.03) / 0.14, 0, 1)));

    if (showParts > 0) {
      activeRegions.forEach((r, i) => {
        const a = clamp((showParts - i * 0.12) / 0.65, 0, 1);
        if (a > 0) {
          drawRegion(r, a);
          drawOutline(r, a);
        }
      });
      knights.forEach(([x, y]) => drawKnight(x, y, 1));
    }

    // Легенда справа: сколько коней попало в каждую область.
    if (finalA > 0 && notes()) {
      c.save();
      c.globalAlpha = finalA;
      activeRegions.forEach((r, i) => {
        const knightCount = r.cells.filter(([x, y]) => knights.some((k) => k[0] === x && k[1] === y)).length;
        const cx = bx + cs * 8 + U * 1.4, cy = by + U * 1.2 + i * U * 1.55;
        c.beginPath();
        c.roundRect(cx - 56, cy - 22, 112, 44, 12);
        c.fillStyle = 'rgba(255,255,255,.92)';
        c.fill();
        c.strokeStyle = r.stroke;
        c.lineWidth = 2;
        c.stroke();
        text(c, r.name, cx - 30, cy + 3, 18, 900, r.stroke, 24);
        text(c, '♞ ' + knightCount, cx + 18, cy + 3, 18, 800, '#111827', 42);
      });
      c.restore();
    }

    const steps = second
      ? [
          '1. Возвращаемся к исходному расположению 4 коней.',
          '2. Показываем спиральное разбиение на 4 одинаковые части.',
          '3. В каждой одинаковой части находится ровно один конь.',
        ]
      : [
          '1. Показываем исходное положение четырёх коней.',
          '2. Проводим границы первого корректного разбиения.',
          '3. В финале видно: каждая часть содержит ровно одного коня.',
        ];
    stepsPanel(c, steps, step, {
      y: 900, h: 194, firstY: 938, gap: 56,
      boxH: 48, boxDY: 26, boxR: 12, textDY: 12, z: 18, lh: 26, dimAlpha: 0.42,
    });

    if (finalA > 0 && notes()) {
      text(
        c,
        second
          ? 'Спиральное решение даёт 4 одинаковые области площадью по 16 клеток.'
          : 'Это первое корректное разбиение: 4 области и в каждой по одному коню.',
        360, 860, 19, 750, '#334155',
      );
    }
  },
};
