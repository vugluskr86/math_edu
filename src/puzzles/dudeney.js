/**
 * Разрезание Дьюдени / Haberdasher's Puzzle.
 *
 * Точная классическая конструкция: равносторонний треугольник со стороной 2
 * разрезается на 4 жёсткие детали. Детали соединены цепочкой 2 -> 1 -> 4 -> 3
 * шарнирами в D, E и K. Каждая петля делает поворот на 180°, и цепочка
 * замыкается в квадрат той же площади.
 *
 * Важная деталь реализации: движение вычисляется ИЕРАРХИЧЕСКИ от шарниров,
 * а не интерполяцией координат вершин. Поэтому формы деталей никогда не
 * деформируются, а общая точка каждой петли совпадает у обеих деталей во
 * всём таймлайне.
 *
 * Источники геометрии:
 * - H. E. Dudeney, The Canterbury Puzzles, problem 26.
 * - Greg N. Frederickson: measurements for a hinged triangle-to-square model.
 */

import {
  clamp, ease, notes, showSizes,
  text, paragraph, panel, stepsPanel, dimension,
} from '../render/kit.js';

const SQRT3 = Math.sqrt(3);
const TRI_SIDE = 2;
const TRI_HEIGHT = SQRT3;
const SQUARE_SIDE = Math.pow(3, 0.25);

const VIEW = { x: 52, y: 216, w: 616, h: 650 };
const VIEW_CENTER = { x: VIEW.x + VIEW.w / 2, y: VIEW.y + VIEW.h / 2 };
const MODEL_SCALE = 194;

const COLORS = {
  1: ['#fda4af', '#fb7185'],
  2: ['#86efac', '#4ade80'],
  3: ['#93c5fd', '#60a5fa'],
  4: ['#fde68a', '#fbbf24'],
};

const A = [0, 0];
const B = [1, SQRT3];
const C = [2, 0];
const D = [0.5, SQRT3 / 2];
const E = [1.5, SQRT3 / 2];

function add(a, b) { return [a[0] + b[0], a[1] + b[1]]; }
function sub(a, b) { return [a[0] - b[0], a[1] - b[1]]; }
function mul(a, k) { return [a[0] * k, a[1] * k]; }
function dot(a, b) { return a[0] * b[0] + a[1] * b[1]; }
function len(a) { return Math.hypot(a[0], a[1]); }

function rotatePoint(p, angle) {
  const cs = Math.cos(angle);
  const sn = Math.sin(angle);
  return [p[0] * cs - p[1] * sn, p[0] * sn + p[1] * cs];
}

function rotateAround(p, center, angle) {
  return add(center, rotatePoint(sub(p, center), angle));
}

function projectPointToLine(p, a, b) {
  const v = sub(b, a);
  return add(a, mul(v, dot(sub(p, a), v) / dot(v, v)));
}

/**
 * Точная конструкция разреза.
 * EH = ⁴√3 — сторона результирующего квадрата.
 */
export function buildDudeneyGeometry() {
  // J — пересечение окружности с центром E, радиусом ⁴√3, с основанием AC.
  const dx = Math.sqrt(SQUARE_SIDE * SQUARE_SIDE - (SQRT3 / 2) ** 2);
  const J = [E[0] - dx, 0];
  // JK = BE = 1.
  const K = [J[0] + 1, 0];
  // L и M — основания перпендикуляров из D и K на EJ.
  const L = projectPointToLine(D, E, J);
  const M = projectPointToLine(K, E, J);

  return {
    points: { A, B, C, D, E, J, K, L, M },
    pieces: {
      // 1 — верхняя деталь.
      1: [B, D, L, E],
      // 2 — нижняя левая.
      2: [A, D, L, J],
      // 3 — центральный треугольник; L лежит на его ребре JM.
      3: [J, M, K],
      // 4 — нижняя правая.
      4: [E, M, K, C],
    },
  };
}

const GEOMETRY = buildDudeneyGeometry();
const { J, K, L, M } = GEOMETRY.points;

// После трёх 180° поворотов получается квадрат, но повёрнутый.
// Этот общий угол лишь ориентирует готовый квадрат по горизонтали/вертикали.
const ROOT_TARGET_ANGLE = Math.PI - Math.atan2(D[1] - L[1], D[0] - L[0]);

function smoothstep(a, b, v) {
  if (a === b) return v >= b ? 1 : 0;
  const x = clamp((v - a) / (b - a), 0, 1);
  return x * x * (3 - 2 * x);
}

function easedRange(a, b, v) {
  return ease(smoothstep(a, b, v));
}

/**
 * Шарнирная поза. p=0 — треугольник, p=1 — квадрат.
 *
 * Повороты специально разведены во времени: сначала деталь 2 вокруг D,
 * потом связка 4+3 вокруг E, затем деталь 3 вокруг K. Такой маршрут не
 * заставляет площади деталей проходить друг сквозь друга.
 */
export function dudeneyPose(p) {
  const qD = -Math.PI * easedRange(0.00, 0.31, p);
  const qE = +Math.PI * easedRange(0.32, 0.64, p);
  const qK = +Math.PI * easedRange(0.65, 0.94, p);
  const orient = ROOT_TARGET_ANGLE * easedRange(0.79, 1.00, p);
  return { qD, qE, qK, orient };
}

function posePoint(point, pieceId, pose) {
  let p = point;

  if (pieceId === 2) {
    p = rotateAround(p, D, pose.qD);
  } else if (pieceId === 4) {
    p = rotateAround(p, E, pose.qE);
  } else if (pieceId === 3) {
    // K — дочерний шарнир детали 4, поэтому сначала локальный поворот
    // детали 3 вокруг K, затем родительский поворот всей ветки вокруг E.
    p = rotateAround(p, K, pose.qK);
    p = rotateAround(p, E, pose.qE);
  }

  // Общий жёсткий поворот всей цепочки для красивого выравнивания квадрата.
  return rotatePoint(p, pose.orient);
}

function posedPiece(pieceId, pose) {
  return GEOMETRY.pieces[pieceId].map((p) => posePoint(p, pieceId, pose));
}

function allPosedPoints(pose) {
  return [1, 2, 3, 4].flatMap((id) => posedPiece(id, pose));
}

function boundsOf(points) {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const [x, y] of points) {
    minX = Math.min(minX, x);
    minY = Math.min(minY, y);
    maxX = Math.max(maxX, x);
    maxY = Math.max(maxY, y);
  }
  return { minX, minY, maxX, maxY, cx: (minX + maxX) / 2, cy: (minY + maxY) / 2 };
}

function cameraForPose(pose) {
  // Камера только панорамирует; масштаб не меняется, поэтому детали остаются
  // абсолютно жёсткими и одинакового размера на протяжении всей сцены.
  return boundsOf(allPosedPoints(pose));
}

function screenPoint(p, camera) {
  return [
    VIEW_CENTER.x + (p[0] - camera.cx) * MODEL_SCALE,
    VIEW_CENTER.y - (p[1] - camera.cy) * MODEL_SCALE,
  ];
}

function screenPolygon(points, camera) {
  return points.map((p) => screenPoint(p, camera));
}

function pathPolygon(c, points) {
  c.beginPath();
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
}

function centroid(points) {
  const s = points.reduce((acc, p) => [acc[0] + p[0], acc[1] + p[1]], [0, 0]);
  return [s[0] / points.length, s[1] / points.length];
}

function drawPiece(c, pieceId, pose, camera, lift = 0) {
  const pts = screenPolygon(posedPiece(pieceId, pose), camera);
  const [c0, c1] = COLORS[pieceId];
  const b = boundsOf(pts);

  c.save();
  pathPolygon(c, pts);
  if (lift > 0.001) {
    c.shadowColor = `rgba(15,23,42,${0.16 + lift * 0.14})`;
    c.shadowBlur = 8 + lift * 16;
    c.shadowOffsetY = 5 + lift * 6;
  }
  const g = c.createLinearGradient(b.minX, b.minY, b.maxX, b.maxY);
  g.addColorStop(0, c0);
  g.addColorStop(1, c1);
  c.fillStyle = g;
  c.fill();
  c.shadowColor = 'transparent';
  c.strokeStyle = 'rgba(51,65,85,.92)';
  c.lineWidth = 2.4;
  c.stroke();

  // Лёгкая внутренняя линия создаёт ощущение физической детали.
  c.clip();
  c.globalAlpha = 0.24;
  c.strokeStyle = '#fff';
  c.lineWidth = 1.3;
  c.translate(0, -2);
  pathPolygon(c, pts);
  c.stroke();
  c.restore();

  if (notes()) {
    const m = centroid(pts);
    c.save();
    c.beginPath();
    c.arc(m[0], m[1], 17, 0, Math.PI * 2);
    c.fillStyle = 'rgba(255,255,255,.88)';
    c.fill();
    text(c, String(pieceId), m[0], m[1], 17, 800, '#334155', 44);
    c.restore();
  }
}

function hingeWorldPoint(name, pose) {
  if (name === 'D') return rotatePoint(D, pose.orient);
  if (name === 'E') return rotatePoint(E, pose.orient);

  // K находится на родительской детали 4.
  const k = rotateAround(K, E, pose.qE);
  return rotatePoint(k, pose.orient);
}

function drawHinge(c, name, pose, camera, active = 0) {
  const p = screenPoint(hingeWorldPoint(name, pose), camera);

  c.save();
  if (active > 0.01) {
    c.globalAlpha = 0.32 * active;
    c.beginPath();
    c.arc(p[0], p[1], 22 + 8 * active, 0, Math.PI * 2);
    c.fillStyle = '#f59e0b';
    c.fill();
  }

  const rg = c.createRadialGradient(p[0] - 3, p[1] - 4, 1, p[0], p[1], 10);
  rg.addColorStop(0, '#fff7cc');
  rg.addColorStop(0.35, '#fbbf24');
  rg.addColorStop(1, '#92400e');
  c.beginPath();
  c.arc(p[0], p[1], 9.5, 0, Math.PI * 2);
  c.fillStyle = rg;
  c.fill();
  c.strokeStyle = '#78350f';
  c.lineWidth = 1.5;
  c.stroke();

  c.beginPath();
  c.arc(p[0], p[1], 3.1, 0, Math.PI * 2);
  c.fillStyle = '#7c2d12';
  c.fill();
  c.restore();
}

function drawRotationCue(c, name, pose, camera, progress, direction) {
  if (progress <= 0.02 || progress >= 0.995) return;
  const p = screenPoint(hingeWorldPoint(name, pose), camera);
  const r = 29;
  const start = direction < 0 ? -0.55 : Math.PI + 0.55;
  const span = direction * Math.PI * Math.min(0.96, progress);

  c.save();
  c.strokeStyle = 'rgba(180,83,9,.8)';
  c.lineWidth = 2.2;
  c.setLineDash([5, 4]);
  c.beginPath();
  c.arc(p[0], p[1], r, start, start + span, direction < 0);
  c.stroke();
  c.setLineDash([]);

  const a = start + span;
  const tip = [p[0] + r * Math.cos(a), p[1] + r * Math.sin(a)];
  const tangent = a + (direction < 0 ? -Math.PI / 2 : Math.PI / 2);
  c.beginPath();
  c.moveTo(tip[0], tip[1]);
  c.lineTo(tip[0] - 9 * Math.cos(tangent - 0.55), tip[1] - 9 * Math.sin(tangent - 0.55));
  c.lineTo(tip[0] - 9 * Math.cos(tangent + 0.55), tip[1] - 9 * Math.sin(tangent + 0.55));
  c.closePath();
  c.fillStyle = '#b45309';
  c.fill();
  c.restore();
}

function drawTriangleGhost(c, camera, alpha) {
  if (alpha <= 0) return;
  const pts = screenPolygon([A, B, C], camera);
  c.save();
  c.globalAlpha = alpha;
  pathPolygon(c, pts);
  c.setLineDash([8, 7]);
  c.strokeStyle = '#94a3b8';
  c.lineWidth = 2;
  c.stroke();
  c.restore();
}

const FINAL_POSE = dudeneyPose(1);
const FINAL_BOUNDS = boundsOf(allPosedPoints(FINAL_POSE));

function drawSquareGhost(c, camera, alpha) {
  if (alpha <= 0) return;
  const pts = [
    [FINAL_BOUNDS.minX, FINAL_BOUNDS.minY],
    [FINAL_BOUNDS.maxX, FINAL_BOUNDS.minY],
    [FINAL_BOUNDS.maxX, FINAL_BOUNDS.maxY],
    [FINAL_BOUNDS.minX, FINAL_BOUNDS.maxY],
  ];
  const q = screenPolygon(pts, camera);
  c.save();
  c.globalAlpha = alpha;
  pathPolygon(c, q);
  c.setLineDash([8, 7]);
  c.strokeStyle = '#0f766e';
  c.lineWidth = 2.2;
  c.stroke();
  c.restore();
}

function drawCutConstruction(c, camera, alpha) {
  if (alpha <= 0) return;
  const lines = [
    [D, L],
    [E, J],
    [K, M],
  ];

  c.save();
  c.globalAlpha = alpha;
  c.strokeStyle = '#475569';
  c.lineWidth = 2;
  c.setLineDash([5, 5]);
  for (const [a, b] of lines) {
    const aa = screenPoint(a, camera);
    const bb = screenPoint(b, camera);
    c.beginPath();
    c.moveTo(aa[0], aa[1]);
    c.lineTo(bb[0], bb[1]);
    c.stroke();
  }
  c.restore();
}

function activeJoint(motionP) {
  const d = smoothstep(0.00, 0.31, motionP) * (1 - smoothstep(0.30, 0.33, motionP));
  const e = smoothstep(0.32, 0.64, motionP) * (1 - smoothstep(0.63, 0.66, motionP));
  const k = smoothstep(0.65, 0.94, motionP) * (1 - smoothstep(0.93, 0.96, motionP));
  return { d, e, k };
}

function stageIndex(t) {
  if (t < 0.18) return 0;
  if (t < 0.35) return 1;
  if (t < 0.53) return 2;
  if (t < 0.70) return 3;
  if (t < 0.86) return 4;
  return 5;
}

export default {
  id: 'dudeney',
  label: 'Разрезание Дьюдени: треугольник → квадрат',
  group: 'Геометрические разрезания',
  description:
    'Классическая четырёхчастная диссекция Haberdasher: равносторонний треугольник превращается в квадрат одной шарнирной цепочкой. Детали остаются жёсткими, а три петли последовательно поворачиваются на 180°.',
  startFact: 'Равносторонний треугольник, 4 детали',
  endFact: 'Квадрат той же площади, 3 шарнира',
  file: 'dudeney-hinged-dissection.gif',

  draw(c, t) {
    const revealCuts = smoothstep(0.03, 0.13, t);
    const revealHinges = smoothstep(0.11, 0.20, t);
    const motionP = ease(clamp((t - 0.20) / 0.61, 0, 1));
    const pose = dudeneyPose(motionP);
    const camera = cameraForPose(pose);
    const joint = activeJoint(motionP);
    const finalA = smoothstep(0.80, 0.92, t);

    text(c, 'Разрезание Дьюдени', 360, 58, 31, 800);
    paragraph(
      c,
      'Четыре жёстких куска. Три петли. Треугольник раскрывается и замыкается в точный квадрат.',
      360,
      105,
      { z: 18, maxW: 620, lh: 27 },
    );

    // Подложка сцены.
    c.save();
    c.beginPath();
    c.roundRect(VIEW.x, VIEW.y, VIEW.w, VIEW.h, 26);
    c.fillStyle = 'rgba(248,250,252,.80)';
    c.fill();
    c.strokeStyle = '#cbd5e1';
    c.lineWidth = 1.8;
    c.stroke();
    c.clip();

    drawTriangleGhost(c, camera, smoothstep(0.18, 0.35, t) * (1 - finalA * 0.85));
    drawSquareGhost(c, camera, smoothstep(0.68, 0.84, t) * 0.75);

    // До начала движения отдельно показываем истинные линии разреза.
    if (t < 0.22) drawCutConstruction(c, camera, revealCuts * (1 - motionP));

    const lifting = motionP > 0 && motionP < 1 ? 0.55 : 0;
    // Порядок нужен только для красивого перекрытия теней.
    drawPiece(c, 2, pose, camera, lifting * joint.d);
    drawPiece(c, 1, pose, camera, 0.08 * lifting);
    drawPiece(c, 4, pose, camera, lifting * joint.e);
    drawPiece(c, 3, pose, camera, lifting * joint.k);

    if (revealHinges > 0) {
      drawHinge(c, 'D', pose, camera, revealHinges * (0.35 + 0.65 * joint.d));
      drawHinge(c, 'E', pose, camera, revealHinges * (0.35 + 0.65 * joint.e));
      drawHinge(c, 'K', pose, camera, revealHinges * (0.35 + 0.65 * joint.k));

      if (notes() && t < 0.30) {
        for (const name of ['D', 'E', 'K']) {
          const hp = screenPoint(hingeWorldPoint(name, pose), camera);
          text(c, name, hp[0] + 17, hp[1] - 16, 13, 800, '#92400e', 34);
        }
      }

      drawRotationCue(c, 'D', pose, camera, easedRange(0.00, 0.31, motionP), -1);
      drawRotationCue(c, 'E', pose, camera, easedRange(0.32, 0.64, motionP), +1);
      drawRotationCue(c, 'K', pose, camera, easedRange(0.65, 0.94, motionP), +1);
    }

    c.restore();

    if (showSizes()) {
      if (t < 0.42) {
        const a = screenPoint(A, camera);
        const cc = screenPoint(C, camera);
        dimension(c, a[0], a[1] + 31, cc[0], cc[1] + 31, '2', 0, 17, 1 - smoothstep(0.30, 0.44, t));
      }
      if (finalA > 0.25) {
        const tl = screenPoint([FINAL_BOUNDS.minX, FINAL_BOUNDS.maxY], camera);
        const tr = screenPoint([FINAL_BOUNDS.maxX, FINAL_BOUNDS.maxY], camera);
        dimension(c, tl[0], tl[1] - 28, tr[0], tr[1] - 28, '⁴√3 ≈ 1.316', 0, 16, finalA);
      }
    }

    // Короткий статус непосредственно под сценой.
    let status = 'Размечаем три разреза';
    let statusColor = '#475569';
    if (t >= 0.18 && t < 0.35) status = 'Петля D: деталь 2 поворачивается на 180°';
    else if (t >= 0.35 && t < 0.53) status = 'Петля E: поворачивается связка 4 + 3';
    else if (t >= 0.53 && t < 0.70) status = 'Петля K: последняя деталь закрывает цепочку';
    else if (t >= 0.70 && t < 0.86) status = 'Четыре куска сходятся без деформации';
    else if (t >= 0.86) {
      status = 'Точный квадрат той же площади';
      statusColor = '#047857';
    }
    text(c, status, 360, 900, 21, 800, statusColor);

    if (notes()) {
      const steps = [
        '1. Точный разрез: D и E — середины сторон; L и M — перпендикулярные проекции.',
        '2. Шарнир D: деталь 2 раскрывается наружу на 180°.',
        '3. Шарнир E: детали 4 и 3 поворачиваются как единая ветвь.',
        '4. Шарнир K: деталь 3 делает ещё 180° относительно детали 4.',
        '5. Цепочка замкнулась в квадрат; ни одна деталь не меняла форму.',
        '6. Площади совпадают: S△ = √3 = (⁴√3)² = S□.',
      ];
      stepsPanel(c, steps, stageIndex(t), {
        y: 930,
        h: 268,
        firstY: 956,
        gap: 39,
        boxH: 32,
        boxDY: 16,
        textDY: 6,
        z: 12.5,
        lh: 18,
        maxW: 560,
      });
    } else {
      c.save();
      c.beginPath();
      c.roundRect(76, 946, 568, 170, 16);
      c.fillStyle = 'rgba(255,255,255,.96)';
      c.fill();
      c.strokeStyle = '#cbd5e1';
      c.lineWidth = 1.6;
      c.stroke();
      c.restore();
      text(c, 'Почему квадрат точный?', 360, 980, 20, 800, '#334155');
      paragraph(
        c,
        'Для треугольника со стороной 2 площадь равна √3. Поэтому сторона равновеликого квадрата равна ⁴√3. Конструкция Дьюдени выбирает разрезы именно под эту длину.',
        360,
        1018,
        { z: 16, maxW: 510, lh: 24, color: '#475569' },
      );
    }
  },
};
