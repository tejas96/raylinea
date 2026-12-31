import type { RoofPaper } from '@raylinea/contracts';
import {
  besideFor,
  DRAWING_CODES,
  type DrawingCode,
  type DrawingReader,
  type DrawnSheet,
  drawingsFor,
  HANDOVER_PAPERS,
  VIEWS_SHEET,
} from '@raylinea/domain';
import { lackOfSheet, papersOf, SHEET_LACKS } from './drawing-groups';
import type { DrawingsShown, WiringStands } from './drawings-view';
import type {
  PaperKey,
  PaperLack,
  PaperList,
  PaperOffered,
  PaperSetAsk,
  PaperSetScreen,
  PaperStands,
} from './paper-set-view';
import type { RoofHouse, RoofPapersShown } from './roof-papers-view';

/** What the papers of a design are listed from. */
export interface PaperListAsk {
  readonly reader: DrawingReader;
  readonly sheets: readonly DrawnSheet[];
  readonly set: Pick<PaperSetScreen, 'choice' | 'company' | 'energy' | 'bom'>;
  /** The buildings with their certificates (`houses`), as far as they are worked out and read. */
  readonly roofs: {
    readonly houses: readonly RoofHouse[] | null;
    readonly failed: boolean;
    readonly shown: Pick<RoofPapersShown, 'again' | 'failed'> | null;
  };
  readonly wiring: WiringStands;
  readonly viewsComing: DrawingsShown['views']['coming'];
  /** The drawings of this reader wait for a sign. */
  readonly waits: boolean;
  readonly plant: {
    /** Panels stand in the design, so there is something to build. */
    readonly has: boolean;
    /**
     * Its drawings are for construction or as built: the papers that go with a plant belong to the usual set. `null`:
     * that could not be read.
     */
    readonly isBuilt: boolean | null;
  };
}

/** The cover has the numbers that a power company knows a site by, so its usual set has one, whatever it asks for. */
const COVER: DrawingCode = 'G-01';

/** What this reader usually gets: a power company what its own paper asks for, where that was read. */
function usualOf({
  reader,
  set: { company },
  plant,
}: Pick<PaperListAsk, 'reader' | 'set' | 'plant'>): {
  readonly drawings: readonly DrawingCode[];
  readonly beside: ReadonlySet<string>;
} {
  if (reader !== 'discom' || company.asked === null) {
    const beside = besideFor(reader).filter(
      (each) => each !== 'handover' || plant.isBuilt === true,
    );
    return { drawings: drawingsFor(reader), beside: new Set(beside) };
  }
  const { drawings, bom } = company.asked;
  return { drawings: [COVER, ...drawings], beside: new Set(bom ? ['bom'] : []) };
}

/** A certificate that is of its building as it stands now. */
const standsFor = ({ newest, changed }: RoofHouse): RoofPaper | null => (changed ? null : newest);

const isThere = (stands: PaperStands): boolean => stands === 'has' || stands === 'coming';

/** Every paper that the design has, in the order that they stand in one behind the other. */
function offeredOf({
  sheets,
  set,
  roofs: { houses },
  plant,
}: PaperListAsk): readonly (readonly [PaperKey, PaperOffered])[] {
  return [
    ...papersOf(sheets).flatMap(({ sheet }) => {
      // A kept sheet may be one that this release does not know, and then it cannot ask for it.
      const code = DRAWING_CODES.find((known) => known === sheet.code);
      return code === undefined ? [] : [[code, { kind: 'drawing', sheet }] as const];
    }),
    ...(isThere(set.bom) ? [['bom', { kind: 'bom' }] as const] : []),
    ...(isThere(set.energy) ? [['energy', { kind: 'energy' }] as const] : []),
    // It says of each value that is not known that it is not: a design always has one.
    ['basis', { kind: 'basis' }],
    ...(houses ?? []).flatMap((house) => {
      const paper = standsFor(house);
      return paper === null ? [] : [[`roof ${house.roof}`, { kind: 'roof', paper }] as const];
    }),
    ...(plant.has ? HANDOVER_PAPERS : []).map(
      (what) => [`handover ${what}`, { kind: 'handover', what }] as const,
    ),
  ];
}

const missingOf = (sheets: readonly DrawnSheet[], usual: readonly DrawingCode[]) =>
  usual.filter((code) => !sheets.some((sheet) => sheet.code === code));

/** The drawings that a reader usually gets and the design has not, one line for each reason. */
const drawingLacksOf = (missing: readonly DrawingCode[], ask: PaperListAsk): readonly PaperLack[] =>
  SHEET_LACKS.flatMap((why): PaperLack[] => {
    if (why === 'views' && ask.viewsComing) return [];
    const [first, ...more] = missing.filter((code) => lackOfSheet(code, ask) === why);
    if (first === undefined) return [];
    return [why === 'la' ? { why } : { why, codes: [first, ...more] }];
  });

/** What could not be read is said to every reader: it may be a paper that a person wants to put in. */
function lacksOf(ask: PaperListAsk, usual: ReturnType<typeof usualOf>): readonly PaperLack[] {
  const { sheets, set, roofs, plant, reader } = ask;
  const noStage = plant.has && plant.isBuilt === null && besideFor(reader).includes('handover');
  const lost = set.energy === 'lost';
  const noYear = lost || (set.energy === 'none' && usual.beside.has('energy'));
  return [
    ...drawingLacksOf(missingOf(sheets, usual.drawings), ask),
    ...(usual.beside.has('bom') && set.bom === 'none' ? [{ why: 'bom' } as const] : []),
    ...(noYear ? [{ why: 'energy', lost } as const] : []),
    ...roofLacksOf(roofs, usual.beside.has('roof')),
    ...(noStage ? [{ why: 'stage' } as const] : []),
  ];
}

const isLost = ({ failed, shown }: PaperListAsk['roofs']): boolean =>
  failed || shown?.failed === true || (shown?.again ?? null) !== null;

function roofLacksOf(roofs: PaperListAsk['roofs'], usual: boolean): readonly PaperLack[] {
  if (isLost(roofs)) return [{ why: 'roofs' }];
  if (!usual) return [];
  return (roofs.houses ?? [])
    .filter((house) => standsFor(house) === null)
    .map(({ place, newest }) => ({ why: 'roof', place, old: newest }));
}

/** The papers of a reader: what they usually get, what else there is, and what the design has not. */
export function paperListOf(ask: PaperListAsk): PaperList {
  const usual = usualOf(ask);
  const isUsual = (key: PaperKey, { kind }: PaperOffered) =>
    kind === 'drawing' ? usual.drawings.some((code) => code === key) : usual.beside.has(kind);
  const rows = offeredOf(ask).map(([key, offered]) => {
    const own = isUsual(key, offered);
    const waits = ask.waits && offered.kind === 'drawing';
    return {
      own,
      row: { key, offered, waits, ticked: !waits && (ask.set.choice.changed.get(key) ?? own) },
    };
  });
  return {
    own: rows.flatMap(({ own, row }) => (own ? [row] : [])),
    more: rows.flatMap(({ own, row }) => (own ? [] : [row])),
    lacks: lacksOf(ask, usual),
    viewsComing: ask.viewsComing && missingOf(ask.sheets, usual.drawings).includes(VIEWS_SHEET),
    roofsComing: usual.beside.has('roof') && ask.roofs.houses === null && !isLost(ask.roofs),
  };
}

/** What a press asks for: the ticked papers; `null`: nothing is ticked. */
export function paperAskOf(
  { own, more }: PaperList,
  reader: DrawingReader,
  { withRates, connection }: PaperSetScreen['choice'],
): Omit<PaperSetAsk, 'use'> | null {
  const ticked = [...own, ...more].filter((row) => row.ticked);
  if (ticked.length === 0) return null;
  const has = new Set<PaperKey>(ticked.map(({ key }) => key));
  const said = (typed: string | null) => typed?.trim() || null;
  return {
    reader,
    drawings: DRAWING_CODES.filter((code) => has.has(code)),
    ...{ bom: has.has('bom'), energy: has.has('energy'), basis: has.has('basis') },
    roofs: ticked.flatMap(({ offered }) => (offered.kind === 'roof' ? [offered.paper] : [])),
    handover: ticked.flatMap(({ offered }) => (offered.kind === 'handover' ? [offered.what] : [])),
    withRates: withRates && has.has('bom'),
    connection:
      reader === 'discom' && has.has(COVER)
        ? { consumer: said(connection.consumer), application: said(connection.application) }
        : null,
  };
}

/** The same papers, whatever is done with them. */
export const isSamePapers = (one: PaperSetAsk, other: PaperSetAsk): boolean =>
  papersKeyOf(one) === papersKeyOf(other);
const papersKeyOf = ({ use: _, roofs, ...rest }: PaperSetAsk): string =>
  JSON.stringify({ ...rest, roofs: roofs.map(({ id }) => id) });
