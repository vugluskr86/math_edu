/**
 * Небольшой самостоятельный WebGL-рендерер для сцены с бумажным кольцом.
 * Он намеренно не зависит от 2D-рендера: основной canvas продолжает рисовать
 * подписи и остаётся доступен для GIF, а этот прозрачный слой рисует модель.
 */

const instances = new WeakMap();
const RIBBON_COLORS = [
  [.99, .87, .64, 1], [.98, .80, .59, 1], [.99, .72, .62, 1], [.94, .72, .78, 1], [.82, .76, .94, 1],
  [.66, .83, .96, 1], [.62, .88, .82, 1], [.79, .91, .65, 1], [.97, .88, .58, 1], [.96, .76, .48, 1],
];

const VERTEX = `
attribute vec3 aPosition;
attribute vec3 aNormal;
attribute vec4 aColor;
uniform mat4 uMatrix;
uniform vec3 uLight;
varying vec4 vColor;
void main() {
  float diffuse = max(dot(normalize(aNormal), normalize(uLight)), 0.0);
  vColor = vec4(aColor.rgb * (.38 + .62 * diffuse), aColor.a);
  gl_Position = uMatrix * vec4(aPosition, 1.0);
}`;

const FRAGMENT = `
precision mediump float;
varying vec4 vColor;
void main() { gl_FragColor = vColor; }`;

const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
const ease = (v) => { v = clamp(v); return v * v * (3 - 2 * v); };

function shader(gl, type, source) {
  const out = gl.createShader(type);
  gl.shaderSource(out, source);
  gl.compileShader(out);
  if (!gl.getShaderParameter(out, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(out) || 'WebGL shader error');
  return out;
}

function setup(gl) {
  const program = gl.createProgram();
  gl.attachShader(program, shader(gl, gl.VERTEX_SHADER, VERTEX));
  gl.attachShader(program, shader(gl, gl.FRAGMENT_SHADER, FRAGMENT));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) || 'WebGL program error');
  const buffer = gl.createBuffer();
  return {
    program, buffer,
    position: gl.getAttribLocation(program, 'aPosition'),
    normal: gl.getAttribLocation(program, 'aNormal'),
    color: gl.getAttribLocation(program, 'aColor'),
    matrix: gl.getUniformLocation(program, 'uMatrix'),
    light: gl.getUniformLocation(program, 'uLight'),
  };
}

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const d = Math.hypot(...a) || 1; return [a[0] / d, a[1] / d, a[2] / d]; };

function perspective(fovy, aspect, near, far) {
  const f = 1 / Math.tan(fovy / 2), nf = 1 / (near - far);
  return [f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0];
}

function lookAt(eye, target, up) {
  const z = norm(sub(eye, target)), x = norm(cross(up, z)), y = cross(z, x);
  return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0,
    -(x[0] * eye[0] + x[1] * eye[1] + x[2] * eye[2]),
    -(y[0] * eye[0] + y[1] * eye[1] + y[2] * eye[2]),
    -(z[0] * eye[0] + z[1] * eye[1] + z[2] * eye[2]), 1];
}

function multiply(a, b) {
  const out = Array(16).fill(0);
  for (let col = 0; col < 4; col++) for (let row = 0; row < 4; row++) {
    for (let i = 0; i < 4; i++) out[col * 4 + row] += a[i * 4 + row] * b[col * 4 + i];
  }
  return out;
}

function pushVertex(out, point, normal, color) {
  out.push(point[0], point[1], point[2], normal[0], normal[1], normal[2], color[0], color[1], color[2], color[3]);
}

function quad(out, a, b, c, d, color) {
  const normal = norm(cross(sub(b, a), sub(c, a)));
  pushVertex(out, a, normal, color); pushVertex(out, b, normal, color); pushVertex(out, c, normal, color);
  pushVertex(out, a, normal, color); pushVertex(out, c, normal, color); pushVertex(out, d, normal, color);
}

function box(out, center, size, color) {
  const [x, y, z] = center, [sx, sy, sz] = size.map((v) => v / 2);
  const p = [
    [x - sx, y - sy, z - sz], [x + sx, y - sy, z - sz], [x + sx, y + sy, z - sz], [x - sx, y + sy, z - sz],
    [x - sx, y - sy, z + sz], [x + sx, y - sy, z + sz], [x + sx, y + sy, z + sz], [x - sx, y + sy, z + sz],
  ];
  quad(out, p[0], p[1], p[2], p[3], color); quad(out, p[5], p[4], p[7], p[6], color);
  quad(out, p[4], p[0], p[3], p[7], color); quad(out, p[1], p[5], p[6], p[2], color);
  quad(out, p[3], p[2], p[6], p[7], color); quad(out, p[4], p[5], p[1], p[0], color);
}

function transformedBox(out, center, size, transform, color) {
  const [x, y, z] = center, [sx, sy, sz] = size.map((v) => v / 2);
  const p = [
    [x - sx, y - sy, z - sz], [x + sx, y - sy, z - sz], [x + sx, y + sy, z - sz], [x - sx, y + sy, z - sz],
    [x - sx, y - sy, z + sz], [x + sx, y - sy, z + sz], [x + sx, y + sy, z + sz], [x - sx, y + sy, z + sz],
  ].map(transform);
  quad(out, p[0], p[1], p[2], p[3], color); quad(out, p[5], p[4], p[7], p[6], color);
  quad(out, p[4], p[0], p[3], p[7], color); quad(out, p[1], p[5], p[6], p[2], color);
  quad(out, p[3], p[2], p[6], p[7], color); quad(out, p[4], p[5], p[1], p[0], color);
}

/** Центр замкнутой «змейки» из разрезанного листа. */
function snakeCenterline() {
  const out = [], add = (p) => out.push(p);
  const left = -1.48, right = 1.48, top = .12, gap = .18, rows = 8, samples = 12;
  for (let row = 0; row < rows; row++) {
    const y = top + row * gap;
    for (let i = 0; i <= samples; i++) {
      const u = i / samples;
      add([row % 2 === 0 ? left + (right - left) * u : right - (right - left) * u, y, .15]);
    }
    if (row === rows - 1) continue;
    const side = row % 2 === 0 ? 1 : -1;
    for (let i = 1; i < 9; i++) {
      const a = -Math.PI / 2 + Math.PI * i / 8;
      add([side > 0 ? right + Math.cos(a) * gap / 2 : left - Math.cos(a) * gap / 2, y + gap / 2 + Math.sin(a) * gap / 2, .15]);
    }
  }
  // Неразрезанный внешний край замыкает последнюю полосу с первой.
  const endY = top + (rows - 1) * gap;
  add([left - .28, endY, .15]);
  add([left - .28, top, .15]);
  return out;
}

const mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/**
 * Одна и та же экструзированная сетка ленты в двух состояниях.
 * При morph=0 вершины лежат на разрезанном листе; при morph=1 — составляют
 * вертикальное кольцо. Материал не исчезает и не заменяется новой фигурой.
 */
function morphingRibbon(out, morph, color, reveal = 1) {
  const path = snakeCenterline(), count = path.length, halfWidth = .125, thickness = .045;
  const cumulative = [0];
  let total = 0;
  for (let i = 0; i < count; i++) {
    total += Math.hypot(...sub(path[(i + 1) % count], path[i]));
    cumulative.push(total);
  }
  const vertices = path.map((start, i) => {
    const prev = path[(i - 1 + count) % count], next = path[(i + 1) % count];
    const tangent = norm(sub(next, prev));
    const startSide = norm([-tangent[1], tangent[0], 0]);
    const angle = -Math.PI / 2 + cumulative[i] / total * Math.PI * 2;
    // В финале сегменты попеременно выходят из общей плоскости кольца.
    // Волна равна нулю на швах, поэтому лента остаётся непрерывной.
    const planeWave = .14 * Math.sin(angle * 10);
    const finalCenter = [Math.cos(angle) * 1.78, planeWave, 1.02 + Math.sin(angle) * 1.78];
    const finalSide = norm([Math.cos(angle), .18 * Math.sin(angle * 10), Math.sin(angle)]);
    const finalTangent = norm([-Math.sin(angle) * 1.78, 1.4 * Math.cos(angle * 10), Math.cos(angle) * 1.78]);
    const finalNormal = norm(cross(finalSide, finalTangent));
    const center = mix3(start, finalCenter, morph);
    const side = norm(mix3(startSide, finalSide, morph));
    const normal = norm(mix3([0, 0, 1], finalNormal, morph));
    return {
      center,
      left: [center[0] - side[0] * halfWidth, center[1] - side[1] * halfWidth, center[2] - side[2] * halfWidth],
      right: [center[0] + side[0] * halfWidth, center[1] + side[1] * halfWidth, center[2] + side[2] * halfWidth],
      normal,
    };
  });
  // Сначала лента высвобождается по ходу змейки; последний сегмент замыкает её.
  const visible = reveal < .999 ? Math.max(1, Math.floor(count * reveal)) : count;
  for (let i = 0; i < visible; i++) {
    const a = vertices[i], b = vertices[(i + 1) % count];
    const segment = Math.min(9, Math.floor(cumulative[i] / total * 10));
    const face = RIBBON_COLORS[segment] || color;
    const afL = mix3(a.left, a.normal, thickness / 2), afR = mix3(a.right, a.normal, thickness / 2);
    const bfL = mix3(b.left, b.normal, thickness / 2), bfR = mix3(b.right, b.normal, thickness / 2);
    const abL = mix3(a.left, a.normal, -thickness / 2), abR = mix3(a.right, a.normal, -thickness / 2);
    const bbL = mix3(b.left, b.normal, -thickness / 2), bbR = mix3(b.right, b.normal, -thickness / 2);
    quad(out, afL, afR, bfR, bfL, face);
    quad(out, abR, abL, bbL, bbR, face);
    quad(out, afL, bfL, bbL, abL, [.58, .43, .24, 1]);
    quad(out, bfR, afR, abR, bbR, [.58, .43, .24, 1]);

    // Граница сегмента приклеена к той же сетке и деформируется вместе с ней.
    const previous = i === 0 ? segment : Math.floor(cumulative[i - 1] / total * 10);
    if (i > 0 && segment !== previous) {
      const tangent = norm(sub(b.center, vertices[(i - 1 + count) % count].center));
      const span = .018, lift = .007;
      const left0 = mix3(a.left, a.normal, thickness / 2 + lift), right0 = mix3(a.right, a.normal, thickness / 2 + lift);
      const left1 = [left0[0] + tangent[0] * span, left0[1] + tangent[1] * span, left0[2] + tangent[2] * span];
      const right1 = [right0[0] + tangent[0] * span, right0[1] + tangent[1] * span, right0[2] + tangent[2] * span];
      quad(out, left0, right0, right1, left1, [.30, .20, .11, 1]);
    }
  }
}

function person(out, alpha) {
  const shirt = [.10, .36, .86, alpha], trousers = [.10, .17, .35, alpha], skin = [.95, .68, .48, alpha], shoes = [.08, .10, .16, alpha];
  // Туловище, руки, две раздельные ноги и обувь дают читаемый человеческий силуэт.
  box(out, [0, 0, .98], [.38, .18, .48], shirt);
  box(out, [-.29, 0, .94], [.12, .16, .43], shirt);
  box(out, [.29, 0, .94], [.12, .16, .43], shirt);
  box(out, [-.12, 0, .40], [.15, .18, .56], trousers);
  box(out, [.12, 0, .40], [.15, .18, .56], trousers);
  box(out, [-.12, -.03, .09], [.18, .27, .11], shoes);
  box(out, [.12, -.03, .09], [.18, .27, .11], shoes);
  box(out, [-.29, 0, .67], [.12, .15, .12], skin);
  box(out, [.29, 0, .67], [.12, .15, .12], skin);
  // Голова — низкополигональная сфера, достаточно заметная при этом масштабе.
  const r = .18, z0 = 1.39, lat = 8, lon = 10;
  for (let j = 0; j < lat; j++) for (let i = 0; i < lon; i++) {
    const point = (jj, ii) => {
      const v = jj / lat * Math.PI, u = ii / lon * Math.PI * 2;
      return [Math.sin(v) * Math.cos(u) * r, Math.sin(v) * Math.sin(u) * r, z0 + Math.cos(v) * r];
    };
    quad(out, point(j, i), point(j, i + 1), point(j + 1, i + 1), point(j + 1, i), skin);
  }
}

/** Рендерит один детерминированный кадр 3D-сцены. */
export function renderPaperRingWebgl(gl, t, width, height) {
  if (!gl || typeof gl.createShader !== 'function') return false;
  let state = instances.get(gl);
  try {
    if (!state) { state = setup(gl); instances.set(gl, state); }
  } catch (err) {
    console.warn('WebGL недоступен:', err);
    return false;
  }

  const fold = ease((t - .08) / .25);
  const cuts = clamp((t - .32) / .23);
  const bridgeCut = clamp((t - .53) / .11);
  const bridgeRemove = ease((t - .62) / .10);
  const ribbonA = clamp((t - .70) / .11);
  const morph = ease((t - .79) / .19);
  const showPerson = clamp((t - .94) / .05);
  const data = [];
  const paper = [.98, .87, .65, 1], paperTop = [1, .94, .78, 1], red = [.86, .10, .08, 1], green = [.08, .58, .25, 1];

  // Нижняя половина; ось сгиба проходит по y=0.
  if (morph < .18) box(data, [0, .75, 0], [3.4, 1.5, .07], paper);
  const angle = Math.PI * fold;
  const rotateTop = ([x, y, z]) => [x, y * Math.cos(angle) - z * Math.sin(angle), y * Math.sin(angle) + z * Math.cos(angle)];
  if (morph < .18) transformedBox(data, [0, -.75, .04], [3.4, 1.5, .07], rotateTop, paperTop);

  if (fold > .86 && morph < .20) {
    // Реальные «линии ножниц» лежат чуть выше сложенного листа.
    for (let i = 0; i < 11; i++) {
      const x = -1.52 + i * .304;
      const fromFold = i % 2 === 0;
      const length = (fromFold ? 1.25 : 1.08) * clamp((cuts * 11 - i + 1) / 1.3);
      const y = fromFold ? .06 + length / 2 : 1.45 - length / 2;
      box(data, [x, y, .105], [.035, length, .035], red);
    }
    if (cuts > .65) {
      // Крайние перемычки помечены зелёным: они остаются и замыкают ленту.
      box(data, [-1.52, .025, .125], [.15, .08, .045], green);
      box(data, [1.52, .025, .125], [.15, .08, .045], green);
      // Внутренние бумажные перемычки последовательно режутся и отделяются.
      for (let i = 1; i < 10; i++) {
        const x = -1.52 + i * .304;
        const cutA = clamp((bridgeCut * 9 - (i - 1) + 1) / 1.2);
        const removeA = ease(clamp((bridgeRemove * 9 - (i - 1) + 1) / 1.3));
        if (removeA < .99) box(data, [x, .025, .125], [.15, .085, .048], paperTop);
        if (cutA > 0 && removeA < .96) box(data, [x, .025, .158], [.15 * cutA, .019, .024], red);
        if (removeA > 0) {
          // Отрезанный кусочек уходит из плоскости листа: это не просто смена цвета.
          const dir = i % 2 ? -1 : 1;
          const lift = Math.sin(removeA * Math.PI) * .42;
          box(data, [x + dir * .22 * removeA, .06 + .42 * removeA, .16 + lift], [.13, .075, .045], [.83, .31, .18, 1]);
        }
        if (removeA > .78) {
          // Тёмный паз остаётся на месте удалённой перемычки.
          box(data, [x, .025, .152], [.17, .10, .018], [.20, .14, .09, 1]);
        }
      }
    }
  }

  if (ribbonA > 0) {
    morphingRibbon(data, morph, paperTop, ribbonA);
    if (showPerson > 0) person(data, showPerson);
  }

  gl.viewport(0, 0, width, height);
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  gl.useProgram(state.program);
  gl.bindBuffer(gl.ARRAY_BUFFER, state.buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.DYNAMIC_DRAW);
  const stride = 10 * 4;
  gl.enableVertexAttribArray(state.position); gl.vertexAttribPointer(state.position, 3, gl.FLOAT, false, stride, 0);
  gl.enableVertexAttribArray(state.normal); gl.vertexAttribPointer(state.normal, 3, gl.FLOAT, false, stride, 3 * 4);
  gl.enableVertexAttribArray(state.color); gl.vertexAttribPointer(state.color, 4, gl.FLOAT, false, stride, 6 * 4);
  // В момент удаления перемычек камера ненадолго приближается к линии сгиба.
  const cutFocus = Math.sin(Math.PI * clamp((t - .49) / .28));
  const eye = mix3([4.7, -6.4, 4.2], [3.7, -4.9, 3.15], cutFocus);
  const target = mix3([0, .2, .15], [0, .55, .10], cutFocus);
  const view = lookAt(eye, target, [0, 0, 1]);
  // Широкое поле зрения нужно для портретного canvas: кольцо целиком остаётся в кадре.
  gl.uniformMatrix4fv(state.matrix, false, new Float32Array(multiply(perspective(Math.PI / 2.6, width / height, .1, 30), view)));
  gl.uniform3f(state.light, -.4, -.7, 1);
  gl.drawArrays(gl.TRIANGLES, 0, data.length / 10);
  return true;
}
