/**
 * Лента Мёбиуса.
 *
 * Основная сцена рисуется отдельным WebGL-рендерером. 2D-часть — подписи,
 * объяснения и детерминированный fallback для GIF/браузеров без WebGL.
 */

import { clamp, notes, text, paragraph, panel, stepsPanel } from '../render/kit.js';

function smoothstep(a, b, v) {
  if (a === b) return v >= b ? 1 : 0;
  const x = clamp((v - a) / (b - a), 0, 1);
  return x * x * (3 - 2 * x);
}

function stage(t) {
  if (t < .20) return 0;
  if (t < .58) return 1;
  if (t < .79) return 2;
  return 3;
}

/** Упрощённый 2D fallback: плоская лента -> восьмёркообразная проекция -> шар. */
function drawFallback(c, t) {
  const form = smoothstep(.18, .58, t);
  const ballPhase = clamp((t - .62) / .36, 0, 1);

  c.save();
  c.translate(368, 575);

  if (form < .04) {
    c.fillStyle = '#f8ddb0';
    c.strokeStyle = '#92400e';
    c.lineWidth = 3;
    c.beginPath();
    c.roundRect(-230, -69, 460, 138, 18);
    c.fill();
    c.stroke();

    // Внутренние линии идут по клеткам сетки (шаг 46px) и совпадают с фоном.
    c.strokeStyle = 'rgba(180,83,9,.35)';
    c.lineWidth = 2;
    for (let x = -184; x <= 184; x += 46) {
      c.beginPath();
      c.moveTo(x, -69);
      c.lineTo(x, 69);
      c.stroke();
    }

    text(c, 'A', -256, -92, 17, 800, '#b45309');
    text(c, 'B', 256, -92, 17, 800, '#b45309');
  } else {
    // Проекция ленты Мёбиуса: две границы с полуоборотом.
    const ptsTop = [], ptsBottom = [];
    const R = 178, w = 54;
    const count = 180;
    for (let i = 0; i <= count; i++) {
      const u = i / count * Math.PI * 2;
      const v = w * Math.cos(u / 2);
      const x = (R + v) * Math.cos(u);
      const y = .57 * (R + v) * Math.sin(u) + 34 * Math.sin(u / 2);
      ptsTop.push([x, y]);
      const v2 = -w * Math.cos(u / 2);
      ptsBottom.push([(R + v2) * Math.cos(u), .57 * (R + v2) * Math.sin(u) - 34 * Math.sin(u / 2)]);
    }

    const drawPath = (pts) => {
      c.beginPath();
      pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y));
      c.stroke();
    };

    c.globalAlpha = Math.min(1, form * 1.3);
    c.lineWidth = 44;
    c.strokeStyle = 'rgba(248,221,176,.88)';
    drawPath(ptsTop.map((p, i) => [(p[0] + ptsBottom[i][0]) / 2, (p[1] + ptsBottom[i][1]) / 2]));
    c.lineWidth = 3;
    c.strokeStyle = '#92400e';
    drawPath(ptsTop);
    drawPath(ptsBottom);

    if (ballPhase > 0) {
      // Два оборота, чтобы показать возврат в исходное локальное положение.
      const u = ballPhase * Math.PI * 4;
      const v = 22;
      const x = (R + v * Math.cos(u / 2)) * Math.cos(u);
      const y = .57 * (R + v * Math.cos(u / 2)) * Math.sin(u) + 34 * Math.sin(u / 2);
      c.beginPath();
      c.arc(x, y, 16, 0, Math.PI * 2);
      c.fillStyle = '#2563eb';
      c.fill();
      c.strokeStyle = '#fff';
      c.lineWidth = 3;
      c.stroke();
    }
  }

  c.restore();
}

export default {
  id: 'mobiusStrip',
  label: 'Лента Мёбиуса: полоса → лента → шар',
  group: 'Топология',
  description:
    'Плоская бумажная полоса изгибается, один конец получает полуоборот 180° и склеивается с другим. Затем шар катится по одной непрерывной поверхности ленты Мёбиуса.',
  startFact: 'Плоская полоса: две стороны и два края',
  endFact: 'Лента Мёбиуса: одна сторона, один край',
  file: 'mobius-strip.gif',
  webgl: true,
  webglRenderer: 'mobius',
  idleLoop: true,

  draw(c, t, { webglActive = false } = {}) {
    const current = stage(t);
    text(c, 'Лента Мёбиуса', 360, 62, 32, 800);
    paragraph(
      c,
      'Полуоборот перед склейкой превращает обычную полосу в одностороннюю поверхность.',
      360,
      108,
      { z: 18, maxW: 620, lh: 27 },
    );

    if (!webglActive) drawFallback(c, t);
    else {
      text(c, '3D WebGL', 360, 874, 13, 800, '#94a3b8');
    }

    const titles = [
      '1. Плоская полоса',
      '2. Изгиб + полуоборот 180°',
      '3. Первый круг шара',
      '4. Второй круг: возврат',
    ];
    const bodies = [
      'Берём обычную прямоугольную полосу. Пока её концы свободны, у неё легко различить лицевую и обратную стороны.',
      'Концы сближаются, но перед соединением один конец разворачивается на 180°. После склейки обычного разделения на «верх» и «низ» уже нет.',
      'Шар движется немного в стороне от средней линии. За один круг он непрерывно переходит туда, что на исходной полосе считалось бы другой стороной.',
      'Только после второго круга шар возвращается в исходную локальную ориентацию. Это наглядное проявление односторонности ленты Мёбиуса.',
    ];

    if (notes()) {
      panel(c, 72, 934, 576, 154, .98);
      text(c, titles[current], 360, 968, 22, 800, '#af734d');
      paragraph(c, bodies[current], 360, 1006, { z: 15, maxW: 520, lh: 22, color: '#475569', weight: 650 });
    }

    if (notes() && t >= .62) {
      const p = clamp((t - .62) / .36, 0, 1);
      const laps = p * 2;
      const firstDone = laps >= 1;
      panel(c, 188, 1100, 344, 62, .97);
      text(
        c,
        firstDone ? `Шар: ${laps.toFixed(1)} круга из 2` : `Шар: ${laps.toFixed(1)} круга`,
        360,
        1131,
        17,
        800,
        firstDone ? '#166534' : '#1d4ed8',
      );
    }

    if (notes()) {
      stepsPanel(c, [
        '1. Полоса лежит плоско.',
        '2. Концы сближаются, один конец получает полуоборот.',
        '3. После склейки шар проходит первый круг и оказывается на «другой стороне».',
        '4. Второй круг возвращает шар туда, откуда он начал.',
      ], current, {
        y: 1174,
        h: 94,
        firstY: 1191,
        gap: 20,
        boxH: 18,
        boxDY: 7,
        textDY: -2,
        z: 11.5,
        lh: 16,
        maxW: 550,
      });
    }
  },
};
