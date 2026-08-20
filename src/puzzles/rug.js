/**
 * Коврик: из 120×90 в квадрат 100×100.
 *
 * У прямоугольного коврика срезаны два противоположных угла 20×40.
 * Оставшуюся фигуру режут гребенчатой линией на две части; верхнюю
 * сдвигают на один зуб (20 вправо, 10 вверх) и получают квадрат 100×100.
 *
 * Таймлайн: исходная форма → срез углов → разрез → разделение → сдвиг → квадрат.
 */

import {
  U, clamp, lerp, ease, notes,
  text, paragraph, poly, stepsPanel, dimension, dimLabel, dimArrow, later,
} from '../render/kit.js';

export default {
  id: 'rug',
  label: 'Коврик: из 120×90 в квадрат 100×100',
  group: 'Геометрические и площадные парадоксы',
  description:
    'Прямоугольный коврик 120×90 см потерял два противоположных угла 20×40 см. Оставшуюся фигуру разрезают точной гребенчатой линией на две равные части. Верхнюю зубчатую часть сдвигают на один зуб — на 20 см вправо и 10 см вверх — и получают квадрат 100×100 см.',
  startFact: '120×90, срезаны два угла 20×40',
  endFact: 'квадрат 100×100, площадь та же',
  file: 'rug-120x90-to-100x100.gif',

  draw(c, t) {
    const O = { x: 2 * U, y: 7 * U }, rug = '#f2dfbd';
    const rect = [[0, 0], [12, 0], [12, 9], [0, 9]];
    const cutTR = [[10, 0], [12, 0], [12, 4]];
    const cutBL = [[0, 5], [0, 9], [2, 9]];
    const hex = [[0, 0], [10, 0], [12, 4], [12, 9], [2, 9], [0, 5]];

    // Точный разрез из оригинального решения: вертикальный участок 5 клеток,
    // затем повторяющиеся наклонные зубья 2×4.
    const seam = [[10, 0], [10, 5], [8, 1], [8, 6], [6, 2], [6, 7], [4, 3], [4, 8], [2, 4], [2, 9]];

    // Неподвижная нижняя часть B и подвижная верхняя гребенчатая часть A.
    // A + (+2,-1) вместе с B точно образует квадрат 10×10.
    const pieceB = [[10, 0], [12, 4], [12, 9], [2, 9], [2, 4], [4, 8], [4, 3], [6, 7], [6, 2], [8, 6], [8, 1], [10, 5]];
    const pieceA = [[0, 0], [10, 0], [10, 5], [8, 1], [8, 6], [6, 2], [6, 7], [4, 3], [4, 8], [2, 4], [2, 9], [0, 5]];
    const finalSeam = [[2, 4], [4, 8], [4, 3], [6, 7], [6, 2], [8, 6], [8, 1], [10, 5], [10, 0], [12, 4]];

    const cutA = clamp((t - 0.10) / 0.13, 0, 1);
    const removeA = ease(clamp((t - 0.23) / 0.14, 0, 1));
    const revealPieces = clamp((t - 0.32) / 0.12, 0, 1);
    const seamA = clamp((t - 0.42) / 0.13, 0, 1);
    const splitA = ease(clamp((t - 0.55) / 0.09, 0, 1));
    const moveA = ease(clamp((t - 0.66) / 0.20, 0, 1));
    const finalA = clamp((t - 0.86) / 0.12, 0, 1);
    const step = t < 0.23 ? 0 : t < 0.37 ? 1 : t < 0.55 ? 2 : t < 0.66 ? 3 : t < 0.86 ? 4 : 5;

    const px = ([x, y], dx = 0, dy = 0, raise = 0) => [O.x + x * U + dx, O.y + y * U + dy - raise];
    const points = (arr, dx = 0, dy = 0, raise = 0) => arr.map((p) => px(p, dx, dy, raise));

    function fillShape(arr, { fill = rug, stroke = '#111827', lineWidth = 3, alpha = 1, shadow = 0 } = {}) {
      c.save();
      c.globalAlpha = alpha;
      if (shadow) {
        c.shadowColor = 'rgba(0,0,0,.25)';
        c.shadowBlur = 12 + shadow * 12;
        c.shadowOffsetX = 4;
        c.shadowOffsetY = 8;
      }
      poly(c, arr);
      c.fillStyle = fill;
      c.fill();
      c.shadowColor = 'transparent';
      c.strokeStyle = stroke;
      c.lineWidth = lineWidth;
      c.lineJoin = 'round';
      c.stroke();
      c.restore();
    }
    /** Штриховка «отрезанных» углов. */
    function hatch(arr, alpha = 1) {
      c.save();
      c.globalAlpha = alpha;
      poly(c, arr);
      c.clip();
      c.strokeStyle = 'rgba(17,24,39,.48)';
      c.lineWidth = 2;
      const xs = arr.map((p) => p[0]), ys = arr.map((p) => p[1]);
      const minX = Math.min(...xs) - 80, maxX = Math.max(...xs) + 80;
      const minY = Math.min(...ys) - 80, maxY = Math.max(...ys) + 80;
      for (let x = minX - 300; x < maxX + 300; x += 12) {
        c.beginPath();
        c.moveTo(x, minY);
        c.lineTo(x + (maxY - minY), maxY);
        c.stroke();
      }
      c.restore();
    }
    function drawPath(arr, alpha = 1, dx = 0, dy = 0, raise = 0, color = '#dc2626', width = 4) {
      c.save();
      c.globalAlpha = alpha;
      c.strokeStyle = color;
      c.lineWidth = width;
      c.lineJoin = 'round';
      c.lineCap = 'round';
      c.beginPath();
      arr.forEach((p, i) => {
        const [x, y] = px(p, dx, dy, raise);
        i ? c.lineTo(x, y) : c.moveTo(x, y);
      });
      c.stroke();
      c.restore();
    }

    text(c, 'Коврик: из 120×90 в квадрат 100×100', 360, 64, 30, 800);
    paragraph(c, 'Два противоположных угла по 20×40 см срезаны. Зубчатую часть вынимают и сдвигают на один зуб без поворота.', 360, 112, { z: 18, maxW: 620, lh: 27 });
    if (notes()) text(c, step < 5 ? 'Исходная форма коврика' : 'Получившийся квадрат', 360, 196, 23, 800, step < 5 ? '#334155' : '#7f1d1d');

    // 1. Исходный прямоугольник и повреждённые углы.
    if (removeA < 1) {
      fillShape(points(rect), { fill: rug, alpha: 1 - removeA * 0.15 });
      const tr = points(cutTR, removeA * 0.72 * U, -removeA * 0.48 * U);
      const bl = points(cutBL, -removeA * 0.72 * U, removeA * 0.48 * U);
      fillShape(tr, { fill: '#e5e7eb', stroke: '#6b7280', lineWidth: 2.4, alpha: 1 - removeA * 0.12 });
      fillShape(bl, { fill: '#e5e7eb', stroke: '#6b7280', lineWidth: 2.4, alpha: 1 - removeA * 0.12 });
      hatch(tr, 1 - removeA * 0.1);
      hatch(bl, 1 - removeA * 0.1);
      if (cutA > 0) {
        drawPath([[10, 0], [12, 4]], cutA, 0, 0, 0, '#dc2626', 4);
        drawPath([[0, 5], [2, 9]], cutA, 0, 0, 0, '#dc2626', 4);
      }
    }

    // 2–5. Точный разрез и перестановка двух частей.
    if (revealPieces > 0) {
      const separationX = 0.34 * U * splitA * (1 - moveA);
      const separationY = -0.20 * U * splitA * (1 - moveA);
      const targetX = 2 * U, targetY = -1 * U;
      const aDx = lerp(separationX, targetX, moveA);
      const aDy = lerp(separationY, targetY, moveA);
      const lift = Math.sin(Math.PI * moveA) * 0.72 * U;

      fillShape(points(pieceB), { fill: 'rgba(59,130,246,.28)', stroke: '#1d4ed8', lineWidth: 2.6, alpha: revealPieces });
      fillShape(points(pieceA, aDx, aDy, lift), { fill: 'rgba(245,158,11,.30)', stroke: '#b45309', lineWidth: 2.6, alpha: revealPieces, shadow: Math.sin(Math.PI * moveA) });

      if (seamA > 0 && moveA < 0.03) drawPath(seam, seamA, 0, 0, 0, '#dc2626', 4.5);
      if (moveA > 0 && moveA < 0.98) {
        // Контур зубчатого края движется вместе с частью A.
        drawPath(seam, Math.max(0.45, 1 - moveA * 0.3), aDx, aDy, lift, '#dc2626', 4);
      }
      if (finalA > 0) drawPath(finalSeam, finalA, 0, 0, 0, '#dc2626', 3.5);

      if (notes() && splitA > 0) {
        dimLabel(c, O.x + 8.5 * U, O.y + 6.2 * U, 'B', 18);
        dimLabel(c, O.x + 3.8 * U + aDx, O.y + 3.8 * U + aDy - lift, 'A', 18);
      }
    } else if (removeA >= 1) {
      fillShape(points(hex), { fill: rug });
    }

    // Исходные размеры полностью исчезают до перестановки; новые появляются только у квадрата.
    const oldDimsA = 1 - clamp((t - 0.30) / 0.16, 0, 1);
    const newDimsA = clamp((t - 0.86) / 0.12, 0, 1);
    dimension(c, O.x, O.y + 9 * U, O.x + 12 * U, O.y + 9 * U, '120', 34, 17, oldDimsA);
    dimension(c, O.x, O.y, O.x, O.y + 9 * U, '90', 34, 17, oldDimsA);
    dimension(c, O.x + 10 * U, O.y, O.x + 12 * U, O.y, '20', -28, 16, oldDimsA);
    dimension(c, O.x + 12 * U, O.y, O.x + 12 * U, O.y + 4 * U, '40', -28, 16, oldDimsA);

    dimension(c, O.x + 2 * U, O.y + 9 * U, O.x + 12 * U, O.y + 9 * U, '100', 32, 17, newDimsA);
    dimension(c, O.x + 2 * U, O.y + 9 * U, O.x + 2 * U, O.y - U, '100', -34, 17, newDimsA);

    // Направление сдвига остаётся пояснением, а не размерной линией.
    if (notes() && moveA > 0.05 && moveA < 0.96) {
      const ax = O.x + 3.2 * U, ay = O.y + 4.4 * U, bx = ax + 2 * U, by = ay - U;
      later(() => {
        c.save();
        c.globalAlpha = Math.sin(Math.PI * moveA);
        c.strokeStyle = '#7f1d1d';
        c.lineWidth = 3;
        c.lineCap = 'round';
        c.beginPath();
        c.moveTo(ax, ay);
        c.lineTo(bx, by);
        c.stroke();
        dimArrow(c, bx, by, ax, ay);
        c.restore();
      });
      dimLabel(c, (ax + bx) / 2, (ay + by) / 2 - 24, '20 вправо, 10 вверх', 15, Math.sin(Math.PI * moveA));
    }

    if (finalA > 0) {
      c.save();
      c.globalAlpha = finalA;
      c.strokeStyle = '#7f1d1d';
      c.lineWidth = 3.5;
      c.strokeRect(O.x + 2 * U, O.y - U, 10 * U, 10 * U);
      c.restore();
    }

    if (notes()) {
      const steps = [
        '1. Показан коврик 120×90 с повреждёнными углами 20×40.',
        '2. Два треугольных угла отрезаются.',
        '3. Проводится точный гребенчатый разрез.',
        '4. Верхняя зубчатая часть A вынимается из части B.',
        '5. Часть A сдвигается на один зуб: 20 вправо и 10 вверх.',
        '6. Обе части образуют квадрат 100×100.',
      ];
      stepsPanel(c, steps, step, {
        y: 1024, h: 206, firstY: 1050, gap: 29,
        boxH: 25, boxDY: 14, boxR: 8, textDY: 0, z: 14, lh: 18,
      });
      if (finalA > 0) {
        text(c, 'Площадь до перестановки: 10 000 см²', 360, 968, 18, 700, '#334155');
        text(c, 'Площадь квадрата: 100 × 100 = 10 000 см²', 360, 996, 18, 800, '#7f1d1d');
      }
    }
  },
};
