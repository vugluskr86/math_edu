/**
 * Разбор и нормализация поля «Время анимации».
 * Вынесено отдельно, потому что одно и то же значение нужно
 * и проигрывателю (logic/player.js), и экспортёру GIF (ui/gif.js).
 */

import { clamp } from './math.js';

/** Допустимые границы длительности, в секундах. */
export const MIN_SECONDS = 1;
export const MAX_SECONDS = 60;
export const DEFAULT_SECONDS = 5.6;

/**
 * Приводит произвольный пользовательский ввод к корректной длительности в секундах.
 * «-3» и «999» подтягиваются к границам, «3.14159» округляется до шага поля.
 *
 * Если разобрать значение не удалось (пустое поле, буквы — браузер отдаёт
 * пустую строку для невалидного ввода в input[type=number]), возвращается
 * `fallback`: обычно это текущая длительность, чтобы случайное нажатие
 * не сбрасывало настроенную скорость.
 *
 * @param {string|number} raw сырое значение из поля ввода
 * @param {number} [fallback] что вернуть, если значение не разбирается
 * @returns {number} секунды в диапазоне [MIN_SECONDS, MAX_SECONDS]
 */
export function normalizeSeconds(raw, fallback = DEFAULT_SECONDS) {
  const value = typeof raw === 'number' ? raw : parseFloat(String(raw).replace(',', '.'));
  const safe = Number.isFinite(value) ? value : fallback;
  // Округляем до десятых: шаг поля ввода равен 0.1.
  return clamp(Math.round(safe * 10) / 10, MIN_SECONDS, MAX_SECONDS);
}

/** То же самое, но в миллисекундах — в таком виде значение нужно таймингам. */
export function normalizeMs(raw, fallback = DEFAULT_SECONDS) {
  return Math.round(normalizeSeconds(raw, fallback) * 1000);
}
