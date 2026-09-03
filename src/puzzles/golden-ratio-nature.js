/**
 * Золотое сечение в природе.
 *
 * Геометрическая часть строится из ОДНОЙ модели: прямоугольник 55×34,
 * квадраты Фибоначчи 34,21,13,8,5,3,2,1,1 и четверти окружностей внутри
 * этих же квадратов. Поэтому спираль физически не может «съехать» с сетки.
 *
 * Для реальных кадров используется отдельная калибровка в координатах
 * ИСХОДНОГО изображения. Она проходит через тот же object-fit: cover crop,
 * что и картинка, поэтому focus/zoom больше не сдвигают оверлей.
 *
 * Важная оговорка: природные формы сравниваются с логарифмической спиралью,
 * а не объявляются точным воплощением φ. Для наутилуса используем известную
 * визуальную аппроксимацию роста; для циклона и галактики — ручную визуальную
 * подгонку одного из заметных рукавов/облачных поясов.
 */

import {
  clamp, notes,
  text, paragraph, stepsPanel,
} from '../render/kit.js';
import {
  remoteImage,
  drawImageCover,
  drawImageContain,
  getImageCoverLayout,
  getImageContainLayout,
  projectImagePoint,
  mediaFrame,
  clipMediaArea,
} from '../render/media.js';

const PHI = (1 + Math.sqrt(5)) / 2;

/* ============================================================================
 * КОНФИГУРАЦИЯ
 * ----------------------------------------------------------------------------
 * Все настройки задачи собраны в этом блоке, в начале файла. Ниже по коду
 * параметры не подбираются и не вычисляются — только читаются отсюда.
 *
 * Спираль на фотографии описывается полем `fit` в natureScenes. Это та же
 * логарифмическая спираль, что и в геометрии: r(θ) = radius · e^(k·θ),
 * k = ln(growthPerRad). Параметры заданы в координатах ИСХОДНОГО изображения,
 * поэтому не зависят от кадрирования (object-fit), фокуса и зума.
 *
 * Быстрая подгонка «на глаз»:
 *   1) откройте задачу с хешем #calibrate (нужная сцена выберется сама);
 *   2) перемотайте таймлайн в фото-фазу (ракушка ≈0.35, ураган ≈0.63,
 *      галактика ≈0.85);
 *   3) подгоняйте параметры клавишами (см. подсказку на экране и ниже);
 *   4) нажмите P — в консоль выведется готовый фрагмент `fit`, который нужно
 *      вставить в соответствующую сцену natureScenes ниже.
 *
 * Клавиши калибровки:
 *   ← → ↑ ↓   центр спирали cx/cy (доли ширины/высоты исходного фото)
 *   Q / W     размер спирали radius
 *   E / R     поворот внешнего конца rotation
 *   A / S     шаг спирали growthPerRad
 *   D / F     количество витков turns
 *   H         направление закрутки handedness (сменить знак)
 *   P         скопировать текущий `fit` (готовый к вставке фрагмент)
 *   Shift+клавиша — шаг в 4 раза больше.
 * ==========================================================================*/

/** Область, в которой показывается фото/геометрия (карточка). */
const VIEW = { x: 52, y: 216, w: 616, h: 660 };

/** Геометрия прямоугольника 55×34 на canvas. */
const GEOMETRY = { x: 79, y: 362, scale: 10.2 }; // 55×34 -> 561×346.8

/** Порядок отрезания квадратов при разбиении 55×34. */
const SIDES = ['right', 'bottom', 'left', 'top'];

/**
 * Гладкая золотая спираль для ГЕОМЕТРИЧЕСКОГО кадра (квадраты Фибоначчи).
 * Параметры подобраны так, чтобы кривая проходила через характерные точки:
 * (55,0) -> (21,34) -> (0,13) -> (13,0) -> (21,8) -> ...
 * growthPerRad = φ^(2/π) — рост в φ раз за четверть оборота (золотая спираль).
 */
const GEOMETRY_SPIRAL = {
  cx: 15.24,
  cy: 9.34,
  outerR: 40.8694706935837,
  rotation: -0.22854148693156967,
  turns: 2.02,
  growthPerRad: Math.exp((2 * Math.log(PHI)) / Math.PI),
};

// Отладочная калибровка спиралей поверх фото.
// В dev-режиме (Vite) включена всегда — не нужно добавлять хеш;
// в собранном single-file работает только по хешу #calibrate.
const IS_DEV = typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.DEV;
const CALIBRATE = IS_DEV || (typeof location !== 'undefined' && location.hash === '#calibrate');
const CALIBRATION_SCENES = ['shell', 'hurricane', 'galaxy'];
let calibrationBound = false;

/**
 * Фотокадры и их калибровка.
 *
 * Поле `fit` — параметры наложенной логарифмической спирали:
 *   cx, cy        — центр спирали в ДОЛЯХ ширины/высоты исходного фото (0..1).
 *                   Точка, из которой раскручивается спираль: вершина ракушки,
 *                   глаз урагана, ядро галактики.
 *   radius        — внешний радиус спирали в ДОЛЯХ короткой стороны фото
 *                   (min(width, height)). Задаёт РАЗМЕР спирали.
 *   rotation      — угол внешнего конца спирали, радианы. Куда «смотрит»
 *                   внешний конец (0 — вправо, +π/2 — вниз на экране).
 *   handedness    — направление закрутки: +1 по часовой стрелке,
 *                   -1 против часовой (в экранных координатах).
 *   turns         — количество витков (оборотов) от внешнего конца к центру.
 *   growthPerRad  — во сколько раз растёт радиус за 1 радиан («шаг» спирали).
 *
 * Поле `image` — как кадрируется фото:
 *   mode          — 'contain' (показать целиком) или 'cover' (заполнить карточку);
 *   focusX/focusY — точка фокуса для cover (0..1);
 *   zoom          — дополнительное увеличение для cover.
 */
const natureScenes = {
  shell: {
    asset: remoteImage('https://upload.wikimedia.org/wikipedia/commons/0/08/NautilusCutawayLogarithmicSpiral.jpg'),
    image: { mode: 'contain' },
    // shell — вставьте этот блок в natureScenes ниже
    fit: {
      cx: 0.389,
      cy: 0.362,
      radius: 0.612,
      rotation: 6.04,
      handedness: -1,
      turns: 4.22,
      growthPerRad: 1.1363,
    },
  },
  hurricane: {
    asset: remoteImage('https://upload.wikimedia.org/wikipedia/commons/c/ce/GOES-16_Satellite_image_of_the_eye_of_Category_4_Hurricane_Harvey.png'),
    image: { focusX: 0.48, focusY: 0.51, zoom: 1.03 },
    // hurricane — вставьте этот блок в natureScenes ниже
    fit: {
      cx: 0.506,
      cy: 0.525,
      radius: 0.55,
      rotation: -1.8,
      handedness: -1,
      turns: 4.89,
      growthPerRad: 1.17,
    },
  },
  galaxy: {
    asset: remoteImage('https://upload.wikimedia.org/wikipedia/commons/2/2d/NGC_3982_galaxy_hubble.jpg'),
    image: { focusX: 0.50, focusY: 0.49, zoom: 1.03 },
   // galaxy — вставьте этот блок в natureScenes ниже
    fit: {
      cx: 0.494,
      cy: 0.451,
      radius: 0.36,
      rotation: -3.86,
      handedness: -1,
      turns: 4.48,
      growthPerRad: 1.176,
    },
  },
};

function card(c, x, y, w, h, alpha = 1, radius = 18) {
  c.save();
  c.globalAlpha = alpha;
  c.beginPath();
  c.roundRect(x, y, w, h, radius);
  c.fillStyle = 'rgba(255,255,255,.96)';
  c.fill();
  c.strokeStyle = '#cbd5e1';
  c.lineWidth = 1.6;
  c.stroke();
  c.restore();
}

function smoothstep(a, b, v) {
  if (a === b) return v >= b ? 1 : 0;
  const x = clamp((v - a) / (b - a), 0, 1);
  return x * x * (3 - 2 * x);
}

/**
 * Правильное евклидово разбиение прямоугольника 55×34.
 *
 * Направления удаления квадратов:
 * right -> bottom -> left -> top -> ...
 * Получаем: 34, 21, 13, 8, 5, 3, 2, 1, 1.
 */
export function buildFibonacciSquares() {
  let rect = { x: 0, y: 0, w: 55, h: 34 };
  const squares = [];

  for (let i = 0; i < 9; i++) {
    const side = SIDES[i % SIDES.length];
    const s = Math.min(rect.w, rect.h);
    let square;

    if (side === 'right') {
      square = { x: rect.x + rect.w - s, y: rect.y, s, side };
      rect = { ...rect, w: rect.w - s };
    } else if (side === 'bottom') {
      square = { x: rect.x, y: rect.y + rect.h - s, s, side };
      rect = { ...rect, h: rect.h - s };
    } else if (side === 'left') {
      square = { x: rect.x, y: rect.y, s, side };
      rect = { x: rect.x + s, y: rect.y, w: rect.w - s, h: rect.h };
    } else {
      square = { x: rect.x, y: rect.y, s, side };
      rect = { x: rect.x, y: rect.y + s, w: rect.w, h: rect.h - s };
    }

    squares.push(square);
  }

  return squares;
}

const FIBONACCI_SQUARES = buildFibonacciSquares();

/**
 * Дуга спирали Фибоначчи для данного квадрата.
 *
 * ВАЖНО: здесь задаётся не просто квадрант, а именно порядок обхода,
 * чтобы конец предыдущей дуги совпадал с началом следующей.
 * Иначе появляются лишние соединительные отрезки и "звезда" вместо спирали.
 */
function fibonacciArc(square) {
  const { x, y, s, side } = square;

  // Последовательность центров: BR -> BL -> TL -> TR -> ...
  // Порядок углов подобран так, чтобы дуги шли непрерывно снаружи внутрь:
  // 34: top -> left, 21: right -> top, 13: bottom -> right, 8: left -> bottom, ...
  if (side === 'right') {
    return { cx: x + s, cy: y + s, a0: Math.PI * 1.5, a1: Math.PI };
  }
  if (side === 'bottom') {
    return { cx: x, cy: y + s, a0: 0, a1: -Math.PI * 0.5 };
  }
  if (side === 'left') {
    return { cx: x, cy: y, a0: Math.PI * 0.5, a1: 0 };
  }
  return { cx: x + s, cy: y, a0: Math.PI, a1: Math.PI * 0.5 };
}

function geometryPoint(x, y) {
  return {
    x: GEOMETRY.x + x * GEOMETRY.scale,
    y: GEOMETRY.y + y * GEOMETRY.scale,
  };
}

function drawFibonacciGeometry(c, alpha) {
  if (alpha <= 0) return;

  c.save();
  c.globalAlpha = alpha;

  const w = 55 * GEOMETRY.scale;
  const h = 34 * GEOMETRY.scale;
  c.fillStyle = 'rgba(255,251,235,.72)';
  c.fillRect(GEOMETRY.x, GEOMETRY.y, w, h);

  // Сначала квадраты.
  c.strokeStyle = '#b45309';
  c.lineWidth = 2;
  for (const sq of FIBONACCI_SQUARES) {
    const p = geometryPoint(sq.x, sq.y);
    const size = sq.s * GEOMETRY.scale;
    c.strokeRect(p.x, p.y, size, size);

    if (sq.s >= 2) {
      text(
        c,
        String(sq.s),
        p.x + size / 2,
        p.y + size / 2,
        Math.max(12, Math.min(26, sq.s * 1.0)),
        800,
        '#92400e',
      );
    }
  }

  // Затем рисуем именно гладкую золотую спираль,
  // а не набор независимых четвертей окружности.
  const spiral = GEOMETRY_SPIRAL;
  const center = geometryPoint(spiral.cx, spiral.cy);
  const outerR = spiral.outerR * GEOMETRY.scale;
  const k = Math.log(spiral.growthPerRad);
  const span = spiral.turns * Math.PI * 2;
  const samples = 420;

  const traceSpiral = (strokeStyle, lineWidth, shadowBlur = 0) => {
    c.save();
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.shadowColor = 'rgba(245, 158, 11, .72)';
    c.shadowBlur = shadowBlur;
    c.strokeStyle = strokeStyle;
    c.lineWidth = lineWidth;
    c.beginPath();
    for (let i = 0; i <= samples; i++) {
      const q = i / samples;
      const theta = -span + span * q;
      const r = outerR * Math.exp(k * theta);
      const a = spiral.rotation - theta;
      const x = center.x + r * Math.cos(a);
      const y = center.y + r * Math.sin(a);
      if (i === 0) c.moveTo(x, y);
      else c.lineTo(x, y);
    }
    c.stroke();
    c.restore();
  };

  traceSpiral('#f59e0b', 4.5, 10);
  traceSpiral('rgba(255,255,255,.92)', 1.25, 0);

  c.restore();
}

function photoAlphas(t) {
  // geometry -> shell -> hurricane -> galaxy
  const shellIn = smoothstep(0.18, 0.30, t);
  const shellOut = 1 - smoothstep(0.46, 0.58, t);
  const hurricaneIn = smoothstep(0.46, 0.58, t);
  const hurricaneOut = 1 - smoothstep(0.68, 0.80, t);
  const galaxyIn = smoothstep(0.68, 0.80, t);
  return {
    geometry: 1 - shellIn,
    shell: shellIn * shellOut,
    hurricane: hurricaneIn * hurricaneOut,
    galaxy: galaxyIn,
  };
}

function drawPhoto(c, scene, alpha) {
  if (alpha <= 0) return;
  const { asset, image } = scene;

  if (!asset.ready) {
    c.save();
    c.globalAlpha = alpha;
    card(c, VIEW.x, VIEW.y, VIEW.w, VIEW.h, 1, 26);
    text(c, 'Загрузка реального кадра…', 360, VIEW.y + VIEW.h / 2, 19, 700, '#64748b');
    c.restore();
    return;
  }

  if (image.mode === 'contain') {
    drawImageContain(c, asset.image, VIEW.x, VIEW.y, VIEW.w, VIEW.h, {
      alpha,
      radius: 26,
      background: '#111827',
    });
  } else {
    drawImageCover(c, asset.image, VIEW.x, VIEW.y, VIEW.w, VIEW.h, {
      alpha,
      radius: 26,
      ...image,
    });
  }
}

/**
 * Общая геометрия спирали сцены: центр в canvas, внешний радиус,
 * коэффициент роста и диапазон угла.
 */
function spiralLayout(scene) {
  const image = scene.asset.image;
  if (!image || !image.naturalWidth || !image.naturalHeight) return null;
  const layout = scene.image.mode === 'contain'
    ? getImageContainLayout(image, VIEW.x, VIEW.y, VIEW.w, VIEW.h)
    : getImageCoverLayout(image, VIEW.x, VIEW.y, VIEW.w, VIEW.h, scene.image);
  if (!layout) return null;
  const center = projectImagePoint(
    layout,
    scene.fit.cx * image.naturalWidth,
    scene.fit.cy * image.naturalHeight,
  );
  if (!center) return null;
  return {
    center,
    outerR: scene.fit.radius * Math.min(image.naturalWidth, image.naturalHeight) * layout.sourceToDest,
    k: Math.log(scene.fit.growthPerRad),
    span: scene.fit.turns * Math.PI * 2,
  };
}

/** Точка логарифмической спирали при заданном угле theta (0 — внешний конец). */
function spiralPointAt(fit, center, outerR, k, theta) {
  const r = outerR * Math.exp(k * theta);
  const a = fit.rotation + fit.handedness * theta;
  return { x: center.x + r * Math.cos(a), y: center.y + r * Math.sin(a) };
}

/**
 * Рисует подогнанную логарифмическую спираль в source-space изображения.
 * Она использует ровно тот же cover-crop, что drawPhoto().
 */
function drawNatureSpiral(c, scene, alpha) {
  if (alpha <= 0 || !scene.asset.ready) return;

  const L = spiralLayout(scene);
  if (!L) return;
  const { center, outerR, k, span } = L;
  const fit = scene.fit;
  const samples = Math.max(260, Math.round(fit.turns * 150));

  c.save();
  c.globalAlpha = alpha;
  clipMediaArea(c, VIEW.x, VIEW.y, VIEW.w, VIEW.h, 26);
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.shadowColor = 'rgba(245, 158, 11, .95)';
  c.shadowBlur = 12;
  c.strokeStyle = '#fbbf24';
  c.lineWidth = 4.5;
  c.beginPath();

  for (let i = 0; i <= samples; i++) {
    const q = i / samples;
    const theta = -span + span * q;
    const p = spiralPointAt(fit, center, outerR, k, theta);
    if (i === 0) c.moveTo(p.x, p.y);
    else c.lineTo(p.x, p.y);
  }
  c.stroke();

  c.shadowBlur = 0;
  c.strokeStyle = 'rgba(255,255,255,.92)';
  c.lineWidth = 1.25;
  c.stroke();

  // Маленькая метка центра помогает визуально убедиться, что спираль
  // действительно привязана к глазу/ядру/центру раковины.
  c.beginPath();
  c.arc(center.x, center.y, 4.2, 0, Math.PI * 2);
  c.fillStyle = 'rgba(255,255,255,.95)';
  c.fill();
  c.strokeStyle = '#d97706';
  c.lineWidth = 2;
  c.stroke();
  c.restore();
}

/**
 * Отладочный оверлей калибровки: рисует опорные точки спирали, её центр,
 * внешний радиус и текущие параметры подгонки. Включается только #calibrate.
 */
function drawCalibrationMarks(c, scene, name) {
  const L = spiralLayout(scene);
  if (!L) return;
  const { center, outerR, k } = L;
  const fit = scene.fit;

  c.save();
  c.lineCap = 'round';

  // Внешний радиус — окружность, до которой раскручивается спираль.
  c.beginPath();
  c.arc(center.x, center.y, outerR, 0, Math.PI * 2);
  c.strokeStyle = 'rgba(16,185,129,.65)';
  c.lineWidth = 1.5;
  c.stroke();

  // Опорные точки через каждые π/2; внешний конец выделен крупнее.
  const quarters = Math.floor(fit.turns * 2);
  for (let i = 0; i <= quarters; i++) {
    const p = spiralPointAt(fit, center, outerR, k, -i * (Math.PI / 2));
    c.beginPath();
    c.arc(p.x, p.y, i === 0 ? 5.5 : 3.2, 0, Math.PI * 2);
    c.fillStyle = i === 0 ? '#10b981' : 'rgba(16,185,129,.9)';
    c.fill();
    c.strokeStyle = 'rgba(15,23,42,.5)';
    c.lineWidth = 1;
    c.stroke();
  }

  // Перекрестие центра.
  c.beginPath();
  c.strokeStyle = '#f43f5e';
  c.lineWidth = 1.6;
  c.moveTo(center.x - 16, center.y);
  c.lineTo(center.x + 16, center.y);
  c.moveTo(center.x, center.y - 16);
  c.lineTo(center.x, center.y + 16);
  c.stroke();
  c.restore();

  // Панель с текущими параметрами и подсказкой клавиш.
  c.save();
  c.textAlign = 'left';
  c.textBaseline = 'top';
  c.fillStyle = 'rgba(15,23,42,.86)';
  c.beginPath();
  c.roundRect(VIEW.x + 10, VIEW.y + 10, 522, 48, 9);
  c.fill();
  c.fillStyle = '#7dd3fc';
  c.font = '600 13px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  c.fillText(
    `${name}  cx ${fit.cx.toFixed(3)}  cy ${fit.cy.toFixed(3)}  r ${fit.radius.toFixed(3)}  rot ${fit.rotation.toFixed(2)}  g ${fit.growthPerRad.toFixed(3)}  t ${fit.turns.toFixed(2)}  h ${fit.handedness}`,
    VIEW.x + 18,
    VIEW.y + 16,
  );
  c.fillStyle = '#a5f3fc';
  c.fillText(
    '←→↑↓ cx/cy · Q/W radius · E/R rot · A/S growth · D/F turns · H flip · P copy JSON',
    VIEW.x + 18,
    VIEW.y + 34,
  );
  c.restore();
}

function drawCalibrationOverlay(c, t) {
  if (!CALIBRATE) return;
  const a = photoAlphas(t);
  let best = CALIBRATION_SCENES[0];
  for (const key of CALIBRATION_SCENES) {
    if (a[key] > a[best]) best = key;
  }
  if (a[best] <= 0.001 || !natureScenes[best].asset.ready) return;
  drawCalibrationMarks(c, natureScenes[best], best);
}

function stageInfo(c, t) {
  let title;
  let body;
  let source;

  if (t < 0.24) {
    title = '1. Геометрия Фибоначчи';
    body = 'Прямоугольник 55×34 разбивается на квадраты 34, 21, 13, 8, 5, 3, 2, 1, 1. Каждая дуга — четверть окружности ровно внутри своего квадрата.';
    source = 'Fₙ₊₁/Fₙ → φ ≈ 1.618';
  } else if (t < 0.52) {
    title = '2. Ракушка наутилуса';
    body = 'Спираль привязана к центру раковины в координатах исходного фото. Это логарифмическая аппроксимация формы, а не утверждение, что раковина точно следует φ.';
    source = 'Chris 73 / Wikimedia Commons, CC BY-SA 3.0';
  } else if (t < 0.74) {
    title = '3. Ураган Harvey';
    body = 'Центр оверлея совпадает с глазом циклона; направление разворота инвертировано относительно экранной системы координат, чтобы соответствовать северному циклону.';
    source = 'GOES-16 / NOAA, public domain';
  } else {
    title = '4. Спиральная галактика';
    body = 'Центр спирали совмещён с ядром NGC 3982, а шаг подобран под один из заметных рукавов. У разных галактик pitch angle различается.';
    source = 'NASA / ESA / Hubble Heritage Team, NGC 3982';
  }

  card(c, 70, 910, 580, 176, 0.97);
  text(c, title, 360, 946, 23, 800, '#92400e');
  paragraph(c, body, 360, 982, { z: 16, maxW: 524, lh: 24, color: '#334155' });
  paragraph(c, source, 360, 1052, { z: 11.5, weight: 600, color: '#64748b', maxW: 520, lh: 15 });
}

function progressDots(c, t) {
  const xs = [294, 338, 382, 426];
  const active = t < 0.24 ? 0 : t < 0.52 ? 1 : t < 0.74 ? 2 : 3;
  c.save();
  for (let i = 0; i < xs.length; i++) {
    c.beginPath();
    c.arc(xs[i], 885, i === active ? 7 : 5, 0, Math.PI * 2);
    c.fillStyle = i === active ? '#d97706' : '#cbd5e1';
    c.fill();
  }
  c.restore();
}

export default {
  id: 'golden-ratio-nature',
  label: 'Золотое сечение в природе',
  group: 'Математика в природе',
  description:
    'Правильная спираль Фибоначчи строится из тех же квадратов, что и разбиение. Затем геометрия плавно сменяется реальными кадрами, где логарифмическая спираль калибруется в координатах исходного изображения.',
  startFact: '34, 21, 13, 8, 5, 3, 2, 1, 1',
  endFact: 'Сходство с логарифмической спиралью ≠ точное следование φ',
  file: 'golden-ratio-in-nature.gif',

  async prepare() {
    const scenes = Object.values(natureScenes);
    const results = await Promise.allSettled(scenes.map((scene) => scene.asset.prepare()));
    const failed = results.filter((r) => r.status === 'rejected');
    if (failed.length) {
      throw new Error(`Не удалось загрузить ${failed.length} из ${results.length} реальных кадров. Проверьте подключение к интернету.`);
    }
  },

  draw(c, t) {
    const a = photoAlphas(t);

    text(c, 'Золотое сечение в природе', 360, 60, 31, 800);
    paragraph(
      c,
      'От точной геометрической конструкции — к похожим спиральным формам в реальном мире.',
      360,
      108,
      { z: 18, maxW: 610, lh: 27 },
    );

    card(c, VIEW.x, VIEW.y, VIEW.w, VIEW.h, 1, 26);

    drawFibonacciGeometry(c, a.geometry);

    drawPhoto(c, natureScenes.shell, a.shell);
    drawPhoto(c, natureScenes.hurricane, a.hurricane);
    drawPhoto(c, natureScenes.galaxy, a.galaxy);

    // В фото-фазах кривая привязана к source-space каждого отдельного кадра.
    drawNatureSpiral(c, natureScenes.shell, a.shell * 0.98);
    drawNatureSpiral(c, natureScenes.hurricane, a.hurricane * 0.98);
    drawNatureSpiral(c, natureScenes.galaxy, a.galaxy * 0.98);

    mediaFrame(c, VIEW.x, VIEW.y, VIEW.w, VIEW.h, 26);

    drawCalibrationOverlay(c, t);

    const phiAlpha = 1 - smoothstep(0.20, 0.34, t);
    if (phiAlpha > 0) {
      c.save();
      c.globalAlpha = phiAlpha;
      card(c, 234, 744, 252, 62, 0.96, 14);
      text(c, 'φ = (1 + √5) / 2 ≈ 1.618', 360, 775, 19, 800, '#92400e');
      c.restore();
    }

    progressDots(c, t);
    stageInfo(c, t);

    if (notes()) {
      const active = t < 0.24 ? 0 : t < 0.52 ? 1 : t < 0.74 ? 2 : 3;
      stepsPanel(c, [
        '1. Разбиваем 55×34 на квадраты Фибоначчи; дуги строятся из той же геометрии.',
        '2. Переходим к раковине: центр и масштаб спирали задаются в координатах исходного фото.',
        '3. Для циклона учитываем противоположное направление закрутки и совмещаем центр с глазом.',
        '4. Для галактики центрируемся по ядру и подгоняем шаг под видимый рукав.',
      ], active, {
        y: 1102,
        h: 160,
        firstY: 1128,
        gap: 34,
        boxH: 30,
        boxDY: 15,
        textDY: 6,
        z: 12.5,
        lh: 18,
        maxW: 560,
      });
    } else {
      card(c, 74, 1110, 572, 114, 0.98);
      text(c, 'Важно', 360, 1138, 18, 800, '#b45309');
      paragraph(
        c,
        'В геометрии спираль Фибоначчи точна по построению. На реальных кадрах показана визуальная логарифмическая аппроксимация — природа не обязана иметь коэффициент ровно φ.',
        360,
        1166,
        { z: 15, maxW: 520, lh: 22, color: '#475569', weight: 700 },
      );
    }
  },

  /**
   * Отладочная калибровка (только при `#calibrate`): клавиши правят `fit`
   * активной сцены, P печатает готовый к вставке фрагмент конфига.
   */
  calibrate({ render, getT }) {
    if (!CALIBRATE || calibrationBound) return;
    calibrationBound = true;

    const activeScene = () => {
      const a = photoAlphas(getT());
      let best = CALIBRATION_SCENES[0];
      for (const key of CALIBRATION_SCENES) {
        if (a[key] > a[best]) best = key;
      }
      return best;
    };

    // Округление до разного числа знаков: у каждого параметра свой шаг.
    const round = (v, d = 3) => Number(v.toFixed(d));

    window.addEventListener('keydown', (e) => {
      // Не мешаем набирать текст в полях ввода («Время анимации» и т.п.),
      // но пропускаем слайдер перемотки, чтобы стрелки работали после драга.
      const el = e.target;
      const skip = el && (el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && el.type !== 'range'));
      if (skip) return;

      const fit = natureScenes[activeScene()].fit;
      const step = e.shiftKey ? 4 : 1;
      let dirty = false;

      // e.code вместо e.key: не зависит от раскладки клавиатуры (ЙЦУКЕН и т.п.),
      // поэтому P/Q/W/… работают одинаково в любой раскладке.
      switch (e.code) {
        case 'ArrowLeft': fit.cx = round(fit.cx - 0.002 * step); dirty = true; break;
        case 'ArrowRight': fit.cx = round(fit.cx + 0.002 * step); dirty = true; break;
        case 'ArrowUp': fit.cy = round(fit.cy - 0.002 * step); dirty = true; break;
        case 'ArrowDown': fit.cy = round(fit.cy + 0.002 * step); dirty = true; break;
        case 'KeyQ': fit.radius = round(fit.radius - 0.01 * step); dirty = true; break;
        case 'KeyW': fit.radius = round(fit.radius + 0.01 * step); dirty = true; break;
        case 'KeyE': fit.rotation = round(fit.rotation - 0.02 * step, 2); dirty = true; break;
        case 'KeyR': fit.rotation = round(fit.rotation + 0.02 * step, 2); dirty = true; break;
        case 'KeyA': fit.growthPerRad = round(fit.growthPerRad - 0.002 * step, 4); dirty = true; break;
        case 'KeyS': fit.growthPerRad = round(fit.growthPerRad + 0.002 * step, 4); dirty = true; break;
        case 'KeyD': fit.turns = round(fit.turns - 0.02 * step, 2); dirty = true; break;
        case 'KeyF': fit.turns = round(fit.turns + 0.02 * step, 2); dirty = true; break;
        case 'KeyH': fit.handedness *= -1; dirty = true; break;
        case 'KeyP': {
          const name = activeScene();
          const f = natureScenes[name].fit;
          console.log([
            `    // ${name} — вставьте этот блок в natureScenes ниже`,
            '    fit: {',
            `      cx: ${f.cx},`,
            `      cy: ${f.cy},`,
            `      radius: ${f.radius},`,
            `      rotation: ${f.rotation},`,
            `      handedness: ${f.handedness},`,
            `      turns: ${f.turns},`,
            `      growthPerRad: ${f.growthPerRad},`,
            '    },',
          ].join('\n'));
          return;
        }
        default: return;
      }

      if (dirty) {
        e.preventDefault();
        render();
      }
    });
  },
};
