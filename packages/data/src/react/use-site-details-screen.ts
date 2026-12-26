'use client';
import type { DesignDetail } from '@raylinea/contracts';
import {
  type Coordinate,
  type DesignMount,
  type FormatPack,
  operatorsForArea,
  packLabel,
  pinFixed,
  pinText,
  type Read,
  readCoordinatePair,
  type SiteForm,
  type SiteFormEvent,
  type SiteLocationMode,
  type SiteSeen,
  type SupplyPhase,
  sitePinMoved,
  siteSaveOf,
  type UiLanguage,
} from '@raylinea/domain';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useInsertionEffect, useRef, useState } from 'react';
import { queryKeys } from '../cache/keys';
import { isGone } from '../errors/errors';
import { useAction } from './action';
import { useRepositories } from './context';
import { recordReadOf } from './read';
import { type LeaveAsk, useLeaveAsk } from './use-leave-ask';
import {
  type RoofsOffSiteAsk,
  type SiteSaveFailure,
  siteSaveFailureOf,
  useRoofsOffSite,
} from './use-roofs-off-site';
import { useSiteForm } from './use-site-form';
import { type SiteMapHeld, useSiteMapLoad } from './use-site-map-load';
import { type SitePlaceSearchState, useSitePlaceSearch } from './use-site-place-search';
import { useTenantId } from './use-tenant-id';

export type { SitePlaceSearchState } from './use-site-place-search';

/** Where Site details leads once the design starts. */
export interface SiteDetailsMoves {
  toDesign(designId: string): void;
}

export interface SiteDetailsShown {
  /** The design as read: who it is for, and whether the reader may change it. */
  readonly detail: DesignDetail;
  readonly form: SiteForm;
  /** The market's states, each by its name in the reader's language. */
  readonly areas: readonly { readonly code: string; readonly name: string }[];
  /** The operators of the picked state, as the market's directory lists them. */
  readonly operators: readonly string[];
  readonly search: SitePlaceSearchState;
  /** The pin as one line, or `null` while none stands. */
  readonly pin: string | null;
  readonly pinMoved: boolean;
  /**
   * The design had its place when the form opened: the form changes a started design's site, its
   * save goes back to the design, and so does Cancel.
   */
  readonly started: boolean;
  /** The pin stands where the design keeps what is drawn, on its house (`pinFixed`). */
  readonly drawingStays: boolean;
}

/** The design read — never empty — or `unavailable` where nothing is there for this reader (`isGone`). */
export type SiteDetailsRead =
  | Exclude<Read<SiteDetailsShown>, { readonly kind: 'empty' }>
  | { readonly kind: 'unavailable' };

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
    area(code: string): void;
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
};

const samePoint = (left: Coordinate | null, right: Coordinate | null): boolean =>
  left?.latitude === right?.latitude && left?.longitude === right?.longitude;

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
  const { map, showAgain } = useSiteMapLoad({
    now: () => held.now()?.pin ?? null,
    put: (point) => held.step({ kind: 'pin-moved', point }),
  });
  /** A map move came while the save was out and was refused: the map is told the pin again after. */
  const dropped = useRef(false);
  /** The form as it was sent, and the design whose save has landed and whose page is still to open. */
  const sent = useRef<SiteForm | null>(null);
  const [savedFor, setSavedFor] = useState<string | null>(null);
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
  // A save that ends with a refused map move behind it: the map rests where it was left, off the pin.
  const saving = save.pending;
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
  /** A point the person gave becomes the pin; the search is then asked what lies there. */
  const pointGiven = (event: SiteFormEvent) => {
    const before = held.now()?.pin ?? null;
    const pin = held.step(event)?.pin ?? null;
    if (pin === null || samePoint(before, pin)) return;
    void search.at(pin).then((place) => {
      // Used only while that very point still stands.
      if (place !== null && samePoint(held.now()?.pin ?? null, pin)) {
        held.step({ kind: 'point-located', place });
      }
    });
  };

  return {
    read: readOf(query, held.form, search.state, formats, language, started === true),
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
      readCoordinates: () => pointGiven({ kind: 'coordinates-read' }),
      paste: (text) => {
        const point = readCoordinatePair(text);
        if (point === null) return false;
        pointGiven({ kind: 'coordinates-pasted', point });
        return true;
      },
      // A map still settling while the save is out moves nothing: the pin that was sent is the pin.
      movePin: (point) => {
        if (save.isOut()) dropped.current = true;
        else typed({ kind: 'pin-moved', point });
      },
      putBack: () => typed({ kind: 'pin-reset' }),
      area: (code) => typed({ kind: 'area-picked', area: code }),
      operator: (operator) => typed({ kind: 'operator-picked', operator }),
      phase: (phase) => typed({ kind: 'phase-picked', phase }),
      load: (load) => typed({ kind: 'load-typed', load }),
    },
    map,
    start: () => {
      if (save.isOut()) return;
      // On touch the press can land while the pair still holds the caret, before the fields were
      // read on leaving them: the typed numbers are read first, so they are what is saved.
      if (held.now()?.mode === 'coordinates') held.step({ kind: 'coordinates-read' });
      held.step({ kind: 'load-read' });
      const form = held.now();
      const seen = held.seen();
      const body = form === null ? null : siteSaveOf(form);
      if (form === null || body === null || seen === null) return;
      sent.current = form;
      void save.run({ ...body, seen });
    },
    saving: save.pending,
    failure: siteSaveFailureOf(save.failure),
    changed: held.changed,
    leave,
    roofsOffSite: roofsOffSite.ask,
  };
}

/** The screen's read: the design's own, with the form over it once the first read opened one. */
function readOf(
  query: Parameters<typeof recordReadOf<DesignDetail>>[0],
  form: SiteForm | null,
  search: SitePlaceSearchState,
  formats: FormatPack,
  language: UiLanguage,
  started: boolean,
): SiteDetailsRead {
  /* Gone wins over a design already shown: a lead moved away leaves nothing this reader may see. */
  if (isGone(query.error)) return { kind: 'unavailable' };
  const answer = recordReadOf(query);
  if (answer.kind !== 'ready') return answer;
  if (form === null) return { kind: 'loading' };
  const { pin: kept } = answer.value.site;
  return {
    kind: 'ready',
    value: {
      detail: answer.value,
      form,
      areas: formats.areas.map((area) => ({
        code: area.code,
        name: packLabel(area.name, language),
      })),
      operators: form.area === null ? [] : operatorsForArea(formats.utilities, form.area.area),
      search,
      pin: form.pin === null ? null : pinText(form.pin),
      pinMoved: sitePinMoved(form),
      started,
      drawingStays: kept !== null && form.pin !== null && pinFixed(kept, form.pin),
    },
  };
}
