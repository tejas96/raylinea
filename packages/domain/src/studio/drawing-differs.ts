import { type Lying, onGround, onSheet, type RunsLaid, runsLaid, runsOf } from './drawing-lies';
import type { DrawingPart, DrawingSheet, DrawnWords, SheetMark, Spot } from './drawing-marks';
import type { Room } from './drawing-pen';
import { roomOf, wordsRoom } from './drawing-room';
import { grouped } from './grouped';
import type { DrawingCode } from './vocabulary';

/**
 * What of a drawing is not as it was in an older one of the same design. A line is compared by where it lies on the
 * ground and a word by what it says, so a plan that fits its sheet another way, or a word that stands beside its place,
 * is no change.
 */

/** What stands on the site or in a diagram, by its true shape. The other lines of a sheet are its own. */
const SHAPES: ReadonlySet<string> = new Set<DrawingPart>([
  ...(['roof', 'wall', 'fold', 'hole', 'thing', 'panel', 'walkway', 'rail', 'equipment'] as const),
  ...(['cable', 'symbol', 'board', 'earth', 'leg', 'steel', 'block', 'point', 'string'] as const),
  'plate',
]);
/** Words that say how to read a sheet, and not what the design is. */
const NOT_SAID: ReadonlySet<string> = new Set<DrawingPart>([
  ...(['frame', 'title', 'legend', 'north', 'scale', 'cloud'] as const),
]);

/** So far apart, in millimetres of the sheet, a line is looked at; within so many it is the same line. */
const APART = 1.5;
const REACH = 0.05;
/** How wide the squares are that lines are found by. */
const SQUARE = 5;

const lyingOf = ({ page, views }: DrawingSheet): readonly Lying[] => [
  onSheet(page),
  ...views.map(onGround),
];

/**
 * Lists of small pictures, one for each joint, bar or step: one more or one less moves all that come after it, so only
 * what their words say is compared, wherever it stands.
 */
const LISTS: ReadonlySet<string> = new Set<DrawingCode>(['S-03', 'S-04', 'S-05', 'S-07']);
const isList = ([first]: readonly DrawingSheet[]): boolean =>
  first !== undefined && LISTS.has(first.code);

/**
 * Plans of the ground, a sheet for each building: with one building less, the others stand on other sheets than they
 * did, so what is gone is looked for on all the older sheets.
 */
const PLANS: ReadonlySet<string> = new Set<DrawingCode>(['G-03', 'E-03', 'S-02', 'S-06']);

/** Lines on no scale are only compared with lines on none. */
type Kind = 'page' | 'view';
const kindAt = (at: number): Kind => (at === 0 ? 'page' : 'view');

/** All sheets of one drawing: a table may go on from its first sheet to its second. */
interface Laid {
  readonly sheets: readonly (readonly Lying[])[];
  readonly lines: Readonly<Record<Kind, RunsLaid>>;
}

function laidOf(sheets: readonly DrawingSheet[]): Laid {
  const lying = sheets.map(lyingOf);
  const linesOf = (kind: Kind) => {
    const own = lying.flatMap((each) => each.filter((_, at) => kindAt(at) === kind));
    const least = Math.min(1, ...own.map(({ unit }) => unit));
    return runsLaid(
      own.map((each) => runsOf(each, SHAPES)),
      least * SQUARE,
    );
  };
  return { sheets: lying, lines: { page: linesOf('page'), view: linesOf('view') } };
}

/** Places that are together one part of a line. */
type Places = readonly Spot[];

/** The parts of the lines of a drawing that no line of the other one lies on. */
function linesApart(from: Lying, other: RunsLaid): readonly Places[] {
  const [apart, reach] = [from.unit * APART, from.unit * REACH];
  return [...runsOf(from, SHAPES)].flatMap(([of, runs]) =>
    runs.map((run) => other.off(of, run, apart, reach)).filter((off) => off.length > 0),
  );
}

/** A word on one sheet of a drawing. */
interface Word {
  readonly sheet: number;
  readonly mark: DrawnWords;
  /** What it says, and in a table also in which column. */
  readonly key: string;
  readonly place: Spot;
  /** The line of a table that it stands in. */
  readonly line: string;
  readonly isSize: boolean;
}

const saysOn = (mark: SheetMark): mark is DrawnWords & Pick<SheetMark, 'of'> =>
  mark.is === 'words' && !NOT_SAID.has(mark.of);

/** The words that stand level with each other, as one text: a line of a table that is there again further down is no change. */
function linesSaid(marks: readonly SheetMark[]): (mark: DrawnWords) => string {
  const levels = new Map<number, string[]>();
  const level = ({ at }: DrawnWords) => Math.round(at[1]);
  for (const mark of marks) {
    if (!saysOn(mark)) continue;
    const own = levels.get(level(mark));
    if (own === undefined) levels.set(level(mark), [mark.text]);
    else own.push(mark.text);
  }
  return (mark) => (levels.get(level(mark)) ?? []).join('|');
}

function wordsOf({ sheets }: Laid, listed: boolean): readonly Word[] {
  return sheets.flatMap((lying, sheet) =>
    lying.flatMap(({ marks, there }, at) => {
      const isPage = kindAt(at) === 'page';
      const lineOf = isPage ? linesSaid(marks) : () => '';
      return marks.filter(saysOn).map(
        (mark): Word => ({
          ...{ sheet, mark, place: there(mark.at), line: lineOf(mark) },
          isSize: mark.of === 'size',
          key: isPage && !listed ? `${mark.text}@${Math.round(mark.at[0])}` : mark.text,
        }),
      );
    }),
  );
}

/**
 * Words that are said more often than they were; where it is not plain which ones are new, those in a new line or place.
 * A length that the drawing had already is not new where another line gives it too.
 */
function wordsNew(now: readonly Word[], before: readonly Word[]): readonly Word[] {
  const [were, are] = [grouped(before, ({ key }) => key), grouped(now, ({ key }) => key)];
  const lines = new Set(before.map(({ line }) => line));
  return [...are].flatMap(([key, words]) => {
    const old = were.get(key) ?? [];
    const more = words.length - old.length;
    if (more <= 0 || (old.length > 0 && words.every(({ isSize }) => isSize))) return [];
    const offOf = ({ place, line }: Word) =>
      lines.has(line) && line !== ''
        ? 0
        : Math.min(
            Number.MAX_VALUE,
            ...old.map((each) => Math.hypot(each.place[0] - place[0], each.place[1] - place[1])),
          );
    return words
      .map((word) => ({ word, off: offOf(word) }))
      .sort((a, b) => b.off - a.off)
      .slice(0, more)
      .map(({ word }) => word);
  });
}

/** Whether a place of a sheet is among what its view shows. */
function shownBy({ marks }: Lying): (room: Room) => boolean {
  const spots = marks.flatMap((mark): readonly Spot[] =>
    mark.is === 'line' ? mark.at.flatMap((line) => [[line[0] ?? 0, line[1] ?? 0] as const]) : [],
  );
  const all = roomOf(spots);
  return ({ x, y, w, h }) =>
    spots.length > 0 &&
    x >= all.x &&
    y >= all.y &&
    x + w <= all.x + all.w &&
    y + h <= all.y + all.h;
}

/**
 * Where each sheet of a drawing is not as it was: the rooms, in its own millimetres, of the lines and the words that are
 * new or that lie another way, and of the lines that are no longer there. A word that is gone has no place on it.
 */
export function differsOn(
  now: readonly DrawingSheet[],
  before: readonly DrawingSheet[],
): readonly (readonly Room[])[] {
  const [is, was] = [laidOf(now), laidOf(before)];
  const listed = isList(now);
  const said = wordsNew(wordsOf(is, listed), wordsOf(was, listed));
  const roomsSaid = (sheet: number) =>
    said.filter((word) => word.sheet === sheet).map(({ mark }) => wordsRoom(mark));
  if (listed) return now.map((_, sheet) => roomsSaid(sheet));
  const gone = was.sheets.map((lying) =>
    lying.map((old, at) => linesApart(old, is.lines[kindAt(at)])),
  );
  const goneFrom = (sheet: number, at: number): readonly Places[] =>
    kindAt(at) === 'view' && now[0] !== undefined && PLANS.has(now[0].code)
      ? gone.flatMap((views) => views.filter((_, nth) => kindAt(nth) === 'view').flat())
      : (gone[sheet]?.[at] ?? []);
  return is.sheets.map((lying, sheet) => [
    ...lying.flatMap((own, at) => {
      const roomsOf = (parts: readonly Places[]) => parts.map((off) => roomOf(off.map(own.back)));
      return [
        ...roomsOf(linesApart(own, was.lines[kindAt(at)])),
        ...roomsOf(goneFrom(sheet, at)).filter(shownBy(own)),
      ];
    }),
    ...roomsSaid(sheet),
  ]);
}
