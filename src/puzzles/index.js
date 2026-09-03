/**
 * Реестр задач.
 *
 * Порядок в массиве определяет порядок пунктов в выпадающем списке;
 * группы формируются автоматически по полю `group`.
 * Чтобы добавить задачу, достаточно создать файл рядом и дописать импорт сюда.
 */

import disappearing from './disappearing.js';
import rug from './rug.js';
import square from './square.js';
import spider from './spider.js';
import curry from './curry.js';
import piFour from './pi-four.js';
import goldenRatioNature from './golden-ratio-nature.js';
import dudeney from './dudeney.js';
import matches from './matches.js';
import matchEquation from './match-equation.js';
import matchEquationAlt from './match-equation-alt.js';
import matchHouse from './match-house.js';
import matchArrow from './match-arrow.js';
import matchRoman from './match-roman.js';
import hanoi from './hanoi.js';
import knightsBoard from './knights-board.js';
import paperRing from './paper-ring.js';
import paperRingTable from './paper-ring-table.js';
import paperRingProjection from './paper-ring-projection.js';
import paperRingWebgl from './paper-ring-webgl.js';
import mobiusStrip from './mobius-strip.js';

/** Все задачи в порядке отображения. */
export const puzzleList = [
  disappearing,
  rug,
  square,
  spider,
  curry,
  piFour,
  goldenRatioNature,
  dudeney,
  matches,
  matchEquation,
  matchEquationAlt,
  matchHouse,
  matchArrow,
  matchRoman,
  hanoi,
  knightsBoard,
  paperRing,
  paperRingTable,
  paperRingProjection,
  paperRingWebgl,
  mobiusStrip,
];

/** Быстрый доступ по идентификатору. */
export const puzzles = Object.fromEntries(puzzleList.map((p) => [p.id, p]));

/** Идентификатор задачи, открываемой по умолчанию. */
export const defaultPuzzleId = puzzleList[0].id;

/** Задача по id (с запасным вариантом, если id неизвестен). */
export function getPuzzle(id) {
  return puzzles[id] || puzzles[defaultPuzzleId];
}

/** Список групп в порядке первого появления — для <optgroup>. */
export function puzzleGroups() {
  const groups = [];
  for (const puzzle of puzzleList) {
    const name = puzzle.group || 'Задачи';
    let group = groups.find((g) => g.name === name);
    if (!group) {
      group = { name, items: [] };
      groups.push(group);
    }
    group.items.push(puzzle);
  }
  return groups;
}
