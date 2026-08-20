/**
 * Ханойская башня (4 диска).
 *
 * Последовательность ходов вычисляется классической рекурсией, затем
 * разворачивается в список состояний — так кадр можно построить для любого t
 * без пошагового проигрывания (нужно для перемотки и экспорта GIF).
 */

import { U, clamp, lerp, ease, notes, text, paragraph, stepsPanel } from '../render/kit.js';

export default {
  id: 'hanoi',
  label: 'Ханойская башня',
  group: 'Перестановки и рекурсия',
  description:
    'Классическая головоломка «Ханойская башня»: нужно перенести всю башню с левого стержня на правый, используя средний как вспомогательный. Нельзя класть больший диск на меньший.',
  startFact: '4 диска на левом стержне',
  endFact: 'Все 4 диска на правом стержне',
  file: 'tower-of-hanoi.gif',

  draw(c, t) {
    const pegCenters = [3.5 * U, 7.5 * U, 11.5 * U];
    const baseLeft = 1 * U, baseTop = 18 * U, baseW = 13 * U, baseH = U;
    const pegTop = 9 * U, liftBottom = 6 * U;
    const colors = { 1: '#60a5fa', 2: '#34d399', 3: '#f59e0b', 4: '#ef4444' };
    const widths = { 1: 2 * U, 2: 3 * U, 3: 4 * U, 4: 5 * U };
    const diskH = 0.72 * U;

    /** Классическое рекурсивное решение: перенос n дисков с a на c через b. */
    function solve(n, a, b, cc, out) {
      if (!n) return;
      solve(n - 1, a, cc, b, out);
      out.push([a, cc]);
      solve(n - 1, b, a, cc, out);
    }
    const moves = [];
    solve(4, 0, 1, 2, moves);

    // Состояния стержней после каждого хода.
    const states = [[[4, 3, 2, 1], [], []]];
    const movingDisks = [];
    for (const [from, to] of moves) {
      const s = states[states.length - 1].map((v) => v.slice());
      const disk = s[from].pop();
      movingDisks.push(disk);
      s[to].push(disk);
      states.push(s);
    }

    /** Нижняя кромка диска в конкретном состоянии. */
    function bottomAt(state, peg, disk) {
      const idx = state[peg].indexOf(disk);
      return baseTop - idx * U;
    }
    function drawPegSystem() {
      c.save();
      c.fillStyle = '#8b5a2b';
      c.fillRect(baseLeft, baseTop, baseW, baseH);
      c.fillStyle = '#6b4226';
      c.fillRect(baseLeft, baseTop, baseW, 10);
      pegCenters.forEach((x, i) => {
        c.fillStyle = '#92400e';
        c.fillRect(x - U * 0.14, pegTop, U * 0.28, baseTop - pegTop);
        if (notes()) text(c, String.fromCharCode(65 + i), x, baseTop + U * 0.7, 18, 800, '#475569', 24);
      });
      c.restore();
    }
    function drawDisk(disk, x, bottom, accent = 0) {
      const w = widths[disk];
      c.save();
      c.fillStyle = colors[disk];
      c.strokeStyle = accent ? '#b91c1c' : 'rgba(17,24,39,.45)';
      c.lineWidth = accent ? 3 : 2;
      c.beginPath();
      c.roundRect(x - w / 2, bottom - diskH, w, diskH, 10);
      c.fill();
      c.stroke();
      c.fillStyle = 'rgba(255,255,255,.25)';
      c.fillRect(x - w / 2 + 10, bottom - diskH + 8, w - 20, 8);
      c.restore();
    }
    function drawState(state, skipPeg = -1, skipDisk = -1) {
      state.forEach((stack, peg) =>
        stack.forEach((d) => {
          if (!(peg === skipPeg && d === skipDisk)) drawDisk(d, pegCenters[peg], bottomAt(state, peg, d));
        }),
      );
    }

    text(c, 'Ханойская башня', 360, 64, 31, 800);
    paragraph(c, 'Перенесите все диски с левого стержня на правый. Больший диск нельзя класть на меньший.', 360, 112, { z: 18, maxW: 620, lh: 27 });

    // Раскладка таймлайна: пауза в начале, 15 ходов, пауза в конце.
    const intro = 0.12, outro = 0.92, total = moves.length;
    const u = clamp((t - intro) / (outro - intro), 0, 1) * total;
    const moveIndex = Math.min(total - 1, Math.floor(Math.min(u, total - 1e-6)));
    const frac = clamp(u - moveIndex, 0, 1);
    const done = t >= outro;
    drawPegSystem();

    if (t < intro) {
      drawState(states[0]);
    } else if (done) {
      drawState(states[states.length - 1]);
    } else {
      const before = states[moveIndex], after = states[moveIndex + 1];
      const moved = movingDisks[moveIndex], from = moves[moveIndex][0], to = moves[moveIndex][1];
      const sourceBottom = bottomAt(before, from, moved), targetBottom = bottomAt(after, to, moved);
      let mx = pegCenters[from], mb = sourceBottom;
      // Один ход: подъём (30%), перенос (40%), опускание (30%).
      if (frac < 0.30) {
        const k = ease(frac / 0.30);
        mb = lerp(sourceBottom, liftBottom, k);
      } else if (frac < 0.70) {
        const k = ease((frac - 0.30) / 0.40);
        mx = lerp(pegCenters[from], pegCenters[to], k);
        mb = liftBottom;
      } else {
        const k = ease((frac - 0.70) / 0.30);
        mx = pegCenters[to];
        mb = lerp(liftBottom, targetBottom, k);
      }
      drawState(before, from, moved);
      drawDisk(moved, mx, mb, 1);
    }

    if (notes()) {
      const shownMove = t < intro ? 0 : done ? moves.length : Math.min(moveIndex + 1, moves.length);
      text(c, 'Ход ' + shownMove + ' из ' + moves.length, 360, 238, 23, 800, '#334155');
      if (!done && t >= intro) {
        const moved = movingDisks[moveIndex], from = moves[moveIndex][0], to = moves[moveIndex][1];
        text(c, 'Перемещается диск ' + moved + ': ' + String.fromCharCode(65 + from) + ' → ' + String.fromCharCode(65 + to), 360, 276, 19, 700, '#7f1d1d');
      } else if (done) {
        text(c, 'Минимальное число ходов: 2⁴ − 1 = 15', 360, 276, 19, 700, '#7f1d1d');
      }
      const steps = [
        '1. Исходная башня собрана на стержне A.',
        '2. Диски переносятся по одному с соблюдением правил.',
        '3. В конце вся башня собрана на стержне C.',
      ];
      stepsPanel(c, steps, t < intro ? 0 : done ? 2 : 1, {
        y: 932, h: 170, firstY: 968, gap: 46,
        boxH: 38, boxDY: 22, boxR: 10, textDY: 8, z: 17, lh: 24, dimAlpha: 0.42,
      });
    }
  },
};
