/**
 * Паук и муха: кратчайший путь по стенам.
 *
 * Боковая грань разворачивается в плоскость передней, точки соединяются
 * прямой, затем грань складывается обратно — путь остаётся на поверхности.
 */

import {
  U, clamp, lerp, ease, notes, showGap,
  text, paragraph, poly, stepsPanel, dimension, dimLabel,
} from '../render/kit.js';

export default {
  id: 'spider',
  label: 'Паук и муха: кратчайший путь по стенам',
  group: 'Геометрические и площадные парадоксы',
  description:
    'Паук и муха сидят в противоположных углах параллелепипеда. Боковая грань разворачивается в плоскость передней, точки соединяются прямой, и путь возвращается на поверхность.',
  startFact: 'Противоположные углы',
  endFact: 'Путь по поверхности',
  file: 'spider-and-fly-fold-and-return.gif',

  draw(c, t) {
    function point(x, y, r, fill, stroke = '#fff') {
      c.save();
      c.beginPath();
      c.arc(x, y, r, 0, Math.PI * 2);
      c.fillStyle = fill;
      c.fill();
      c.lineWidth = 2.5;
      c.strokeStyle = stroke;
      c.stroke();
      c.restore();
    }
    function spiderIcon(x, y, s = 1) {
      c.save();
      c.translate(x, y);
      c.strokeStyle = '#111827';
      c.lineWidth = 2.2 * s;
      c.lineCap = 'round';
      for (let i = 0; i < 4; i++) {
        const yy = (-10 + i * 6) * s;
        c.beginPath();
        c.moveTo(-5 * s, yy * 0.55);
        c.lineTo(-15 * s, yy);
        c.lineTo(-21 * s, yy + (i < 2 ? -5 : 5) * s);
        c.stroke();
        c.beginPath();
        c.moveTo(5 * s, yy * 0.55);
        c.lineTo(15 * s, yy);
        c.lineTo(21 * s, yy + (i < 2 ? -5 : 5) * s);
        c.stroke();
      }
      c.beginPath();
      c.ellipse(0, 4 * s, 8 * s, 11 * s, 0, 0, Math.PI * 2);
      c.fillStyle = '#111827';
      c.fill();
      c.beginPath();
      c.arc(0, -7 * s, 6 * s, 0, Math.PI * 2);
      c.fill();
      c.restore();
    }
    function flyIcon(x, y, s = 1) {
      c.save();
      c.translate(x, y);
      c.fillStyle = 'rgba(255,255,255,.92)';
      c.strokeStyle = '#374151';
      c.lineWidth = 1.7 * s;
      c.beginPath();
      c.ellipse(-6 * s, -2 * s, 7 * s, 4 * s, -0.45, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.beginPath();
      c.ellipse(6 * s, -2 * s, 7 * s, 4 * s, 0.45, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.beginPath();
      c.ellipse(0, 3 * s, 4 * s, 8 * s, 0, 0, Math.PI * 2);
      c.fillStyle = '#374151';
      c.fill();
      c.restore();
    }
    function quad(pts, fill, stroke = '#64748b', lw = 2, dash = []) {
      c.save();
      c.fillStyle = fill;
      c.strokeStyle = stroke;
      c.lineWidth = lw;
      if (dash.length) c.setLineDash(dash);
      poly(c, pts);
      c.fill();
      c.stroke();
      c.restore();
    }
    const mix = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];

    const long = 10 * U, short = 4 * U, dx = 4 * U, dy = -2 * U, fx = U, fy = 8 * U;
    const front = [[fx, fy], [fx + long, fy], [fx + long, fy + short], [fx, fy + short]];
    const rightStart = [[fx + long, fy], [fx + long + dx, fy + dy], [fx + long + dx, fy + short + dy], [fx + long, fy + short]];
    const top = [[fx, fy], [fx + long, fy], [fx + long + dx, fy + dy], [fx + dx, fy + dy]];
    const back = [[fx + dx, fy + dy], [fx + long + dx, fy + dy], [fx + long + dx, fy + short + dy], [fx + dx, fy + short + dy]];
    const left = [[fx, fy], [fx + dx, fy + dy], [fx + dx, fy + short + dy], [fx, fy + short]];
    const rightFlat = [[fx + long, fy], [fx + long + short, fy], [fx + long + short, fy + short], [fx + long, fy + short]];

    // k — степень разворота боковой грани, step — активный шаг пояснения.
    let k = 0, step = 0;
    if (t < 0.16) { k = 0; step = 0; }
    else if (t < 0.42) { k = ease((t - 0.16) / 0.26); step = 0; }
    else if (t < 0.62) { k = 1; step = 1; }
    else if (t < 0.86) { k = 1 - ease((t - 0.62) / 0.24); step = 2; }
    else { k = 0; step = 2; }

    text(c, 'Паук и муха', 360, 64, 32, 800);
    paragraph(c, 'Кратчайший путь по стенам — прямая на развороте грани.', 360, 112, { z: 18 });

    quad(back, 'rgba(148,163,184,.04)', '#94a3b8', 1.6, [7, 6]);
    quad(left, 'rgba(168,85,247,.09)', '#6d28d9', 2);
    quad(top, 'rgba(59,130,246,.10)', '#2563eb', 2);
    quad(front, 'rgba(245,158,11,.12)', '#475569', 2.3);
    c.save();
    c.globalAlpha = 0.15;
    quad(rightFlat, 'rgba(34,197,94,.05)', '#94a3b8', 1.5, [6, 5]);
    c.restore();
    const rightNow = rightStart.map((q, i) => mix(q, rightFlat[i], k));
    quad(rightNow, 'rgba(34,197,94,.12)', '#15803d', 2.2);

    // Ось, вокруг которой разворачивается боковая грань.
    c.save();
    c.setLineDash([7, 5]);
    c.strokeStyle = '#334155';
    c.lineWidth = 2.2;
    c.beginPath();
    c.moveTo(front[1][0], front[1][1]);
    c.lineTo(front[2][0], front[2][1]);
    c.stroke();
    c.restore();
    dimLabel(c, front[1][0] - 64, (front[1][1] + front[2][1]) / 2 + 60, 'ось поворота', 16);

    const spider0 = rightStart[1], spider1 = rightFlat[1];
    const spider = mix(spider0, spider1, k);
    const fly = { x: front[0][0], y: front[3][1] };

    c.save();
    c.setLineDash([7, 7]);
    c.strokeStyle = 'rgba(220,38,38,.34)';
    c.lineWidth = 2.2;
    c.beginPath();
    c.moveTo(spider[0], spider[1]);
    c.lineTo(fly.x, fly.y);
    c.stroke();
    c.restore();

    // Точка, где путь пересекает ребро между гранями.
    const hingeX = front[1][0], hingeY = fy + (short * short) / (long + short);
    const drawA = clamp((t - 0.42) / 0.14, 0, 1);
    if (showGap() && drawA > 0) {
      c.save();
      c.strokeStyle = '#dc2626';
      c.lineWidth = 5;
      c.lineCap = 'round';
      if (t < 0.62) {
        c.beginPath();
        c.moveTo(spider1[0], spider1[1]);
        c.lineTo(lerp(spider1[0], fly.x, drawA), lerp(spider1[1], fly.y, drawA));
        c.stroke();
      } else {
        c.beginPath();
        c.moveTo(spider[0], spider[1]);
        c.lineTo(hingeX, hingeY);
        c.lineTo(fly.x, fly.y);
        c.stroke();
      }
      c.restore();
    }

    spiderIcon(spider[0] + 6, spider[1] - 8, 0.82);
    point(spider[0], spider[1], 6, '#111827');
    flyIcon(fly.x - 10, fly.y + 7, 1.04);
    point(fly.x, fly.y, 6, '#dc2626');
    dimLabel(c, spider[0] + 30, spider[1] - 34, 'паук', 16);
    dimLabel(c, fly.x - 30, fly.y + 30, 'муха', 16);

    dimension(c, front[3][0], front[3][1], front[2][0], front[2][1], '30', 34);
    dimension(c, front[0][0], front[0][1], front[3][0], front[3][1], '12', 34);
    dimension(c, front[1][0], front[1][1], rightFlat[1][0], rightFlat[1][1], '12', -30, 17);

    if (notes()) text(c, 'через воздух нельзя', 360, fy + short + 96, 21, 800, '#dc2626');

    const steps = [
      '1. Разворачиваем боковую грань в плоскость передней.',
      '2. Соединяем паука и муху прямой — это и есть кратчайший путь.',
      '3. Складываем грань обратно: путь остаётся на поверхности.',
    ];
    stepsPanel(c, steps, step, { y: 760, firstY: 800 });

    if (t >= 0.86 && notes()) {
      text(c, 'Путь идёт по двум граням и короче любого обхода по рёбрам.', 360, 1060, 20, 700, '#334155');
    }
  },
};
