import { MM_PER_M } from '../format/measurement';
import { documentRead } from './design-drawn';
import type { StudioDocument } from './document';
import { sidesAlong, stepOf } from './drawing-steel-boxes';
import { grouped } from './grouped';
import type { ProgramAsk } from './program-ask';
import { fixed, listed, noted, plain, type StdWords, WIDE } from './program-std-lines';
import { isRound, numbersIn, type StdBar, sectionsOf } from './program-std-sections';
import { type FrameLines, type FramePiece, frameLinesOf } from './program-steel-joints';
import type { SteelSize } from './steel-frame';
import {
  barKindOf,
  barSizeKey,
  cross3,
  dot3,
  length3,
  minus3,
  plus3,
  pointOf,
  type SteelMade,
  type SteelRowMade,
  sizeAt,
  times3,
  UP,
  unit3,
  type V3,
} from './steel-maker';
import type { SectionNumbers } from './steel-section-numbers';
import { tableNumbersOf } from './steel-tables';

/**
 * The steel as an input file of STAAD.Pro (`.std`): joints, bars, sections and the way each bar stands, in metres and
 * kilonewtons. A file has `y` up; east is `x`, and south is `z`. It has no support, no load and no analysis: those are the
 * engineer's.
 */

const METRES = 'UNIT METER KN';
/** The file's own table of sections counts in millimetres. */
const TABLE = ['START USER TABLE', 'TABLE 1', 'UNIT MMS KN', 'PRISMATIC'];
const MATERIALS = [
  'DEFINE MATERIAL START',
  ...['ISOTROPIC STEEL', 'E 2.05e+008', 'POISSON 0.3', 'DENSITY 76.8195'],
  ...['ALPHA 1.2e-005', 'DAMP 0.03'],
  ...['ISOTROPIC ALUMINUM', 'E 6.89476e+007', 'POISSON 0.33', 'DENSITY 26.6018'],
  ...['ALPHA 2.3e-005', 'DAMP 0.03'],
  'END DEFINE MATERIAL',
];

/** Less than this apart is no offset, in metres. */
const NO_OFFSET_M = 0.0005;

const inFile = ([east, north, up]: V3): V3 => [east, up, -north];
const three = (at: V3, digits = 4): string =>
  inFile(at)
    .map((each) => fixed(each, digits))
    .join(' ');

/** A bar of the file: a piece of a bar of the design, with its number. */
interface Member extends FramePiece, StdBar {
  readonly row: number;
}

interface Numbered {
  readonly joints: FrameLines['joints'];
  readonly members: readonly Member[];
}

/** Every table as lines where the drawings have it, a frame with all that stand on it, numbered through. */
function numberedOf(document: StudioDocument, steel: NonNullable<ProgramAsk['steel']>): Numbered {
  const { made } = steel;
  const placed = new Map(document.panels?.rows.map((row) => [row.id, row]));
  const guests = grouped(
    made.rows.filter(({ postsOf }) => postsOf !== undefined),
    ({ postsOf }) => postsOf,
  );
  const joints: FrameLines['joints'][number][] = [];
  const members: Member[] = [];
  for (const row of made.rows) {
    if (row.postsOf !== undefined) continue;
    const frame: readonly SteelRowMade[] = [row, ...(guests.get(row.rows[0]) ?? [])];
    const lines = frameLinesOf(made, frame);
    const from = joints.length;
    const step = stepOf(steel, placed.get(row.rows[0] ?? ''));
    for (const { at, foot } of lines.joints) joints.push({ at: plus3(at, step), foot });
    for (const piece of lines.pieces) {
      const kind = barKindOf(made.bars.kind[piece.bar] as number);
      if (kind === null) continue;
      members.push({
        ...{ bar: piece.bar, start: piece.start + from, end: piece.end + from, kind },
        ...{ from: plus3(piece.from, step), to: plus3(piece.to, step) },
        number: members.length + 1,
        size: sizeAt(made, barSizeKey(made.bars, piece.bar)),
        row: made.bars.row[piece.bar] as number,
      });
    }
  }
  return { joints, members };
}

/** Below this a bar stands straight up. */
const UPRIGHT = 1e-3;

/**
 * How far a bar is turned round itself, in degrees, from how the program would have it: its height as near to the top as it
 * may be, and for a bar that stands straight up, its width to the south.
 */
function turnOf(way: V3, looks: V3): number {
  const isUpright = Math.hypot(way[0], way[1]) < UPRIGHT;
  const wide: V3 = isUpright ? [0, -1, 0] : unit3(cross3(way, UP));
  const high = cross3(wide, way);
  return (Math.atan2(dot3(looks, wide), dot3(looks, high)) * 180) / Math.PI;
}

/** How a bar is turned, and where its middle by weight lies beside its middle line. */
function standsOf(made: SteelMade, { bar }: Member, numbers: SectionNumbers | null) {
  const { bars } = made;
  const run = minus3(pointOf(bars.to, bar), pointOf(bars.from, bar));
  const [way, left, up] = sidesAlong(run, pointOf(bars.up, bar));
  const { turnRad = 0, middleMm = [0, 0] } = numbers ?? {};
  // A section is drawn from its open side, which looks to the right.
  const looks = plus3(times3(up, Math.cos(turnRad)), times3(left, -Math.sin(turnRad)));
  return {
    turn: fixed(turnOf(way, looks), 2),
    beside: plus3(times3(left, -middleMm[0] / MM_PER_M), times3(up, middleMm[1] / MM_PER_M)),
  };
}

const groupLines = (name: string, numbers: readonly number[]): readonly string[] =>
  numbers.length === 0 ? [] : listed(numbers, '', `_${name}`);

/** The groups that the engineer picks bars by: each table, each kind of bar, and the feet. */
function groupsOf(
  ask: ProgramAsk,
  made: SteelMade,
  { joints, members }: Numbered,
): readonly string[] {
  const numbers = tableNumbersOf(ask.document);
  const feet = joints.flatMap(({ foot }, i) => (foot ? [i + 1] : []));
  const byRow = [...grouped(members, ({ row }) => row)].flatMap(([row, own]) => {
    const number = numbers.get(made.rows[row]?.rows[0] ?? '');
    return number === undefined ? [] : groupLines(`TABLE${number}`, numbersIn(own));
  });
  const byKind = [...grouped(members, ({ kind }) => kind)].flatMap(([kind, own]) =>
    groupLines(kind.replace('_', '').toUpperCase(), numbersIn(own)),
  );
  const bare = members.filter(({ size, kind }) => size === undefined && !isRound(kind));
  return [
    'START GROUP DEFINITION',
    ...(feet.length === 0 ? [] : ['JOINT', ...groupLines('FEET', feet)]),
    ...['MEMBER', ...byRow, ...byKind, ...groupLines('NOSECTION', numbersIn(bare))],
    'END GROUP DEFINITION',
  ];
}

/** What many bars have alike, each once with the bars that have it. */
type Alike = Map<string, number[]>;

function put(alike: Alike, line: string, bar: number): void {
  const had = alike.get(line);
  if (had === undefined) alike.set(line, [bar]);
  else had.push(bar);
}

/** How each bar is turned, and how far each of its ends lies from the joint that holds it. */
function placesOf(
  made: SteelMade,
  { joints, members }: Numbered,
  numbers: ReadonlyMap<SteelSize, SectionNumbers>,
): { readonly turns: Alike; readonly offsets: Alike } {
  const [turns, offsets]: [Alike, Alike] = [new Map(), new Map()];
  for (const member of members) {
    const { size, number } = member;
    const { turn, beside } = standsOf(made, member, (size && numbers.get(size)) ?? null);
    // A pipe is alike all round, and a bar with no turn needs no word.
    if (size !== undefined && size.shape !== 'pipe' && Number(turn) !== 0) put(turns, turn, number);
    const ends = [
      { end: 'START', at: member.from, joint: joints[member.start] },
      { end: 'END', at: member.to, joint: joints[member.end] },
    ];
    for (const { end, at, joint } of ends) {
      const off = minus3(plus3(at, beside), joint?.at ?? at);
      if (length3(off) > NO_OFFSET_M) put(offsets, `${end} ${three(off)}`, number);
    }
  }
  return { turns, offsets };
}

/** `31-Dec-26`, as the program writes a day itself. */
function dayOf(at: Date): string {
  const [, month = '', day = '', year = ''] =
    /(\w{3}) (\d{2}) (\d{4})/.exec(at.toUTCString().replace(/(\d{2}) (\w{3})/, '$2 $1')) ?? [];
  return `${day}-${month}-${year.slice(2)}`;
}

/** `null`: the design has no steel. */
export function programStd(ask: ProgramAsk, words: StdWords, madeAt: Date): string | null {
  if (ask.steel === null) return null;
  const { made } = ask.steel;
  const numbered = numberedOf(documentRead(ask.document, ask.facts), ask.steel);
  const { joints, members } = numbered;
  if (members.length === 0) return null;
  const { table, property, numbers } = sectionsOf(members);
  const { turns, offsets } = placesOf(made, numbered, numbers);
  const light = numbersIn(members.filter(({ size }) => size?.mat === 'aluminium'));
  const bare = members.filter(({ size, kind }) => size === undefined && !isRound(kind)).length;
  return [
    `STAAD SPACE ${plain(words.title)}`.slice(0, WIDE),
    ...['START JOB INFORMATION', `ENGINEER DATE ${dayOf(madeAt)}`, 'END JOB INFORMATION'],
    ...words.notes.flatMap(noted),
    ...(bare === 0 ? [] : noted(words.noSection(bare))),
    ...['INPUT WIDTH 79', METRES],
    'JOINT COORDINATES',
    ...joints.map(({ at }, i) => `${i + 1} ${three(at)};`),
    'MEMBER INCIDENCES',
    ...members.map(({ number, start, end }) => `${number} ${start + 1} ${end + 1};`),
    ...groupsOf(ask, made, numbered),
    ...(table.length === 0 ? [] : [...TABLE, ...table, 'END', METRES]),
    ...MATERIALS,
    ...['MEMBER PROPERTY', ...property],
    ...(offsets.size === 0 ? [] : ['MEMBER OFFSETS']),
    ...[...offsets].flatMap(([line, own]) => listed(own, line)),
    'CONSTANTS',
    ...(light.length < members.length ? ['MATERIAL STEEL ALL'] : []),
    ...(light.length === 0 ? [] : listed(light, '', 'MATERIAL ALUMINUM MEMB')),
    ...[...turns].flatMap(([turn, own]) => listed(own, '', `BETA ${turn} MEMB`)),
    ...['FINISH', ''],
  ].join('\n');
}
