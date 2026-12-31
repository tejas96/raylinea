import { MM_PER_M } from '../format/measurement';
import { underOf } from './drawing-steel-boxes';
import type { FootUp, StepUp, TableBuilt } from './drawing-steps-seen';
import type { StepsWords } from './drawing-steps-words';
import { LEG_ENDS } from './steel';
import type { SteelPartLine } from './steel-parts';

/** What stands under the picture of a step: its parts with their numbers, then what a person does. */

export interface StepLines {
  readonly parts: readonly string[];
  readonly acts: readonly string[];
}

export interface SaysAsk {
  readonly built: TableBuilt;
  readonly words: StepsWords;
  readonly cureDays: number;
  /** Whether the design has an earthing drawing. */
  readonly isWired: boolean;
}

/** Past so many marks of one line, a mark stands with no length, where the list of all tables has it. */
const MARKS_MAX = 2;

/** Pieces by their marks, on one line where they are many. */
function piecesSaid(
  { pieces }: Pick<StepUp, 'pieces'>,
  { built: { every }, words: { says } }: SaysAsk,
): readonly string[] {
  const groups = [...LEG_ENDS, null].map((end) => ({
    end,
    own: pieces.filter((piece) => piece.end === end),
  }));
  return groups.flatMap(({ end, own }) => {
    if (own.length === 0) return [];
    const long = own.length <= MARKS_MAX || every.length === 0;
    const said = own.map(({ n, mark, mm }) =>
      long ? says.piece(n, mark, mm) : says.pieces(n, mark),
    );
    if (end !== null) return [says.at(end, said.join(', '))];
    return long ? said : [said.join(', ')];
  });
}

const partSaid = ({ part, size, count, unit }: SteelPartLine, { says }: StepsWords): string =>
  unit === 'm' ? says.metres(part, count ?? 0) : says.part(part, count ?? 0, size);

const boltsSaid = ({ bolts }: Pick<StepUp, 'bolts'>, { says }: StepsWords): readonly string[] =>
  bolts.map(({ n, name, nm }) => says.bolts(n, name, nm));

const castOf = (feet: readonly FootUp[], cast: boolean) =>
  feet.filter((foot) => foot.cast === cast);

/** The blocks of a table by their sides: one that joined another table's is counted here too. */
function blocksUp({ kind }: TableBuilt): readonly SteelPartLine[] {
  const sizes = new Map<string, number>();
  for (const { of, size } of kind.boxes) {
    if (of !== 'block' || size === null || typeof size === 'string') continue;
    const name = size.join(' × ');
    sizes.set(name, (sizes.get(name) ?? 0) + 1);
  }
  return [...sizes].map(([size, count]) => ({ part: 'block', size, count, unit: null }));
}

function blocksSaid({ parts, does }: StepUp, { built, words, cureDays }: SaysAsk): StepLines {
  const { says } = words;
  const { tie, weighed } = built;
  const blocks = blocksUp(built);
  return {
    parts: [
      ...[...blocks, ...parts.filter(({ part }) => part !== 'block')].map((part) =>
        partSaid(part, words),
      ),
      ...castOf(built.feet, true).map(({ n, name }) => says.part('j_bolt', n, name)),
    ],
    acts: [
      // The mats of a weights frame lie beside its posts: the drawing has the places of the posts.
      ...(weighed === null ? [says.places] : []),
      ...(tie === null ? [] : [says.tied(tie.n, tie.dMm, tie.deepMm)]),
      ...(blocks.length > 0 ? [says.cure(cureDays)] : []),
      ...does.map(says.does),
      ...(weighed === null ? [] : [weighed ? says.weights : says.noWeights]),
    ],
  };
}

function legsSaid(up: StepUp, asked: SaysAsk): StepLines {
  const { built, words } = asked;
  const { says } = words;
  const { feet, standing } = built;
  return {
    parts: [
      ...piecesSaid(up, asked),
      ...castOf(feet, false).map(({ n, name, nm }) => says.anchors(n, name, nm)),
      ...castOf(feet, true).map(({ n, d, nm }) => says.nuts(n, d, nm)),
      ...up.parts.map((part) => partSaid(part, words)),
    ],
    acts:
      standing.length === 0
        ? up.does.map(says.does)
        : [says.welded, ...standing.map(({ cast, legs }) => says.legs(cast, legs))],
  };
}

/** The low edge and the high one of the panels, on their backs. */
function checkSaid({ built, words }: SaysAsk): StepLines {
  const { says } = words;
  const { kind } = built;
  const high = kind.boxes.flatMap(({ of, corners }) =>
    of === 'panel' ? underOf(corners).map(([, , up]) => up) : [],
  );
  const [low, top] = [Math.min(...high), Math.max(...high)];
  return {
    parts: [
      ...(kind.sloped || high.length === 0 ? [] : [says.edges(low, top)]),
      ...[...new Set(kind.tilts)].slice(0, 1).map(says.tilt),
    ],
    acts: [says.diagonals, says.mark, says.photo],
  };
}

function panelsSaid(up: StepUp, { built, words }: SaysAsk): StepLines {
  const { says } = words;
  const { kind } = built;
  const gaps = new Set(kind.placed.map(({ row }) => Math.round(row.gap.metres * MM_PER_M)));
  return {
    parts: [says.panels(kind.boxes.filter(({ of }) => of === 'panel').length), says.persons],
    acts: [...[...gaps].map(says.gap), ...up.does.map(says.does)],
  };
}

/** What a step says. */
export function stepSaid(up: StepUp, asked: SaysAsk): StepLines {
  const { built, words, isWired } = asked;
  const { says } = words;
  switch (up.step) {
    case 'blocks':
      return blocksSaid(up, asked);
    case 'legs':
      return legsSaid(up, asked);
    case 'panels':
      return panelsSaid(up, asked);
    case 'earth':
      return {
        parts: up.parts.map((part) => partSaid(part, words)),
        acts: [
          says.frames,
          ...(isWired ? [says.pit] : []),
          ...(built.isZinced ? [says.paint] : []),
        ],
      };
    case 'check':
      return checkSaid(asked);
    default:
  }
  const isPurlins = up.step === 'purlins';
  const sides = isPurlins && built.sides !== null ? says.sides(built.sides) : null;
  return {
    parts: [
      ...piecesSaid(up, asked),
      ...up.parts.map((part) => partSaid(part, words)),
      ...boltsSaid(up, words),
    ],
    acts: [
      ...(up.parts.some(({ part }) => part === 'joint_plate' || part === 'sleeve')
        ? [says.join]
        : []),
      ...up.does.map(says.does),
      ...(sides === null ? [] : [sides]),
    ],
  };
}
