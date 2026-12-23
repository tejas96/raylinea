'use client';
import {
  filledCells,
  kwOfPanels,
  kwpShown,
  type PanelKind,
  type PanelRow,
  type PanelSetup,
  type PanelsLaid,
  panelsLaidOn,
  rowsOffered,
  type StudioDocument,
} from '@raylinea/domain';
import { useMemo } from 'react';
import { aKey } from '../client/creation-key';
import { choiceOf, roofAsksOf } from './panels-asks';
import type { PanelsCommit } from './panels-commit';
import type { SteelYesState } from './steel-card-view';
import type { SteelTurnedView } from './steel-rails-view';
import type { PanelGround } from './use-panel-design';
import { type LayoutWanted, layoutWanted, usePanelLayouts } from './use-panel-layouts';

/**
 * Rail-less on upright panels: before its one yes, what turning the panels does,
 * worked out by the Panels step's own layout in its worker — the rows of the line laid again the other
 * way, as many panels as stand now where they fit. The yes lays that layout with the Panels step's own
 * edit, one Undo; nothing turns before it.
 */

type Way = 'upright' | 'sideways';

/** What the line's rows are, as the turned layout is asked for them. */
interface Turning {
  readonly roofs: ReadonlySet<string>;
  readonly kind: PanelKind;
  readonly turned: Way;
  readonly panels: number;
  readonly wanted: LayoutWanted;
}

/** The panels of rows, as the card counts them: every filled cell. */
const panelsOf = (rows: readonly PanelRow[]) =>
  rows.reduce((sum, row) => sum + filledCells(row).length, 0);

/** The line's rows turned the other way from the way most of them lie; `null` with none. */
function turningOf(document: StudioDocument | null, ids: readonly string[] | null): Turning | null {
  if (document === null || ids === null || ids.length === 0) return null;
  const rows = (document.panels?.rows ?? []).filter((row) => ids.includes(row.id));
  const [first] = rows;
  const kind = document.panels?.kinds.find((each) => each.id === first?.kind);
  if (first === undefined || kind === undefined) return null;
  const upright = rows.filter((row) => row.way === 'upright').length;
  const turned: Way = upright * 2 >= rows.length ? 'sideways' : 'upright';
  const roofs = new Set(rows.map((row) => row.on));
  const choices = Object.fromEntries([...roofs].map((on) => [on, { way: turned }]));
  const asks = roofAsksOf(document, choices).filter((ask) => roofs.has(ask.on));
  const panels = panelsOf(rows);
  return { roofs, kind, turned, panels, wanted: layoutWanted(kind, asks) };
}

/** The turned rows as the design takes them: each roof's setup turned too, its want what it holds. */
function laidOf(document: StudioDocument, turning: Turning, rows: readonly PanelRow[]): PanelsLaid {
  const setups = new Map((document.panels?.setups ?? []).map((setup) => [setup.on, setup]));
  const turnedSetups = [...turning.roofs].map((on): PanelSetup => {
    const before = setups.get(on);
    const mine = rows.filter((row) => row.on === on);
    return {
      ...choiceOf(before, { way: turning.turned }),
      on,
      kind: turning.kind.id,
      hold: before?.hold ?? mine[0]?.hold ?? 'blocks',
      want: { count: panelsOf(mine), setBy: 'person' },
    };
  });
  return {
    kind: turning.kind,
    roofs: turning.roofs,
    rows,
    stays: new Set(),
    setups: turnedSetups,
  };
}

/**
 * The turned count of the card's turning line, by the line's rows (`null`: no line asks it), and the
 * yes that turns them. The layout waits for the Panels step's ground: what the panels stand on.
 */
export function useSteelTurn<Card extends TurnCard>(input: {
  readonly ground: PanelGround | null;
  readonly document: StudioDocument | null;
  /** The card, whose turning line names the rows to turn. */
  readonly card: Card | null;
  readonly commit: PanelsCommit;
}): {
  /** The card with the turned count in. */
  readonly card: Card | null;
  readonly turn: () => void;
  readonly again: () => void;
} {
  const { ground, document, commit } = input;
  const rows = input.card?.turn?.rows ?? null;
  const turning = useMemo(() => turningOf(document, rows), [document, rows]);
  const wanted = useMemo(() => (turning === null ? [] : [turning.wanted]), [turning]);
  const layouts = usePanelLayouts(turning === null ? null : ground, wanted);
  const read = turning === null ? null : layouts.of(turning.wanted);
  const laid = typeof read === 'object' ? read : null;
  const count = turning === null || laid === null ? 0 : Math.min(turning.panels, laid.order.length);
  const view = useMemo((): SteelTurnedView | null => {
    if (turning === null || read === null) return null;
    if (typeof read === 'string') return read;
    // Sized as the Panels step sizes a layout, and shown to its one decimal.
    const watt = turning.kind.spec.watt;
    return { panels: count, kwp: watt == null ? null : kwpShown(kwOfPanels(count, watt)) };
  }, [turning, read, count]);
  const card = useCardTurned(input.card, view);
  const turn = () => {
    if (turning === null || laid === null) return;
    commit((now) => {
      const offered = rowsOffered(laid, count, turning.kind.spec).map(
        (row): PanelRow => ({ ...row, id: aKey(), kind: turning.kind.id }),
      );
      // None fits turned: nothing to lay (the yes waits while the count is 0).
      return offered.length === 0 ? now : panelsLaidOn(now, laidOf(now, turning, offered));
    });
  };
  return { card, turn, again: layouts.retry };
}

/** What the turn reads of the card: its yes, its turning line's rows, and where the turned count goes. */
interface TurnCard {
  readonly yesState: SteelYesState;
  readonly turn: {
    readonly rows: readonly string[];
    readonly turned: SteelTurnedView | null;
  } | null;
}

/**
 * The card with its turning line's turned count in; the same card while no line turns. Its yes turns the
 * panels only once the turned count is in and lays at least one.
 */
function useCardTurned<Card extends TurnCard>(
  card: Card | null,
  turned: SteelTurnedView | null,
): Card | null {
  return useMemo(() => {
    if (card === null || card.turn === null) return card;
    const lays = turned !== null && typeof turned === 'object' && turned.panels > 0;
    const yesState = card.yesState === 'open' && !lays ? 'waits' : card.yesState;
    return { ...card, yesState, turn: { ...card.turn, turned } };
  }, [card, turned]);
}
