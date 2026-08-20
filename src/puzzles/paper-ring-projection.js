/**
 * Ортографическая развертка того же фокуса.
 * Цвет и номер каждой полосы связывают разрезанный сложенный лист с участком
 * финального кольца; это объясняет топологию без перспективных искажений.
 */

import { clamp, ease, notes, showGap, text, paragraph, panel, stepsPanel } from '../render/kit.js';

const COLORS = ['#2563eb', '#7c3aed', '#db2777', '#ea580c', '#ca8a04', '#16a34a', '#0891b2', '#4f46e5', '#be123c', '#c2410c'];

export default {
  id: 'paperRingProjection',
  label: 'Бумажное кольцо: проекция-развёртка',
  group: 'Геометрические и площадные парадоксы',
  description:
    'Ортографическая схема: номера и цвета полос на сложенном листе соответствуют последовательным участкам итогового кольца. Так видна причина его большого периметра.',
  startFact: 'сложенный лист и змеевидный рез',
  endFact: 'та же лента, замкнутая в кольцо',
  file: 'paper-ring-orthographic-projection.gif',

  draw(c, t) {
    const cutA = clamp((t - .10) / .30, 0, 1);
    const mapA = clamp((t - .45) / .24, 0, 1);
    const ringA = ease(clamp((t - .66) / .24, 0, 1));
    const final = clamp((t - .88) / .10, 0, 1);
    const step = t < .44 ? 0 : t < .66 ? 1 : 2;
    const x = 102, y = 244, w = 516, h = 212, n = 10;
    const line = (x1, y1, x2, y2, alpha = 1, color = '#dc2626', width = 3) => {
      c.save(); c.globalAlpha = alpha; c.strokeStyle = color; c.lineWidth = width; c.lineCap = 'round';
      c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); c.restore();
    };

    function foldedSheet(alpha) {
      c.save();
      c.globalAlpha = alpha;
      c.fillStyle = '#f8ecd4'; c.strokeStyle = '#755d3d'; c.lineWidth = 3;
      c.beginPath(); c.roundRect(x, y, w, h, 12); c.fill(); c.stroke();
      c.strokeStyle = 'rgba(117,93,61,.55)'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(x + 8, y + 8); c.lineTo(x + w - 8, y + 8); c.stroke();
      c.restore();
      for (let i = 0; i < n; i++) {
        const xx = x + 26 + i * (w - 52) / (n - 1);
        const fromFold = i % 2 === 0;
        const a = clamp((cutA * n - i + 1) / 1.35, 0, 1) * alpha;
        const sy = fromFold ? y + 4 : y + h - 4;
        const ey = fromFold ? y + h - 30 : y + 30;
        line(xx, sy, xx, sy + (ey - sy) * Math.min(1, cutA * n - i + 1), a);
      }
      if (cutA > .52) {
        for (let i = 1; i < n - 1; i++) {
          const xx = x + 26 + i * (w - 52) / (n - 1);
          line(xx - 13, y + 3, xx + 13, y + 3, alpha, '#b91c1c', 4);
        }
        line(x + 5, y + 3, x + 22, y + 3, alpha, '#16a34a', 5);
        line(x + w - 22, y + 3, x + w - 5, y + 3, alpha, '#16a34a', 5);
      }
      if (notes() && alpha > .5) text(c, 'сложенный лист: вид сверху', 360, 214, 18, 800, '#334155');
    }

    function route(alpha) {
      // Одна непрерывная змейка: цвет каждой её секции совпадает с цветом на кольце.
      const left = 120, right = 600, top = 525, gap = 24;
      c.save(); c.globalAlpha = alpha;
      for (let i = 0; i < n; i++) {
        const yy = top + i * gap;
        const forward = i % 2 === 0;
        const a = forward ? left : right, b = forward ? right : left;
        c.strokeStyle = COLORS[i]; c.lineWidth = 13; c.lineCap = 'round';
        c.beginPath(); c.moveTo(a, yy); c.lineTo(b, yy); c.stroke();
        if (i < n - 1) {
          c.strokeStyle = '#755d3d'; c.lineWidth = 3;
          c.beginPath(); c.arc(b, yy + gap / 2, gap / 2, forward ? -Math.PI / 2 : Math.PI / 2, forward ? Math.PI / 2 : 3 * Math.PI / 2); c.stroke();
        }
        text(c, String(i + 1), (a + b) / 2, yy + 5, 13, 800, '#fff');
      }
      c.restore();
      if (notes() && alpha > .5) text(c, 'одна длинная лента: вид сверху', 360, 498, 18, 800, '#334155');
    }

    function ring(alpha) {
      const cx = 360, cy = 804, rx = 232, ry = 126;
      c.save(); c.globalAlpha = alpha;
      c.strokeStyle = '#755d3d'; c.lineWidth = 48;
      c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); c.stroke();
      for (let i = 0; i < n; i++) {
        const a0 = -Math.PI / 2 + i * Math.PI * 2 / n + .025;
        const a1 = -Math.PI / 2 + (i + 1) * Math.PI * 2 / n - .025;
        c.strokeStyle = COLORS[i]; c.lineWidth = 37;
        c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, a0, a1); c.stroke();
        const am = (a0 + a1) / 2;
        text(c, String(i + 1), cx + Math.cos(am) * rx, cy + Math.sin(am) * ry + 5, 15, 800, '#fff');
      }
      c.restore();
      if (notes() && alpha > .5) text(c, 'та же лента, замкнутая в большое кольцо', 360, 972, 19, 800, '#166534');
      if (showGap() && final > 0) {
        c.save(); c.globalAlpha = final; c.strokeStyle = '#16a34a'; c.lineWidth = 3; c.setLineDash([7, 6]);
        c.beginPath(); c.ellipse(cx, cy, rx - 35, ry - 35, 0, 0, Math.PI * 2); c.stroke(); c.restore();
      }
    }

    text(c, 'Бумажное кольцо: проекция-развёртка', 360, 64, 29, 800);
    paragraph(c, 'Цвет и номер показывают, куда каждая узкая полоса сложенного листа попадает после раскрытия.', 360, 112, { z: 18, maxW: 620, lh: 27 });
    foldedSheet(1 - mapA * .35);
    if (mapA > 0) route(mapA);
    if (ringA > 0) ring(ringA);
    if (notes()) {
      panel(c, 76, 1000, 568, 54, .98);
      text(c, ringA > 0 ? 'Номера идут по кругу без разрыва: кольцо действительно замкнуто.' : 'Крайние зелёные петли замыкают путь из полос.', 360, 1027, 18, 800, ringA > 0 ? '#166534' : '#334155');
    }
    stepsPanel(c, [
      '1. На сложенном листе прорези чередуются с двух сторон.',
      '2. После вскрытия внутренних петель получается одна непрерывная змейка.',
      '3. Змейка сгибается в кольцо: одинаковые номера показывают тот же материал.',
    ], step, { y: 1068, h: 164, firstY: 1094, gap: 48, boxH: 30, boxDY: 14, textDY: 0, z: 14, lh: 20 });
  },
};
