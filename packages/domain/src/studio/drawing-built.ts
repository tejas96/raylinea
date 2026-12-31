import { type BuiltPart, type BuiltParts, builtPartsOf } from './built-parts';
import type { SignedSite } from './design-sign';
import type { StudioDocument } from './document';
import { cablesMarked } from './drawing-cables';
import type { GroundPoint } from './ground';
import { grouped } from './grouped';
import { compassWayOf } from './lidar-say';
import type { RoofFacts } from './roof-levels';
import type { BuiltChange, BuiltHow, BuiltWhat, ChangeSaid } from './site-changes';
import { DRAWING_CODES, type DrawingCode } from './vocabulary';
import { phasedParts, type WiredAsk } from './wiring-parts';

/** What is not as it was in the drawings that the crew built from, worked out from the two designs. */

/** One of the two designs, with its cables as its Wiring step worked them out. */
export interface BuiltDesign {
  readonly document: StudioDocument;
  readonly facts: RoofFacts;
  readonly site: Omit<SignedSite, 'mount'>;
  readonly mount: SignedSite['mount'];
  readonly wired: WiredAsk | null;
}

const HOUSE: readonly DrawingCode[] = [
  ...(['G-02', 'G-03', 'G-04', 'G-05', 'G-06', 'E-03', 'E-05', 'E-06', 'S-02', 'S-06'] as const),
];
const STEEL: readonly DrawingCode[] = [
  ...(['G-04', 'G-05', 'G-06', 'S-01', 'S-02', 'S-03', 'S-04', 'S-05', 'S-06', 'S-07'] as const),
];
const WIRING: readonly DrawingCode[] = [
  ...(['G-02', 'E-02', 'E-03', 'E-04', 'E-05', 'E-06', 'E-07'] as const),
];
/** The drawings that can show a change of a part: those of them that are marked do. */
const SHOWN_ON: Readonly<Record<BuiltWhat['is'], readonly DrawingCode[]>> = {
  roof: HOUSE,
  thing: HOUSE,
  table: [...new Set([...HOUSE, ...STEEL])],
  steel: STEEL,
  walkway: [...STEEL, 'G-03'],
  inverter: [...WIRING, 'G-03'],
  battery: [...WIRING, 'G-03'],
  string: ['E-02', 'E-03', 'E-07'],
  panels: DRAWING_CODES,
  guards: HOUSE,
  steel_round: STEEL,
  wiring_round: WIRING,
  site: DRAWING_CODES,
  values: [],
};
/** A table that is new, gone or another one changes every number that is worked out from the panels. */
const shownOn = ({ what, how }: Pick<BuiltChange, 'what' | 'how'>): readonly DrawingCode[] =>
  what.is === 'table' && how.is !== 'moved' ? DRAWING_CODES : SHOWN_ON[what.is];

/** What a person reads first comes first. */
const ORDER: readonly BuiltWhat['is'][] = [
  ...(['table', 'panels', 'thing', 'roof', 'walkway', 'guards', 'steel', 'steel_round'] as const),
  ...(['inverter', 'battery', 'string', 'wiring_round', 'site', 'values'] as const),
];
const HOWS: readonly BuiltHow['is'][] = [
  ...(['new', 'gone', 'moved', 'changed', 'longer', 'shorter'] as const),
];

/** A thing that moved less did not move, and a cable that is less longer is as long: no paper says it. */
const MOVED_LEAST_M = 0.01;
const LONGER_LEAST_M = 0.1;
/** So many different moves of one kind are said one by one; more are one line. */
const APART_MOST = 4;

type One = Pick<BuiltPart, 'what' | 'number'> & { readonly how: BuiltHow };

const rounded = (value: number, least: number): number => Math.round(value / least) * least;

function movedBy(from: GroundPoint, to: GroundPoint): BuiltHow | null {
  const [east, north] = [to.east - from.east, to.north - from.north];
  const metres = rounded(Math.hypot(east, north), MOVED_LEAST_M);
  if (metres < MOVED_LEAST_M) return null;
  return { is: 'moved', least: metres, most: metres, way: compassWayOf({ east, north }) };
}

function howOf(before: BuiltPart, now: BuiltPart): BuiltHow | null {
  if (before.text !== now.text) return { is: 'changed' };
  if (before.at === null || now.at === null) {
    return before.at === now.at ? null : { is: 'changed' };
  }
  return movedBy(before.at, now.at);
}

/** The steel of a table that is new or gone comes and goes with it: the line of the table says so. */
function withoutOwnSteel(ones: readonly One[]): readonly One[] {
  const apart = (is: BuiltHow['is']) =>
    new Set(
      ones.flatMap(({ what, how, number }) =>
        what.is === 'table' && how.is === is ? [number] : [],
      ),
    );
  const tables = { new: apart('new'), gone: apart('gone') };
  return ones.filter(
    ({ what, how, number }) =>
      what.is !== 'steel' || (how.is !== 'new' && how.is !== 'gone') || !tables[how.is].has(number),
  );
}

function partsApart(before: BuiltParts, now: BuiltParts): readonly One[] {
  const gone = [...before].flatMap(([id, { what, number }]): One[] =>
    now.has(id) ? [] : [{ what, number, how: { is: 'gone' } }],
  );
  return [
    ...gone,
    ...[...now].flatMap(([id, part]): One[] => {
      const old = before.get(id);
      const how: BuiltHow | null = old === undefined ? { is: 'new' } : howOf(old, part);
      return how === null ? [] : [{ what: part.what, number: part.number, how }];
    }),
  ];
}

/** How long the cable of each string is, one way, by the string. */
function stringsLong({ wired }: BuiltDesign): ReadonlyMap<string, readonly [number, number]> {
  if (wired === null) return new Map();
  const rows = cablesMarked(wired, phasedParts(wired));
  return new Map(
    rows.flatMap(({ goes, metres }) => {
      const string = goes.from === 'string' ? wired.wiring.strings[goes.nth - 1] : undefined;
      return string === undefined || goes.from !== 'string' || metres === null
        ? []
        : [[string.id, [goes.nth, metres]] as const];
    }),
  );
}

function stringsApart(before: BuiltDesign, now: BuiltDesign): readonly One[] {
  const old = stringsLong(before);
  return [...stringsLong(now)].flatMap(([id, [number, metres]]): One[] => {
    const was = old.get(id);
    const by = was === undefined ? 0 : rounded(metres - was[1], LONGER_LEAST_M);
    if (Math.abs(by) < LONGER_LEAST_M / 2) return [];
    const long = Math.abs(by);
    const how: BuiltHow = { is: by > 0 ? 'longer' : 'shorter', least: long, most: long };
    return [{ what: { is: 'string' }, number, how }];
  });
}

/** Those that are said in one line: a move that is the same, or all of them where they are many. */
function lineOf(ones: readonly One[]): ChangeSaid | null {
  const [first] = ones;
  if (first === undefined) return null;
  const numbers = [...new Set(ones.flatMap(({ number }) => number ?? []))].sort((a, b) => a - b);
  const { what, how } = first;
  if (!('least' in how)) return { what, numbers, how };
  const by = ones.flatMap((one) => ('least' in one.how ? [one.how.least] : []));
  const same = ones.every(
    (one) => how.is === 'moved' && one.how.is === 'moved' && one.how.way === how.way,
  );
  const range = { least: Math.min(...by), most: Math.max(...by) };
  return {
    ...{ what, numbers },
    how:
      how.is === 'moved' ? { ...how, ...range, way: same ? how.way : null } : { ...how, ...range },
  };
}

const kindOf = ({ what, how }: One): string => JSON.stringify([what, how.is]);
const moveOf = ({ how }: One): string => JSON.stringify(how);

const partsOf = ({ document, facts, site, mount }: BuiltDesign): BuiltParts =>
  builtPartsOf(document, facts, { ...site, mount });

/** `marked`: the drawings that have a cloud; `fresh`: those that are new themselves. */
export function builtChanges(
  before: BuiltDesign,
  now: BuiltDesign,
  { marked, fresh }: Readonly<Record<'marked' | 'fresh', ReadonlySet<DrawingCode>>>,
): readonly BuiltChange[] {
  const shown = DRAWING_CODES.filter((code) => marked.has(code) || fresh.has(code));
  const on = (line: ChangeSaid, codes: readonly DrawingCode[]): BuiltChange => ({
    ...{ ...line, codes, clouded: codes.every((code) => marked.has(code)) },
  });
  const ones = [
    ...withoutOwnSteel(partsApart(partsOf(before), partsOf(now))),
    ...stringsApart(before, now),
  ];
  const lines = [...grouped(ones, kindOf).values()].flatMap((alike) => {
    const [first] = alike;
    const moves = [...grouped(alike, moveOf).values()];
    // What each cable is longer by is on its schedule.
    const one = first?.how.is !== 'moved' || moves.length > APART_MOST;
    return (one ? [alike] : moves).flatMap((each) => lineOf(each) ?? []);
  });
  const told = lines.map((line) => {
    const its = shownOn(line);
    return on(
      line,
      shown.filter((code) => its.includes(code)),
    );
  });
  // Each drawing with a cloud, and each new one, is named by a line.
  const named = new Set(told.flatMap(({ codes }) => codes));
  const codes = shown.filter((code) => !named.has(code));
  const values = on({ what: { is: 'values' }, numbers: [], how: { is: 'changed' } }, codes);
  return [...told, ...(codes.length === 0 ? [] : [values])].sort(
    (a, b) =>
      ORDER.indexOf(a.what.is) - ORDER.indexOf(b.what.is) ||
      HOWS.indexOf(a.how.is) - HOWS.indexOf(b.how.is),
  );
}
