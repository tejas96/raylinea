'use client';
import {
  countWanted,
  PANEL_LIES,
  type PanelLayout,
  type PanelLie,
  type PanelWant,
  pairedCount,
  panelStartOf,
  panelsOf,
  type RoofOffer,
  type RowDraft,
  rowsOffered,
  wantStanding,
} from '@raylinea/domain';
import { holdsFor, roofMountingOf } from '@raylinea/domain/studio-kernel';
import { besideOf, type Counted, figuresIn } from './panel-card-figures';
import type { CardInput } from './panel-card-input';
import {
  countedOf,
  kwhPerPanelOf,
  linesOf,
  madeOf,
  needOf,
  noneOf,
  roofNamesOf,
  usedOf,
} from './panel-card-of';
import { planOf } from './panel-card-plan';
import { groundsOf, picturesOf, sideTilesOf } from './panel-card-tiles';
import type { PanelCardView, PanelWayPick } from './panel-card-view';
import { changeOf } from './panel-change-of';
import { noneFitsOf } from './panel-fits-none';
import type { RoofChoices, RoofToLay } from './panels-asks';
import type { CardAsks } from './use-card-asks';
import { type MoreAsk, moreGainsOf, moreRoomOf } from './use-more-room';
import type { LayoutRead, LayoutWanted } from './use-panel-layouts';

/**
 * The card that offers a layout: which layouts it needs, how many panels it shows, and
 * everything it says of them. It changes nothing of the design; its yes does (`use-panels-step.ts`).
 */

/** The card as far as its layout is known: how many panels, and the rows they make. */
export interface CardNow {
  readonly view: PanelCardView;
  readonly layout: PanelLayout | null;
  /** The panels on offer as rows; they have no id until they are placed. */
  readonly rows: readonly RowDraft[];
  readonly count: number;
  /** What the way to make more room chose for each roof, over the card's own choices. */
  readonly choices: RoofChoices;
}

type LayoutOf = (wanted: LayoutWanted) => LayoutRead;

/** How many panels the need comes to on the picked layout; `null` while it is not known yet. */
export function cardStartOf(input: CardInput, asks: CardAsks, layoutOf: LayoutOf) {
  const { card } = input.state;
  // Rows that stand there already say how many.
  const standing = input.document === null ? null : wantStanding(panelsOf(input.document), card.on);
  if (standing !== null && card.changes !== null) return standing;
  const [picked] = asks.lies;
  const layout = picked === undefined ? 'coming' : layoutOf(picked.wanted);
  const watt = input.panel?.spec.watt ?? null;
  if (typeof layout === 'string' || watt === null) return null;
  const need = needOf(input.subject, input.loadKw);
  const perPanel = kwhPerPanelOf(watt, input.sun.value?.kwhPerKwp ?? null);
  return panelStartOf(
    need,
    countedOf(layout, watt, perPanel, besideOf(input, asks)),
    input.facts.loadRaise,
  );
}

const NO_ROWS: readonly RowDraft[] = [];
const NO_CHOICES: RoofChoices = {};

/**
 * The number a want comes to on a layout; one that has to reach the bill or the incentive's size goes up
 * to a pair, where the power company lets one more through.
 */
function countIn(
  layout: PanelLayout,
  want: PanelWant,
  { watt, offKw }: { readonly watt: number; readonly offKw: number },
): number {
  const count = countWanted(want, { fits: layout.order.length, watt }, offKw, layout.kept);
  const most = 'most' in want ? (want.most ?? count + 1) : count + 1;
  const reaches = want.from === 'bill' || want.from === 'incentive';
  return pairedCount(layout, count, reaches && count < most);
}

function countedIn(input: CardInput, asks: CardAsks, layoutOf: LayoutOf): Counted {
  const reads = asks.lies.map(({ lie, wanted }) => ({ lie, layout: layoutOf(wanted) }));
  const read = reads[0]?.layout ?? 'coming';
  const layout = typeof read === 'string' ? null : read;
  const watt = input.panel?.spec.watt ?? 0;
  const fits = layout?.order.length ?? 0;
  const want = input.state.card.want ?? cardStartOf(input, asks, layoutOf);
  const countOn = (on: PanelLayout) =>
    want === null ? 0 : countIn(on, want, { watt, offKw: asks.kept.offKw });
  return {
    ...{ reads, layout, watt, fits, countOn },
    perPanel: kwhPerPanelOf(watt, input.sun.value?.kwhPerKwp ?? null),
    count: layout === null ? 0 : countOn(layout),
    need: needOf(input.subject, input.loadKw),
  };
}

const LIE_ORDER: ReadonlyMap<PanelLie, number> = new Map(PANEL_LIES.map((lie, i) => [lie, i]));

/**
 * The card's choices: the four pictures and the holds of a flat roof that stands its panels on frames, or
 * a sloped roof's sides and ways. On a roof of sheets or tiles the panels lie flat in one way alone.
 */
function choicesIn(
  input: CardInput,
  asks: CardAsks,
  { reads, layout, countOn, count, perPanel }: Counted,
): Pick<PanelCardView, 'pictures' | 'lieFlat' | 'sides' | 'holds' | 'ways'> {
  const framed = asks.roofs.filter(({ hold }) => hold !== null && hold !== 'flat_on');
  const { document, scene } = input;
  const { kind } = asks;
  const none = { pictures: [], lieFlat: null, sides: [], holds: holdsShown(framed), ways: null };
  if (kind === null || document === null) return none;
  if (framed.length > 0) {
    const pictures = picturesOf({
      lies: reads,
      picked: asks.lie,
      countOn,
      kind,
      kwhPerPanel: perPanel,
    });
    const inOrder = [...pictures].sort(
      (a, b) => (LIE_ORDER.get(a.lie) ?? 0) - (LIE_ORDER.get(b.lie) ?? 0),
    );
    const flat = (on: LayoutRead) => typeof on !== 'string' && allLieFlat(usedOf(on, countOn(on)));
    // Where another picture would stand its panels on frames, the pictures are still a choice.
    const lieFlat =
      layout !== null && reads.every((read) => flat(read.layout))
        ? roofNamesOf(
            document,
            usedOf(layout, count).map(({ on }) => on),
          )
        : null;
    const holds = none.holds && { ...none.holds, flat: layout !== null && flat(layout) };
    return { ...none, pictures: inOrder, lieFlat, holds };
  }
  if (layout === null) return none;
  return {
    ...none,
    sides: sideTilesOf({ layout, count, kind, document, scene }),
    ways: asks.roofs.some(({ sloped }) => sloped) ? { now: wayChosen(asks) } : null,
  };
}

/** Every panel on offer lies flat on a roof of sheets or tiles: nothing else holds it. */
const allLieFlat = (used: readonly RoofOffer[]): boolean =>
  used.length > 0 && used.every(({ hold }) => hold === 'flat_on');

/** The card as it stands now; `null` while it is closed. */
export function cardOf(
  input: CardInput,
  asks: CardAsks,
  more: readonly MoreAsk[],
  layoutOf: LayoutOf,
): CardNow | null {
  const { state, document, panel, facts, roofFacts } = input;
  if (!asks.open || document === null) return null;
  const counted = countedIn(input, asks, layoutOf);
  const { layout, count, need } = counted;
  const spec = asks.kind?.spec;
  const rows = layout === null || spec === undefined ? NO_ROWS : rowsOffered(layout, count, spec);
  const room = moreRoomOf({
    gains: layout === null || count < counted.fits ? [] : moreGainsOf(more, counted.fits, layoutOf),
    ...{ pick: state.card.more, fits: counted.fits, watt: counted.watt, document },
    ...{ perPanel: counted.perPanel, offKw: asks.kept.offKw },
  });
  const shown = state.card.page === 'more' ? room : null;
  const held = asks.roofs.filter((roof) => roof.hold !== null);
  const figures = figuresIn(input, asks, counted);
  const lines =
    layout === null || panel === null
      ? []
      : linesOf({
          ...(shown === null ? { layout, count, rows } : laidWhole(shown.picked.layout)),
          ...{ panel, need, facts, document, roofFacts, kind: asks.kind },
          ...{ standingKw: besideOf(input, asks).kw, kept: asks.kept },
          ...{ catalog: input.catalog, marksFirst: input.marksFirst },
          heightsInDoubt: input.heightsInDoubt,
        });
  const view: PanelCardView = {
    page: shown === null ? 'offer' : 'more',
    linesOpen: state.card.lines,
    more: room?.view ?? null,
    status: statusOf(counted),
    panel,
    made: madeOf(held, roofFacts, layout),
    none: noneOf(layout, document),
    noRoof: held.length === 0,
    noneFits: noneFitsOf(counted, state.card.choices, document, input.heightsInDoubt),
    plan: planOf(document, input.scene),
    change: changeOf({
      ...{ card: state.card, document, scene: input.scene, asks, panel },
      next:
        layout === null
          ? null
          : {
              ...{ rows, groundOf: groundsOf(layout), count, kwp: figures.kwp },
              fits: counted.fits,
            },
    }),
    sunNorth: input.southern,
    ...choicesIn(input, asks, counted),
    ...figures,
    lines,
    noWayUp: roofNamesOf(
      document,
      lines.flatMap((line) => (line.kind === 'way_up' ? line.roofs : [])),
    ),
  };
  // The rows that stay as they are stand there already: only the others are on offer.
  const stays = new Set<RowDraft>(asks.kept.stays);
  const offered = (some: readonly RowDraft[]) => some.filter((row) => !stays.has(row));
  if (shown === null) return { view, layout, rows: offered(rows), count, choices: NO_CHOICES };
  const { rows: all, order } = shown.picked.layout;
  return { view, layout, rows: offered(all), count: order.length, choices: shown.picked.choices };
}

/** A layout with every panel of it on offer. */
const laidWhole = (layout: PanelLayout) => ({
  ...{ layout, rows: layout.rows, count: layout.order.length },
});

const statusOf = ({ reads, layout }: Counted): PanelCardView['status'] =>
  reads[0]?.layout === 'failed' ? 'failed' : layout === null ? 'placing' : 'laid';

/** The ways the roofs that stand their panels on frames may hold them; `null` with no such roof. */
function holdsShown(framed: readonly RoofToLay[]): PanelCardView['holds'] {
  const [first] = framed;
  if (first === undefined || first.hold === null) return null;
  const options = framed.flatMap(({ roof, material }) =>
    holdsFor(roofMountingOf(roof), false, material),
  );
  return { now: first.hold, options: [...new Set(options)], flat: false };
}

/** The way a person chose for the sloped roofs, *Best fit* while nobody did; `null` where the roofs differ. */
function wayChosen({ asks, roofs }: CardAsks): PanelWayPick | null {
  const sloped = new Set(roofs.flatMap(({ roof, sloped: is }) => (is ? [roof.id] : [])));
  const ways = new Set(asks.flatMap(({ on, way }) => (sloped.has(on) ? [way ?? 'best'] : [])));
  const [way, ...others] = ways;
  if (way === undefined || others.length > 0) return null;
  if (way === 'upright') return 'upright';
  return way === 'sideways' ? 'sideways' : 'best';
}
