/**
 * Связывание интерфейса с логикой: выбор задачи, воспроизведение,
 * перемотка, переключатели отображения и экспорт GIF.
 */

import { dom, fillPuzzleSelect } from './dom.js';
import { drawScene } from '../render/scene.js';
import { W, H } from '../render/constants.js';
import { updateSettings } from '../state/settings.js';
import { Player } from '../logic/player.js';
import { getPuzzle, puzzleGroups, defaultPuzzleId, puzzleList } from '../puzzles/index.js';
import { normalizeSeconds } from '../utils/duration.js';
import { renderGif } from './gif.js';
import { renderPuzzleWebgl } from '../render/webgl.js';

export function initControls() {
  const ctx = dom.canvas.getContext('2d', { alpha: false });
  const gl = dom.webglCanvas.getContext('webgl', { alpha: true, antialias: true });
  const webglAvailable = !!gl && typeof gl.createShader === 'function';
  let puzzle = getPuzzle(defaultPuzzleId);
  let gifUrl = null;
  let idleRaf = 0;
  let idleStart = 0;
  let idleSeconds = 0;

  // Отладочная калибровка: #calibrate сразу открывает задачу, которая её поддерживает.
  if (location.hash === '#calibrate') {
    const target = puzzleList.find((p) => typeof p.calibrate === 'function');
    if (target) puzzle = target;
  }

  const player = new Player({
    onFrame: () => render(),
    onFinish: (reason) => {
      // На промежуточной остановке подсказываем, что есть продолжение.
      if (reason === 'stop' && puzzle.stopHint) dom.status.textContent = puzzle.stopHint;
      // После конца таймлайна запускаем idle-анимацию (шар продолжает катиться).
      if (reason === 'end') startIdle();
      render();
    },
  });

  /** Загружает медиа задачи, если она объявила prepare(). */
  async function preparePuzzle(target, { required = false } = {}) {
    if (!target?.prepare) return true;
    try {
      dom.status.textContent = 'Загрузка материалов задачи…';
      await target.prepare();
      if (target === puzzle) {
        dom.status.textContent = '';
        render();
      }
      return true;
    } catch (err) {
      console.error(err);
      if (target === puzzle) {
        dom.status.textContent = 'Материалы загружены не полностью: ' + (err?.message || err);
        render();
      }
      if (required) throw err;
      return false;
    }
  }

  /** Отрисовка текущего кадра и синхронизация подписей управления. */
  function render() {
    try {
      const useWebgl = !!puzzle.webgl && webglAvailable;
      drawScene(ctx, puzzle, player.p, dom.canvas.width, dom.canvas.height, { webglActive: useWebgl });
      dom.webglCanvas.classList.toggle('hidden', !useWebgl);
      if (useWebgl) renderPuzzleWebgl(gl, puzzle, player.p, dom.webglCanvas.width, dom.webglCanvas.height, idleSeconds);
      dom.status.dataset.renderError = '';
    } catch (err) {
      console.error(err);
      dom.status.dataset.renderError = '1';
      dom.status.textContent = 'Ошибка отрисовки: ' + (err?.message || err);
    }
    dom.range.value = Math.round(player.p * 1000);
    dom.pct.textContent = Math.round(player.p * 100) + '%';
    dom.play.textContent = playLabel();
  }

  /** Останавливает idle-анимацию (после конца таймлайна). */
  function stopIdle() {
    if (idleRaf) cancelAnimationFrame(idleRaf);
    idleRaf = 0;
    idleSeconds = 0;
  }

  /** Запускает непрерывную idle-анимацию: шар продолжает катиться по ленте. */
  function startIdle() {
    if (!puzzle.idleLoop) return;
    stopIdle();
    idleStart = performance.now();
    const tick = (now) => {
      idleSeconds = (now - idleStart) / 1000;
      render();
      idleRaf = requestAnimationFrame(tick);
    };
    idleRaf = requestAnimationFrame(tick);
  }

  /** Надпись на главной кнопке зависит от состояния проигрывателя. */
  function playLabel() {
    if (player.playing) return 'Пауза';
    if (player.isAtStop()) return puzzle.stopButtonLabel || 'Продолжить';
    return player.isFinished() ? 'Повторить' : 'Запустить';
  }

  /** Описание и «факты» выбранной задачи. */
  function updateMeta() {
    dom.description.textContent = puzzle.description;
    dom.startFact.textContent = puzzle.startFact;
    dom.endFact.textContent = puzzle.endFact;
    dom.downloadGif.download = puzzle.file;
    document.title = puzzle.description.split(':')[0].slice(0, 60) + ' — геометрическая задача';
  }

  /**
   * Чтение поля «Время анимации».
   * Значение нормализуется и записывается обратно в поле, поэтому
   * некорректный ввод (пусто, буквы, 0, 500) не может сломать анимацию.
   * Нераспознанный ввод не сбрасывает скорость к значению по умолчанию —
   * сохраняется текущая настройка.
   */
  function applyDuration({ writeBack = false } = {}) {
    const seconds = normalizeSeconds(dom.duration.value, player.durationMs / 1000);
    if (writeBack && String(seconds) !== dom.duration.value) dom.duration.value = String(seconds);
    player.setDurationMs(seconds * 1000);
    return seconds;
  }

  // --- Выбор задачи ---
  fillPuzzleSelect(dom.puzzleSelect, puzzleGroups(), puzzle.id);
  dom.puzzleSelect.onchange = () => {
    stopIdle();
    puzzle = getPuzzle(dom.puzzleSelect.value);
    player.setPuzzle(puzzle);
    dom.status.textContent = puzzle.webgl && !webglAvailable ? 'WebGL недоступен: показана резервная 2D-схема.' : '';
    dom.downloadGif.classList.add('hidden');
    applyDuration();
    updateMeta();
    render();
    void preparePuzzle(puzzle);
    puzzle.calibrate?.({ render, getT: () => player.p });
  };

  // --- Воспроизведение ---
  dom.play.onclick = async () => {
    stopIdle();
    if (!player.playing) {
      applyDuration({ writeBack: true });
      dom.status.textContent = '';
      await preparePuzzle(puzzle);
    }
    player.toggle();
    render();
  };
  dom.reset.onclick = () => {
    stopIdle();
    player.reset();
    dom.status.textContent = '';
    applyDuration({ writeBack: true });
    render();
  };

  // --- Перемотка ---
  dom.range.oninput = (e) => {
    stopIdle();
    player.seek(+e.target.value / 1000);
    dom.status.textContent = '';
  };

  // --- Скорость: реагируем и на ввод с клавиатуры, и на стрелки ---
  const onDurationInput = (writeBack) => () => {
    applyDuration({ writeBack });
    dom.status.textContent = '';
  };
  dom.duration.addEventListener('input', onDurationInput(false));
  dom.duration.addEventListener('change', onDurationInput(true));
  dom.duration.addEventListener('blur', onDurationInput(true));

  // --- Переключатели отображения ---
  const syncSettings = () => {
    updateSettings({
      grid: dom.grid.checked,
      labels: dom.labels.checked,
      sizes: dom.sizes.checked,
      gap: dom.gap.checked,
    });
    dom.status.textContent = '';
    render();
  };
  [dom.grid, dom.labels, dom.sizes, dom.gap].forEach((el) => el.addEventListener('change', syncSettings));

  // --- Экспорт GIF ---
  dom.makeGif.onclick = async () => {
    player.stop();
    const busy = [dom.makeGif, dom.play, dom.reset, dom.puzzleSelect, dom.duration];
    busy.forEach((el) => (el.disabled = true));
    dom.downloadGif.classList.add('hidden');
    dom.status.textContent = 'Загрузка GIF-модуля…';
    if (gifUrl) {
      URL.revokeObjectURL(gifUrl);
      gifUrl = null;
    }
    try {
      const seconds = applyDuration({ writeBack: true });
      await preparePuzzle(puzzle, { required: true });
      const blob = await renderGif({
        puzzle,
        durationMs: seconds * 1000,
        onProgress: (stage, progress) => {
          if (stage === 'encode') dom.status.textContent = `Создание GIF: ${Math.round(progress * 100)}%`;
        },
      });
      gifUrl = URL.createObjectURL(blob);
      dom.downloadGif.href = gifUrl;
      dom.downloadGif.classList.remove('hidden');
      dom.status.textContent = `GIF готов: ${(blob.size / 1024 / 1024).toFixed(1)} МБ`;
    } catch (err) {
      console.error(err);
      dom.status.textContent = 'Ошибка создания GIF: ' + (err?.message || err);
    } finally {
      busy.forEach((el) => (el.disabled = false));
      render();
    }
  };

  // --- Стартовое состояние ---
  dom.canvas.width = W;
  dom.canvas.height = H;
  dom.webglCanvas.width = W;
  dom.webglCanvas.height = H;
  syncSettings();
  player.setPuzzle(puzzle);
  applyDuration({ writeBack: true });
  updateMeta();
  render();
  void preparePuzzle(puzzle);
  puzzle.calibrate?.({ render, getT: () => player.p });
}
