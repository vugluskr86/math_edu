/**
 * Минимальная заглушка CanvasRenderingContext2D для проверок без браузера.
 *
 * Ничего не рисует — только принимает вызовы и считает их. Этого достаточно,
 * чтобы прогнать каждую сцену по всему таймлайну и поймать опечатки,
 * забытые импорты и обращения к неопределённым значениям.
 */

/** Приблизительная ширина текста: заглушке точность не нужна. */
const measure = (s) => ({ width: String(s).length * 8 });

const GRADIENT = { addColorStop() {} };

export function createMockContext() {
  const calls = { total: 0 };
  const noop = (name) => (...args) => {
    calls.total++;
    calls[name] = (calls[name] || 0) + 1;
    // Проверяем, что в геометрию не просачивается NaN — это самая частая
    // ошибка при переносе координат между модулями.
    for (const a of args) {
      if (typeof a === 'number' && !Number.isFinite(a)) {
        throw new Error(`${name}(): получено нечисловое значение ${a}`);
      }
    }
  };

  const ctx = {
    calls,
    canvas: { width: 720, height: 1280 },
    measureText: measure,
    createLinearGradient: () => GRADIENT,
    createRadialGradient: () => GRADIENT,
  };

  const methods = [
    'save', 'restore', 'scale', 'translate', 'rotate', 'beginPath', 'closePath',
    'moveTo', 'lineTo', 'arc', 'ellipse', 'rect', 'roundRect', 'fill', 'stroke',
    'clip', 'fillRect', 'strokeRect', 'clearRect', 'fillText', 'strokeText',
    'setLineDash', 'quadraticCurveTo', 'bezierCurveTo', 'arcTo', 'drawImage',
  ];
  for (const name of methods) ctx[name] = noop(name);

  return ctx;
}
