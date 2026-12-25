'use client';
import {
  type FormatPack,
  type RoofFacts,
  type RoofScene,
  type SteelStepEvent,
  type SteelWalk,
  type StudioDocument,
  type WalkCount,
  type WalkId,
  type WalkLookSite,
  type WalkSite,
  walkCountOf,
  walkEdgesOf,
  walkFaultsOf,
} from '@raylinea/domain';
import { roofsWorked, type SteelMade } from '@raylinea/domain/studio-kernel';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { PanelsCommit } from './panels-commit';
import { useSameData, useSameFields } from './same-data';
import { useStableMoves } from './stable-moves';
import { offersAskedOf, walkUpFactsOf } from './steel-walks-changes';
import {
  firstOfferShown,
  firstOfferStands,
  type WalksAt,
  walksGatesOf,
  walksWaitOn,
} from './steel-walks-gates';
import { type WalksLine, walksLineOf } from './steel-walks-line';
import { WALKS_PAGE_START, type WalksPage, walksMovesOf } from './steel-walks-moves';
import { pageStanding, type WalksMovesContext } from './steel-walks-page';
import { walkNumberOf } from './steel-walks-shown';
import { walkLoadsOf, walkLookSiteOf, walkSiteOf } from './steel-walks-site-of';
import { drawnDraftOf, snapOf } from './steel-walks-snap';
import type { WalkCounted, WalksDrawn, WalksScreen, WalksSheet } from './steel-walks-view';
import { useWalksViews, walksToLook } from './use-steel-walks-views';
import { useWalkOffers } from './use-walk-offers';

/**
 * The Structure step's walkways: offered from More, or by
 * themselves once with the first steel on a sheet, a cover, a fragile roof or tall frames; each one's
 * choices, drawn by hand, its ends and corners pulled; the line at the top. The roofs are read for them
 * only while they are needed.
 */

export interface WalksInput extends WalksAt {
  readonly dispatch: (event: SteelStepEvent) => void;
  readonly commit: PanelsCommit;
  /** A quiet write: the first offer put off is kept, never an Undo step. */
  readonly keep: WalksMovesContext['keep'];
  readonly formats: FormatPack;
  readonly scene: RoofScene;
  readonly latitude: number;
  readonly made: SteelMade | null;
}

/** The walkways' counts, each by its id, and their faults. */
function useWalkChecks(
  site: WalkSite | null,
  document: StudioDocument | null,
  facts: FormatPack['steel'],
) {
  const walks = document?.steel?.walks;
  const counts = useMemo(() => {
    const out = new Map<WalkId, WalkCount>();
    if (site === null) return out;
    const { build } = facts.walkway;
    const each = {
      build,
      sections: facts.sections,
      barM: facts.bar.m,
      screwsEach: facts.sheetRail.screws,
    };
    for (const walk of walks ?? [])
      out.set(walk.id, walkCountOf(walk, { ...each, legs: site.legs, guards: site.guards }));
    return out;
  }, [site, walks, facts]);
  const faults = useMemo(() => {
    if (site === null) return [];
    const { rule, build } = facts.walkway;
    return walkFaultsOf(walks ?? [], counts, {
      site,
      rule,
      build,
      headRoomM: facts.rules.headRoomM,
      clearM: facts.clearM.person,
    });
  }, [site, walks, counts, facts]);
  return { counts, faults };
}

/** The roofs as a walkway meets them, read only while the walkways need them (`document` given). */
function useWalkSite(
  document: StudioDocument | null,
  read: {
    readonly facts: RoofFacts;
    readonly latitude: number;
    readonly made: SteelMade | null;
    readonly steelFacts: FormatPack['steel'];
  },
): WalkSite | null {
  const { facts, latitude, made, steelFacts } = read;
  return useMemo(() => {
    if (document === null) return null;
    const worked = roofsWorked(document, facts, latitude);
    const tallLowM = steelFacts.walkway.build.tallLowM;
    return walkSiteOf({ document, facts, worked, made, edgeStrip: steelFacts.edgeStrip, tallLowM });
  }, [document, facts, latitude, made, steelFacts]);
}

/** How the roofs ask for walkways, read only while the first offer or a put-off one needs it. */
function useWalkLook(
  document: StudioDocument | null,
  facts: RoofFacts,
  steelFacts: FormatPack['steel'],
): WalkLookSite | null {
  const { tallLowM } = steelFacts.walkway.build;
  return useMemo(
    () => (document === null ? null : walkLookSiteOf({ document, facts, tallLowM })),
    [document, facts, tallLowM],
  );
}

/**
 * The roofs as the walkways read them, and the paths offered: how the roofs ask for walkways while the
 * first offer or a put-off one needs it; the whole site while the walkways' foot is open, a walkway
 * stands or the first offer stands by itself; the offers, in the worker, while they are asked for.
 */
function useWalkReads(input: WalksInput, gates: ReturnType<typeof walksGatesOf>) {
  const { document, facts, latitude, made, formats } = input;
  const steelFacts = formats.steel;
  const look = useWalkLook(gates.looked ? document : null, facts, steelFacts);
  // At rest the offers are worked out only where the first one may stand alone (a sheet, a cover, a
  // fragile roof, tall frames, tiles); on a floor to stand on they wait for the Walkways sheet.
  const firstStands = gates.firstAsked && firstOfferStands(look);
  const read = { facts, latitude, made, steelFacts };
  const site = useWalkSite(gates.needed || firstStands ? document : null, read);
  const asked = gates.sheetOffers || firstStands;
  const asking = useWalkOffers(asked ? site : null, steelFacts, document?.steel);
  return { look, site, ...asking };
}

/** The walkways' acts, made once, each reaching the newest render. */
function useWalkMoves(c: {
  readonly page: WalksPage;
  readonly setPage: (change: (page: WalksPage) => WalksPage) => void;
  readonly input: WalksInput;
  readonly site: WalkSite | null;
  readonly offered: WalksMovesContext['offered'];
  readonly footOpen: boolean;
  readonly line: WalksLine | null;
  readonly editable: boolean;
  readonly facts: FormatPack['steel'];
}) {
  const { site, facts, input } = c;
  const { document, scene } = input;
  const use = document?.steel?.use;
  const pulled = useRef<WalksPage['pulling']>(null);
  const snap = useMemo(
    () => (site === null ? null : snapOf(site, scene, document, facts, use)),
    [site, scene, document, facts, use],
  );
  return useStableMoves(
    walksMovesOf({
      ...{
        page: c.page,
        set: c.setPage,
        pulled,
        dispatch: input.dispatch,
        commit: input.commit,
        document,
        scene,
      },
      ...{
        facts,
        site,
        offered: c.offered,
        footOpen: c.footOpen,
        line: c.line,
        editable: c.editable,
      },
      keep: input.keep,
      drawnDraft: (on, points) =>
        site === null
          ? null
          : drawnDraftOf({ site, on, points, facts, use, walks: document?.steel?.walks ?? [] }),
      snapped: (on, at, before) => snap?.(on, at, before) ?? at,
    }),
  );
}

export function useSteelWalks(input: WalksInput): {
  readonly screen: WalksScreen;
  readonly drawn: WalksDrawn;
  readonly open: boolean;
  /** Each walkway's count, by its number, for Parts and the engineer's list. */
  readonly counted: readonly WalkCounted[];
  /** The kilos raised walkways put on their carrying legs' feet, by the leg's bar. */
  readonly loads: ReadonlyMap<number, number>;
} {
  const { editable, document, formats, scene, made } = input;
  const steelFacts = formats.steel;
  const [kept, setPage] = useState<WalksPage>(WALKS_PAGE_START);
  const walks = document?.steel?.walks ?? NO_WALKS;
  const page = useMemo(() => pageStanding(kept, walks), [kept, walks]);
  const gates = walksGatesOf(input, page);
  const { footOpen, atRest, firstAsked, held } = gates;
  // The foot opened from More starts at the list, or at the walkway a tap picked; it closes with it.
  useEffect(() => {
    setPage((now) => ({
      ...now,
      sheet: footOpen ? (now.sheet ?? { kind: 'offers' }) : null,
      all: false,
    }));
  }, [footOpen]);
  const read = useWalkReads(input, gates);
  const { look, site, offers: found, fresh, failed } = read;
  const offers = useMemo(
    () =>
      found === null || site === null
        ? found
        : offersAskedOf(found, page.raised, walkUpFactsOf(site, steelFacts, walks)),
    [found, site, page.raised, steelFacts, walks],
  );
  const firstShown = firstOfferShown(firstAsked, read, look);
  const sheet: WalksSheet | null = footOpen ? page.sheet : firstShown ? { kind: 'offers' } : null;
  const { counts, faults } = useWalkChecks(site, document, steelFacts);
  const lineOf = atRest && held && !firstShown;
  const line = useSameData(
    lineOf ? walksLineOf(walks, faults, steelFacts.bandsSource, page.hidden) : null,
  );
  const views = useWalksViews({
    ...{
      drawn: input.here || input.shown,
      sheet,
      page,
      document,
      scene,
      site,
      facts: steelFacts,
      offers,
      fresh,
      failed,
      counts,
      faults,
    },
    first: !footOpen,
  });
  const offered = sheet?.kind === 'offers' ? (offers?.offers ?? NO_OFFERS) : NO_OFFERS;
  const moves = useWalkMoves({
    ...{ page, setPage, input, site, offered, footOpen, line, editable, facts: steelFacts },
  });
  const later = gates.later && walksWaitOn(look);
  const waits = sheet?.kind === 'offers' && views.offersView === null;
  const screen = useSameFields<WalksScreen>({
    open: sheet,
    offers: views.offersView,
    waiting: waits ? (failed === null ? 'asking' : { failed }) : null,
    one: views.one,
    shape: views.shape,
    drawing: views.drawing,
    line,
    count: walks.length,
    toLook: walksToLook(faults),
    later,
    editable,
    moves,
  });
  const counted = useMemo(
    () =>
      walks.flatMap((walk): WalkCounted[] => {
        const count = counts.get(walk.id);
        if (count === undefined) return [];
        const { rule, build } = steelFacts.walkway;
        const edges = site === null ? [] : walkEdgesOf(walk, { site, rule, build });
        const lifeline = walk.wires !== undefined;
        return [{ number: walkNumberOf(walk.id), count, made: walk.made, lifeline, edges }];
      }),
    [walks, counts, site, steelFacts],
  );
  const loads = useMemo(
    () =>
      document === null || counts.size === 0
        ? NO_LOADS
        : walkLoadsOf(walks, counts, document, made),
    [walks, counts, document, made],
  );
  return { screen, drawn: views.drawn, open: sheet !== null, counted, loads };
}

const NO_WALKS: readonly SteelWalk[] = [];
const NO_LOADS: ReadonlyMap<number, number> = new Map();
const NO_OFFERS: WalksMovesContext['offered'] = [];
