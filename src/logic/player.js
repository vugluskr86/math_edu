/**
 * Проигрыватель таймлайна.
 *
 * Позиция анимации — одно число p ∈ [0, 1]; сцена умеет нарисовать кадр
 * для любого p, поэтому перемотка, пауза и экспорт GIF используют один и
 * тот же код отрисовки.
 *
 * Промежуточные остановки: задача может объявить массив `stops`
 * (например, [0.5] у задачи про коней). Запуск всегда идёт до ближайшей
 * следующей остановки, а не до конца таймлайна.
 *
 * Длительность: заданное пользователем время — это время ПОЛНОГО прохода
 * 0 → 1. Отрезок длиной span проигрывается за duration × span, поэтому
 * скорость движения не зависит от того, есть на пути остановки или нет.
 */

import { clamp, lerp } from '../utils/math.js';
import { normalizeMs, DEFAULT_SECONDS } from '../utils/duration.js';

/** Погрешность сравнения позиций (float). */
const EPS = 1e-4;

export class Player {
  /**
   * @param {(p:number)=>void} onFrame вызывается на каждом кадре и при перемотке
   * @param {(reason:'stop'|'end')=>void} onFinish вызывается, когда движение завершилось
   */
  constructor({ onFrame, onFinish } = {}) {
    this.onFrame = onFrame || (() => {});
    this.onFinish = onFinish || (() => {});
    this.p = 0;
    this.playing = false;
    this.durationMs = normalizeMs(DEFAULT_SECONDS);
    this.stops = [];
    this._raf = 0;
    this._from = 0;
    this._to = 1;
    this._t0 = 0;
    this._tick = this._tick.bind(this);
  }

  /** Смена задачи: сброс позиции и списка остановок. */
  setPuzzle(puzzle) {
    this.stop();
    this.stops = (puzzle.stops || []).filter((s) => s > 0 && s < 1).sort((a, b) => a - b);
    this.p = 0;
    this.onFrame(this.p);
  }

  /**
   * Изменение длительности.
   * Если анимация играет — пересчитываем точку отсчёта, чтобы новая скорость
   * применилась немедленно и без рывка (кадр остаётся на месте).
   */
  setDurationMs(ms) {
    this.durationMs = Math.max(1, Math.round(ms));
    if (this.playing) {
      this._from = this.p;
      this._t0 = performance.now();
    }
  }

  /** Ближайшая остановка строго правее p; если её нет — конец таймлайна. */
  nextTarget(p) {
    for (const s of this.stops) {
      if (s > p + EPS) return s;
    }
    return 1;
  }

  /** Стоит ли проигрыватель ровно на промежуточной остановке. */
  isAtStop() {
    return !this.playing && this.stops.some((s) => Math.abs(this.p - s) < EPS) && this.p < 1 - EPS;
  }

  /** Достигнут ли конец таймлайна. */
  isFinished() {
    return this.p >= 1 - EPS;
  }

  play() {
    if (this.playing) return;
    // С конца запускаем заново.
    if (this.isFinished()) this.p = 0;
    this._from = this.p;
    this._to = this.nextTarget(this.p);
    if (this._to <= this._from + EPS) return;
    this.playing = true;
    this._t0 = performance.now();
    this.onFrame(this.p);
    this._raf = requestAnimationFrame(this._tick);
  }

  /** Пауза без сброса позиции. */
  pause() {
    if (!this.playing) return;
    this.playing = false;
    cancelAnimationFrame(this._raf);
    this.onFrame(this.p);
  }

  /** Остановка без уведомления о завершении (используется при смене задачи). */
  stop() {
    this.playing = false;
    cancelAnimationFrame(this._raf);
  }

  toggle() {
    this.playing ? this.pause() : this.play();
  }

  /** Полный сброс в начало. */
  reset() {
    this.stop();
    this.p = 0;
    this.onFrame(this.p);
  }

  /** Перемотка на произвольную позицию (слайдер). */
  seek(p) {
    this.stop();
    this.p = clamp(p, 0, 1);
    this.onFrame(this.p);
  }

  _tick(now) {
    if (!this.playing) return;
    const span = Math.max(0.001, Math.abs(this._to - this._from));
    const alpha = clamp((now - this._t0) / (this.durationMs * span), 0, 1);
    this.p = lerp(this._from, this._to, alpha);
    this.onFrame(this.p);
    if (alpha >= 1) {
      this.playing = false;
      this.p = this._to;
      this.onFrame(this.p);
      this.onFinish(this.p >= 1 - EPS ? 'end' : 'stop');
      return;
    }
    this._raf = requestAnimationFrame(this._tick);
  }
}
