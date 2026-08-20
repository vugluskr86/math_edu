/**
 * Спички: развернуть стрелку.
 *
 * Древко из двух спичек неподвижно, две спички наконечника переносятся
 * на противоположный конец.
 */

import { U, clamp, lerp, ease, notes, showGap, text, paragraph, stepsPanel, dimLabel, matchstick } from '../render/kit.js';
import { headSide } from './shared/seven-segment.js';

export default {
  id: 'matchArrow',
  label: 'Спички: развернуть стрелку',
  group: 'Задачи со спичками',
  description:
    'Переложите две спички наконечника, чтобы стрелка вместо правой стороны указывала влево. Две спички древка остаются на месте.',
  startFact: 'Стрелка направлена вправо',
  endFact: 'Стрелка направлена влево',
  file: 'matches-turn-arrow.gif',

  draw(c, t) {
    const y = 500, len = 3 * U, x0 = 176, x1 = x0 + len, x2 = x1 + len;
    const fixed = [[[x0, y], [x1, y]], [[x1, y], [x2, y]]];
    const start = [[[x2, y], [x2 - U * 1.7, y - U * 1.7]], [[x2, y], [x2 - U * 1.7, y + U * 1.7]]];
    const end = [[[x0, y], [x0 + U * 1.7, y - U * 1.7]], [[x0, y], [x0 + U * 1.7, y + U * 1.7]]];

    text(c, 'Разверните стрелку', 360, 64, 31, 800);
    paragraph(c, 'Переложите две спички наконечника. Древко остаётся на месте.', 360, 112, { z: 19 });
    text(c, t < 0.82 ? 'Стрелка смотрит вправо' : 'Стрелка смотрит влево', 360, 210, 25, 800, t < 0.82 ? '#334155' : '#b91c1c');

    fixed.forEach((e) => matchstick(c, e[0][0], e[0][1], e[1][0], e[1][1], { head: headSide(e) }));

    c.save();
    c.globalAlpha = 0.3;
    c.setLineDash([8, 7]);
    c.strokeStyle = '#9ca3af';
    c.lineWidth = 3;
    start.forEach((e) => {
      c.beginPath();
      c.moveTo(e[0][0], e[0][1]);
      c.lineTo(e[1][0], e[1][1]);
      c.stroke();
    });
    c.restore();

    const m = ease(clamp((t - 0.20) / 0.58, 0, 1));
    start.forEach((e, i) => {
      const local = ease(clamp((m - i * 0.08) / (1 - i * 0.08), 0, 1));
      const lift = Math.sin(Math.PI * local), d = end[i];
      matchstick(
        c,
        lerp(e[0][0], d[0][0], local), lerp(e[0][1], d[0][1], local) - lift * 72,
        lerp(e[1][0], d[1][0], local), lerp(e[1][1], d[1][1], local) - lift * 72,
        { head: headSide(e), accent: true, lift },
      );
    });
    if (notes() && m < 1) {
      start.forEach((e, i) => dimLabel(c, (e[0][0] + e[1][0]) / 2 + 28, (e[0][1] + e[1][1]) / 2, String(i + 1), 17, 1 - m));
    }

    const solved = clamp((t - 0.80) / 0.16, 0, 1);
    if (solved > 0 && showGap()) {
      c.save();
      c.globalAlpha = solved;
      c.fillStyle = 'rgba(220,38,38,.10)';
      c.strokeStyle = '#dc2626';
      c.lineWidth = 3;
      c.setLineDash([10, 7]);
      c.beginPath();
      c.moveTo(x0, y);
      c.lineTo(x0 + U * 1.7, y - U * 1.7);
      c.lineTo(x0 + U * 1.25, y);
      c.lineTo(x0 + U * 1.7, y + U * 1.7);
      c.closePath();
      c.fill();
      c.stroke();
      c.restore();
    }

    const steps = [
      '1. Две горизонтальные спички образуют неподвижное древко.',
      '2. Переносим наклонные спички на левый конец.',
      '3. Наконечник теперь направляет стрелку влево.',
    ];
    stepsPanel(c, steps, t < 0.2 ? 0 : t < 0.8 ? 1 : 2, { y: 760, firstY: 800 });
  },
};
