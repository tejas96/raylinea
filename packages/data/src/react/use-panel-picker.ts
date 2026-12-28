'use client';
import {
  kindHeld,
  kwBeside,
  kwpShown,
  PANEL_NUMBERS,
  type PanelNumber,
  type PanelPickerState,
  type PanelsStepState,
  panelFiltersOn,
  panelNumberMeant,
  panelsInRows,
  panelsOf,
  rowsInHand,
  type StudioDocument,
} from '@raylinea/domain';
import { useMemo } from 'react';
import { type CardKept, type KeptInput, NOTHING_KEPT, rowsInPanel } from './card-kept';
import {
  type PanelOffered,
  panelFilledIn,
  panelKindFrom,
  panelOfDesign,
  panelSized,
} from './panel-kind-of';
import type { PanelCard, PanelPicker } from './panels-screen-view';
import type { CardAsks, PanelAsk } from './use-card-asks';
import type { PanelCatalog } from './use-panel-catalog';
import type { LayoutRead, LayoutWanted } from './use-panel-layouts';

/**
 * The picker's shelf: the panels of the catalog with the design's own one
 * always among them, each with how many of it *Use it* leads to: on the roofs as they are laid now, or in
 * the place of the rows in hand.
 */

const NONE: readonly PanelOffered[] = [];

/** The shelf: the catalog's panels, the one the step lays with put first where it is not there. */
function shelfOf(read: readonly PanelOffered[], own: PanelOffered | null, narrowed: boolean) {
  if (own === null || narrowed || read.some((panel) => panel.key === own.key)) return read;
  return [own, ...read];
}

/** How many panels the roofs hold, those of the rows that stay too; `null` until it is worked out. */
const panelsLaid = (layout: LayoutRead | null, { rows }: CardKept): number | null =>
  layout === null || typeof layout === 'string'
    ? null
    : layout.order.length + panelsInRows(rows.map(({ row }) => row));

export interface PickerInput {
  readonly state: PanelsStepState;
  readonly document: StudioDocument | null;
  /** What a row is checked by; `null` before the pin is read. */
  readonly design: KeptInput['design'];
  readonly catalog: PanelCatalog;
  /** The panel the step lays with now. */
  readonly own: PanelOffered | null;
  /** How the card would lay a panel of the shelf. */
  readonly askFor: CardAsks['askFor'];
  /** The roofs are so big that a count takes seconds: only the panel picked is counted. */
  readonly big: boolean;
  readonly marksFirst: readonly string[];
  /** The marks net metering asks of a panel in this market. */
  readonly marksAsked: readonly string[];
}

/** The picker's panels, the one picked, and the layouts they are counted by. */
export interface PickerShelf {
  readonly open: PanelPickerState | null;
  readonly shelf: readonly PanelOffered[];
  readonly picked: PanelOffered | null;
  readonly wanted: readonly LayoutWanted[];
  readonly narrowed: boolean;
  readonly inHand: CountInHand;
}

/** How many of a panel the rows in hand would hold; `null` where the picker is not open for them. */
type CountInHand = (panel: PanelOffered) => number | null;

/** Each panel is counted once while the rows in hand stay as they are. */
function useCountInHand({ state, document, design }: PickerInput): CountInHand {
  const { foot, hand } = state;
  const rows = foot?.kind === 'picker' && foot.row !== null ? hand : null;
  return useMemo(() => {
    if (rows === null || document === null || design === null) return () => null;
    const known = new WeakMap<PanelOffered, number>();
    return (panel) => {
      if (!panelSized(panel)) return null;
      const fresh = panelKindFrom(panel, panel.key);
      const kind = kindHeld(document, fresh) ?? fresh;
      const count =
        known.get(panel) ?? panelsInRows(rowsInPanel({ document, design }, rowsInHand(rows), kind));
      known.set(panel, count);
      return count;
    };
  }, [rows, document, design]);
}

export function usePickerShelf(input: PickerInput): PickerShelf {
  const { state, catalog, own, askFor, big } = input;
  const inHand = useCountInHand(input);
  const open = state.foot?.kind === 'picker' ? state.foot.picker : null;
  const read = catalog.read.kind === 'ready' ? catalog.read.value : NONE;
  const opened = open !== null;
  const narrowed =
    open !== null && (open.filter.q.trim() !== '' || panelFiltersOn(open.filter) > 0);
  const { filled } = state;
  const shelf = useMemo(
    () =>
      opened
        ? shelfOf(read, own, narrowed).map((panel) => panelFilledIn(panel, filled[panel.key]))
        : NONE,
    [opened, read, own, narrowed, filled],
  );
  const picked = shelf.find((panel) => panel.key === open?.picked) ?? null;
  // The panel picked is counted first, then the shelf as it stands.
  const wanted = useMemo(() => {
    const others = big ? NONE : shelf.filter((panel) => panel !== picked);
    const order = picked === null ? others : [picked, ...others];
    return order.flatMap((panel) => askFor(panel)?.wanted ?? []);
  }, [picked, shelf, askFor, big]);
  return { open, shelf, picked, wanted, narrowed, inHand };
}

/**
 * How many of the step's own panel stand where the picker's count is for, and whether *Use it* leaves them as
 * they are: pressed on the panel in use, it lays nothing anew.
 */
function ownStanding({ state, document, own }: PickerInput) {
  const { foot, card, filled } = state;
  if (foot?.kind !== 'picker' || foot.row !== null || document === null || own === null)
    return null;
  const { rows, kinds } = panelsOf(document);
  const ids = new Set(
    kinds.flatMap((kind) => (panelOfDesign(kind).key === own.key ? kind.id : [])),
  );
  const on = foot.from === 'card' ? card.on : null;
  return {
    key: own.key,
    count: panelsInRows(rows.filter((row) => ids.has(row.kind) && (on === null || row.on === on))),
    stays: foot.from === 'pill' && filled[own.key] === undefined,
  };
}

/** A panel as its card shows it. */
function cardOf(
  panel: PanelOffered,
  /** How it would be laid; `null` where it is not counted. */
  by: PanelAsk | null,
  layoutOf: (wanted: LayoutWanted) => LayoutRead,
  inHand: number | null,
  standing: ReturnType<typeof ownStanding>,
): PanelCard {
  const layout = by === null ? null : layoutOf(by.wanted);
  const kept = by?.kept ?? NOTHING_KEPT;
  const laid = inHand ?? panelsLaid(layout, kept);
  const stand = standing?.key === panel.key ? standing.count : 0;
  const fewer = laid !== null && laid < stand;
  const fits = fewer && standing?.stays === true ? stand : laid;
  const { watt } = panel.spec;
  return {
    ...panel,
    sized: panelSized(panel),
    fits,
    fewer: fewer && fits === laid,
    counting: layout === 'coming',
    kwp:
      fits === null || watt === null
        ? null
        : kwpShown(kwBeside(fits, watt, fits === laid ? kept.offKw : 0)),
  };
}

/** The picker as the screen draws it; `null` while it is closed. */
export function pickerViewOf(
  input: PickerInput,
  { open, shelf, picked, narrowed, inHand }: PickerShelf,
  layoutOf: (wanted: LayoutWanted) => LayoutRead,
): PanelPicker | null {
  if (open === null) return null;
  const { catalog, askFor, big } = input;
  const standing = ownStanding(input);
  const cards = shelf.map((panel) => {
    const counted = !big || panel === picked;
    const [ask, held] = counted ? [askFor(panel), inHand(panel)] : [null, null];
    return cardOf(panel, ask, layoutOf, held, standing);
  });
  const card = cards.find((each) => each.key === picked?.key) ?? null;
  return {
    state: open,
    read: catalog.read,
    cards,
    narrowed,
    picked: card,
    matching: catalog.matching,
    whole: catalog.whole,
    hasMore: catalog.hasMore,
    loadingMore: catalog.loadingMore,
    marks: markedOn(catalog, shelf),
    first: input.marksFirst[0] ?? null,
    asked: [...new Set([...input.marksFirst, ...input.marksAsked])],
    unmarked: unmarkedOf(markedOn(catalog, shelf), input.marksAsked),
    technologies: technologiesOf(shelf),
    missing:
      card === null ? [] : PANEL_NUMBERS.filter((fact) => (card.spec[fact] ?? null) === null),
    filled: Object.keys(input.state.filled[card?.key ?? ''] ?? {}) as PanelNumber[],
    meant: panelNumberMeant,
  };
}

const technologiesOf = (shelf: readonly PanelOffered[]): readonly string[] => [
  ...new Set(shelf.flatMap((panel) => panel.spec.technology ?? [])),
];

/** The marks, each with whether the design's own panel, placed with it, is the one that carries it. */
const markedOn = (catalog: PanelCatalog, shelf: readonly PanelOffered[]) =>
  catalog.marks.map((mark) => ({
    ...mark,
    ownAlone: mark.count === 0 && shelf.some((panel) => panel.marks.includes(mark.scheme)),
  }));

/** The mark the market asks for that not one panel carries, once each was counted. */
const unmarkedOf = (marks: PanelPicker['marks'], asked: readonly string[]): string | null =>
  asked.find((scheme) =>
    marks.some((mark) => mark.scheme === scheme && mark.count === 0 && !mark.ownAlone),
  ) ?? null;
