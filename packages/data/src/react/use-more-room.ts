'use client';
import {
  isWaterTank,
  kwBeside,
  kwpShown,
  MORE_ROOMS,
  type MoreRoom,
  objectKindOf,
  objectsOf,
  type PanelLayout,
  type PanelMarketFacts,
  type RoofChoice,
  type RoofFacts,
  type RoofScene,
  type RowDraft,
  type StudioDocument,
} from '@raylinea/domain';
import {
  levelsAbove,
  onLowFrame,
  type RoofAsk,
  roofsWorked,
  standsUnderRow,
} from '@raylinea/domain/studio-kernel';
import { useMemo } from 'react';
import { quadsOf } from './panel-card-plan';
import { energyOf, groundsOf } from './panel-card-tiles';
import type { MoreRoomTile, MoreRoomView } from './panel-place-view';
import type { RoofChoices } from './panels-asks';
import type { CardAsks } from './use-card-asks';
import { type LayoutRead, type LayoutWanted, layoutWanted } from './use-panel-layouts';

/**
 * *Make more room?*: past the end of the slider, each way to fit more panels is
 * laid for real, so its picture's count is what its yes places. One that gives nothing is not shown.
 */

/** A way to make room, as the maths is asked for it and as the design keeps its choice. */
export interface MoreAsk {
  readonly key: MoreRoom;
  readonly wanted: LayoutWanted;
  readonly choices: RoofChoices;
}

const NO_WAYS: readonly MoreAsk[] = [];
const PERCENT = 100;

/** What one way asks of a roof; `null` where that roof has nothing to gain by it. */
type Change = { readonly ask: Partial<RoofAsk>; readonly choice: RoofChoice } | null;

const wayOf = (key: MoreRoom, changeOf: (ask: RoofAsk) => Change, asks: CardAsks): MoreAsk[] => {
  const changes = asks.asks.map((ask) => ({ ask, change: changeOf(ask) }));
  if (asks.kind === null || changes.every(({ change }) => change === null)) return [];
  const choices = changes.flatMap(({ ask, change }) =>
    change === null ? [] : [[ask.on, change.choice] as const],
  );
  return [
    {
      key,
      wanted: layoutWanted(
        asks.kind,
        changes.map(({ ask, change }) => ({ ...ask, ...change?.ask })),
      ),
      choices: Object.fromEntries(choices),
    },
  ];
};

/** The ways worth a try on the roofs of the card, the free ones first. */
export function useMoreRoom(input: {
  /** The slider stands at its end, or the ways are open. */
  readonly open: boolean;
  readonly asks: CardAsks;
  readonly document: StudioDocument | null;
  readonly scene: RoofScene;
  readonly roofFacts: RoofFacts;
  readonly facts: PanelMarketFacts;
  readonly latitude: number;
}): readonly MoreAsk[] {
  const { open, asks, document, scene, roofFacts, facts, latitude } = input;
  return useMemo(() => {
    if (!open || document === null) return NO_WAYS;
    const roofOf = (ask: RoofAsk) => document.roofs.find(({ id }) => id === ask.on);
    const flat = new Set(
      asks.roofs.filter((roof) => !roof.sloped && roof.hold !== null).map(({ roof }) => roof.id),
    );
    const high = new Set(
      asks.roofs.filter(({ hold }) => hold === 'walk_under').map(({ roof }) => roof.id),
    );
    const worked = roofsWorked(document, roofFacts, latitude);
    const above = levelsAbove({ document, scene, panel: facts, worked });
    const stands = objectsOf(document).filter((object) =>
      standsUnderRow(objectKindOf(object.kind)),
    );
    const change: Record<MoreRoom, (ask: RoofAsk) => Change> = {
      measure: (ask) =>
        roofOf(ask)?.edges.includes('traced') === true
          ? { ask: { measured: true }, choice: {} }
          : null,
      shady: (ask) =>
        ask.shady === true ? null : { ask: { shady: true }, choice: { shady: true } },
      over: (ask) =>
        ask.over !== true &&
        flat.has(ask.on) &&
        !high.has(ask.on) &&
        stands.some((object) => object.on === ask.on)
          ? { ask: { over: true }, choice: { over: true } }
          : null,
      level: (ask) => {
        const levelWith = above.get(ask.on);
        if (levelWith === undefined || ask.levelWith !== undefined || high.has(ask.on)) return null;
        return { ask: { levelWith }, choice: { levelWith } };
      },
    };
    return MORE_ROOMS.flatMap((key) => wayOf(key, change[key], asks));
  }, [open, asks, document, scene, roofFacts, facts, latitude]);
}

/** A way that gives more panels than fit now, with its layout. */
export interface MoreGains extends MoreAsk {
  readonly layout: PanelLayout;
  readonly adds: number;
}

/** The ways that are known to give more, in their order. */
export function moreGainsOf(
  ways: readonly MoreAsk[],
  fits: number,
  layoutOf: (wanted: LayoutWanted) => LayoutRead,
): readonly MoreGains[] {
  return ways.flatMap((way): MoreGains[] => {
    const layout = layoutOf(way.wanted);
    if (typeof layout === 'string') return [];
    const adds = layout.order.length - fits;
    return adds > 0 ? [{ ...way, layout, adds }] : [];
  });
}

/** Rows that stand this much higher than the lowest are the raised ones, in metres. */
const RAISED_M = 0.05;

/** The raised rows of a way that raises some; with none raised, all of them. */
function raisedIn(rows: readonly RowDraft[]): (row: RowDraft) => boolean {
  const low = Math.min(...rows.map((row) => row.low.metres));
  const raised = rows.some((row) => row.low.metres > low + RAISED_M);
  return (row) => !raised || row.low.metres > low + RAISED_M;
}

export function moreRoomOf(input: {
  readonly gains: readonly MoreGains[];
  readonly pick: MoreRoom | null;
  readonly fits: number;
  readonly watt: number;
  /** The kW of the rows that stay, whose panel may be another. */
  readonly offKw: number;
  readonly perPanel: number | null;
  readonly document: StudioDocument;
}): { readonly view: MoreRoomView; readonly picked: MoreGains } | null {
  const { gains, pick, fits, watt, offKw, perPanel, document } = input;
  const picked = gains.find(({ key }) => key === pick) ?? gains[0];
  if (picked === undefined) return null;
  const under = objectsOf(document).filter((object) => standsUnderRow(objectKindOf(object.kind)));
  const tanks = under.every((object) => isWaterTank(objectKindOf(object.kind)));
  const tiles = gains.map(({ key, adds, layout, wanted }): MoreRoomTile => {
    const isRaised = raisedIn(layout.rows);
    const grounds = groundsOf(layout);
    const { spec } = wanted.kind;
    return {
      ...{ key, adds, tanks, picked: key === picked.key },
      panels: quadsOf(layout.rows.filter(isRaised), grounds, spec),
      others: quadsOf(
        layout.rows.filter((row) => !isRaised(row)),
        grounds,
        spec,
      ),
      sunPercent: Math.floor(layout.leastSun * PERCENT),
      sameFrame: RAISES_NONE.has(key) && layout.rows.some(({ hold }) => onLowFrame(hold)),
    };
  });
  const count = picked.layout.order.length;
  return {
    picked,
    view: {
      now: fits,
      tiles,
      picked: {
        ...{ key: picked.key, count },
        kwp: kwpShown(kwBeside(count, watt, offKw)),
        kwh: energyOf(picked.layout, count, perPanel),
      },
    },
  };
}

/** The ways that lay more panels and raise no row. */
const RAISES_NONE: ReadonlySet<MoreRoom> = new Set(['measure', 'shady']);
