'use client';
import {
  type History,
  historyAfter,
  isSideNumber,
  type MeasurementSystem,
  type NumberAt,
  type RoofFacts,
  type RoofNumber,
  type RoofNumberShown,
  type RoofStepEvent,
  roofNumberTyped,
  type StudioDocument,
} from '@raylinea/domain';
import {
  edgesOf,
  handFaceLowSet,
  holeFitOf,
  roofLengthsMeasuredTo,
  roofNumberReset,
  roofNumberSet,
  roofParapetAllRound,
  roofParapetBuilt,
  roofShapePicked,
  roofSideEnded,
  roofSideMarked,
  roofSideWallFollows,
} from '@raylinea/domain/studio-kernel';
import { type RefObject, useCallback, useMemo, useRef, useState } from 'react';
import type {
  RoofSheetRowMoves,
  RoofSheetRowsState,
  SheetPart,
  SheetRowKey,
} from './roof-sheet-rows-view';

/**
 * A roof's sheet beyond its height, and a side's sheet:
 * which sheet shows — the roof's, one side's or one face's — which row is open on a phone,
 * and the number in hand while a slider moves. Each value kept is one change, with Undo, through
 * the studio's history and save; the rules are domain's.
 */

const ROOF_PART: SheetPart = { kind: 'roof' };

/** What shows over the open roof, and which roof it belongs to. */
interface Shows {
  readonly roof: number | null;
  readonly part: SheetPart;
  readonly row: SheetRowKey | null;
  /** The row a tap on the model asked for; `null` once anything else shows. */
  readonly tapped: RoofSheetRowsState['rowTapped'];
}

const NOTHING_SHOWN: Shows = { roof: null, part: ROOF_PART, row: null, tapped: null };

export function useRoofSheetRows({
  roof,
  latest,
  change,
  act,
  editable,
  facts,
  units,
}: {
  /** The roof whose sheet is open; `null` with none open. */
  roof: number | null;
  latest: RefObject<History<StudioDocument> | null>;
  change: (next: History<StudioDocument>) => void;
  act: (event: RoofStepEvent) => void;
  editable: boolean;
  facts: RoofFacts;
  units: MeasurementSystem;
}): {
  state: RoofSheetRowsState;
  moves: RoofSheetRowMoves;
  /** The number turned to typing is kept: the digit that opened its box is over. */
  endStart(): void;
  /** A tap on the model: what shows over `at`, the roof it opened, and the row it scrolls to. */
  showOn(at: number, part: SheetPart, row?: SheetRowKey | null, focus?: boolean): void;
} {
  // What shows over a roof belongs to that roof: another roof opened starts on its own sheet,
  // every row closed, nothing in hand.
  const [shows, setShows] = useState(NOTHING_SHOWN);
  const [inHand, setInHandShown] = useState<{ at: NumberAt; value: number } | null>(null);
  // The number turned to typing, on the sheet it was turned on: another sheet shown never opens with it.
  const [started, setStarted] = useState<{
    shows: Shows;
    key: SheetRowKey;
    digit: string | null;
  } | null>(null);
  // The number in hand a move reads when it runs; it changes only with the one shown.
  const hand = useRef(inHand);
  const setInHand = useCallback((held: { at: NumberAt; value: number } | null) => {
    hand.current = held;
    setInHandShown(held);
  }, []);
  const own = shows.roof === roof;
  // It ends with the sheet: the same roof opened again starts on its own sheet too.
  if (!own && shows.roof !== null) setShows(NOTHING_SHOWN);
  const part = own ? shows.part : ROOF_PART;
  const rowOpen = own ? shows.row : null;
  const show = (part: SheetPart, row: SheetRowKey | null = null) =>
    setShows({ roof, part, row, tapped: null });

  const side = part.kind === 'side' ? part.side : null;
  const face = part.kind === 'face' ? part.face : null;
  const atOf = (key: RoofNumber): NumberAt | null => {
    if (roof === null) return null;
    // A face's sheet holds its own slope alone.
    if (face !== null && key === 'slope') return { roof, key, face };
    return { roof, key, side: isSideNumber(key) ? side : null };
  };

  /** One change to the design as it stands, kept with Undo; nothing when it changes nothing. */
  const apply = (next: (design: StudioDocument) => StudioDocument) => {
    const at = latest.current;
    if (!editable || roof === null || at === null) return;
    const after = next(at.present);
    if (after !== at.present) change(historyAfter(at, after));
  };
  const keep = () => {
    const held = hand.current;
    hand.current = null;
    setInHand(null);
    if (held !== null) apply((design) => roofNumberSet(design, held.at, held.value, facts));
  };
  const onSide = (act: (design: StudioDocument, index: number, at: number) => StudioDocument) =>
    apply((design) => (roof === null || side === null ? design : act(design, roof, side)));

  // A sheet closed leaves no number turned to typing: opened again, no box takes the focus.
  if (roof === null && started !== null) setStarted(null);
  // The same reader and the same start while the units and the start stay.
  const numberTyped = useCallback(
    (shown: RoofNumberShown) => roofNumberTyped(shown, units),
    [units],
  );
  const startedHere = started?.shows.roof === roof && started.shows.part === part ? started : null;
  const numberStarted = useMemo(
    () => (startedHere === null ? null : { key: startedHere.key, digit: startedHere.digit }),
    [startedHere],
  );
  return {
    endStart: () => setStarted(null),
    showOn: (at, next, row = null, focus = false) => {
      keep();
      setStarted(null);
      setShows({
        roof: at,
        part: next,
        row: null,
        tapped: row === null ? null : { key: row, focus },
      });
    },
    state: {
      sheetPart: part,
      rowOpen,
      rowTapped: own ? shows.tapped : null,
      numberInHand: inHand,
      numberTyped,
      numberStarted,
    },
    moves: {
      openRow: (key) => {
        setStarted(null);
        show(part, rowOpen === key ? null : key);
      },
      slideNumber: (key, value) => {
        const at = atOf(key);
        if (!editable || at === null) return;
        const held = { at, value };
        hand.current = held;
        setInHand(held);
      },
      keepNumber: keep,
      startNumber: (key, digit) => {
        if (editable && roof !== null)
          setStarted({ shows: { roof, part, row: rowOpen, tapped: null }, key, digit });
      },
      setNumber: (key, value) => {
        const at = atOf(key);
        hand.current = null;
        setInHand(null);
        setStarted(null);
        if (at !== null) apply((design) => roofNumberSet(design, at, value, facts));
      },
      resetNumber: (key) => {
        const at = atOf(key);
        setStarted(null);
        hand.current = null;
        setInHand(null);
        if (at !== null) apply((design) => roofNumberReset(design, at, facts));
      },
      pickShape: (shape) =>
        apply((design) => (roof === null ? design : roofShapePicked(design, roof, shape, facts))),
      makeKind: (kind) => {
        if (editable && roof !== null)
          act({ kind: 'make', roof, into: kind, facts, fitHole: holeFitOf });
      },
      setParapetAllRound: (on) =>
        apply((design) => (roof === null ? design : roofParapetAllRound(design, roof, on, facts))),
      setParapetBuilt: (build) =>
        apply((design) => (roof === null ? design : roofParapetBuilt(design, roof, build, facts))),
      setLengthsMeasured: (to) =>
        apply((design) =>
          roof === null ? design : roofLengthsMeasuredTo(design, roof, to, facts),
        ),
      openSide: (at) => {
        keep();
        show({ kind: 'side', side: at });
      },
      backToRoof: () => {
        keep();
        show(ROOF_PART);
      },
      setSideWall: (on) => {
        if (roof === null || side === null) return;
        const design = latest.current?.present;
        if (design === undefined) return;
        // A side has a wall where any stretch of it has one; the step says what changed.
        const walls = edgesOf(design, roof, facts).map((each) => each.some((s) => s.wall));
        if (walls[side] === on) return;
        const walled = walls.filter((has, i) => (i === side ? on : has)).length;
        act({ kind: 'side_wall', roof, side, wall: on, walled });
      },
      sideWallFollows: () => onSide(roofSideWallFollows),
      markSide: (mark) => onSide((design, index, at) => roofSideMarked(design, index, at, mark)),
      setFaceLow: (low) =>
        apply((design) =>
          roof === null || face === null ? design : handFaceLowSet(design, roof, face, low),
        ),
      endSide: (end) => onSide((design, index, at) => roofSideEnded(design, index, at, end)),
      dropNumber: () => {
        if (hand.current === null) return false;
        hand.current = null;
        setInHand(null);
        return true;
      },
    },
  };
}
