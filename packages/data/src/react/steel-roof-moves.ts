import {
  type CardLine,
  cardLinesOf,
  type FloorSaid,
  floorOn,
  ON_ROOF_RAILS,
  panelClampSaid,
  panelFrameSaid,
  type RoofMaterial,
  readyIn,
  roofsMadeOf,
  rowsRaised,
  rowsSlidAlong,
  type SteelStepEvent,
  type StepInHand,
  type StudioDocument,
  steelBeamPut,
  steelByEngineer,
  steelFloorsSaid,
  steelPergolaSaid,
  steelRelaid,
  steelSizeOf,
  tentSideOf,
  withTables,
} from '@raylinea/domain';
import { barCodeOf, legEndOf, type SteelAnswer } from '@raylinea/domain/studio-kernel';
import type { PanelsCommit } from './panels-commit';
import { type CardSource, cardFactsOf } from './steel-card-steels';
import { noteSet } from './steel-note-moves';
import type { SteelRoofMoves } from './steel-roofs-view';
import type { SteelMakers } from './use-steel-makers';

/**
 * The acts of the card's questions and sheets: each answer said of every roof of its
 * line, the floor's facts, a panel's clamp range, the two ways on from an asbestos sheet, a maker's
 * table, a pergola's posts and rain, *Fit to the ribs* and a beam over a thing. Each is one change of
 * the design, one Undo step. Made each render; the caller keeps them stable.
 */
const HALF_TURN = 180;
const FULL_TURN = 360;
const CM = 100;

export interface RoofMovesContext {
  readonly dispatch: (event: SteelStepEvent) => void;
  /** The newest design. */
  readonly document: () => StudioDocument | null;
  readonly source: () => CardSource;
  readonly commitSteel: PanelsCommit;
  readonly commitPanels: PanelsCommit;
  readonly toStep: (step: StepInHand) => boolean;
  /** Into the Panels step with that panel row picked; the way back leads here again. */
  readonly toRow: (row: string) => void;
  /** Into the Panels step with a lightning rod to put up; its *Done* leads here again. */
  readonly toRod: () => void;
  readonly makers: SteelMakers;
  /** The line of the question open, by its key; `null` with none. */
  readonly askLine: string | null;
  /** The roof the floor's sheet shows. */
  readonly floorRoof: string | null;
  readonly setFloorRoof: (roof: string) => void;
  /** The design's own steel as the maker made it; `null` while it is not in. */
  readonly own: () => SteelAnswer | null;
  /** The same, the card shown over it or not: its *As now* has the notes of the steel that stands. */
  readonly standing: () => SteelAnswer | null;
  /** The rows under a pergola and the raise its head room asks; the rows to slide onto the ribs. */
  readonly raise: () => { readonly rows: ReadonlySet<string>; readonly toM: number } | null;
  readonly slides: () => ReadonlyMap<string, number>;
  /** Taps on the 3D: where each lands and what it writes; Undo of a line's first tap. */
  readonly taps: {
    readonly tapAt: SteelRoofMoves['tapAt'];
    readonly tapBack: SteelRoofMoves['tapBack'];
  };
}

/** The roofs taps mark from the sheet open: a question's line, the floor's roof, rows off the ribs. */
function tapRoofsOf(context: RoofMovesContext, line: CardLine | undefined): readonly string[] {
  if (line !== undefined) return line.roofIds;
  if (context.floorRoof !== null) return [context.floorRoof];
  const rows = context.slides();
  const on = context.document()?.panels?.rows.flatMap((row) => (rows.has(row.id) ? [row.on] : []));
  return [...new Set(on ?? [])];
}

/** A line of the newest design, by its key. */
function lineOf(context: RoofMovesContext, key: string | null): CardLine | undefined {
  const document = context.document();
  if (document === null || key === null) return undefined;
  return cardLinesOf(document, cardFactsOf(context.source(), document)).find(
    (line) => line.key === key,
  );
}

/** Each roof of a line picked as a material, in one change. */
const materialOn = (document: StudioDocument, line: CardLine, type: RoofMaterial) =>
  roofsMadeOf(document, line.roofs, type);

/** The first table with a note of a kind, and that note. */
function firstNote<Kind extends 'moved' | 'stuck'>(answer: SteelAnswer | null, kind: Kind) {
  for (const table of answer?.made.rows ?? []) {
    const note = table.notes.find((each) => each.kind === kind);
    if (note !== undefined) return { table, note: note as Extract<typeof note, { kind: Kind }> };
  }
  return null;
}

/** The card with rails picked on the roofs whose rail-less rows have points off the ribs. */
function railsOffered(context: RoofMovesContext) {
  const { dispatch } = context;
  const document = context.document();
  if (document === null) return;
  const rows = context.slides();
  const lines = cardLinesOf(document, cardFactsOf(context.source(), document)).filter((line) =>
    line.rows.some((row) => rows.has(row)),
  );
  dispatch({ type: 'open_card' });
  const [first] = lines;
  if (lines.length === 1 && first !== undefined) dispatch({ type: 'open_line', line: first.key });
  for (const line of lines) {
    const rails = line.offers.find(
      ({ ready, off }) => off === null && readyIn(ON_ROOF_RAILS, ready),
    );
    if (rails !== undefined) dispatch({ type: 'pick', line: line.key, ready: rails.ready });
  }
}

export function steelRoofMoves(context: RoofMovesContext): SteelRoofMoves {
  const { dispatch } = context;
  const sayOn = (roofs: readonly string[], said: FloorSaid) =>
    void context.commitSteel((now) => steelFloorsSaid(now, roofs, said));
  const asked = () => lineOf(context, context.askLine);
  return {
    pickOn: (line, ready) => dispatch({ type: 'pick', line, ready }),
    openLine: (line) => dispatch({ type: 'open_line', line }),
    openAsk: (line, ask) => dispatch({ type: 'open_ask', line, ask }),
    answer: (said) => {
      const line = asked();
      if (line !== undefined) sayOn(line.roofIds, said);
    },
    sayOn: (key, said) => {
      const line = lineOf(context, key);
      if (line !== undefined) sayOn(line.roofIds, said);
    },
    like: (material) => {
      const line = asked();
      if (line === undefined) return;
      sayOn(line.roofIds, { like: material });
      dispatch({ type: 'close' });
    },
    beams: (everyM) => {
      const line = asked();
      if (line === undefined) return;
      // Their spacing; the first beam and their run stay as tapped, else the roof's first edge.
      void context.commitSteel((now) =>
        line.roofIds.reduce<StudioDocument | null>((at, id, i) => {
          if (at === null) return null;
          const had = floorOn(at, id)?.beams;
          const [from, to] = now.roofs[line.roofs[i] ?? -1]?.corners ?? [];
          if (from === undefined || to === undefined) return at;
          const deg =
            (Math.atan2(to.east - from.east, to.north - from.north) * HALF_TURN) / Math.PI;
          const every = { metres: Math.round(everyM * CM) / CM, setBy: 'person' as const };
          return steelFloorsSaid(at, [id], {
            beams: {
              every,
              from: had?.from ?? from,
              deg: had?.deg ?? (deg + FULL_TURN) % FULL_TURN,
            },
          });
        }, now),
      );
    },
    clampRange: (fromMm, toMm) => {
      const line = asked();
      const document = context.document();
      if (line === undefined || document === null) return;
      const rows = document.panels?.rows.filter((row) => line.rows.includes(row.id)) ?? [];
      const kinds = [...new Set(rows.map((row) => row.kind))];
      void context.commitPanels((now) => panelClampSaid(now, kinds, fromMm, toMm));
    },
    frameMm: (mm) => {
      const line = asked();
      const document = context.document();
      if (line === undefined || document === null) return;
      const rows = document.panels?.rows.filter((row) => line.rows.includes(row.id)) ?? [];
      const kinds = [...new Set(rows.map((row) => row.kind))];
      void context.commitPanels((now) => panelFrameSaid(now, kinds, mm));
    },
    labPaper: (number) => {
      const line = asked();
      if (line === undefined) return;
      const used = context.commitSteel((now) =>
        steelFloorsSaid(materialOn(now, line, 'fibre_cement'), line.roofIds, {
          asbestos: 'no',
          labNumber: number,
        }),
      );
      if (used) dispatch({ type: 'close' });
    },
    newSheet: (key) => {
      const line = lineOf(context, key);
      if (line !== undefined) {
        void context.commitSteel((now) => materialOn(now, line, 'trapezoidal_sheet'));
      }
    },
    openMaker: (ready) => dispatch({ type: 'open_maker', ready }),
    makersAgain: () => context.makers.retry(),
    addMaker: (typed) => {
      void context.makers.add(typed).then((kept) => {
        if (kept) dispatch({ type: 'close' });
      });
    },
    openFloor: () => dispatch({ type: 'open_floor' }),
    setNote: (note) => noteSet(context, note),
    floorRoof: (roof) => context.setFloorRoof(roof),
    floorSaid: (said) => {
      if (context.floorRoof !== null) sayOn([context.floorRoof], said);
    },
    openFrame: (frame) => dispatch({ type: 'open_frame', frame }),
    pergolaSaid: (change) => void context.commitSteel((now) => steelPergolaSaid(now, change)),
    raise: () => {
      const raise = context.raise();
      if (raise !== null)
        void context.commitPanels((now) =>
          steelRelaid(rowsRaised(now, raise.rows, raise.toM), withTables(now, raise.rows)),
        );
    },
    fitRibs: () => {
      const slides = context.slides();
      if (slides.size > 0) void context.commitPanels((now) => rowsSlidAlong(now, slides));
    },
    useRails: () => railsOffered(context),
    toPanels: () => void context.toStep('panels'),
    toRow: (row) => context.toRow(row),
    toRod: () => context.toRod(),
    engineerDraws: (rows) => void context.commitSteel((now) => steelByEngineer(now, rows)),
    lookFeet: () => {
      const moved = firstNote(context.own(), 'moved');
      dispatch({ type: 'feet_seen' });
      if (moved === null) return;
      const pick = {
        row: moved.table.index,
        line: moved.note.line,
        end: 'front' as const,
        mid: 0,
        part: 'bar' as const,
        kind: barCodeOf('leg'),
      };
      dispatch({ type: 'pick_part', pick });
    },
    feetSeen: () => dispatch({ type: 'feet_seen' }),
    beamOver: () => {
      const stuck = firstNote(context.own(), 'stuck');
      const row = stuck?.table.rows[0];
      const end = stuck === null ? null : legEndOf(stuck.note.feet[0].end);
      const size = steelSizeOf(
        context.source().formats.steel,
        context.source().formats.steel.beamOverThing,
      );
      if (stuck === null || row === undefined || end === null || size === null) return;
      const { table, note } = stuck;
      const at = { row, lines: table.lines, line: note.line, ...end, side: tentSideOf(note.side) };
      void context.commitSteel((now) => steelBeamPut(now, at, size));
    },
    openTap: (tap) => {
      const [first, ...rest] = tapRoofsOf(context, asked());
      if (first !== undefined) dispatch({ type: 'open_tap', tap, on: [first, ...rest] });
    },
    tapAt: (sight) => context.taps.tapAt(sight),
    tapBack: () => context.taps.tapBack(),
  };
}
