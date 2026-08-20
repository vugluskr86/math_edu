/**
 * Бумажное кольцо в 2.5D: лист лежит на столе и действительно складывается
 * вокруг оси сгиба. Это не 3D-движок, а ортографическая проекция простой
 * плоскости — поэтому сцена остаётся детерминированной для GIF.
 */

import { clamp, ease, lerp, notes, showGap, text, paragraph, panel, stepsPanel } from '../render/kit.js';

const PAPER = '#f8ecd4';
const EDGE = '#755d3d';
const CUT = '#dc2626';

export default {
  id: 'paperRingTable',
  label: 'Бумажное кольцо: лист на столе (2.5D)',
  group: 'Геометрические и площадные парадоксы',
  description:
    'Псевдо-3D вид на стол: верхняя половина листа поворачивается вокруг линии сгиба, затем видны чередующиеся надрезы и большое кольцо из одной длинной ленты.',
  startFact: 'лист складывается вокруг оси',
  endFact: 'лента раскрывается в кольцо',
  file: 'paper-ring-table-2-5d.gif',

  draw(c, t) {
    const fold = ease(clamp((t - 0.08) / 0.22, 0, 1));
    const cuts = clamp((t - 0.32) / 0.24, 0, 1);
    const inner = clamp((t - 0.56) / 0.13, 0, 1);
    const unfold = ease(clamp((t - 0.71) / 0.22, 0, 1));
    const final = clamp((t - 0.88) / 0.10, 0, 1);
    const step = t < 0.3 ? 0 : t < 0.56 ? 1 : t < 0.71 ? 2 : 3;

    // Ортографическая проекция стола: X вправо, Y вглубь, Z вверх.
    const p = (x, y, z = 0) => [360 + (x - y) * 29, 394 + (x + y) * 13 - z * 34];
    const path = (pts, close = true) => {
      c.beginPath();
      pts.forEach(([px, py], i) => (i ? c.lineTo(px, py) : c.moveTo(px, py)));
      if (close) c.closePath();
    };
    const plane = (points, fill, alpha = 1, width = 2.5) => {
      c.save();
      c.globalAlpha = alpha;
      path(points);
      c.fillStyle = fill;
      c.fill();
      c.strokeStyle = EDGE;
      c.lineWidth = width;
      c.lineJoin = 'round';
      c.stroke();
      c.restore();
    };
    const line3 = (a, b, alpha = 1, color = CUT, width = 3) => {
      c.save();
      c.globalAlpha = alpha;
      c.strokeStyle = color;
      c.lineWidth = width;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(...p(...a));
      c.lineTo(...p(...b));
      c.stroke();
      c.restore();
    };

    function foldedPoint(x, y) {
      // Верхняя половина (y < 3.5) поворачивается на 180° через ось y=3.5.
      if (y >= 3.5) return [x, y, 0];
      const d = 3.5 - y;
      const a = Math.PI * (1 - fold);
      return [x, 3.5 + d * Math.cos(a), d * Math.sin(a)];
    }

    function drawTable() {
      const corners = [p(-2, -2), p(12, -2), p(12, 10), p(-2, 10)];
      c.save();
      path(corners);
      c.fillStyle = '#dbe7ee';
      c.fill();
      c.strokeStyle = '#b5c5d0';
      c.lineWidth = 2;
      c.stroke();
      c.strokeStyle = 'rgba(100,116,139,.23)';
      c.lineWidth = 1;
      for (let i = 0; i <= 12; i += 2) {
        line3([i, -2, 0], [i, 10, 0], 0.55, 'rgba(100,116,139,.4)', 1);
        line3([-2, i - 2, 0], [12, i - 2, 0], 0.55, 'rgba(100,116,139,.4)', 1);
      }
      c.restore();
    }

    function drawSheet(alpha) {
      // Неподвижная нижняя половина и складывающаяся верхняя половина.
      const lower = [[0, 3.5], [10, 3.5], [10, 7], [0, 7]].map(([x, y]) => p(x, y));
      const upper = [[0, 0], [10, 0], [10, 3.5], [0, 3.5]].map(([x, y]) => p(...foldedPoint(x, y)));
      plane(lower, PAPER, alpha);
      plane(upper, '#fff5e3', alpha);
      if (fold < 0.96) line3([0, 3.5, 0.02], [10, 3.5, 0.02], alpha, '#64748b', 2.2);
    }

    function drawCuts(alpha) {
      if (alpha <= 0) return;
      const count = 11;
      for (let i = 0; i < count; i++) {
        const x = 0.45 + i * 0.91;
        const fromFold = i % 2 === 0;
        const progress = clamp((cuts * count - i + 1) / 1.3, 0, 1);
        const a = fromFold ? [x, 3.52, 0.04] : [x, 6.98, 0.04];
        const b = fromFold ? [x, 6.48, 0.04] : [x, 4.02, 0.04];
        line3(a, [lerp(a[0], b[0], progress), lerp(a[1], b[1], progress), .04], alpha * progress);
      }
      // Красные короткие срезы: только внутренние петли на линии сгиба.
      for (let i = 1; i < count - 1; i++) {
        const x = 0.45 + i * 0.91;
        const a = clamp((inner * (count - 2) - (i - 1) + 1) / 1.2, 0, 1);
        line3([x - .22, 3.51, .08], [x + .22, 3.51, .08], alpha * a, '#b91c1c', 4);
      }
      if (inner > 0) {
        line3([.06, 3.51, .08], [.34, 3.51, .08], alpha, '#16a34a', 5);
        line3([9.66, 3.51, .08], [9.94, 3.51, .08], alpha, '#16a34a', 5);
      }
    }

    function drawStandingRing(alpha, scale) {
      const cx = 360, cy = 655, rx = 228, ry = 172;
      c.save();
      c.globalAlpha = alpha;
      c.translate(cx, cy);
      c.scale(scale, scale);
      c.translate(-cx, -cy);
      // Тень на столе делает кольцо стоящим, а не нарисованным плоско.
      c.fillStyle = 'rgba(30,41,59,.18)';
      c.beginPath();
      c.ellipse(cx + 28, cy + ry + 24, rx * .82, 24, 0, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = '#6f593c';
      c.lineWidth = 54;
      c.beginPath();
      c.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      c.stroke();
      c.strokeStyle = PAPER;
      c.lineWidth = 46;
      c.beginPath();
      c.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      c.stroke();
      c.strokeStyle = 'rgba(117,93,61,.62)';
      c.lineWidth = 2;
      for (let i = 0; i < 10; i++) {
        const a = -2.45 + i * .57;
        const px = cx + Math.cos(a) * rx, py = cy + Math.sin(a) * ry;
        c.beginPath();
        c.moveTo(px - Math.cos(a) * 15, py - Math.sin(a) * 15);
        c.lineTo(px + Math.cos(a) * 15, py + Math.sin(a) * 15);
        c.stroke();
      }
      c.restore();
    }

    function drawPerson(alpha) {
      c.save();
      c.globalAlpha = alpha;
      c.strokeStyle = '#2563eb';
      c.fillStyle = 'rgba(37,99,235,.12)';
      c.lineWidth = 4.5;
      c.beginPath(); c.arc(360, 585, 23, 0, Math.PI * 2); c.fill(); c.stroke();
      c.beginPath();
      c.moveTo(360, 610); c.lineTo(360, 695);
      c.moveTo(360, 631); c.lineTo(316, 668);
      c.moveTo(360, 631); c.lineTo(404, 668);
      c.moveTo(360, 695); c.lineTo(331, 748);
      c.moveTo(360, 695); c.lineTo(389, 748);
      c.stroke();
      c.restore();
    }

    text(c, 'Бумажное кольцо: лист на столе', 360, 64, 30, 800);
    paragraph(c, 'Вид под углом: верхняя половина действительно поворачивается вокруг сгиба.', 360, 112, { z: 18, maxW: 620, lh: 27 });
    drawTable();
    if (unfold < .97) {
      drawSheet(1 - unfold * .85);
      if (fold > .93) drawCuts(1 - unfold * .62);
    }
    if (unfold > 0) drawStandingRing(clamp(unfold * 1.45, 0, 1), lerp(.35, 1, unfold));
    if (final > 0) drawPerson(final);

    if (notes()) {
      const caption = final > 0 ? 'Кольцо стоит в вертикальной плоскости; его замкнутость видна по контуру.' : inner > 0 ? 'Зелёные крайние петли остаются целыми и удерживают ленту.' : cuts > 0 ? 'Надрезы чередуются от сгиба и свободного края.' : 'Синяя линия — ось, вокруг которой складывается лист.';
      panel(c, 76, 858, 568, 54, .98);
      text(c, caption, 360, 885, 18, 800, final > 0 ? '#166534' : '#334155');
    }
    if (showGap() && final > 0) {
      c.save(); c.globalAlpha = final; c.strokeStyle = '#16a34a'; c.lineWidth = 3; c.setLineDash([7, 6]);
      c.beginPath(); c.ellipse(360, 655, 183, 130, 0, 0, Math.PI * 2); c.stroke(); c.restore();
    }
    stepsPanel(c, [
      '1. Лист лежит на столе; верхняя половина складывается по синей оси.',
      '2. На сложенном листе делают чередующиеся прорези.',
      '3. Внутренние петли сгиба разрезают; две крайние остаются целыми.',
      '4. Длинная лента расправляется и образует вертикальное кольцо.',
    ], step, { y: 948, h: 270, firstY: 973, gap: 51, boxH: 32, boxDY: 15, textDY: 0, z: 14, lh: 21 });
  },
};
