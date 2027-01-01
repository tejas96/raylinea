'use client';
import {
  type Coordinate,
  type DesignMount,
  type FormatPack,
  readCoordinatePair,
  type SiteForm,
  type SiteFormEvent,
  type SiteLocationMode,
  type SiteSeen,
  type SupplyPhase,
  siteSaveOf,
  type UiLanguage,
} from '@raylinea/domain';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useInsertionEffect, useRef, useState } from 'react';
import { queryKeys } from '../cache/keys';
import { useAction } from './action';
import { useRepositories } from './context';
import { type SiteDetailsRead, siteDetailsReadOf } from './site-details-read';
import { type LeaveAsk, useLeaveAsk } from './use-leave-ask';
import { useMovedPlaceAnswer } from './use-moved-place';
import { usePointGiven } from './use-point-given';
import {
  type RoofsOffSiteAsk,
  type SiteSaveFailure,
  siteSaveFailureOf,
  useRoofsOffSite,
} from './use-roofs-off-site';
import { useSiteForm } from './use-site-form';
import { type SiteMapHeld, useSiteMapLoad } from './use-site-map-load';
import { useSitePlaceSearch } from './use-site-place-search';
import { useTenantId } from './use-tenant-id';

export type { SiteDetailsRead, SiteDetailsShown } from './site-details-read';
export type { SitePlaceSearchState } from './use-site-place-search';

/** Where Site details leads once the design starts. */
export interface SiteDetailsMoves {
  toDesign(designId: string): void;
}

export interface SiteDetailsScreen {
  readonly read: SiteDetailsRead;
  readonly acts: {
    name(name: string): void;
    mount(mount: DesignMount): void;
    mode(mode: SiteLocationMode): void;
    address(address: string): void;
    pickPlace(placeId: string): void;
    latitude(latitude: string): void;
    longitude(longitude: string): void;
    /** The two numbers read together: on Enter, or when the caret leaves the pair. */
    readCoordinates(): void;
    /** A pasted text; `true` when it was a pair of coordinates and was used. */
    paste(text: string): boolean;
    /** The map came to rest: its centre is the pin. */
    movePin(point: Coordinate): void;
    putBack(): void;
    /** The pin goes to the place the product sent; the person looks, then saves. */
    toNewPlace(): void;
    /** The site stays where it is, which is saved at once. */
    keepPlace(): void;
    area(code: string): void;
    district(district: string): void;
    operator(operator: string): void;
    phase(phase: SupplyPhase): void;
    load(load: string): void;
  };
  readonly map: SiteMapHeld;
  /** *Start design*: the site is saved and the design opens. */
  start(): void;
  readonly saving: boolean;
  readonly failure: SiteSaveFailure | null;
  /** A fact of the form differs from what the site holds: leaving asks first. */
  readonly changed: boolean;
  /** *Leave without saving?* — the platform holds the move and hands it here. */
  readonly leave: LeaveAsk;
  /** The pin moved to another site, which leaves the drawn roofs behind: asked before they go. */
  readonly roofsOffSite: RoofsOffSiteAsk;
}

/** What one press of *Start design* sends: the form, and whether the roofs may go. */
type SiteSaveBody = NonNullable<ReturnType<typeof siteSaveOf>> & {
  readonly seen: SiteSeen;
  readonly removeRoofs?: true;
  /** The place the product moved the site to, where the person answered it. */
  readonly answersMove?: Coordinate;
};

/**
 * Site details, the web's and the phone's alike: the design read, the
 * form over it — every decision domain's `siteFormStep` — the address search, the place a
 * suggestion or a typed point names, and the save that starts the design.
 */
export function useSiteDetailsScreen(
  designId: string,
  market: { readonly formats: FormatPack; readonly language: UiLanguage },
  moves: SiteDetailsMoves,
): SiteDetailsScreen {
  const repositories = useRepositories();
  const queryClient = useQueryClient();
  const tenantId = useTenantId();
  const { formats, language } = market;
  const key = queryKeys.studio.design(tenantId, designId);
  const query = useQuery({
    queryKey: key,
    queryFn: ({ signal }) => repositories.studio.design(designId, signal),
    enabled: tenantId !== '',
  });
  const held = useSiteForm(designId, query.data, formats.utilities);
  const search = useSitePlaceSearch(held.form);
  const point = usePointGiven(held, search.at);
  const { map, showAgain } = useSiteMapLoad({
    now: () => held.now()?.pin ?? null,
    put: (point) => held.step({ kind: 'pin-moved', point }),
  });
  /** A map move came while the save was out and was refused: the map is told the pin again after. */
  const dropped = useRef(false);
  /** The form as it was sent, and the design whose save has landed and whose page is still to open. */
  const sent = useRef<SiteForm | null>(null);
  const [savedFor, setSavedFor] = useState<string | null>(null);
  const moved = useMovedPlaceAnswer(query.data?.subject.movedPin);
  const leave = useLeaveAsk(held.discard);
  const toDesign = useRef(moves.toDesign);
  useInsertionEffect(() => {
    toDesign.current = moves.toDesign;
  });
  /* Read once, from the first answer: a save that sets the first pin must not turn the form into a change. */
  const [started, setStarted] = useState<boolean | null>(null);
  if (started === null && query.data !== undefined) {
    setStarted(query.data.site.pin !== null);
  }

  // The save held back for roofs left behind, sent again once the person agrees.
  const roofsOffSite = useRoofsOffSite<SiteSaveBody>((agreed) => {
    if (!save.isOut()) void save.run(agreed);
  });
  const save = useAction(
    (body: SiteSaveBody) =>
      repositories.studio.saveSite(designId, { ...body, capturedAt: new Date().toISOString() }),
    {
      onDone: async (saved) => {
        if (sent.current !== null) held.saved(sent.current, saved);
        queryClient.setQueryData(key, saved);
        const { leadId } = saved.subject;
        await queryClient.invalidateQueries({ queryKey: queryKeys.crm.lead(tenantId, leadId) });
        await queryClient.invalidateQueries({
          queryKey: queryKeys.studio.leadDesigns(tenantId, leadId),
        });
        // The Proposals page orders a design by its last change and names who made it.
        await queryClient.invalidateQueries({ queryKey: queryKeys.proposals.lists(tenantId) });
        setSavedFor(designId);
      },
      onFailed: (failure, body) => {
        // The site is read again: someone saved it since the form read it, or this save landed and
        // only its answer was lost. The form moves onto the newer read, and the next press stands on it.
        void queryClient.invalidateQueries({ queryKey: key });
        roofsOffSite.failed(failure, body);
      },
    },
  );
  const start = useAction(async () => {
    if (save.isOut()) return;
    // On touch the press can land while the pair still holds the caret, before the fields were
    // read on leaving them: the typed numbers are read first, so they are what is saved.
    if (held.now()?.mode === 'coordinates') point.given({ kind: 'coordinates-read' });
    if (!(await point.answered())) return;
    held.step({ kind: 'load-read' });
    const form = held.now();
    const seen = held.seen();
    const body = form === null ? null : siteSaveOf(form);
    if (form === null || body === null || seen === null) return;
    sent.current = form;
    const answersMove = moved.answered();
    await save.run({ ...body, seen, ...(answersMove === null ? {} : { answersMove }) });
  });
  // A save that ends with a refused map move behind it: the map rests where it was left, off the pin.
  const saving = start.pending || save.pending;
  useEffect(() => {
    if (saving || !dropped.current) return;
    dropped.current = false;
    showAgain();
  }, [saving, showAgain]);
  // The design opens from the render that already knows the form is saved: a leave guard fed by
  // `changed` in the same press would hold the move and ask about a save that had just landed.
  useEffect(() => {
    if (savedFor === null) return;
    setSavedFor(null);
    toDesign.current(savedFor);
  }, [savedFor]);

  const typed = (event: SiteFormEvent) => {
    search.typedAgain();
    held.step(event);
  };

  return {
    read: siteDetailsReadOf(query, held.form, search.state, formats, language, {
      started: started === true,
      placeMoved: moved.waits,
    }),
    acts: {
      name: (name) => typed({ kind: 'name-typed', name }),
      mount: (mount) => typed({ kind: 'mount-picked', mount }),
      mode: (mode) => typed({ kind: 'mode-picked', mode }),
      address: (address) => typed({ kind: 'address-typed', address }),
      pickPlace: (placeId) => {
        void search.pick(placeId).then((place) => {
          if (place !== null) held.step({ kind: 'place-found', place });
        });
      },
      latitude: (latitude) => typed({ kind: 'coordinates-typed', latitude }),
      longitude: (longitude) => typed({ kind: 'coordinates-typed', longitude }),
      readCoordinates: () => point.given({ kind: 'coordinates-read' }),
      paste: (text) => {
        const pair = readCoordinatePair(text);
        if (pair === null) return false;
        point.given({ kind: 'coordinates-pasted', point: pair });
        return true;
      },
      // A map still settling while the save is out moves nothing: the pin that was sent is the pin.
      movePin: (to) => {
        if (start.isOut() || save.isOut()) dropped.current = true;
        else typed({ kind: 'pin-moved', point: to });
      },
      putBack: () => typed({ kind: 'pin-reset' }),
      toNewPlace: () => {
        const place = moved.answer();
        if (place !== null) point.given({ kind: 'coordinates-pasted', point: place });
      },
      keepPlace: () => {
        moved.answer();
        void start.run(undefined);
      },
      area: (code) => typed({ kind: 'area-picked', area: code }),
      district: (district) => typed({ kind: 'district-picked', district }),
      operator: (operator) => typed({ kind: 'operator-picked', operator }),
      phase: (phase) => typed({ kind: 'phase-picked', phase }),
      load: (load) => typed({ kind: 'load-typed', load }),
    },
    map,
    start: () => void start.run(undefined),
    saving,
    failure: siteSaveFailureOf(save.failure),
    changed: held.changed,
    leave,
    roofsOffSite: roofsOffSite.ask,
  };
}
