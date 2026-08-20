/**
 * Экспорт анимации в GIF.
 *
 * Кадры рисуются в offscreen-канвас 540×960 (та же пропорция 9:16, что и
 * у экранного кадра) и кодируются библиотекой gifenc. Библиотека
 * подгружается лениво: она нужна только при первом нажатии на «Создать GIF».
 */

import { drawScene } from '../render/scene.js';
import { planGifFrames } from '../logic/gif-plan.js';

/** Размер кадра GIF. */
export const GIF_WIDTH = 540;
export const GIF_HEIGHT = 960;
/** Пауза на последнем кадре, чтобы результат было видно перед перезапуском. */
export const HOLD_LAST_MS = 1500;

let gifencModule = null;

/** Ленивая загрузка кодировщика. */
async function loadGifenc() {
  if (!gifencModule) gifencModule = await import('gifenc');
  return gifencModule;
}

/**
 * Собирает GIF для указанной задачи.
 *
 * @param {object} options
 * @param {object} options.puzzle задача с методом draw(c, t)
 * @param {number} options.durationMs длительность прохода 0 → 1
 * @param {(stage:string, progress:number)=>void} [options.onProgress] прогресс, 0..1
 * @returns {Promise<Blob>}
 */
export async function renderGif({ puzzle, durationMs, onProgress = () => {} }) {
  onProgress('load', 0);
  const { GIFEncoder, quantize, applyPalette } = await loadGifenc();
  onProgress('encode', 0);

  const canvas = document.createElement('canvas');
  canvas.width = GIF_WIDTH;
  canvas.height = GIF_HEIGHT;
  const ctx = canvas.getContext('2d', { alpha: false, willReadFrequently: true });
  const enc = GIFEncoder();
  const { frames, delay } = planGifFrames(durationMs);

  for (let i = 0; i < frames; i++) {
    drawScene(ctx, puzzle, i / (frames - 1), canvas.width, canvas.height);
    const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const palette = quantize(img.data, 128, { format: 'rgb444' });
    const index = applyPalette(img.data, palette, 'rgb444');
    enc.writeFrame(index, canvas.width, canvas.height, {
      palette,
      delay: i === frames - 1 ? HOLD_LAST_MS : delay,
      repeat: 0,
    });
    if (i % 3 === 0) {
      onProgress('encode', (i + 1) / frames);
      // Отдаём поток браузеру, иначе интерфейс замирает на всё время кодирования.
      await new Promise((r) => setTimeout(r, 0));
    }
  }
  enc.finish();

  // Копируем буфер: внутренний массив кодировщика переиспользуется.
  const view = enc.bytesView();
  const copy = new Uint8Array(view.byteLength);
  copy.set(view);
  onProgress('done', 1);
  return new Blob([copy.buffer], { type: 'image/gif' });
}
