/**
 * Текстовые примитивы.
 *
 * Ключевое требование: текст никогда не выходит за поля кадра.
 * Поэтому `text()` при нехватке места сначала уменьшает кегль,
 * а затем прижимает строку внутрь границ по горизонтали.
 */

import { W, M } from './constants.js';
import { clamp } from '../utils/math.js';
import { notes } from '../state/settings.js';

/** Установить шрифт с нужным кеглем и насыщенностью. */
export function setFont(c, size, weight) {
  c.font = `${weight} ${size}px system-ui,-apple-system,Segoe UI,Roboto,sans-serif`;
}

/**
 * Одна строка текста по центру относительно x.
 * При превышении maxW кегль уменьшается вплоть до 11px.
 */
export function text(c, s, x, y, z = 20, w = 600, color = '#111827', maxW = W - 2 * M) {
  c.save();
  setFont(c, z, w);
  let size = z;
  while (c.measureText(s).width > maxW && size > 11) {
    size -= 1;
    setFont(c, size, w);
  }
  const half = c.measureText(s).width / 2;
  c.fillStyle = color;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(s, clamp(x, M + half, W - M - half), y);
  c.restore();
}

/** Разбиение строки на строки по ширине maxW. */
export function wrap(c, s, maxW, z, w) {
  setFont(c, z, w);
  const words = s.split(' ');
  const lines = [];
  let cur = '';
  for (const wd of words) {
    const test = cur ? cur + ' ' + wd : wd;
    if (c.measureText(test).width > maxW && cur) {
      lines.push(cur);
      cur = wd;
    } else {
      cur = test;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

/**
 * Многострочный абзац по центру.
 * @returns {number} координата y ниже последней строки — удобно для «стопки» абзацев.
 */
export function paragraph(c, s, x, y, { maxW = W - 2 * M, z = 20, weight = 650, color = '#4b5563', lh = 0 } = {}) {
  const lines = wrap(c, s, maxW, z, weight);
  const step = lh || Math.round(z * 1.6);
  lines.forEach((ln, i) => text(c, ln, x, y + i * step, z, weight, color, maxW));
  return y + lines.length * step;
}

/** Абзац, который рисуется только при включённых пояснениях. */
export function noteParagraph(c, s, x, y, opt = {}) {
  if (!notes()) return y;
  return paragraph(c, s, x, y, opt);
}
