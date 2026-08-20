/**
 * Расчёт раскадровки GIF.
 *
 * В формате GIF задержка кадра хранится в сотых долях секунды, а браузеры
 * дополнительно «подтягивают» слишком малые задержки. Поэтому нельзя просто
 * взять фиксированные 12 fps: при короткой анимации реальная длительность
 * GIF расходилась с числом в поле «Время анимации».
 *
 * Здесь длительность считается ведущей: сначала подбирается число кадров,
 * затем задержка округляется до 10 мс, и число кадров пересчитывается так,
 * чтобы frames × delay совпадало с запрошенным временем.
 */

import { clamp } from '../utils/math.js';

/** Минимальная задержка кадра, которую браузеры воспроизводят предсказуемо. */
export const MIN_DELAY_MS = 50;
/** Целевая частота кадров. */
export const TARGET_FPS = 12;
/** Разумные границы количества кадров. */
export const MIN_FRAMES = 8;
export const MAX_FRAMES = 300;

/**
 * @param {number} durationMs требуемая длительность анимации
 * @param {number} fps желаемая частота кадров
 * @returns {{frames:number, delay:number, totalMs:number, fps:number}}
 */
export function planGifFrames(durationMs, fps = TARGET_FPS) {
  const ms = Math.max(100, Math.round(durationMs));
  let frames = clamp(Math.round((ms / 1000) * fps), MIN_FRAMES, MAX_FRAMES);
  // Задержка кратна 10 мс — иначе её всё равно округлит сам формат GIF.
  let delay = Math.max(MIN_DELAY_MS, Math.round(ms / frames / 10) * 10);
  // После округления задержки пересчитываем кадры, чтобы frames × delay
  // снова совпало с запрошенной длительностью.
  frames = clamp(Math.round(ms / delay), MIN_FRAMES, MAX_FRAMES);
  return { frames, delay, totalMs: frames * delay, fps: Math.round(1000 / delay) };
}
