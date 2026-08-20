/**
 * Проверка собранного файла в эмуляции браузера (jsdom).
 *
 * Запускается как `npm run smoke` ПОСЛЕ `npm run build`. Загружает
 * dist/index.html, подменяет canvas-контекст заглушкой и имитирует работу
 * пользователя: выбор задач, запуск, паузу, перемотку, смену скорости,
 * переключатели. Так проверяется слой ui/, который автономная проверка
 * сцен (npm run check) не затрагивает.
 *
 * jsdom нужен только для разработки и в собранный файл не попадает.
 */

import { readFileSync, existsSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { createMockContext } from './mock-canvas.mjs';

const DIST = new URL('../dist/index.html', import.meta.url);
if (!existsSync(DIST)) {
  console.error('Сначала выполните `npm run build`: файл dist/index.html не найден.');
  process.exit(1);
}

let failed = 0;
const check = (ok, message) => {
  if (!ok) {
    failed++;
    console.error('  ✗ ' + message);
  }
};

const dom = new JSDOM(readFileSync(DIST, 'utf8'), {
  runScripts: 'dangerously',
  pretendToBeVisual: true,
  url: 'http://localhost/',
  beforeParse(window) {
    // Единая заглушка контекста на все канвасы.
    window.HTMLCanvasElement.prototype.getContext = () => createMockContext();
    window.URL.createObjectURL = () => 'blob:mock';
    window.URL.revokeObjectURL = () => {};
    window.console.error = (...a) => {
      failed++;
      console.error('  ✗ ошибка в консоли страницы: ' + a.join(' '));
    };
  },
});

const { window } = dom;
await new Promise((r) => window.addEventListener('load', r, { once: true }));

// jsdom не исполняет <script type="module">, а после сборки в бандле уже нет
// ни import, ни export — поэтому просто выполняем его содержимое вручную.
// Единственное исключение — import.meta.url в ленивой загрузке gifenc:
// в обычном браузере это валидно, а в eval нужно подставить адрес страницы.
const bundle = readFileSync(DIST, 'utf8').match(/<script[^>]*type="module"[^>]*>([\s\S]*?)<\/script>/);
if (!bundle) {
  console.error('В dist/index.html не найден встроенный скрипт.');
  process.exit(1);
}
window.eval(bundle[1].replace(/import\.meta\.url/g, JSON.stringify(window.location.href)));

const $ = (s) => window.document.querySelector(s);
const fire = (el, type) => el.dispatchEvent(new window.Event(type, { bubbles: true }));

// --- Список задач заполнен ---
const select = $('#puzzle');
const options = [...select.querySelectorAll('option')];
check(options.length === 17, `в списке ${options.length} задач вместо 17`);
check(select.querySelectorAll('optgroup').length === 4, 'ожидалось 4 группы задач');
check($('#description').textContent.length > 0, 'описание задачи не заполнено');
check($('#startFact').textContent.length > 0, 'карточка «Начальное состояние» пуста');

// --- Каждая задача выбирается и рисуется ---
for (const option of options) {
  select.value = option.value;
  fire(select, 'change');
  check($('#pct').textContent === '0%', `${option.value}: позиция не сброшена при выборе`);
  // Перемотка по всему таймлайну.
  for (const v of [0, 250, 500, 750, 1000]) {
    $('#range').value = String(v);
    fire($('#range'), 'input');
  }
  check($('#pct').textContent === '100%', `${option.value}: перемотка в конец не сработала`);
  $('#reset').click();
}

// --- Поле скорости ---
const duration = $('#duration');
// input[type=number] сам отбрасывает нечисловой ввод, отдавая пустую строку;
// в этом случае текущая скорость должна сохраниться, а не сброситься.
duration.value = '5.6';
fire(duration, 'change');
const cases = [['', '5.6'], ['abc', '5.6'], ['0', '1'], ['900', '60'], ['3.14159', '3.1']];
for (const [input, expected] of cases) {
  duration.value = input;
  fire(duration, 'change');
  check(duration.value === expected, `скорость: ввод «${input}» дал «${duration.value}» вместо «${expected}»`);
}

// --- Воспроизведение, пауза и смена скорости на лету ---
duration.value = '2';
fire(duration, 'change');
const play = $('#play');
play.click();
check(play.textContent === 'Пауза', 'после запуска кнопка должна показывать «Пауза»');
duration.value = '20';
fire(duration, 'input'); // смена скорости во время проигрывания не должна падать
await new Promise((r) => window.setTimeout(r, 120));
check(play.textContent === 'Пауза', 'анимация остановилась сама при смене скорости');
play.click();
check(play.textContent !== 'Пауза', 'пауза не сработала');
check(parseInt($('#pct').textContent) > 0, 'позиция не сдвинулась за время проигрывания');
$('#reset').click();

// --- Промежуточная остановка (задача про коней) ---
select.value = 'knightsBoard';
fire(select, 'change');
$('#range').value = '500';
fire($('#range'), 'input');
check(play.textContent === 'Показать решение 2', `на остановке кнопка показывает «${play.textContent}»`);
$('#range').value = '1000';
fire($('#range'), 'input');
check(play.textContent === 'Повторить', `в конце кнопка показывает «${play.textContent}»`);

// --- Переключатели отображения ---
for (const id of ['#grid', '#labels', '#sizes', '#gap']) {
  const box = $(id);
  box.checked = !box.checked;
  fire(box, 'change');
  box.checked = !box.checked;
  fire(box, 'change');
}
check(!$('#status').dataset.renderError, 'при переключении отображения сцена не отрисовалась');

window.close();
if (failed) {
  console.error(`\nSmoke-тест не пройден: ошибок ${failed}`);
  process.exit(1);
}
console.log('Smoke-тест интерфейса пройден.');
