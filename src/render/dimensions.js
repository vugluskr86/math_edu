/**
 * Размерные линии, стрелки и плашки-подписи.
 *
 * Всё, что здесь рисуется, попадает в верхний слой (overlay), поэтому
 * никогда не перекрывается фигурами. Плашки дополнительно прижимаются
 * внутрь кадра, чтобы не «уезжать» за край канваса.
 */

import { W, H } from './constants.js';
import { clamp } from '../utils/math.js';
import { notes, showSizes } from '../state/settings.js';
import { setFont } from './text.js';
import { later } from './overlay.js';

/** Общая отрисовка плашки с текстом (используется подписями обоих типов). */
function badge(c, x, y, s, size, alpha) {
  later(() => {
    c.save();
    setFont(c, size, 700);
    const w = c.measureText(s).width + 15;
    const h = size + 11;
    const cx = clamp(x, w / 2 + 6, W - w / 2 - 6);
    const cy = clamp(y, h / 2 + 6, H - h / 2 - 6);
    c.globalAlpha = alpha;
    c.beginPath();
    c.roundRect(cx - w / 2, cy - h / 2, w, h, 6);
    c.fillStyle = '#fff';
    c.fill();
    c.strokeStyle = 'rgba(107,114,128,.45)';
    c.lineWidth = 1;
    c.stroke();
    c.fillStyle = '#374151';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(s, cx, cy + 0.5);
    c.restore();
  });
}

/** Плашка-пояснение: подчиняется переключателю «Пояснения». */
export function dimLabel(c, x, y, s, size = 18, alpha = 1) {
  if (!notes()) return;
  badge(c, x, y, s, size, alpha);
}

/** Плашка размера: подчиняется переключателю «Размеры». */
export function sizeLabel(c, x, y, s, size = 18, alpha = 1) {
  if (!showSizes()) return;
  badge(c, x, y, s, size, alpha);
}

/** Наконечник стрелки в точке (x, y), направленный от точки (fx, fy). */
export function dimArrow(c, x, y, fx, fy) {
  const a = Math.atan2(y - fy, x - fx);
  const s = 8;
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(x - s * Math.cos(a - 0.42), y - s * Math.sin(a - 0.42));
  c.lineTo(x - s * Math.cos(a + 0.42), y - s * Math.sin(a + 0.42));
  c.closePath();
  c.fillStyle = '#6b7280';
  c.fill();
}

/**
 * Размерная линия между двумя точками с выносками и подписью.
 * @param off смещение линии от объекта; 0 — выбрать сторону автоматически (наружу от центра кадра).
 */
export function dimension(c, x1, y1, x2, y2, label, off, size = 18, alpha = 1) {
  if (!showSizes() || alpha <= 0) return;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (!len) return;
  const nx = -dy / len;
  const ny = dx / len;
  let outside = Number.isFinite(off) ? off : 0;
  if (Math.abs(outside) < 0.01) {
    // Автовыбор стороны: та, что дальше от центра кадра.
    const mx = (x1 + x2) / 2;
    const my = (y1 + y2) / 2;
    const d = 30;
    const plus = (mx + nx * d - W / 2) ** 2 + (my + ny * d - H / 2) ** 2;
    const minus = (mx - nx * d - W / 2) ** 2 + (my - ny * d - H / 2) ** 2;
    outside = plus >= minus ? d : -d;
  }
  const ax = x1 + nx * outside;
  const ay = y1 + ny * outside;
  const bx = x2 + nx * outside;
  const by = y2 + ny * outside;
  later(() => {
    c.save();
    c.globalAlpha = alpha;
    c.strokeStyle = '#9ca3af';
    c.lineWidth = 1.2;
    c.beginPath();
    c.moveTo(x1 + nx * outside * 0.16, y1 + ny * outside * 0.16);
    c.lineTo(ax + nx * 7 * Math.sign(outside), ay + ny * 7 * Math.sign(outside));
    c.stroke();
    c.beginPath();
    c.moveTo(x2 + nx * outside * 0.16, y2 + ny * outside * 0.16);
    c.lineTo(bx + nx * 7 * Math.sign(outside), by + ny * 7 * Math.sign(outside));
    c.stroke();
    c.strokeStyle = '#6b7280';
    c.lineWidth = 1.6;
    c.beginPath();
    c.moveTo(ax, ay);
    c.lineTo(bx, by);
    c.stroke();
    dimArrow(c, ax, ay, bx, by);
    dimArrow(c, bx, by, ax, ay);
    c.restore();
  });
  sizeLabel(c, (ax + bx) / 2, (ay + by) / 2, label, size, alpha);
}
