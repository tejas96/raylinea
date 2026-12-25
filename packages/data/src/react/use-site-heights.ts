'use client';
import type { SiteDataWire, SkyPicturePiece } from '@raylinea/contracts';
import {
  automaticOf,
  type Coordinate,
  floorsSet,
  type History,
  historyAfter,
  historyWithSiteHeights,
  type LidarView,
  lineUpCleared,
  lineUpDragged,
  lineUpLifted,
  lineUpNudged,
  lineUpOf,
  pictureSwitched,
  type RoofFacts,
  roofsOn,
  SITE_DATA_GAPS,
  SITE_DATA_SOURCES,
  type SiteDataGap,
  type SiteDataSource,
  type SiteLineUp,
  type StudioDocument,
  siteFitOf,
  siteFitSaidOf,
  siteHeightOf,
  siteSayOf,
  sunFigureOf,
  sunlightKeyOf,
} from '@raylinea/domain';
import { useContext, useEffect, useMemo, useState } from 'react';
import { SiteReaderContext } from './site-readers';
import type { StudioSaveState } from './studio-save-queue';
import { useAutomaticLineUp } from './use-automatic-line-up';
import { useRoofsOff } from './use-roofs-off';
import { useSiteData } from './use-site-data';
import { useSiteLayers } from './use-site-layers';
import { useSiteSunReads } from './use-site-sun-reads';
import { useSiteSunlight } from './use-site-sunlight';
import type { StepsInHand } from './use-step-in-hand';
import { useStreetSunlight } from './use-street-sunlight';

/**
 * The site data, and each drawn roof at the height map's height, laid into every state of the
 * history. An opening that changed nothing never saves a read alone (a second copy open is
 * never refused); one that did saves the heights its change moved, read at the line-up in force.
 */
export function useSiteHeights(input: {
  readonly designId: string;
  readonly ready: boolean;
  readonly history: History<StudioDocument> | null;
  readonly latest: { current: History<StudioDocument> | null };
  readonly setHistory: (next: History<StudioDocument>) => void;
  readonly saving: StudioSaveState;
  /** The one queue that saves each change. */
  readonly queue: { readonly put: (document: StudioDocument) => void };
  readonly facts: RoofFacts;
  /** A person's change, saved; refused where the reader may not edit. */
  readonly change: (next: History<StudioDocument>) => void;
  /** The design as this opening read it. */
  readonly documentQuery: { readonly data?: { readonly document: StudioDocument } };
  readonly straightDown: boolean;
  /** The person may change the design: a pick of the picture is then saved. */
  readonly editable: boolean;
  /** The site's pin: the sun chart's place. */
  readonly pin: Coordinate | null;
  /**
   * The Google sky picture's pieces, read for the whole opening whichever picture shows: the
   * studio lines the map up with the sky picture the roofs were drawn on. `null` while read, `[]`
   * where there is none.
   */
  readonly plainSky: { readonly pieces: readonly SkyPicturePiece[] | null };
  /** LiDAR, on with its Sunlight look: the year's sunlight shows on the roofs. */
  readonly lidarView: Pick<LidarView, 'on' | 'look'>;
  /**
   * The step in hand (`useStepInHand`): from the Objects step on the things cast in the shade
   * model; the Roof step's sun is the roofs' as they were, with none of them (`stepShows`).
   */
  readonly steps: Pick<StepsInHand, 'withThings'>;
}) {
  const { history, latest, setHistory, facts } = input;
  const readers = useContext(SiteReaderContext);
  const document = history?.present ?? null;
  const [straight, setStraight] = useState<{
    readonly grid: SiteDataWire['straightDown'];
    readonly read: boolean;
  }>({ grid: null, read: false });
  const automaticRead = useAutomaticLineUp({
    document,
    sky: input.plainSky.pieces,
    straightDown: straight.grid,
    siteRead: straight.read,
    reader: readers.lineUp,
  });
  const automatic = automaticOf(automaticRead);
  // A drag of the map, in 2D or 3D, shows while the hand moves and is saved once it lifts: the
  // photo and the scan follow it, the roofs' height reads wait for the saved one.
  const [preview, setPreview] = useState<SiteLineUp | null>(null);
  const straightRoofs = useMemo(
    () => (document === null ? null : roofsOn(document, 'straight_down')),
    [document],
  );
  const site = useSiteData({
    designId: input.designId,
    ready: input.ready,
    // The map is read at each roof's straight-down place, the true one, whichever picture shows.
    roofs: straightRoofs,
    lineUp: document === null ? null : lineUpOf(document, automatic),
    saved: input.saving.kind === 'saved',
    reader: readers.roofs,
  });
  const grid = site.read.kind === 'ready' ? site.read.value.straightDown : null;
  const answered = site.read.kind === 'ready';
  useEffect(() => setStraight({ grid, read: answered }), [grid, answered]);
  useEffect(() => {
    if (history === null) return;
    const next = historyWithSiteHeights(history, site.reads, facts);
    if (next === history) return;
    setHistory(next);
    const changedHere = history.past.length > 0 || history.future.length > 0; // an Undo or Redo step
    const moved = next.present !== history.present && changedHere;
    if (input.editable && site.readsCurrent && moved) input.queue.put(next.present);
  }, [history, site.reads, site.readsCurrent, facts, setHistory, input.editable, input.queue]);
  const data = site.read.kind === 'ready' ? site.read.value : null;
  // Moved with the map by the line-up in force, as the roofs' reads are.
  const lineUp = useMemo(
    () => (document === null ? null : lineUpOf(document, automatic)),
    [document, automatic],
  );
  // The data the heights were made from, as saved before this opening: newer data says so once.
  const stampBefore = input.documentQuery.data?.document.site?.dataStamp;
  const say = useMemo(
    () =>
      document === null || data === null
        ? null
        : siteSayOf({
            document,
            source: isSource(data.source) ? data.source : 'none',
            dataOn: data.dataOn,
            gaps: data.gaps.filter(isGap),
            reads: site.reads,
            ...(stampBefore === undefined ? {} : { stampBefore }),
          }),
    [document, data, site.reads, stampBefore],
  );
  const { grids, layers, key } = useSiteLayers(data);
  // The drawn roofs where the map is lined up — their Straight-down places — as the shade model
  // reads them, with each roof's chart and its shade on a day: worked only once they are asked.
  const { pin } = input;
  const { withThings } = input.steps;
  const sunDocument = useMemo(
    // Nothing to leave out keeps the design as it is: the shade model is not built again.
    () =>
      withThings || document === null || (document.objects?.length ?? 0) === 0
        ? document
        : { ...document, objects: [] },
    [document, withThings],
  );
  const { sunRoofsOf, chartOf, shadeOf } = useSiteSunReads({
    ...{ document: sunDocument, straightRoofs, facts, lineUp, grids, data, pin },
  });
  const sunlightOn = input.lidarView.on && input.lidarView.look === 'sunlight';
  const asked = { on: sunlightOn, data, drawn: sunlightOn ? sunRoofsOf() : null, pin };
  const sunlight = useSiteSunlight({ ...asked, reader: readers.sunlight });
  const street = useStreetSunlight({ ...asked, grids, readers });
  // The key, once every roof cell is in (L21): it and the colours never move while cells come.
  const sunlightKey = useMemo(
    () =>
      street === null ? null : sunlightKeyOf(street.shares, street.rowsDone >= street.box.rows),
    [street],
  );
  const yieldPerKwp = data?.yieldPerKwp ?? null;
  const sunlightEnds = useMemo(
    () =>
      sunlightKey === null
        ? null
        : {
            low: sunFigureOf(sunlightKey.low, yieldPerKwp),
            high: sunFigureOf(sunlightKey.high, yieldPerKwp),
          },
    [sunlightKey, yieldPerKwp],
  );
  // Sunlight asked, and its roof cells still on their way: the key shows its unit and a loading mark.
  const sunlightComing = sunlightOn && (street === null || street.rowsDone < street.box.rows);
  const sunlightByPvgis = data?.skyShare !== undefined;
  // One object while what it shows and acts on stays: a slider elsewhere leaves the parts that
  // show the site as they were. Its moves read the newest design through `latest` as they run.
  const { change, straightDown, editable } = input;
  // The roofs the map reads off their buildings: the foot's line-up note says so.
  const roofsOff = useRoofsOff(document, site);
  const view = useMemo(() => {
    const edit = (made: (now: StudioDocument) => StudioDocument) => {
      const now = latest.current;
      if (now === null) return;
      // An edit that changes nothing (a tap on the map, a drag back where it began) is no change.
      const next = made(now.present);
      if (next !== now.present) change(historyAfter(now, next));
    };
    return {
      ...site,
      say,
      /** A floors chip: G, G+1, G+2 or G+3 on every roof on the ground. */
      setFloors: (floorsAbove: number) => edit((now) => floorsSet(now, floorsAbove, facts)),
      /** The data's own height for a roof, which Reset brings back; `null` with none. */
      heightOf: (design: StudioDocument, index: number) =>
        siteHeightOf(design, index, site.reads, facts),
      /** What the open sheet says of the map, for roof `roof` standing at `metres`. */
      fitOf: (roof: number, metres: number) => {
        const fit = document === null ? null : siteFitOf(document, roof, metres, site.reads, facts);
        return siteFitSaidOf(fit);
      },
      /**
       * The roofs the map reads off their buildings, by id: a line-up would bring them on. `null`
       * until the map has read the roofs once.
       */
      roofsOff,
      /** How far the map is moved onto the picture: what the map draws or casts follows it. */
      lineUp: lineUp ?? NO_SHIFT,
      /** The studio's own line-up; `null` where it found none, or has not yet. */
      automatic,
      /** The studio's own line-up as read: pending, found or none. */
      automaticRead,
      /** A drag of the map in hand, before it is saved; `null` with none. */
      preview,
      /** The line-up shown while a hand drags the map: the photo and the scan follow it. */
      shownLineUp: preview ?? lineUp ?? NO_SHIFT,
      /** A drag in hand shows this line-up; `null` when it lifts. */
      previewLineUp: setPreview,
      /** Every area's grids, as the height view draws them. */
      layers,
      /** The site data's grids, read once; `null` until the data comes. */
      grids,
      /** The Heights key's two ends, in metres above the ground; `null` with no heights. */
      key,
      /** Each roof's sunlight at its straight-down place, where LiDAR draws it; `null` until it comes. */
      sunlight,
      street,
      sunlightKey,
      sunlightEnds,
      sunlightComing,
      sunlightByPvgis,
      /** The sun chart seen from roof `roof` as drawn, at its Straight-down place (board G10). */
      sunChartOf: chartOf,
      /** Roof `roof`'s shade on a day, read over the whole roof; `null` with no deck on the map. */
      sunShadeOf: shadeOf,
      /** The person lines the map up: lifted, moved by an arrow's way or a drag, or back. */
      liftMap: (lift: number) => edit((now) => lineUpLifted(now, lift, automatic)),
      nudgeMap: (way: { east: number; north: number }, steps = 1) =>
        edit((now) => lineUpNudged(now, way, automatic, steps)),
      dragMap: (to: { east: number; north: number }) =>
        edit((now) => lineUpDragged(now, to, automatic)),
      mapBack: () => edit((now) => lineUpCleared(now, automatic)),
      /** The straight-down photo shows, and the site data it is read from has not answered yet. */
      photoWaits: straightDown && !site.photoSettled,
      /** Google's straight-down picture shows; it is a sky picture of Google's. */
      straightDown,
      /** Google gave a straight-down picture for the site: the one a line-up is made on. */
      hasStraightDown: grid !== null,
      /** The straight-down picture picked, or the sky picture: each roof at its place there. */
      showStraightDown: (on: boolean) => {
        if (!editable) return;
        edit((now) => pictureSwitched(now, on ? 'straight_down' : 'sky'));
      },
    };
  }, [
    site,
    say,
    facts,
    document,
    roofsOff,
    lineUp,
    automatic,
    automaticRead,
    preview,
    layers,
    grids,
    key,
    sunlight,
    street,
    sunlightKey,
    sunlightEnds,
    sunlightComing,
    sunlightByPvgis,
    chartOf,
    shadeOf,
    latest,
    change,
    straightDown,
    grid,
    editable,
  ]);
  return view;
}

/** The map as it came: not moved onto the picture. */
const NO_SHIFT: SiteLineUp = { east: 0, north: 0, lift: 0 };
const isSource = (name: string): name is SiteDataSource =>
  (SITE_DATA_SOURCES as readonly string[]).includes(name);
const isGap = (name: string): name is SiteDataGap =>
  (SITE_DATA_GAPS as readonly string[]).includes(name);
