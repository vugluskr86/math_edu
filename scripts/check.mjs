/**
 * Самопроверка проекта: `npm run check`.
 *
 * Запускается в Node без браузера, поэтому проверяет только то, что не
 * зависит от canvas: целостность реестра задач и расчёт раскадровки GIF.
 * Полезно после добавления новой задачи.
 */

import { puzzleList } from '../src/puzzles/index.js';
import { planGifFrames, MIN_DELAY_MS } from '../src/logic/gif-plan.js';
import { normalizeSeconds, MIN_SECONDS, MAX_SECONDS } from '../src/utils/duration.js';
import { drawScene } from '../src/render/scene.js';
import { settings } from '../src/state/settings.js';
import { createMockContext } from './mock-canvas.mjs';

let failed = 0;
const check = (ok, message) => {
  if (!ok) {
    failed++;
    console.error('  ✗ ' + message);
  }
};

console.log(`Задач в реестре: ${puzzleList.length}`);
const ids = new Set();
for (const p of puzzleList) {
  check(!!p.id && !ids.has(p.id), `дубликат или пустой id: ${p.id}`);
  ids.add(p.id);
  for (const field of ['label', 'group', 'description', 'startFact', 'endFact', 'file']) {
    check(typeof p[field] === 'string' && p[field].length > 0, `${p.id}: не заполнено поле ${field}`);
  }
  check(typeof p.draw === 'function', `${p.id}: нет метода draw`);
  check(/\.gif$/.test(p.file || ''), `${p.id}: имя файла должно оканчиваться на .gif`);
  for (const stop of p.stops || []) {
    check(stop > 0 && stop < 1, `${p.id}: остановка ${stop} вне диапазона (0, 1)`);
  }
}

// Длительность GIF не должна расходиться с запрошенной больше чем на один кадр.
for (const seconds of [1, 1.5, 2, 5.6, 12, 30, 60]) {
  const ms = seconds * 1000;
  const { frames, delay, totalMs } = planGifFrames(ms);
  check(delay >= MIN_DELAY_MS, `${seconds}с: задержка кадра ${delay} мс слишком мала`);
  check(frames >= 2, `${seconds}с: кадров всего ${frames}`);
  check(Math.abs(totalMs - ms) <= delay, `${seconds}с: длительность GIF ${totalMs} мс вместо ${ms} мс`);
}

// Поле скорости не должно принимать мусор.
check(normalizeSeconds('') >= MIN_SECONDS, 'пустая строка должна давать значение по умолчанию');
check(normalizeSeconds('abc') >= MIN_SECONDS, 'нечисловой ввод должен давать значение по умолчанию');
check(normalizeSeconds('', 12) === 12, 'при нераспознанном вводе должно сохраняться текущее значение');
check(normalizeSeconds('0') === MIN_SECONDS, '0 должен подтягиваться к минимуму');
check(normalizeSeconds('900') === MAX_SECONDS, 'слишком большое значение должно обрезаться');
check(normalizeSeconds('7,5') === 7.5, 'запятая как десятичный разделитель должна пониматься');

if (failed) {
  console.error(`\nПроверка не пройдена: ошибок ${failed}`);
  process.exit(1);
}

// Прогон каждой сцены по всему таймлайну на заглушке canvas.
// Проверяются все комбинации переключателей отображения: раньше часть кода
// выполнялась только при включённых пояснениях и ошибки в ней были не видны.
const switchCombos = [
  { grid: true, labels: true, sizes: true, gap: true },
  { grid: false, labels: false, sizes: false, gap: false },
  { grid: true, labels: false, sizes: true, gap: false },
  { grid: false, labels: true, sizes: false, gap: true },
];
const ctx = createMockContext();
for (const puzzle of puzzleList) {
  for (const combo of switchCombos) {
    Object.assign(settings, combo);
    for (let i = 0; i <= 40; i++) {
      const t = i / 40;
      try {
        drawScene(ctx, puzzle, t, 720, 1280);
      } catch (err) {
        failed++;
        console.error(`  ✗ ${puzzle.id} при t=${t.toFixed(3)} (${JSON.stringify(combo)}): ${err.message}`);
        break;
      }
    }
  }
}
Object.assign(settings, switchCombos[0]);
console.log(`Прогнано кадров: ${puzzleList.length * switchCombos.length * 41}, вызовов рисования: ${ctx.calls.total}`);

if (failed) {
  console.error(`\nПроверка не пройдена: ошибок ${failed}`);
  process.exit(1);
}
console.log('Проверка пройдена.');
