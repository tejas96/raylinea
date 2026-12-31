import type { BasisPaper } from '@raylinea/contracts';
import {
  PAPER_LINE,
  PAPER_ROW_SPACE,
  type PageRoom,
  paperLinesOf,
  paperPagesOf,
} from '../../utils/paper-pages';

type Group = BasisPaper['groups'][number];
type Fact = Group['facts'][number];

/** About so many letters stand on one line of each column. */
const LETTERS = { name: 25, says: 40, from: 33 } as const;

const heightOf = ({ name, says, from }: Fact): number =>
  PAPER_LINE *
    Math.max(
      paperLinesOf(name, LETTERS.name),
      // With no source it goes on over that column.
      paperLinesOf(says, LETTERS.says + (from === null ? LETTERS.from : 0)),
      paperLinesOf(from, LETTERS.from),
    ) +
  PAPER_ROW_SPACE;

/** The room of a page under the heads of the table, and what the notes and the signs take of the last one. */
const ROOM: PageRoom<string, Fact> = { page: 785, end: 165, headOf: () => 36, heightOf };

/** The groups page by page, each with its title. */
export const basisPagesOf = (groups: readonly Group[]): readonly (readonly Group[])[] =>
  paperPagesOf(
    groups.map(({ title, facts }) => ({ of: title, rows: facts })),
    ROOM,
  ).map((page) => page.map(({ of, rows }) => ({ title: of, facts: [...rows] })));

/** Each row with how many rows its name stands for, itself the first; 0: a row above has said the name. */
export const namedOnce = (facts: readonly Fact[]): readonly (Fact & { readonly under: number })[] =>
  facts.map((fact, at) => {
    if (facts[at - 1]?.name === fact.name) return { ...fact, under: 0 };
    const next = facts.findIndex(({ name }, other) => other > at && name !== fact.name);
    return { ...fact, under: (next === -1 ? facts.length : next) - at };
  });
