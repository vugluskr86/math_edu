/**
 * Парадокс лестницы: «π = 4».
 *
 * Окружность диаметра 1 приближается ортогональной «лестницей».
 * При каждом дроблении ступеней путь визуально всё ближе к окружности,
 * однако его длина остаётся равной 4: на каждой четверти суммарное
 * горизонтальное перемещение равно r, вертикальное — тоже r.
 *
 * Парадокса в действительности нет: сходимость самих кривых не означает
 * сходимость их длин. Операция «взять длину кривой» не непрерывна для
 * такой последовательности приближений.
 */

import {
  clamp, ease, lerp, notes, showGap,
  text, paragraph, dimension, dimLabel, panel, stepsPanel,
} from '../render/kit.js';

const LEVELS = [1, 2, 4, 8, 16, 32];

/** Точки ортогональной лестницы, описанной вокруг окружности. */
function staircasePoints(cx, cy, r, stepsPerQuarter) {
  const pts = [];
  const quarters = 4;

  for (let q = 0; q < quarters; q++) {
    for (let i = 0; i < stepsPerQuarter; i++) {
      const a0 = (q + i / stepsPerQuarter) * Math.PI / 2;
      const a1 = (q + (i + 1) / stepsPerQuarter) * Math.PI / 2;
      const p0 = [cx + r * Math.cos(a0), cy + r * Math.sin(a0)];
      const p1 = [cx + r * Math.cos(a1), cy + r * Math.sin(a1)];

      if (!pts.length) pts.push(p0);

      // Выбираем внешний угол прямоугольника между соседними точками.
      // На чётных четвертях сначала идём по вертикали, на нечётных —
      // по горизонтали. Поэтому лестница остаётся снаружи окружности.
      if (q % 2 === 0) pts.push([p0[0], p1[1]]);
      else pts.push([p1[0], p0[1]]);
      pts.push(p1);
    }
  }
  return pts;
}

function strokePolyline(c, pts, { color, width, alpha = 1, dash = [] } = {}) {
  if (!pts.length || alpha <= 0) return;
  c.save();
  c.globalAlpha = alpha;
  c.strokeStyle = color;
  c.lineWidth = width;
  c.lineJoin = 'round';
  c.lineCap = 'round';
  if (dash.length) c.setLineDash(dash);
  c.beginPath();
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.stroke();
  c.restore();
}

function circle(c, cx, cy, r, { color, width, alpha = 1, dash = [] } = {}) {
  c.save();
  c.globalAlpha = alpha;
  c.strokeStyle = color;
  c.lineWidth = width;
  if (dash.length) c.setLineDash(dash);
  c.beginPath();
  c.arc(cx, cy, r, 0, Math.PI * 2);
  c.stroke();
  c.restore();
}

function dot(c, x, y, r, fill) {
  c.save();
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fillStyle = fill;
  c.fill();
  c.restore();
}

/** Сравнение длин в виде двух полос одинакового масштаба. */
function lengthBars(c, alpha) {
  if (alpha <= 0) return;
  const x = 116;
  const y = 835;
  const maxW = 488;
  const scale = maxW / 4;
  const piW = Math.PI * scale;

  c.save();
  c.globalAlpha = alpha;
  text(c, 'Сравним длины', 360, y - 52, 22, 800, '#334155');

  c.lineCap = 'round';
  c.lineWidth = 14;
  c.strokeStyle = '#dc2626';
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(x + maxW, y);
  c.stroke();

  c.strokeStyle = '#2563eb';
  c.beginPath();
  c.moveTo(x, y + 58);
  c.lineTo(x + piW, y + 58);
  c.stroke();

  // Та самая разница, которая никуда не исчезает при дроблении ступеней.
  if (showGap()) {
    c.strokeStyle = '#f59e0b';
    c.lineWidth = 8;
    c.beginPath();
    c.moveTo(x + piW, y + 58);
    c.lineTo(x + maxW, y + 58);
    c.stroke();
  }
  c.restore();

  text(c, 'лестница: 4', 360, y - 22, 18, 800, '#991b1b');
  text(c, 'окружность: π ≈ 3.14159', 360, y + 88, 18, 800, '#1e40af');
  if (showGap()) dimLabel(c, x + (piW + maxW) / 2, y + 30, '4 − π ≈ 0.85841', 16, alpha);
}

export default {
  id: 'pi-four',
  label: 'Парадокс лестницы: «π = 4»',
  group: 'Геометрические и площадные парадоксы',
  description:
    'Ортогональная лестница вокруг окружности дробится всё мельче и визуально сходится к окружности. Но её длина на каждом шаге остаётся равной 4 диаметрам. Ошибка — считать, что из сходимости формы автоматически следует сходимость длины.',
  startFact: 'Диаметр d = 1, периметр квадрата = 4',
  endFact: 'Окружность: L = π, а лестницы: Lₙ = 4',
  file: 'pi-equals-4-staircase-paradox.gif',

  draw(c, t) {
    const cx = 360;
    const cy = 468;
    const r = 224;

    text(c, 'Парадокс лестницы: «π = 4»', 360, 62, 31, 800);
    paragraph(
      c,
      'Ступеньки становятся всё мельче и визуально превращаются в окружность — но их суммарная длина упорно остаётся 4.',
      360,
      108,
      { z: 18, maxW: 620, lh: 27 },
    );

    // Основная окружность. В начале она служит ориентиром, в конце —
    // подчёркивается как истинный предел геометрической формы.
    const finalA = clamp((t - 0.76) / 0.24, 0, 1);
    circle(c, cx, cy, r, {
      color: '#2563eb',
      width: lerp(2.4, 5.2, finalA),
      alpha: lerp(0.48, 0.95, finalA),
      dash: finalA < 0.2 ? [8, 7] : [],
    });

    // Диаметр d = 1 задаёт масштаб парадокса.
    dimension(c, cx - r, cy, cx + r, cy, 'd = 1', 42, 18);

    // На участке 0..0.78 последовательно удваиваем число ступеней.
    // Старая лестница плавно исчезает, новая проявляется поверх неё —
    // визуально это читается как дробление каждого предыдущего шага.
    const refine = clamp(t / 0.78, 0, 1) * (LEVELS.length - 1);
    const idx = Math.min(LEVELS.length - 1, Math.floor(refine));
    const nextIdx = Math.min(LEVELS.length - 1, idx + 1);
    const local = ease(refine - idx);
    const n0 = LEVELS[idx];
    const n1 = LEVELS[nextIdx];

    const coarse = staircasePoints(cx, cy, r, n0);
    const fine = staircasePoints(cx, cy, r, n1);
    const coarseAlpha = nextIdx === idx ? 1 : 1 - local * 0.78;
    const fineAlpha = nextIdx === idx ? 0 : local;

    strokePolyline(c, coarse, {
      color: '#dc2626',
      width: Math.max(2.8, 6.8 - Math.log2(n0 + 1) * 0.72),
      alpha: coarseAlpha * lerp(1, 0.88, finalA),
    });
    strokePolyline(c, fine, {
      color: '#dc2626',
      width: Math.max(2.6, 6.8 - Math.log2(n1 + 1) * 0.72),
      alpha: fineAlpha * lerp(1, 0.88, finalA),
    });

    // Подсвечиваем один элемент лестницы на ранних стадиях: его длина —
    // |Δx| + |Δy|, а не длина соответствующей дуги.
    if (notes() && t < 0.72) {
      const shownN = local > 0.55 ? n1 : n0;
      const pts = staircasePoints(cx, cy, r, shownN);
      if (pts.length >= 3) {
        const a = clamp(1 - Math.abs(t - 0.34) / 0.30, 0.18, 1);
        strokePolyline(c, pts.slice(0, 3), { color: '#f59e0b', width: 8, alpha: a });
        dot(c, pts[0][0], pts[0][1], 5, '#f59e0b');
        dot(c, pts[2][0], pts[2][1], 5, '#f59e0b');
        dimLabel(c, 518, 304, 'одна ступень: |Δx| + |Δy|', 15, a);
      }
    }

    const shownN = local > 0.55 ? n1 : n0;
    text(
      c,
      `Ступеней на четверти: ${shownN}`,
      360,
      724,
      22,
      800,
      shownN >= 16 ? '#991b1b' : '#334155',
    );
    text(c, 'Длина всей лестницы: Lₙ = 4', 360, 758, 21, 800, '#b91c1c');

    // Финальный блок: две длины не совпадают, несмотря на визуальное
    // совпадение кривых.
    lengthBars(c, finalA);

    if (notes()) {
      const active = t < 0.28 ? 0 : t < 0.76 ? 1 : 2;
      const steps = [
        '1. Берём окружность диаметра 1. Описанный квадрат имеет периметр 4.',
        '2. Дробим стороны в лестницу. На каждой четверти Σ|Δx| = 1/2 и Σ|Δy| = 1/2.',
        '3. Форма сходится к окружности, но длина — нет: Lₙ = 4, тогда как Lокр = π.',
      ];
      stepsPanel(c, steps, active, {
        y: 970,
        h: 244,
        firstY: 1012,
        gap: 72,
        boxH: 64,
        boxDY: 32,
        textDY: 12,
        z: 17,
        lh: 25,
        maxW: 540,
      });

      if (finalA > 0.35) {
        c.save();
        c.globalAlpha = clamp((finalA - 0.35) / 0.65, 0, 1);
        panel(c, 92, 1218, 536, 50, 1);
        text(c, 'Сходимость кривых ≠ сходимость их длин.', 360, 1243, 17, 800, '#7f1d1d');
        c.restore();
      }
    }
  },
};
