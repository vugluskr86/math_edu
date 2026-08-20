/**
 * Спички: перевернуть домик.
 *
 * Квадрат из четырёх спичек остаётся на месте, две наклонные спички
 * крыши переносятся вниз.
 */

import { U, clamp, lerp, ease, notes, showGap, text, paragraph, stepsPanel, dimLabel, matchstick } from '../render/kit.js';
import { headSide } from './shared/seven-segment.js';

export default {
  id: 'matchHouse',
  label: 'Спички: перевернуть домик',
  group: 'Задачи со спичками',
  description:
    'Переложите две спички так, чтобы домик оказался перевёрнутым. Квадрат остаётся на месте, а две наклонные спички крыши перемещаются вниз.',
  startFact: 'Крыша находится сверху',
  endFact: 'Крыша находится снизу',
  file: 'matches-turn-house.gif',

  draw(c, t) {
    const side = 3 * U, cx = 360, topY = 390;
    const left = cx - side / 2, right = cx + side / 2, bottom = topY + side;
    const apexTop = [cx, topY - side * 0.72], apexBottom = [cx, bottom + side * 0.72];
    const square = [
      [[left, topY], [right, topY]],
      [[right, topY], [right, bottom]],
      [[right, bottom], [left, bottom]],
      [[left, bottom], [left, topY]],
    ];
    const roofStart = [[[left, topY], apexTop], [apexTop, [right, topY]]];
    const roofEnd = [[[left, bottom], apexBottom], [apexBottom, [right, bottom]]];

    text(c, 'Переверните домик', 360, 64, 31, 800);
    paragraph(c, 'Переложите две спички. Квадрат трогать нельзя.', 360, 112, { z: 19 });
    text(c, t < 0.82 ? 'Крыша сверху' : 'Крыша снизу', 360, 210, 25, 800, t < 0.82 ? '#334155' : '#b91c1c');

    square.forEach((e) => matchstick(c, e[0][0], e[0][1], e[1][0], e[1][1], { head: headSide(e) }));

    // Пунктирный след исходной крыши.
    c.save();
    c.globalAlpha = 0.28;
    c.setLineDash([8, 7]);
    c.strokeStyle = '#9ca3af';
    c.lineWidth = 3;
    roofStart.forEach((e) => {
      c.beginPath();
      c.moveTo(e[0][0], e[0][1]);
      c.lineTo(e[1][0], e[1][1]);
      c.stroke();
    });
    c.restore();

    const m = ease(clamp((t - 0.20) / 0.58, 0, 1));
    roofStart.forEach((e, i) => {
      const local = ease(clamp((m - i * 0.08) / (1 - i * 0.08), 0, 1));
      const lift = Math.sin(Math.PI * local), d = roofEnd[i];
      matchstick(
        c,
        lerp(e[0][0], d[0][0], local), lerp(e[0][1], d[0][1], local) - lift * 76,
        lerp(e[1][0], d[1][0], local), lerp(e[1][1], d[1][1], local) - lift * 76,
        { head: headSide(e), accent: true, lift },
      );
    });
    if (notes() && m < 1) {
      roofStart.forEach((e, i) => dimLabel(c, (e[0][0] + e[1][0]) / 2, (e[0][1] + e[1][1]) / 2 - 24, String(i + 1), 17, 1 - m));
    }

    const solved = clamp((t - 0.80) / 0.16, 0, 1);
    if (solved > 0 && showGap()) {
      c.save();
      c.globalAlpha = solved;
      c.fillStyle = 'rgba(220,38,38,.09)';
      c.strokeStyle = '#dc2626';
      c.lineWidth = 3;
      c.setLineDash([10, 7]);
      c.beginPath();
      c.moveTo(left, bottom);
      c.lineTo(apexBottom[0], apexBottom[1]);
      c.lineTo(right, bottom);
      c.closePath();
      c.fill();
      c.stroke();
      c.restore();
    }

    const steps = [
      '1. Четыре спички квадрата остаются неподвижными.',
      '2. Переносим две наклонные спички крыши вниз.',
      '3. Домик перевёрнут, длина спичек не изменилась.',
    ];
    stepsPanel(c, steps, t < 0.2 ? 0 : t < 0.8 ? 1 : 2, { y: 780, firstY: 820 });
  },
};
