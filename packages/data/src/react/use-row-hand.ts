'use client';
import {
  type Coordinate,
  cellsOf,
  filledCells,
  type GroundPoint,
  kwOfPanels,
  kwpShown,
  type ModelPoint,
  objectKindOf,
  objectsOf,
  opensUp,
  PANEL_HOLDS,
  type PanelMarketFacts,
  type PanelRow,
  panelsIn,
  panelsInRows,
  panelsOf,
  type RoofFacts,
  type RowStop,
  readyOfRow,
  type StudioDocument,
  walkedUnder,
} from '@raylinea/domain';
import {
  gapBox,
  type HandDesign,
  type HandReady,
  handReadyOf,
  rowDistancesOf,
  rowRaisedAt,
  rowSurfaceOf,
  shadesHeater,
} from '@raylinea/domain/studio-kernel';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useHeldNow } from './objects-hand-moves';
import { rowStanding } from './panels-shown';
import { rowInSceneOf } from './row-hand-drawn';
import type { HeldRow, RowHandInput } from './row-hand-held';
import { rowHandMoves } from './row-hand-moves';
import type { RowInBar, RowInScene, RowMoves, RowSight, RowStopShown } from './row-hand-view';
import { useRowNumbers } from './use-row-numbers';

export interface RowHandNow {
  readonly bar: RowInBar | null;
  readonly drawn: RowInScene | null;
  readonly moves: RowMoves;
  /** Every row as a number that slides for all of them has it now; `null` while none does. */
  readonly rowsHeld: readonly PanelRow[] | null;
  /** A tap on the model: the row under it is picked, or the one in hand let go. */
  readonly tapped: (sight: RowSight, near: readonly RowSight[]) => boolean;
}

/** The distance lines stand this much over the roof. */
const OVER_ROOF_M = 0.12;

/** The one word for how rows are held; `null` where *Walk under* would name a frame nobody walks under. */
function holdNamed(document: StudioDocument, rows: readonly PanelRow[]): RowInBar['hold'] {
  const hold = PANEL_HOLDS.find((each) => each === rows[0]?.hold) ?? null;
  const readyOf = readyOfRow(document);
  const low = rows.some((row) => !walkedUnder(row.hold, row.low.metres, readyOf(row)));
  return hold === 'walk_under' && low ? null : hold;
}

/** What a row is checked by in this market, at this place; `null` before the pin is read. */
export function useHandDesign(
  facts: RoofFacts,
  panel: PanelMarketFacts,
  pin: Coordinate | null,
): Omit<HandDesign, 'document'> | null {
  const [year] = useState(() => new Date().getFullYear());
  return useMemo(
    () => (pin === null ? null : { facts, panel, place: pin, year }),
    [facts, panel, pin, year],
  );
}

/** The row in hand ready for its moves, read again when the design changes. */
function useReady({ document, hand, design }: RowHandInput): HandReady | null {
  const id = hand?.row ?? null;
  const others = hand?.others;
  return useMemo(
    () =>
      document === null || id === null || design === null
        ? null
        : handReadyOf({ ...design, document }, id, others),
    [document, id, others, design],
  );
}

/** Why the row stopped, with the thing that stands there; `null` with nothing to say. */
function stopShown(
  stop: RowStop | null,
  from: PanelRow | null,
  to: GroundPoint | null,
  ready: HandReady | null,
): RowStopShown | null {
  if (stop === null || ready === null) return null;
  const object = objectsOf(ready.design.document).find(({ id }) => id === stop.with);
  const raises =
    stop.why === 'thing' &&
    ready.others.length === 0 &&
    stop.with !== null &&
    from !== null &&
    to !== null &&
    rowRaisedAt(ready, from, to, stop.with) !== null;
  return {
    ...stop,
    kind: object === undefined ? null : objectKindOf(object.kind),
    opens: object !== undefined && opensUp(object),
    raises,
  };
}

/** Why a row stopped is past once the design moves on from what it was then: an Undo, a Redo, another change. */
function useStopPast({ document, hand, dispatch }: RowHandInput): void {
  const stop = hand?.stop ?? null;
  const [said, setSaid] = useState({ stop, document });
  if (said.stop !== stop) setSaid({ stop, document });
  const past = stop !== null && said.stop === stop && said.document !== document;
  useEffect(() => {
    if (past) dispatch({ type: 'row_stop', stop: null });
  }, [past, dispatch]);
}

/** A row taken away is let go: the hand never holds what is not there. One a question may keep waits for it. */
function useGoneLetGo({ document, hand, asking, dispatch }: RowHandInput): void {
  const id = hand?.row ?? null;
  const gone =
    id !== null &&
    !asking &&
    document !== null &&
    !panelsOf(document).rows.some((row) => row.id === id);
  useEffect(() => {
    if (gone) dispatch({ type: 'pick_row', row: null });
  }, [gone, dispatch]);
}

export function useRowHand(input: RowHandInput): RowHandNow {
  const { document, hand, shown, scene, stands, flat, editable } = input;
  useGoneLetGo(input);
  useStopPast(input);
  const ready = useReady(input);
  const { shown: held, now: heldNow, set: setHeld } = useHeldNow<HeldRow>();
  const numbers = useRowNumbers(input, ready);
  const wanted = useRef<GroundPoint | null>(null);
  const slid = numbers.held?.find(({ id }) => id === ready?.row.id);
  const row = held?.row ?? slid ?? ready?.row ?? null;
  const stop = editable ? (held?.stop ?? numbers.stop ?? hand?.stop ?? null) : null;
  const stopping = useMemo(
    () => stopShown(stop, row, held?.wanted ?? wanted.current, ready),
    [stop, row, held, ready],
  );
  const drawn = useMemo((): RowInScene | null => {
    if (hand === null || ready === null || row === null || shown === null) return null;
    const there = shown.panels?.rows.find(({ id }) => id === row.id);
    if (there === undefined) return null;
    // The picture on screen may draw its roofs a step aside: the row goes with its roof.
    const by = {
      east: there.at.east - ready.row.at.east,
      north: there.at.north - ready.row.at.north,
    };
    const onScreen = (at: GroundPoint) => ({ east: at.east + by.east, north: at.north + by.north });
    const standing = rowStanding({ ...row, at: onScreen(row.at) }, shown, scene);
    if (standing === null) return null;
    const roof = shown.roofs.findIndex(({ id }) => id === row.on);
    const { deck } = rowSurfaceOf(scene, roof, onScreen(row.at));
    const toModel = (at: GroundPoint): ModelPoint => {
      const place = onScreen(at);
      return { ...place, up: deck.a + deck.b * place.east + deck.c * place.north + OVER_ROOF_M };
    };
    const thing = objectsOf(ready.design.document).find(({ id }) => id === stop?.with);
    return rowInSceneOf({
      ...{ ready, hand, row, editable, shown: standing, holds: held?.grip ?? null, toModel },
      lines: held?.lines ?? [],
      stopAt: stop?.why === 'thing' && thing !== undefined ? gapBox(thing) : null,
    });
  }, [hand, ready, row, editable, held, shown, scene, stop]);
  const bar = useMemo((): RowInBar | null => {
    // A reader's row is lit on the roof, from the list: it has no bar.
    if (!editable || hand === null || ready === null || row === null || document === null) {
      return null;
    }
    const panels = panelsOf(document);
    const wattOf = new Map(panels.kinds.map(({ id, spec }) => [id, spec.watt ?? 0]));
    const slides = new Map(numbers.held?.map((each) => [each.id, each]));
    const all = [row, ...ready.others.map((each) => slides.get(each.id) ?? each)];
    const count = panelsInRows(all);
    const kw = all.reduce(
      (sum, each) => sum + kwOfPanels(panelsIn(each), wattOf.get(each.kind) ?? 0),
      0,
    );
    const open =
      hand.typing === null
        ? null
        : (rowDistancesOf(ready.round, row.at).find(({ side }) => side === hand.typing) ?? null);
    return {
      ...{ id: row.id, rows: all.length, count, mode: hand.mode, locked: row.locked === true },
      numbers: numbers.view,
      kwp: kwpShown(kw),
      tiltDeg: row.tilt.degrees,
      // A row tilted up from a sheet is held another way than one that lies on it.
      hold: all.every(
        ({ hold, tilt }) => hold === row.hold && (tilt.degrees === 0) === (row.tilt.degrees === 0),
      )
        ? holdNamed(ready.design.document, all)
        : null,
      inAll: panelsInRows(panels.rows) - panelsIn(ready.row) + panelsIn(row),
      splits: all.length === 1 && row.across > 1 && filledCells(row).length > 1 && cellsOf(row) > 1,
      holds: held?.grip ?? null,
      stop: stopping,
      // A row let go where it shades a water heater stays there: its own line says so.
      shadesHeater: held === null && hand.moved && shadesHeater(ready, all),
      typing: open === null ? null : { side: open.side, metres: open.metres },
    };
  }, [editable, hand, ready, row, held, document, stopping, numbers.view, numbers.held]);
  const { moves, tapped } = rowHandMoves({
    ...{ input, ready, held: heldNow, setHeld, wanted, stands, flat },
  });
  // The others in hand go along with the row as it is dragged.
  const heldRow = held?.row ?? null;
  const along = useMemo(
    () =>
      heldRow === null || ready === null || ready.others.length === 0 ? null : ready.allAt(heldRow),
    [heldRow, ready],
  );
  return {
    ...{ bar, drawn, tapped, rowsHeld: along ?? numbers.held },
    moves: { ...moves, ...numbers.moves },
  };
}
