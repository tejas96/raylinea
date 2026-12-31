import type { BasisPaper } from '@raylinea/contracts';

/** How the report's table goes over its pages. A page that is still a little too full is scaled by `PaperSheet`. */

type Group = BasisPaper['groups'][number];
type Fact = Group['facts'][number];

/** The room of a page under the heads of the table, and what the notes and the signs take of the last one, in px. */
const PAGE_ROOM = 785;
const END_ROOM = 165;
/** A line of the table, the space round a row, and the title of a group. */
const LINE = 17;
const ROW_SPACE = 9;
const TITLE = 36;
/** About so many letters stand on one line of each column. */
const LETTERS = { name: 25, says: 40, from: 33 } as const;
/** No title stands at the foot of a page with fewer rows than this under it. */
const ROWS_UNDER_TITLE = 2;

const linesOf = (text: string | null, letters: number): number =>
  Math.max(1, Math.ceil((text ?? '').length / letters));

const heightOf = ({ name, says, from }: Fact): number =>
  LINE *
    Math.max(
      linesOf(name, LETTERS.name),
      // With no source it goes on over that column.
      linesOf(says, LETTERS.says + (from === null ? LETTERS.from : 0)),
      linesOf(from, LETTERS.from),
    ) +
  ROW_SPACE;

const heightOfAll = (facts: readonly Fact[]): number =>
  facts.reduce((sum, fact) => sum + heightOf(fact), 0);

/** How many of these rows stand in this room. */
function fitting(facts: readonly Fact[], room: number): number {
  let left = room;
  const over = facts.findIndex((fact) => {
    left -= heightOf(fact);
    return left < 0;
  });
  return over === -1 ? facts.length : over;
}

/**
 * The groups page by page, in their order. One that does not fit goes on over the page, under its title again; the
 * last page keeps room for the notes and the signs, with a group over them.
 */
export function basisPagesOf(groups: readonly Group[]): readonly (readonly Group[])[] {
  const pages: Group[][] = [[]];
  let room = PAGE_ROOM;
  for (const { title, facts } of groups) {
    let rest = facts;
    while (rest.length > 0) {
      const count = fitting(rest, room - TITLE);
      const page = pages.at(-1) ?? [];
      if (count < Math.min(ROWS_UNDER_TITLE, rest.length) && page.length > 0) {
        pages.push([]);
        room = PAGE_ROOM;
        continue;
      }
      const shown = rest.slice(0, Math.max(1, count));
      page.push({ title, facts: shown });
      room -= TITLE + heightOfAll(shown);
      rest = rest.slice(shown.length);
    }
  }
  const last = pages.at(-1) ?? [];
  return room >= END_ROOM ? pages : [...pages.slice(0, -1), ...endWithRoom(last)];
}

/** The last page as two, so that the second has room for what stands under the table. */
function endWithRoom(page: readonly Group[]): readonly (readonly Group[])[] {
  const [end, over] = [page.at(-1), page.slice(0, -1)];
  if (end === undefined) return [page];
  const { title, facts } = end;
  if (over.length > 0 && PAGE_ROOM - TITLE - heightOfAll(facts) >= END_ROOM) return [over, [end]];
  const at = -ROWS_UNDER_TITLE;
  return [[...over, { title, facts: facts.slice(0, at) }], [{ title, facts: facts.slice(at) }]];
}

/** Each row with how many rows its name stands for, itself the first; 0: a row above has said the name. */
export const namedOnce = (facts: readonly Fact[]): readonly (Fact & { readonly under: number })[] =>
  facts.map((fact, at) => {
    if (facts[at - 1]?.name === fact.name) return { ...fact, under: 0 };
    const next = facts.findIndex(({ name }, other) => other > at && name !== fact.name);
    return { ...fact, under: (next === -1 ? facts.length : next) - at };
  });
