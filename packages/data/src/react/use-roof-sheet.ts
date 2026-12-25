'use client';
import {
  type EditRefusal,
  entryOf,
  entryRead,
  type History,
  historyAfter,
  type LengthEntry,
  type MeasurementSystem,
  type RoofFacts,
  type RoofSheetView,
  roofHeightKept,
  roofHeightRefusal,
  roofHeightReset,
  roofSheetOf,
  roofStartHeightM,
  type SightAt,
  type StudioDocument,
} from '@raylinea/domain';
import { type RefObject, useCallback, useEffect, useRef, useState } from 'react';

/** A roof's sheet in 3D: opened by a tap, its height changed by the slider or a box. */
export interface RoofSheetMoves {
  openRoof(roof: number): void;
  /**
   * A tap on the model in 3D, as the kernel reads it (`roofHitOf`): what it lands on — a roof
   * opens its sheet, a face or a ridge its Slope, a side its own sheet; off every roof, the sheet
   * closes. A tap never changes the roof. `beside`: the same line of sight a finger's half-width to the side.
   */
  tapRoof(at: SightAt, beside: SightAt): void;
  /** × or Esc: the sheet closes. A height typed inside the limits is kept; any other text goes. */
  closeRoof(): void;
  /** The slider moved: the walls follow; nothing is kept yet. */
  slideHeight(metres: number): void;
  /** A height typed in the box, in the reader's units; a box with no number keeps none. */
  typeHeight(entry: LengthEntry): void;
  /** The slider let go, Enter, or the box left: the height in hand is kept as one change. */
  keepHeight(): void;
  /** The height in hand kept, the sheet left open: `false` when it is refused and stays. */
  keep(): boolean;
  /** Reset: the system's height comes back, as one change. */
  resetHeight(): void;
  /**
   * Roof `roof` handed back to the data, whether its sheet is open or not: it stands at the height
   * map's height for it (D3). A height in hand on its open sheet goes with it.
   */
  takeMapHeight(roof: number): void;
  /** Done: the height in hand is kept and the sheet closes; `false` when it is refused and stays. */
  done(): boolean;
  /**
   * Undo or Esc with a height in hand, or a text in its box, takes that back first; `true` when there
   * was one.
   */
  dropHeight(): boolean;
}

export interface RoofSheetState {
  /** The open roof's sheet, its height in hand shown; `null` when none is open. */
  readonly roofSheet: RoofSheetView | null;
  /** A new value each time a sheet opens: the camera frames that roof once. */
  readonly sheetFrame: object | null;
  /** The height as the typing box shows it, in the reader's units; `null` with no sheet open. */
  readonly heightEntry: LengthEntry | null;
  /** Why the height in hand was not kept: it stays in the box until it is changed. */
  readonly heightRefusal: EditRefusal | null;
  /** A height is in hand — slid or typed, not kept yet: the model follows it. */
  readonly heightHeld: boolean;
}

/**
 * The roof sheet's state and moves: which roof's sheet is open and the
 * height in hand; each height kept is one change, through the studio's history and save. What
 * counts as a change, a step and a hit is domain's.
 */
export function useRoofSheet({
  document,
  latest,
  change,
  editable,
  facts,
  units,
  dataHeightOf,
}: {
  document: StudioDocument | null;
  latest: RefObject<History<StudioDocument> | null>;
  change: (next: History<StudioDocument>) => void;
  editable: boolean;
  /** The market's roof facts: what a roof of each kind starts at, and where each one stands. */
  facts: RoofFacts;
  units: MeasurementSystem;
  /** The height map's own height for a roof, which it starts at and Reset brings back. */
  dataHeightOf?: (design: StudioDocument, index: number) => number | null;
}): {
  state: RoofSheetState;
  moves: RoofSheetMoves;
  /** The sheet lands on a roof — `null` closes it — keeping a height in hand first; `false` when refused. */
  landOn(index: number | null): boolean;
} {
  // The open roof by its id: a roof deleted, added or put back by Undo moves the others' places in
  // the list, and a place would hand the sheet to whichever roof came to stand in it.
  const [open, setOpen] = useState<{ id: string } | null>(null);
  const [inHand, setInHandShown] = useState<number | null>(null);
  // The box keeps what was typed, a half-typed number included, until the sheet moves on.
  const [typed, setTyped] = useState<LengthEntry | null>(null);
  const [refusal, setRefusal] = useState<EditRefusal | null>(null);
  // The height in hand a move reads when it runs; it changes only with the one shown.
  const hand = useRef<number | null>(null);
  // The height in hand was typed: kept unless it is the same to the centimetre.
  const handTyped = useRef(false);
  // The box holds a text that is no number: nothing is kept while it stands there.
  const noNumber = useRef(false);
  const setInHand = useCallback((metres: number | null) => {
    hand.current = metres;
    setInHandShown(metres);
  }, []);

  const at =
    open === null || document === null
      ? -1
      : document.roofs.findIndex((each) => each.id === open.id);
  const roof = at < 0 ? null : at;
  /** The height the roof at `index` stands at where none is set: its kind's first height. */
  const startOf = (design: StudioDocument, index: number) => {
    const at = design.roofs[index];
    if (at === undefined) return 0;
    return dataHeightOf?.(design, index) ?? roofStartHeightM(design, at, facts);
  };
  const roofSheet =
    roof === null || document === null
      ? null
      : roofSheetOf(document, roof, startOf(document, roof), inHand, facts);
  // A delete, Undo or a save read again took the open roof away: its sheet goes with it.
  const gone = open !== null && roofSheet === null && document !== null;
  useEffect(() => {
    if (!gone) return;
    // A height in hand went with its roof: it never follows the sheet to another one.
    noNumber.current = false;
    handTyped.current = false;
    setInHand(null);
    setTyped(null);
    setRefusal(null);
    setOpen(null);
  }, [gone, setInHand]);

  /**
   * Where the open roof stands in a design, by its id; `null` when it is not there. A move reads
   * the design held now, which an act of this same tap may have changed since the render: the
   * place the render saw may hold another roof by then.
   */
  const here = (design: StudioDocument): number | null => {
    if (open === null) return null;
    const index = design.roofs.findIndex((each) => each.id === open.id);
    return index < 0 ? null : index;
  };
  const hold = (metres: number | null, entry: LengthEntry | null = null) => {
    noNumber.current = false;
    hand.current = metres;
    handTyped.current = entry !== null;
    setInHand(metres);
    setTyped(entry);
    setRefusal(null);
  };
  /** The height in hand kept: `false` when it is refused and stays in the box with its reason. */
  const keep = (): boolean => {
    const at = latest.current;
    if (!editable || at === null) return true;
    const index = here(at.present);
    // The open roof is gone from the design: a height in hand went with it.
    if (index === null) {
      hold(null);
      return true;
    }
    if (noNumber.current) {
      setRefusal('not_a_number');
      return false;
    }
    const start = startOf(at.present, index);
    const kept = roofHeightKept(at.present, index, hand.current, start, handTyped.current);
    if (kept?.kind === 'refused') {
      setRefusal(kept.refusal);
      return false;
    }
    hold(null);
    if (kept?.kind === 'done') change(historyAfter(at, kept.document));
    return true;
  };
  const openRoof = (index: number) => {
    const id = (latest.current?.present ?? document)?.roofs[index]?.id;
    if (id === undefined || !keep()) return;
    hold(null);
    setOpen({ id });
  };
  const close = () => {
    if (handTyped.current) keep();
    hold(null);
    setOpen(null);
  };
  return {
    landOn: (index) => {
      const lands = index === null ? null : (latest.current?.present.roofs[index]?.id ?? null);
      if (lands === (open?.id ?? null)) return true;
      if (!keep()) return false;
      if (index === null) setOpen(null);
      else openRoof(index);
      return true;
    },
    state: {
      roofSheet,
      sheetFrame: roofSheet === null ? null : open,
      heightEntry:
        roofSheet === null ? null : (typed ?? entryOf(roofSheet.height.metres, units, false)),
      heightRefusal: refusal,
      heightHeld: inHand !== null,
    },
    moves: {
      openRoof,
      tapRoof: () => undefined,
      closeRoof: close,
      slideHeight: (metres) => {
        if (editable && roof !== null) hold(metres);
      },
      typeHeight: (entry) => {
        if (!editable || roof === null) return;
        const read = entryRead(entry, units);
        if (read.kind === 'bad') {
          // The roof stands at the last height that read as one; the box keeps the text, and says why.
          hold(hand.current, entry);
          noNumber.current = true;
          setRefusal('not_a_number');
          return;
        }
        const metres = read.kind === 'metres' ? read.metres : null;
        hold(metres, entry);
        // Typed past a tower's height: it says so as it is typed, and is never drawn. A height
        // typed short is said as it is kept (Enter, the box left, Done), since every height is short
        // while its first digit is typed.
        const refusal = metres === null ? null : roofHeightRefusal(metres);
        if (refusal === 'too_long') setRefusal(refusal);
      },
      keepHeight: () => void keep(),
      keep,
      resetHeight: () => {
        const at = latest.current;
        hold(null);
        const index = at === null ? null : here(at.present);
        if (!editable || at === null || index === null) return;
        if (at.present.roofs[index]?.height == null) return;
        change(historyAfter(at, roofHeightReset(at.present, index)));
      },
      takeMapHeight: (roof) => {
        const at = latest.current;
        if (!editable || at === null) return;
        // A height in hand is the open roof's: kept later, it would stand over the map's again.
        if (here(at.present) === roof) hold(null);
        if (at.present.roofs[roof]?.height == null) return;
        change(historyAfter(at, roofHeightReset(at.present, roof)));
      },
      done: () => {
        if (!keep()) return false;
        setOpen(null);
        return true;
      },
      dropHeight: () => {
        if (hand.current === null && !handTyped.current) return false;
        hold(null);
        return true;
      },
    },
  };
}
