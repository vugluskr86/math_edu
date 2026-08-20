/**
 * Графические примитивы, общие для сцен:
 * клетчатый фон, рамки, «жёсткие» детали разрезаний и спички.
 */

import { U } from './constants.js';
import { rot } from '../utils/math.js';
import { notes, showGrid } from '../state/settings.js';
import { text } from './text.js';

/** Замкнутый контур по списку точек. */
export function poly(c, pts) {
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
}

/** Белый фон и (по желанию) сетка с усиленной линией каждые 5 клеток. */
export function drawBackgroundGrid(c, w, h) {
  c.save();
  c.fillStyle = '#fff';
  c.fillRect(0, 0, w, h);
  if (showGrid()) {
    c.strokeStyle = '#dde3ec';
    c.lineWidth = 1;
    for (let x = 0; x <= w; x += U) {
      c.beginPath();
      c.moveTo(x, 0);
      c.lineTo(x, h);
      c.stroke();
    }
    for (let y = 0; y <= h; y += U) {
      c.beginPath();
      c.moveTo(0, y);
      c.lineTo(w, y);
      c.stroke();
    }
    c.strokeStyle = '#c2cbd8';
    c.lineWidth = 1.5;
    for (let x = 0; x <= w; x += U * 5) {
      c.beginPath();
      c.moveTo(x, 0);
      c.lineTo(x, h);
      c.stroke();
    }
    for (let y = 0; y <= h; y += U * 5) {
      c.beginPath();
      c.moveTo(0, y);
      c.lineTo(w, y);
      c.stroke();
    }
  }
  c.restore();
}

/** Рамка прямоугольной области размером cols×rows клеток. */
export function outline(c, o, cols, rows) {
  c.save();
  c.strokeStyle = '#111827';
  c.lineWidth = 3;
  c.strokeRect(o.x, o.y, cols * U, rows * U);
  c.restore();
}

/** Полупрозрачная панель под текстовые блоки с шагами решения. */
export function panel(c, x, y, w, h, alpha = 1) {
  if (!notes()) return;
  c.save();
  c.globalAlpha = alpha;
  c.beginPath();
  c.roundRect(x, y, w, h, 16);
  c.fillStyle = 'rgba(255,255,255,.96)';
  c.fill();
  c.strokeStyle = '#cbd5e1';
  c.lineWidth = 1.6;
  c.stroke();
  c.restore();
}

/** Точки детали в экранных координатах с учётом поворота и позиции. */
export function piecePoints(piece, T, unit) {
  return piece.points.map((pt) => {
    const q = rot(pt, T.a);
    return [T.x + q[0] * unit, T.y + q[1] * unit];
  });
}

/** Деталь разрезания: заливка, обводка, тень при «подъёме» и метка-кружок. */
export function drawRigidPiece(c, piece, T, unit = U) {
  const pts = piecePoints(piece, T, unit);
  c.save();
  poly(c, pts);
  if (T.lift > 0.01) {
    c.shadowColor = 'rgba(0,0,0,.25)';
    c.shadowBlur = 8 + T.lift * 16;
    c.shadowOffsetX = 4;
    c.shadowOffsetY = 8;
  }
  c.fillStyle = piece.color;
  c.fill();
  c.shadowColor = 'transparent';
  c.strokeStyle = 'rgba(20,20,20,.82)';
  c.lineWidth = 2;
  c.stroke();
  c.restore();
  if (notes() && piece.id) {
    const m = pts.reduce((a, q) => [a[0] + q[0], a[1] + q[1]], [0, 0]);
    m[0] /= pts.length;
    m[1] /= pts.length;
    c.save();
    c.beginPath();
    c.arc(m[0], m[1], 19, 0, Math.PI * 2);
    c.fillStyle = 'rgba(255,255,255,.9)';
    c.fill();
    text(c, piece.id, m[0], m[1] + 1, 19, 800, '#111827', 60);
    c.restore();
  }
}

/** «Призрак» детали — пунктирный контур исходного положения. */
export function drawGhost(c, piece, T, unit = U) {
  const pts = piecePoints(piece, T, unit);
  c.save();
  poly(c, pts);
  c.fillStyle = 'rgba(17,24,39,.05)';
  c.fill();
  c.setLineDash([6, 6]);
  c.strokeStyle = 'rgba(17,24,39,.28)';
  c.lineWidth = 1.5;
  c.stroke();
  c.restore();
}

/**
 * Спичка: деревянный корпус со скруглёнными концами и головка на одном из них.
 * @param head 'end' | 'start' — с какой стороны отрезка находится головка
 * @param accent подсветка «переложенной» спички
 * @param lift 0..1 — насколько спичка «поднята» над плоскостью (тень)
 */
export function matchstick(c, ax, ay, bx, by, { head = 'end', accent = false, lift = 0 } = {}) {
  const len = Math.hypot(bx - ax, by - ay);
  if (head === 'start') {
    const swap = [ax, ay];
    ax = bx;
    ay = by;
    bx = swap[0];
    by = swap[1];
  }
  const a = Math.atan2(by - ay, bx - ax);
  const w = Math.max(4.5, len * 0.085);
  const r = w * 0.5;
  const headR = w * 0.92;
  c.save();
  c.translate(ax, ay);
  c.rotate(a);
  if (lift > 0.01) {
    c.shadowColor = 'rgba(0,0,0,.3)';
    c.shadowBlur = 10 + lift * 18;
    c.shadowOffsetX = 3;
    c.shadowOffsetY = 9;
  }
  const wood = c.createLinearGradient(0, -w / 2, 0, w / 2);
  wood.addColorStop(0, accent ? '#fce7bb' : '#f4e2bd');
  wood.addColorStop(0.5, accent ? '#f2c877' : '#e6cb96');
  wood.addColorStop(1, accent ? '#cf9c3d' : '#c6a473');
  c.beginPath();
  c.moveTo(r, -w / 2);
  c.lineTo(len - r, -w / 2);
  c.arc(len - r, 0, r, -Math.PI / 2, Math.PI / 2);
  c.lineTo(r, w / 2);
  c.arc(r, 0, r, Math.PI / 2, -Math.PI / 2);
  c.closePath();
  c.fillStyle = wood;
  c.fill();
  c.shadowColor = 'transparent';
  c.strokeStyle = accent ? '#a9701c' : '#b3925f';
  c.lineWidth = 1.4;
  c.stroke();
  // Продольная прожилка дерева.
  c.beginPath();
  c.moveTo(r * 1.6, -w * 0.12);
  c.lineTo(len - headR * 1.6, -w * 0.12);
  c.strokeStyle = 'rgba(120,90,45,.35)';
  c.lineWidth = 1;
  c.stroke();
  // Головка спички с бликом.
  const hx = len - headR * 0.75;
  const hg = c.createRadialGradient(hx - headR * 0.4, -headR * 0.4, headR * 0.15, hx, 0, headR * 1.35);
  hg.addColorStop(0, '#f08a72');
  hg.addColorStop(0.55, '#d93a25');
  hg.addColorStop(1, '#8e1b10');
  c.beginPath();
  c.ellipse(hx, 0, headR * 1.32, headR * 1.06, 0, 0, Math.PI * 2);
  c.fillStyle = hg;
  c.fill();
  c.strokeStyle = 'rgba(90,20,10,.55)';
  c.lineWidth = 1.1;
  c.stroke();
  c.beginPath();
  c.ellipse(hx - headR * 0.35, -headR * 0.32, headR * 0.34, headR * 0.22, -0.5, 0, Math.PI * 2);
  c.fillStyle = 'rgba(255,255,255,.5)';
  c.fill();
  c.restore();
}
