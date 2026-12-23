'use client';
import {
  type EmptyPlace,
  kindHeld,
  mateOf,
  objectKindOf,
  objectsOf,
  type PanelFault,
  type PanelKind,
  type PanelRow,
  type PanelsStepState,
  panelsOf,
  type RoofWay,
  type RowDraft,
  type RowGround,
  roofKindOf,
  type StudioDocument,
  takenOutCount,
} from '@raylinea/domain';
import type { RoofAsk } from '@raylinea/domain/studio-kernel';
import { useMemo } from 'react';
import { kwhPerPanelOf, roofNamesOf } from './panel-card-of';
import { type PanelOffered, panelKindFrom, panelSized } from './panel-kind-of';
import type { ShutView, WayView } from './panel-place-view';
import { type WhyNow, type WhyWants, whyNowOf, whyWantsOf } from './panel-why-of';
import { roofAsksOf } from './panels-asks';
import type { PanelsOnOffer } from './panels-on-offer';
import { wayUpOf } from './panels-total';
import { type PlaceAsked, useEmptyPlace } from './use-empty-place';
import type { CardNow } from './use-panel-card';
import type { PanelGround } from './use-panel-design';
import type { LayoutRead, LayoutWanted, PanelLayouts } from './use-panel-layouts';
import { type PanelWays, usePanelWays } from './use-panel-ways';
import type { SunYieldRead } from './use-sun-yield';

/**
 * One place of a roof, pressed: why it is empty with the one button that changes
 * it, and the way a person walks to every panel. Each yes is one Undo step.
 */

const NO_ROWS: readonly PanelRow[] = [];
const NO_KINDS: readonly PanelKind[] = [];

/** The ask of one roof as it is laid now; a roof left empty on purpose is read as it starts. */
const askOn = (document: StudioDocument, on: string): RoofAsk =>
  roofAsksOf(document, {}).find((ask) => ask.on === on) ?? { on, hold: null, lie: 'house' };

/** A stair room's top with nothing on it, as it would be laid. */
function stairTopAsk(document: StudioDocument, on: string): RoofAsk | null {
  const roof = document.roofs.find(({ id }) => id === on);
  const taken = panelsOf(document).rows.some((row) => row.on === on);
  return roof === undefined || taken || roofKindOf(roof) !== 'stair_room'
    ? null
    : askOn(document, on);
}

/** The place pressed, with what it is read against; `null` while nothing is asked. */
export function usePlaceAsked(
  state: PanelsStepState,
  document: StudioDocument | null,
  own: PanelOffered | null,
): PlaceAsked | null {
  const foot = state.foot?.kind === 'why' ? state.foot : null;
  return useMemo(() => {
    if (foot === null || document === null) return null;
    const { rows = NO_ROWS, kinds = NO_KINDS } = document.panels ?? {};
    // The panel that stands on this roof, else the one the step lays with.
    const stands = rows.find((row) => row.on === foot.on)?.kind;
    const held = kinds.find(({ id }) => id === stands);
    const fresh = own === null || !panelSized(own) ? null : panelKindFrom(own, own.key);
    const kind = held ?? (fresh === null ? null : (kindHeld(document, fresh) ?? fresh));
    const ask = askOn(document, foot.on);
    return kind === null ? null : { foot, rows, kinds, kind, ask, lays: fresh ?? kind };
  }, [foot, document, own]);
}

export interface PanelsPlace {
  readonly place: EmptyPlace | null;
  readonly why: WhyNow | null;
  readonly way: WayView | null;
  /** How many panels and things nobody can reach, as last worked out. */
  readonly shut: ShutView;
}

/** The layouts the open reason's button is worked out from. */
export function useWhyWants(
  ground: PanelGround | null,
  asked: PlaceAsked | null,
  document: StudioDocument | null,
) {
  const place = useEmptyPlace(ground, asked);
  const wants = useMemo(() => {
    const topOf = (on: string) => (document === null ? null : stairTopAsk(document, on));
    return whyWantsOf(place, asked, topOf);
  }, [place, asked, document]);
  return useMemo(() => ({ place, wants }), [place, wants]);
}

export function panelsPlaceOf(input: {
  readonly state: PanelsStepState;
  readonly document: StudioDocument | null;
  readonly asked: PlaceAsked | null;
  readonly place: EmptyPlace | null;
  readonly wants: WhyWants;
  readonly layoutOf: (wanted: LayoutWanted) => LayoutRead;
  readonly perPanel: number | null;
  readonly ways: PanelWays;
}): PanelsPlace {
  const { state, document, asked, place, wants, layoutOf, perPanel, ways } = input;
  const why =
    place === null || asked === null || document === null
      ? null
      : whyNowOf({ place, asked, document, wants, layoutOf, perPanel });
  return {
    ...{ place, why },
    way: state.foot?.kind === 'way' ? wayOf(ways, document) : null,
    shut: shutIn(ways.last ?? [], document),
  };
}

/** The roofs whose way does not reach everything. */
export const shutOn = (ways: readonly RoofWay[]) =>
  ways.filter((way) => way.shut.length + way.shutThings.length > 0);

/** The panels that come out so the rest can be reached, as faults. */
export const takesOf = (ways: readonly RoofWay[]): readonly PanelFault[] =>
  shutOn(ways).flatMap((way) =>
    way.takes.map(({ row, cell }) => ({ row, cell, why: 'row' as const })),
  );

/** Every panel that goes with them: both sides of a tent stand and go together. */
function goesOf(ways: readonly RoofWay[], rows: readonly PanelRow[]): PanelsOnOffer['goes'] {
  const byId = new Map(rows.map((row) => [row.id, row]));
  return takesOf(ways).flatMap(({ row, cell }) => {
    const of = byId.get(row);
    const mate = of === undefined ? null : mateOf(of, cell);
    return [{ row, cell }, ...(mate === null ? [] : [{ row, cell: mate }])];
  });
}

/** On a flat roof the rows stand level; a way is walked on no other. */
export const LEVEL = (): RowGround => ({ slopeDeg: 0, downDeg: 0 });

/** What nobody can reach on any roof. */
function shutIn(ways: readonly RoofWay[], document: StudioDocument | null): ShutView {
  const things = document === null ? [] : objectsOf(document);
  const shut = new Set(ways.flatMap((way) => way.shutThings));
  const panels = ways.flatMap((way) => way.shut.map(({ row, cell }) => `${row}:${cell}`));
  return {
    which: [...panels, ...shut].sort().join(),
    shut: ways.reduce((sum, way) => sum + way.shut.length, 0),
    things: things.flatMap(({ id, kind }) => (shut.has(id) ? [objectKindOf(kind)] : [])),
  };
}

function wayOf({ now, last }: PanelWays, document: StudioDocument | null): WayView {
  const ways = last ?? [];
  const shut = shutOn(ways);
  const rows = document?.panels?.rows ?? NO_ROWS;
  const apart = shut.length > 0 && shut.every((way) => way.apart !== null);
  const takes = document === null ? 0 : takenOutCount(document, takesOf(ways), LEVEL);
  return {
    looking: now === null,
    ...shutIn(ways, document),
    noWayUp: roofNamesOf(
      document,
      ways.flatMap((way) => (way.noWayUp && rows.some((row) => row.on === way.on) ? way.on : [])),
    ),
    opens: apart ? { kind: 'apart' } : takes > 0 ? { kind: 'take', count: takes } : null,
  };
}

/** The way shown, the place pressed and what stands round it, as the step reads them. */
export function usePanelsAround(input: {
  readonly here: boolean;
  readonly editable: boolean;
  readonly state: PanelsStepState;
  readonly document: StudioDocument | null;
  readonly ground: PanelGround | null;
  readonly rows: readonly PanelRow[];
  readonly kinds: readonly PanelKind[];
  readonly card: CardNow | null;
  readonly cardKind: PanelKind | null;
  readonly sun: SunYieldRead;
  readonly layouts: Pick<PanelLayouts, 'of' | 'version'>;
  readonly asked: PlaceAsked | null;
  readonly read: ReturnType<typeof useWhyWants>;
}) {
  const { state, document, rows, kinds, card, cardKind, sun, layouts, asked, read } = input;
  const showsWay = state.foot?.kind === 'way_up';
  // Where people come up is shown for the layout on offer; else the way is that of the design's rows.
  const onOffer = showsWay ? card : null;
  const offered = useMemo(
    () =>
      onOffer === null ? rows : onOffer.rows.map((row, i): PanelRow => ({ ...row, id: `${i}` })),
    [onOffer, rows],
  );
  const offeredKinds = useMemo(
    () => (onOffer === null || cardKind === null ? kinds : [cardKind]),
    [onOffer, cardKind, kinds],
  );
  const walks = input.here && input.editable && (showsWay || (card === null && rows.length > 0));
  const ways = usePanelWays(input.ground, offered, offeredKinds, walks);
  const perPanel = kwhPerPanelOf(asked?.kind.spec.watt ?? 0, sun.value?.kwhPerKwp ?? null);
  // biome-ignore lint/correctness/useExhaustiveDependencies: the layouts' version stands for their answers
  const now = useMemo(
    () => panelsPlaceOf({ state, document, asked, ways, perPanel, layoutOf: layouts.of, ...read }),
    [state, document, asked, read, ways.now, ways.last, perPanel, layouts.version],
  );
  const wayUp = useMemo(
    () => (showsWay ? wayUpOf(document, offered, ways.now) : null),
    [showsWay, document, offered, ways.now],
  );
  const walkway = state.foot?.kind === 'safety';
  const shown = showsWay || walkway || now.way !== null ? (ways.now ?? ways.last) : null;
  // The panels its button would take out are marked before it is pressed.
  const takes = now.way?.opens?.kind === 'take';
  const goes = useMemo(
    () => (takes ? goesOf(ways.last ?? [], rows) : NO_PANELS),
    [takes, ways.last, rows],
  );
  return { now, ways, wayUp, shown, goes, showsWay, adds: now.why?.adds ?? NO_DRAFTS };
}

const NO_DRAFTS: readonly RowDraft[] = [];
const NO_PANELS: PanelsOnOffer['goes'] = [];
