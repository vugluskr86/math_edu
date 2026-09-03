/**
 * WebGL-визуализация ленты Мёбиуса.
 *
 * 1) Прямоугольная полоса непрерывно деформируется в параметрическую
 *    поверхность Мёбиуса.
 * 2) После замыкания шар проходит u=0..4π по смещённой линии v=const.
 *    После 2π он оказывается на противоположной локальной стороне,
 *    после 4π возвращается в исходное положение.
 */

const instances = new WeakMap();

const VERTEX = `
attribute vec3 aPosition;
attribute vec3 aNormal;
attribute vec4 aColor;
uniform mat4 uMatrix;
uniform vec3 uLight;
varying vec4 vColor;
void main() {
  vec3 n = normalize(aNormal);
  float diffuse = max(dot(n, normalize(uLight)), 0.0);
  float rim = .40 + .60 * diffuse;
  vColor = vec4(aColor.rgb * (.62 + .38 * rim), aColor.a);
  gl_Position = uMatrix * vec4(aPosition, 1.0);
}`;

const FRAGMENT = `
precision mediump float;
varying vec4 vColor;
void main() {
  vec3 color = vColor.rgb;
  if (!gl_FrontFacing) color *= vec3(.90, .92, .95);
  gl_FragColor = vec4(color, vColor.a);
}`;

const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
const ease = (v) => { v = clamp(v); return v * v * (3 - 2 * v); };
const mix = (a, b, t) => a + (b - a) * t;
const mix3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const scale3 = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const d = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / d, a[1] / d, a[2] / d]; };

function shader(gl, type, source) {
  const s = gl.createShader(type);
  gl.shaderSource(s, source);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'WebGL shader error');
  return s;
}

function setup(gl) {
  const program = gl.createProgram();
  gl.attachShader(program, shader(gl, gl.VERTEX_SHADER, VERTEX));
  gl.attachShader(program, shader(gl, gl.FRAGMENT_SHADER, FRAGMENT));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) || 'WebGL program error');
  return {
    program,
    buffer: gl.createBuffer(),
    position: gl.getAttribLocation(program, 'aPosition'),
    normal: gl.getAttribLocation(program, 'aNormal'),
    color: gl.getAttribLocation(program, 'aColor'),
    matrix: gl.getUniformLocation(program, 'uMatrix'),
    light: gl.getUniformLocation(program, 'uLight'),
  };
}

function perspective(fovy, aspect, near, far) {
  const f = 1 / Math.tan(fovy / 2), nf = 1 / (near - far);
  return [f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0];
}

function lookAt(eye, target, up) {
  const z = norm(sub(eye, target)), x = norm(cross(up, z)), y = cross(z, x);
  return [
    x[0], y[0], z[0], 0,
    x[1], y[1], z[1], 0,
    x[2], y[2], z[2], 0,
    -(x[0] * eye[0] + x[1] * eye[1] + x[2] * eye[2]),
    -(y[0] * eye[0] + y[1] * eye[1] + y[2] * eye[2]),
    -(z[0] * eye[0] + z[1] * eye[1] + z[2] * eye[2]),
    1,
  ];
}

function multiply(a, b) {
  const out = Array(16).fill(0);
  for (let col = 0; col < 4; col++) for (let row = 0; row < 4; row++) {
    for (let i = 0; i < 4; i++) out[col * 4 + row] += a[i * 4 + row] * b[col * 4 + i];
  }
  return out;
}

function pushVertex(out, p, n, color) {
  out.push(p[0], p[1], p[2], n[0], n[1], n[2], color[0], color[1], color[2], color[3]);
}

function triangle(out, a, b, c, color, normal = null) {
  const n = normal || norm(cross(sub(b, a), sub(c, a)));
  pushVertex(out, a, n, color);
  pushVertex(out, b, n, color);
  pushVertex(out, c, n, color);
}

function quad(out, a, b, c, d, color) {
  const n = norm(cross(sub(b, a), sub(c, a)));
  triangle(out, a, b, c, color, n);
  triangle(out, a, c, d, color, n);
}

const R = 1.72;
const HALF_WIDTH = .58;
const FLAT_LENGTH = Math.PI * 2 * R;

/** Точная параметризация замкнутой ленты Мёбиуса. */
export function mobiusPoint(u, v) {
  const radial = R + v * Math.cos(u / 2);
  return [radial * Math.cos(u), radial * Math.sin(u), v * Math.sin(u / 2)];
}

/** Плоское состояние той же параметрической сетки. */
function flatPoint(u, v) {
  return [R * u, v, 0];
}

/**
 * Плавное формирование: сначала концы поднимаются, затем полоса замыкается.
 * Линейная интерполяция координат сохраняет одну и ту же сетку материала.
 */
function formingPoint(u, v, q) {
  const flat = flatPoint(u, v);
  const target = mobiusPoint(u, v);
  const bend = ease(q);
  // Небольшая арка в середине движения делает превращение читаемее и
  // не позволяет концам визуально пролетать через центральную часть.
  const lift = Math.sin(bend * Math.PI) * .46 * Math.cos(u * .5);
  const p = mix3(flat, target, bend);
  p[2] += lift;
  return p;
}

/** Нормаль точной поверхности; finite difference устойчив и для u>2π. */
export function mobiusNormal(u, v) {
  const du = 1e-3, dv = 1e-3;
  const pu0 = mobiusPoint(u - du, v), pu1 = mobiusPoint(u + du, v);
  const pv0 = mobiusPoint(u, v - dv), pv1 = mobiusPoint(u, v + dv);
  return norm(cross(sub(pu1, pu0), sub(pv1, pv0)));
}

function stripColor(u, v) {
  const band = Math.floor(((u + Math.PI) / (Math.PI * 2)) * 12) & 1;
  const edge = Math.abs(v) > HALF_WIDTH * .78;
  if (edge) return [.95, .72, .45, 1];
  return band ? [.99, .88, .68, 1] : [.99, .93, .82, 1];
}

function ribbon(out, q) {
  const uSegments = 112, vSegments = 12;
  for (let i = 0; i < uSegments; i++) {
    const u0 = -Math.PI + (i / uSegments) * Math.PI * 2;
    const u1 = -Math.PI + ((i + 1) / uSegments) * Math.PI * 2;
    for (let j = 0; j < vSegments; j++) {
      const v0 = -HALF_WIDTH + (j / vSegments) * HALF_WIDTH * 2;
      const v1 = -HALF_WIDTH + ((j + 1) / vSegments) * HALF_WIDTH * 2;
      const a = formingPoint(u0, v0, q);
      const b = formingPoint(u1, v0, q);
      const c = formingPoint(u1, v1, q);
      const d = formingPoint(u0, v1, q);
      const color = stripColor((u0 + u1) * .5, (v0 + v1) * .5);
      quad(out, a, b, c, d, color);
    }
  }

  // Тёмная тонкая линия по единственному краю помогает увидеть полуоборот.
  const edgeColor = [.62, .45, .30, 1];
  const edgeWidth = .025;
  for (const v of [-HALF_WIDTH, HALF_WIDTH]) {
    for (let i = 0; i < uSegments; i++) {
      const u0 = -Math.PI + (i / uSegments) * Math.PI * 2;
      const u1 = -Math.PI + ((i + 1) / uSegments) * Math.PI * 2;
      const p0 = formingPoint(u0, v, q), p1 = formingPoint(u1, v, q);
      const tangent = norm(sub(p1, p0));
      let side = norm(cross(tangent, [0, 0, 1]));
      if (Math.hypot(...side) < .1) side = [1, 0, 0];
      const a = add(p0, scale3(side, edgeWidth));
      const b = add(p1, scale3(side, edgeWidth));
      const c = add(p1, scale3(side, -edgeWidth));
      const d = add(p0, scale3(side, -edgeWidth));
      quad(out, a, b, c, d, edgeColor);
    }
  }
}

function sphere(out, center, radius, rollPhase = 0, alpha = 1, palette = null) {
  const lat = 12, lon = 18;
  for (let j = 0; j < lat; j++) for (let i = 0; i < lon; i++) {
    const point = (jj, ii) => {
      const v = jj / lat * Math.PI;
      const u = ii / lon * Math.PI * 2;
      return [
        center[0] + Math.sin(v) * Math.cos(u) * radius,
        center[1] + Math.sin(v) * Math.sin(u) * radius,
        center[2] + Math.cos(v) * radius,
      ];
    };
    const stripe = Math.cos((i / lon) * Math.PI * 4 + rollPhase) > 0;
    const a = palette?.[0] || [.30, .56, .95, 1];
    const b = palette?.[1] || [.82, .91, 1, 1];
    const base = stripe ? a : b;
    const color = [base[0], base[1], base[2], alpha];
    quad(out, point(j, i), point(j, i + 1), point(j + 1, i + 1), point(j + 1, i), color);
  }
}

function endpointMarker(out, u, q, color) {
  if (q > .985) return;
  const center = formingPoint(u, 0, q);
  const pale = [mix(color[0], 1, .58), mix(color[1], 1, .58), mix(color[2], 1, .58), 1];
  sphere(out, center, .09, 0, 1, [color, pale]);
}

/** Полоса из маленьких маркеров позади шара показывает непрерывность пути. */
function trail(out, travel) {
  if (travel <= 0) return;
  const samples = 22;
  const endU = travel * Math.PI * 4;
  const startU = Math.max(0, endU - Math.PI * 1.35);
  const v = HALF_WIDTH * .36;
  for (let i = 0; i < samples; i++) {
    const q = i / Math.max(1, samples - 1);
    const u = mix(startU, endU, q);
    const p = mobiusPoint(u, v);
    const n = mobiusNormal(u, v);
    const center = add(p, scale3(n, .035));
    sphere(out, center, .025 + .018 * q, 0, .16 + .36 * q);
  }
}

function ball(out, travel) {
  if (travel <= 0) return;
  const u = travel * Math.PI * 4;
  const v = HALF_WIDTH * .36;
  const p = mobiusPoint(u, v);
  const n = mobiusNormal(u, v);
  const radius = .52;
  const center = add(p, scale3(n, radius * 1.05));
  const arcLengthApprox = R * u;
  sphere(out, center, radius, arcLengthApprox / radius, 1);
}

/** Рендерит один детерминированный кадр сцены. */
export function renderMobiusWebgl(gl, t, width, height, idleSeconds = 0) {
  if (!gl || typeof gl.createShader !== 'function') return false;
  let state = instances.get(gl);
  try {
    if (!state) { state = setup(gl); instances.set(gl, state); }
  } catch (err) {
    console.warn('WebGL недоступен:', err);
    return false;
  }

  const form = ease((t - .16) / .42);
  // После конца таймлайна (t>=1) шар продолжает катиться по кругу: idleSeconds —
  // время с момента остановки, 0.5 полных цикла (два оборота) в секунду.
  const travel = t >= 1
    ? (idleSeconds * 0.5) % 1
    : ease((t - .62) / .36);
  const data = [];

  ribbon(data, form);
  if (form > .995) {
    trail(data, travel);
    ball(data, travel);
  } else {
    endpointMarker(data, -Math.PI, form, [.90, .20, .15, 1]);
    endpointMarker(data, Math.PI, form, [.16, .43, .91, 1]);
  }

  gl.viewport(0, 0, width, height);
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  gl.disable(gl.CULL_FACE);
  gl.useProgram(state.program);
  gl.bindBuffer(gl.ARRAY_BUFFER, state.buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.DYNAMIC_DRAW);

  const stride = 10 * 4;
  gl.enableVertexAttribArray(state.position);
  gl.vertexAttribPointer(state.position, 3, gl.FLOAT, false, stride, 0);
  gl.enableVertexAttribArray(state.normal);
  gl.vertexAttribPointer(state.normal, 3, gl.FLOAT, false, stride, 3 * 4);
  gl.enableVertexAttribArray(state.color);
  gl.vertexAttribPointer(state.color, 4, gl.FLOAT, false, stride, 6 * 4);

  // Пока лента плоская (form≈0), камера смотрит почти сверху, чтобы полоса
  // лежала горизонтально и её края попадали на линии сетки фона (U=46px).
  // По мере закрутки камера наклоняется, чтобы был виден полуоборот.
  const eye = mix3([0, 0, 20.5], [4.9, -6.4, 3.65], form);
  const target = mix3([-0.191, 0.096, 0], [0, 0, 0.05], form);
  const up = mix3([0, 1, 0], [0, 0, 1], form);
  const view = lookAt(eye, target, up);
  const projection = perspective(Math.PI / 2.45, width / height, .1, 40);
  gl.uniformMatrix4fv(state.matrix, false, new Float32Array(multiply(projection, view)));
  gl.uniform3f(state.light, -.45, -.7, 1);
  gl.drawArrays(gl.TRIANGLES, 0, data.length / 10);
  return true;
}
