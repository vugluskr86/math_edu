/**
 * Ссылки на элементы интерфейса.
 * Единственное место, где встречаются селекторы — остальной код работает
 * с готовыми объектами.
 */

const $ = (sel) => document.querySelector(sel);

export const dom = {
  canvas: $('#scene'),
  webglCanvas: $('#webglScene'),
  puzzleSelect: $('#puzzle'),
  description: $('#description'),
  startFact: $('#startFact'),
  endFact: $('#endFact'),
  play: $('#play'),
  reset: $('#reset'),
  makeGif: $('#makeGif'),
  downloadGif: $('#downloadGif'),
  duration: $('#duration'),
  range: $('#range'),
  pct: $('#pct'),
  grid: $('#grid'),
  labels: $('#labels'),
  sizes: $('#sizes'),
  gap: $('#gap'),
  status: $('#status'),
};

/** Заполнить выпадающий список задачами, сгруппированными по разделам. */
export function fillPuzzleSelect(select, groups, selectedId) {
  select.textContent = '';
  for (const group of groups) {
    const optgroup = document.createElement('optgroup');
    optgroup.label = group.name;
    for (const puzzle of group.items) {
      const option = document.createElement('option');
      option.value = puzzle.id;
      option.textContent = puzzle.label;
      if (puzzle.id === selectedId) option.selected = true;
      optgroup.append(option);
    }
    select.append(optgroup);
  }
}
