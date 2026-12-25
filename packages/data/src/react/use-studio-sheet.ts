'use client';
import type {
  History,
  MeasurementSystem,
  RoofFacts,
  RoofHit,
  RoofNumber,
  RoofStepEvent,
  SightAt,
  StudioDocument,
  StudioView,
} from '@raylinea/domain';
import type { RefObject } from 'react';
import type {
  RoofSheetRowMoves,
  RoofSheetRowsState,
  SheetPart,
  SheetRowKey,
} from './roof-sheet-rows-view';
import { type RoofSheetMoves, type RoofSheetState, useRoofSheet } from './use-roof-sheet';
import { useRoofSheetRows } from './use-roof-sheet-rows';

/**
 * What a tap shows once its roof's sheet is open: a face or a ridge scrolls to Slope, a side opens
 * its own sheet. A tap only shows: it never changes the roof.
 */
function tapped(
  hit: RoofHit,
  showOn: (roof: number, part: SheetPart, row?: SheetRowKey | null) => void,
) {
  if (hit.kind === 'side') showOn(hit.roof, { kind: 'side', side: hit.side });
  // A face drawn by hand opens its own sheet; any other face, the roof's Slope.
  else if (hit.kind === 'face' && hit.face !== undefined)
    showOn(hit.roof, { kind: 'face', face: hit.face });
  else if (hit.kind === 'face' || hit.kind === 'ridge') showOn(hit.roof, ROOF, 'slope');
  else showOn(hit.roof, ROOF);
}

const ROOF: SheetPart = { kind: 'roof' };

/**
 * A roof's sheet as the studio holds it: its height, and its other rows and
 * a side's sheet, each with what is in hand while a slider moves. Done keeps both; × drops both.
 */
export function useStudioSheet(args: {
  document: StudioDocument | null;
  latest: RefObject<History<StudioDocument> | null>;
  change: (next: History<StudioDocument>) => void;
  act: (event: RoofStepEvent) => void;
  editable: boolean;
  facts: RoofFacts;
  units: MeasurementSystem;
  /** The height map's own height for a roof, which it starts at and Reset brings back. */
  dataHeightOf?: (design: StudioDocument, index: number) => number | null;
  /** What a tap on the model lands on, as the kernel reads the design drawn. */
  hitAt: (at: SightAt, beside: SightAt, open: number | null) => RoofHit | null;
}): {
  readonly state: RoofSheetState & RoofSheetRowsState;
  readonly moves: RoofSheetMoves & RoofSheetRowMoves;
  /** The side whose sheet shows over the roof's; `null` with none. */
  readonly side: number | null;
  /** The face drawn by hand whose sheet shows over the roof's; `null` with none. */
  readonly face: number | null;
  /** Undo puts back what is in hand first: `true` when something was. */
  dropInHand(): boolean;
  /**
   * A view picked with the sheet open: what is in hand is kept and the sheet stays; the top view
   * picks its roof, so its sides' dots show. `false` when a height is refused: the view stays.
   */
  viewing(next: StudioView): boolean;
  /** A roof's sheet with one of its numbers in view and in focus: another step asks for it. */
  openNumber(index: number, number: RoofNumber): void;
  /** The phone's back: a side's sheet or a face's back to the roof's, else Done. */
  back(): void;
} {
  const { latest, change, act, editable, facts, units } = args;
  const sheet = useRoofSheet(args);
  const roof = sheet.state.roofSheet?.roof ?? null;
  const rows = useRoofSheetRows({
    roof,
    latest,
    change,
    act,
    editable,
    facts,
    units,
  });
  const part = rows.state.sheetPart;
  const done = () => {
    rows.moves.keepNumber();
    return sheet.moves.done();
  };
  return {
    state: {
      ...sheet.state,
      ...rows.state,
    },
    moves: {
      ...sheet.moves,
      ...rows.moves,
      done,
      keepHeight: () => {
        // Kept, the box holds the roof's height again: the digit that opened it is over.
        if (sheet.moves.keep()) rows.endStart();
      },
      closeRoof: () => {
        rows.moves.dropNumber();
        sheet.moves.closeRoof();
      },
      openRoof: (index) => {
        rows.moves.keepNumber();
        sheet.moves.openRoof(index);
      },
      // A roof made a hole along its roof's edge is a notch in that roof now, and is gone: its
      // sheet goes to the roof that took the notch, never to the roof that slid into its place.
      makeKind: (kind) => {
        const before = latest.current?.present;
        const open = sheet.state.roofSheet?.roof;
        const was = open === undefined ? undefined : before?.roofs[open];
        rows.moves.makeKind(kind);
        const now = latest.current?.present;
        if (was === undefined || now === undefined || now.roofs.some((r) => r.id === was.id))
          return;
        // The roof that took the notch is the one whose outline this act changed.
        const into = now.roofs.findIndex(
          (r) => before?.roofs.find((b) => b.id === r.id)?.corners !== r.corners,
        );
        sheet.landOn(into < 0 ? null : into);
      },
      tapRoof: (at, beside) => {
        const hit = args.hitAt(at, beside, sheet.state.roofSheet?.roof ?? null);
        rows.moves.keepNumber();
        if (!sheet.landOn(hit?.roof ?? null) || hit === null) return;
        tapped(hit, rows.showOn);
      },
    },
    side: part.kind === 'side' ? part.side : null,
    face: part.kind === 'face' ? part.face : null,
    dropInHand: () => sheet.moves.dropHeight() || rows.moves.dropNumber(),
    viewing: (next) => {
      if (!sheet.moves.keep()) return false;
      rows.moves.keepNumber();
      const open = sheet.state.roofSheet;
      if (next === 'top' && open !== null) {
        act({ kind: 'pick_roof', roof: open.roof, metres: open.height.metres });
      }
      return true;
    },
    openNumber: (index, number) => {
      rows.moves.keepNumber();
      if (sheet.landOn(index)) rows.showOn(index, ROOF, number, true);
    },
    back: () => {
      if (part.kind !== 'roof') rows.moves.backToRoof();
      else done();
    },
  };
}
