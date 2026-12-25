'use client';
import {
  type GroundPoint,
  type RoofScene,
  STEEL_WALK_POINTS_MAX,
  type SteelMarketFacts,
  type SteelWalk,
  type StudioDocument,
  type WalkCount,
  type WalkFault,
  type WalkId,
  type WalkOffers,
  type WalkSite,
  walkLengthOf,
  walkToRight,
} from '@raylinea/domain';
import { useMemo } from 'react';
import { walksDrawnOf } from './steel-walks-drawn';
import type { WalksPage } from './steel-walks-page';
import { offersViewOf, oneViewOf, shapeViewOf } from './steel-walks-shown';
import { drawnDraftOf, walkRoomOf, walkWheresOf } from './steel-walks-snap';
import { NO_WALKS_DRAWN, type WalksSheet } from './steel-walks-view';
import { useWalksReach } from './use-walks-reach';

/** How many walkways have a fault to put right. */
export const walksToLook = (faults: readonly WalkFault[]): number =>
  new Set(faults.filter(walkToRight).map(({ walk }) => walk)).size;

/**
 * What the walkways show: the list offered, one walkway's sheet, its shape, a walkway
 * being drawn, and what the scene draws — the walkway in hand as it is pulled, before it is let go.
 */
export function useWalksViews(input: {
  /** The walkways are drawn: in their own step, and in the one that draws them as they stand. */
  readonly drawn: boolean;
  readonly sheet: WalksSheet | null;
  readonly page: WalksPage;
  readonly document: StudioDocument | null;
  readonly scene: RoofScene;
  readonly site: WalkSite | null;
  readonly facts: SteelMarketFacts;
  readonly offers: WalkOffers | null;
  /** The offers answer the walkways as they stand now; else a list of a moment before stands. */
  readonly fresh: boolean;
  /** The newest ask could not be worked out: *Try again*; `null` otherwise. */
  readonly failed: (() => void) | null;
  readonly counts: ReadonlyMap<WalkId, WalkCount>;
  readonly faults: readonly WalkFault[];
  /** Offered by itself with the first steel, not opened from More. */
  readonly first: boolean;
}) {
  const { sheet, page, document, scene, site, facts, offers, fresh, failed } = input;
  const { counts, faults, first } = input;
  const walks = document?.steel?.walks ?? NO_WALKS;
  const use = document?.steel?.use;
  const inHand =
    sheet?.kind === 'one' || sheet?.kind === 'shape'
      ? walks.find((one) => one.id === sheet.walk)
      : undefined;
  const shownWalks = useMemo(() => {
    const { pulling } = page;
    if (pulling === null || inHand === undefined) return walks;
    return walks.map((walk) =>
      walk.id === inHand.id
        ? { ...walk, line: walk.line.map((at, i) => (i === pulling.index ? pulling.to : at)) }
        : walk,
    );
  }, [walks, page, inHand]);

  // Where each walkway runs, as it was offered: worked out only while a sheet names them.
  const named = sheet?.kind === 'offers' || sheet?.kind === 'one';
  const where = useMemo(
    () => (site === null || !named ? null : walkWheresOf(walks, site, walkRoomOf(facts, use))),
    [site, named, walks, facts, use],
  );
  const reach = useWalksReach(
    sheet?.kind === 'offers' ? offers : null,
    { site, walks, reachM: facts.cleaningReachM },
    page.unticked,
  );
  const offersView = useMemo(
    () =>
      offers === null || site === null || where === null || sheet?.kind !== 'offers'
        ? null
        : offersViewOf({
            offers,
            site,
            facts,
            use,
            unticked: page.unticked,
            raised: page.raised,
            first,
            walks,
            where,
            faults,
            reach,
            refreshing: !fresh,
            failed,
          }),
    [
      offers,
      site,
      where,
      sheet,
      facts,
      use,
      page.unticked,
      page.raised,
      first,
      walks,
      faults,
      reach,
      fresh,
      failed,
    ],
  );
  const one = useMemo(() => {
    const count = inHand === undefined ? undefined : counts.get(inHand.id);
    if (sheet?.kind !== 'one' || inHand === undefined || site === null || count === undefined)
      return null;
    if (where === null) return null;
    return oneViewOf({
      ...{ walk: inHand, walks, site, facts, headRoomM: facts.rules.headRoomM, count, faults },
      where: where(inHand),
      all: page.all,
    });
  }, [sheet, inHand, site, where, counts, walks, facts, faults, page.all]);
  const shape = useMemo(
    () =>
      sheet?.kind !== 'shape' || inHand === undefined
        ? null
        : shapeViewOf({
            walk: inHand,
            walks,
            at: page.at,
            cut: page.cut,
            splitting: page.splitting,
            canAdd: inHand.line.length < STEEL_WALK_POINTS_MAX,
          }),
    [sheet, inHand, walks, page.at, page.cut, page.splitting],
  );
  const { draft } = page;
  const drawing = useMemo(
    () =>
      sheet?.kind === 'draw'
        ? {
            points: draft?.points.length ?? 0,
            lengthM: walkLengthOf(draft?.points ?? NO_POINTS),
            elsewhere: draft?.elsewhere ?? false,
          }
        : null,
    [sheet, draft],
  );
  const ticked = useMemo(
    () =>
      offersView === null || offers === null
        ? []
        : offers.offers.filter((one) => !page.unticked.has(one.key)),
    [offersView, offers, page.unticked],
  );
  // From its second point a walkway being drawn shows as the glass of a path offered (`K01`): the one
  // *Add it* would make, so the line between the taps is seen before it is added.
  const shownOffers = useMemo(() => {
    const points = sheet?.kind === 'draw' ? (draft?.points ?? NO_POINTS) : NO_POINTS;
    const made =
      draft === null || site === null || points.length < 2
        ? null
        : drawnDraftOf({ site, on: draft.on, points, facts, use, walks });
    return made === null ? ticked : [...ticked, { key: DRAWING_KEY, draft: made }];
  }, [ticked, sheet, draft, site, facts, use, walks]);
  const drawn = useMemo(() => {
    if (!input.drawn || document === null || site === null) return NO_WALKS_DRAWN;
    const shaping =
      sheet?.kind === 'shape' && inHand !== undefined
        ? shownWalks.find((walk) => walk.id === inHand.id)
        : undefined;
    return walksDrawnOf({
      ...{ document, scene, site, facts, walks: shownWalks, offers: shownOffers },
      picked: inHand?.id ?? null,
      shaping: shaping ?? null,
      draft: sheet?.kind === 'draw' ? draft : null,
      cut: shaping === undefined ? null : page.cut,
    });
  }, [
    input.drawn,
    document,
    site,
    scene,
    facts,
    shownWalks,
    shownOffers,
    inHand,
    sheet,
    draft,
    page.cut,
  ]);
  return { offersView, one, shape, drawing, drawn };
}

const NO_WALKS: readonly SteelWalk[] = [];
const NO_POINTS: readonly GroundPoint[] = [];
/** The walkway being drawn, among the paths offered: no offer's key is this. */
const DRAWING_KEY = 'drawing';
