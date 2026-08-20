/**
 * Большое кольцо из листа бумаги.
 *
 * Лист складывают вдоль длинной стороны. Чередующиеся надрезы почти доходят
 * до противоположного края, а внутренние петли сгиба разрезают отдельно.
 * Две крайние петли остаются целыми — поэтому после разворачивания полоска
 * остаётся одним большим замкнутым кольцом.
 */

import {
  clamp, ease, lerp, notes, showGap,
  text, paragraph, panel, stepsPanel,
} from '../render/kit.js';

const PAPER = '#f8ecd4';
const PAPER_SHADOW = '#ead5af';
const INK = '#334155';
const CUT = '#dc2626';

export default {
  id: 'paperRing',
  label: 'Как пролезть сквозь лист бумаги',
  group: 'Геометрические и площадные парадоксы',
  description:
    'Лист А4 складывают пополам, режут змейкой и раскрывают. Крайние петли сгиба остаются целыми — тонкая полоска превращается в огромное замкнутое кольцо.',
  startFact: 'один обычный лист А4',
  endFact: 'большое бумажное кольцо',
  file: 'paper-ring-through-a-sheet.gif',

  draw(c, t) {
    const x = 130, y = 270, w = 460, h = 330, creaseY = y + h / 2;
    const foldA = ease(clamp((t - 0.08) / 0.17, 0, 1));
    const cutsA = clamp((t - 0.28) / 0.25, 0, 1);
    const foldCutA = clamp((t - 0.56) / 0.13, 0, 1);
    const openA = ease(clamp((t - 0.72) / 0.22, 0, 1));
    const ringA = clamp((t - 0.87) / 0.10, 0, 1);
    const foldedY = lerp(y, creaseY, foldA);
    const foldedH = lerp(h, h / 2, foldA);
    const step = t < 0.25 ? 0 : t < 0.55 ? 1 : t < 0.72 ? 2 : 3;

    function paperRect(px, py, pw, ph, alpha = 1, folded = false) {
      c.save();
      c.globalAlpha = alpha;
      c.fillStyle = PAPER_SHADOW;
      c.beginPath();
      c.roundRect(px + 6, py + 9, pw, ph, 12);
      c.fill();
      c.fillStyle = PAPER;
      c.strokeStyle = '#8a6f48';
      c.lineWidth = 3;
      c.beginPath();
      c.roundRect(px, py, pw, ph, 12);
      c.fill();
      c.stroke();
      if (folded) {
        c.strokeStyle = 'rgba(138,111,72,.58)';
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(px + 9, py + 9);
        c.lineTo(px + pw - 9, py + 9);
        c.stroke();
      }
      c.restore();
    }

    function cutLine(x1, y1, x2, y2, alpha, color = CUT, width = 3.5) {
      if (alpha <= 0) return;
      c.save();
      c.globalAlpha = alpha;
      c.strokeStyle = color;
      c.lineWidth = width;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(x1, y1);
      c.lineTo(x2, y2);
      c.stroke();
      c.restore();
    }

    /** Контур и несколько швов показывают, что это одна длинная бумажная лента. */
    function drawRing(alpha, scale) {
      const cx = 360, cy = 628, rx = 245, ry = 222;
      c.save();
      c.globalAlpha = alpha;
      c.translate(cx, cy);
      c.scale(scale, scale);
      c.translate(-cx, -cy);

      c.strokeStyle = '#7c6240';
      c.lineWidth = 58;
      c.beginPath();
      c.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      c.stroke();
      c.strokeStyle = PAPER;
      c.lineWidth = 50;
      c.beginPath();
      c.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      c.stroke();

      // Поперечные отметки — границы узких полосок после «змейки».
      c.strokeStyle = 'rgba(138,111,72,.64)';
      c.lineWidth = 2;
      for (let i = 0; i < 9; i++) {
        const a = -2.5 + i * 0.64;
        const px = cx + Math.cos(a) * rx;
        const py = cy + Math.sin(a) * ry;
        const dx = Math.cos(a) * 18;
        const dy = Math.sin(a) * 18;
        c.beginPath();
        c.moveTo(px - dx, py - dy);
        c.lineTo(px + dx, py + dy);
        c.stroke();
      }
      c.restore();
    }

    function person(alpha) {
      if (alpha <= 0) return;
      c.save();
      c.globalAlpha = alpha;
      c.strokeStyle = '#2563eb';
      c.fillStyle = 'rgba(37,99,235,.13)';
      c.lineWidth = 5;
      c.beginPath();
      c.arc(360, 540, 27, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.beginPath();
      c.moveTo(360, 568);
      c.lineTo(360, 680);
      c.moveTo(360, 590);
      c.lineTo(304, 635);
      c.moveTo(360, 590);
      c.lineTo(416, 635);
      c.moveTo(360, 680);
      c.lineTo(324, 750);
      c.moveTo(360, 680);
      c.lineTo(396, 750);
      c.stroke();
      c.restore();
    }

    text(c, 'Как пролезть сквозь лист бумаги', 360, 64, 31, 800);
    paragraph(c, 'Сложите лист, сделайте частые чередующиеся надрезы и раскройте внутренние сгибы.', 360, 112, { z: 18, maxW: 620, lh: 27 });

    if (openA < 0.98) {
      // Складка сжимает лист вдвое, сохраняя нижний край на месте.
      paperRect(x, foldedY, w, foldedH, 1 - openA * 0.82, foldA > 0.82);
      if (foldA < 0.98) {
        c.save();
        c.globalAlpha = 0.72 * (1 - foldA);
        c.setLineDash([7, 6]);
        c.strokeStyle = '#94a3b8';
        c.lineWidth = 2;
        c.strokeRect(x, y, w, h);
        c.restore();
      }

      if (foldA < 0.8 && notes()) {
        text(c, 'сгиб вдоль длинной стороны', 360, creaseY - 18, 17, 700, INK);
        cutLine(x + 20, creaseY, x + w - 20, creaseY, 1 - foldA, '#64748b', 2);
      }

      if (foldA > 0.86) {
        const top = foldedY, bottom = foldedY + foldedH;
        const count = 11, margin = 25;
        for (let i = 0; i < count; i++) {
          const xx = x + margin + (i * (w - 2 * margin)) / (count - 1);
          const isFromFold = i % 2 === 0;
          const progress = clamp((cutsA * count - i + 1) / 1.4, 0, 1);
          const startY = isFromFold ? top + 3 : bottom - 3;
          const endY = isFromFold ? bottom - 25 : top + 25;
          cutLine(xx, startY, xx, lerp(startY, endY, progress), progress);
        }

        // Вскрывают только внутренние петли сгиба: крайние слева и справа целы.
        for (let i = 1; i < count - 1; i++) {
          const xx = x + margin + (i * (w - 2 * margin)) / (count - 1);
          const progress = clamp((foldCutA * (count - 2) - (i - 1) + 1) / 1.25, 0, 1);
          cutLine(xx - 12, top + 2, xx + 12, top + 2, progress, '#b91c1c', 4);
        }
        if (foldCutA > 0) {
          cutLine(x + 6, top + 2, x + 22, top + 2, 1, '#16a34a', 5);
          cutLine(x + w - 22, top + 2, x + w - 6, top + 2, 1, '#16a34a', 5);
          if (notes()) {
            text(c, 'крайние петли не разрезаем', 360, bottom + 36, 18, 800, '#15803d');
          }
        }
      }
    }

    if (openA > 0) {
      const alpha = clamp(openA * 1.6, 0, 1);
      drawRing(alpha, lerp(0.36, 1, openA));
      person(ringA);
      if (showGap() && ringA > 0) {
        c.save();
        c.globalAlpha = ringA;
        c.fillStyle = 'rgba(22,163,74,.10)';
        c.beginPath();
        c.ellipse(360, 628, 190, 168, 0, 0, Math.PI * 2);
        c.fill();
        c.restore();
      }
    }

    if (notes()) {
      const caption = ringA > 0 ? 'Тонкие полоски дали кольцу большой периметр.' : foldCutA > 0 ? 'Внутренние петли раскрываются; две крайние держат кольцо.' : cutsA > 0 ? 'Надрезы идут по очереди от сгиба и от свободного края.' : 'Обычный лист А4 — исходный материал.';
      text(c, caption, 360, 856, 21, 800, ringA > 0 ? '#15803d' : INK);
      if (ringA > 0) {
        panel(c, 94, 878, 532, 56, ringA);
        text(c, 'Получилось замкнутое кольцо: через него можно пройти.', 360, 906, 18, 800, '#166534');
      }
    }

    const steps = [
      '1. Сложите лист пополам вдоль длинной стороны.',
      '2. Прорежьте частые полосы по очереди с двух краёв, не доходя до края.',
      '3. Разрежьте сгиб у внутренних петель; две крайние петли оставьте целыми.',
      '4. Осторожно раскройте лист — получится большое замкнутое кольцо.',
    ];
    stepsPanel(c, steps, step, { y: 972, h: 250, firstY: 997, gap: 47, boxH: 29, boxDY: 14, textDY: 0, z: 14, lh: 21 });
  },
};
