/**
 * Глобальные переключатели отображения (чекбоксы под канвасом).
 *
 * В исходной версии сцены обращались напрямую к DOM (`labels.checked` и т.п.).
 * Теперь единственный источник правды — объект `settings`; UI его обновляет,
 * а слой рендера только читает. Благодаря этому сцены можно рисовать
 * в offscreen-канвас (экспорт GIF) без участия DOM.
 */

export const settings = {
  /** Фон в клетку. */
  grid: true,
  /** Пояснения: подписи деталей, шаги решения, текстовые панели. */
  labels: true,
  /** Размерные линии и числовые подписи к ним. */
  sizes: true,
  /** Подсветка ответа: зазор, найденные квадраты, итоговая область. */
  gap: true,
};

/** Частичное обновление настроек (вызывается из UI). */
export function updateSettings(patch) {
  Object.assign(settings, patch);
}

/** Рисовать ли пояснения. */
export const notes = () => settings.labels;
/** Рисовать ли размерные линии. */
export const showSizes = () => settings.sizes;
/** Рисовать ли подсветку ответа. */
export const showGap = () => settings.gap;
/** Рисовать ли клетчатый фон. */
export const showGrid = () => settings.grid;
