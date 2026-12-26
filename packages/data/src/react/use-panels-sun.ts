'use client';
import {
  type GroundUnderRow,
  type ModelPoint,
  matesTaken,
  objectSpotAt,
  type PanelMarketFacts,
  type PanelPlaces,
  type PanelsStepEvent,
  type PanelsStepState,
  panelsInRows,
  panelsOf,
  panelsTakenOut,
  type RoofScene,
  type SightAt,
  type StudioDocument,
  SUN_RAMP_FROM,
  type SunSpot,
  sunOnRamp,
} from '@raylinea/domain';
import {
  leastShareOf,
  type RoofSunMap,
  roofSunAt,
  rowSurfaceOf,
  underSun,
} from '@raylinea/domain/studio-kernel';
import { useContext, useEffect, useMemo, useState } from 'react';
import { aKey } from '../client/creation-key';
import { panelHitOf } from './panel-hit';
import { byRow } from './panel-marks';
import type { PanelRowShown } from './panel-row-shown';
import type { PanelsCommit } from './panels-commit';
import type { PanelsSunDrawn, PanelsSunView, RoofSunDrawn, SunMoves } from './panels-sun-view';
import { SiteReaderContext } from './site-readers';
import type { PanelGround } from './use-panel-design';
import type { PanelSuns } from './use-panel-suns';

/**
 * Sun on each panel: how much of its sun each one keeps, a limit a
 * person sets, the panels under it marked, and one yes that takes them out; or the whole roof's sun.
 */

const PERCENT = 100;
const NO_PLACES: PanelPlaces = [];
const NO_MAPS: readonly RoofSunMap[] = [];
let wish = 0;

/** Each roof's own sun, worked out only while *Whole roof* shows; `null` until it is there. */
function useRoofSuns(ground: PanelGround | null, shown: boolean) {
  const { panels: reader } = useContext(SiteReaderContext);
  const [read, setRead] = useState<{
    readonly of: PanelGround;
    readonly maps: readonly RoofSunMap[] | null;
  } | null>(null);
  useEffect(() => {
    if (ground === null || !shown) return;
    let wanted = true;
    wish += 1;
    void reader.roofSuns({ ...ground, wish }).then((maps) => {
      if (wanted) setRead({ of: ground, maps });
    });
    return () => {
      wanted = false;
    };
  }, [reader, ground, shown]);
  const now = shown && read?.of === ground ? read : null;
  return useMemo(
    () => ({
      maps: now?.maps ?? NO_MAPS,
      coming: shown && now === null,
      failed: now?.maps === null,
    }),
    [now, shown],
  );
}

/** The panels that get less than a share of their sun, those of a locked row with them. */
function shadyIn(suns: PanelSuns, document: StudioDocument, below: number): PanelPlaces {
  return panelsOf(document).rows.flatMap((row) => {
    const out = new Set(row.out);
    const shares = suns.byRow?.get(row.id)?.shares ?? [];
    return [...shares].flatMap((share, cell) =>
      !out.has(cell) && underSun(share, below) ? [{ row: row.id, cell }] : [],
    );
  });
}

const comingOf = (suns: PanelSuns): boolean => suns.byRow === null || suns.coming;

const waitsOf = (read: { readonly coming: boolean; readonly failed: boolean }) =>
  read.failed ? 'failed' : read.coming ? 'coming' : null;

export function usePanelsSun(input: {
  readonly state: PanelsStepState;
  readonly document: StudioDocument | null;
  readonly shown: StudioDocument | null;
  readonly scene: RoofScene;
  readonly stands: readonly PanelRowShown[];
  readonly flat: boolean;
  readonly suns: PanelSuns;
  readonly ground: PanelGround | null;
  readonly editable: boolean;
  readonly facts: PanelMarketFacts;
  readonly groundUnder: GroundUnderRow;
  readonly dispatch: (event: PanelsStepEvent) => void;
  readonly commit: PanelsCommit;
}) {
  const { state, document, shown, scene, stands, suns, editable, groundUnder, dispatch } = input;
  const open = state.foot?.kind === 'sun' ? state.foot : null;
  const roofs = useRoofSuns(input.ground, open?.show === 'roof');
  const below = open?.below ?? null;
  const shady = useMemo(
    () =>
      // While a new answer is on its way the old one speaks of panels that may be gone.
      below === null || document === null || !editable || suns.coming
        ? NO_PLACES
        : shadyIn(suns, document, below),
    [below, document, editable, suns],
  );
  // A locked row keeps its panels: Remove leaves them, and the number under the limit still counts them.
  const going = useMemo(() => {
    const locked = new Set(
      (document?.panels?.rows ?? []).flatMap((row) => (row.locked === true ? [row.id] : [])),
    );
    return locked.size === 0 ? shady : shady.filter(({ row }) => !locked.has(row));
  }, [document, shady]);
  const mates = useMemo(() => matesTaken(document?.panels?.rows ?? [], going), [document, going]);
  const view = useMemo(
    (): PanelsSunView | null =>
      open === null || document === null
        ? null
        : {
            ...{ show: open.show, below: open.below },
            ...{ least: Math.round(SUN_RAMP_FROM * PERCENT), most: PERCENT },
            under: comingOf(suns) ? null : shady.length,
            count: panelsInRows(panelsOf(document).rows),
            ...{ takes: going.length + mates.length, mates: mates.length },
            locked: shady.length - going.length,
            waits: waitsOf(open.show === 'roof' ? roofs : { ...suns, coming: comingOf(suns) }),
          },
    [open, document, roofs, suns, shady, going, mates],
  );

  const maps = useMemo(
    () => (document === null || shown === null ? [] : drawnOn(roofs.maps, document, shown)),
    [roofs.maps, document, shown],
  );
  const drawn = useMemo((): PanelsSunDrawn | null => {
    if (open === null) return null;
    const rows = [...(suns.byRow ?? [])];
    const shares = new Map(rows.map(([row, each]) => [row, each.shares]));
    const tones = new Map(rows.map(([row, each]) => [row, each.shares.map(sunOnRamp)]));
    return {
      show: open.show,
      ...(suns.byRow === null ? { shares: null, tones: null } : { shares, tones }),
      from: SUN_RAMP_FROM,
      below: editable ? leastShareOf(open.below) : null,
      mates: byRow(mates),
      roofs: open.show === 'roof' ? maps : [],
      spot:
        open.spot === null
          ? null
          : spotOf(open.spot, { stands, suns, maps: roofs.maps, scene, document }),
    };
  }, [open, suns, editable, mates, maps, stands, roofs.maps, scene, document]);

  const moves: SunMoves = {
    openSun: () => dispatch({ type: 'open_sun', below: input.facts.shadeLimitPercent }),
    showSun: (show) => dispatch({ type: 'sun_to', to: { show } }),
    sunBelow: (percent) => dispatch({ type: 'sun_to', to: { below: Math.round(percent) } }),
    removeShady: () => {
      if (going.length === 0) return;
      input.commit((now, rules) => panelsTakenOut(now, going, groundUnder, aKey, rules));
      dispatch({ type: 'sun_to', to: { spot: null } });
    },
  };
  /** A tap says the sun of the panel under it, or of that place of the roof. */
  const tapped = (sight: SightAt): void => {
    if (open === null) return;
    if (open.show === 'panels') {
      const hit = panelHitOf(stands, sight, input.flat);
      dispatch({ type: 'sun_to', to: { spot: hit } });
      return;
    }
    const spot = objectSpotAt(scene, sight);
    const on = spot?.roof == null ? undefined : document?.roofs[spot.roof];
    const at = spot === null || on === undefined ? null : { on: on.id, at: spot.at };
    dispatch({ type: 'sun_to', to: { spot: at } });
  };
  return { view, drawn, moves, tapped, open: open !== null };
}

/** The maps at the places the picture on screen shows their roofs. */
function drawnOn(
  maps: readonly RoofSunMap[],
  document: StudioDocument,
  shown: StudioDocument,
): readonly RoofSunDrawn[] {
  return maps.flatMap((map): RoofSunDrawn[] => {
    const index = document.roofs.findIndex(({ id }) => id === map.on);
    const [from, to] = [document.roofs[index]?.corners[0], shown.roofs[index]?.corners[0]];
    if (from === undefined || to === undefined) return [];
    const by = { east: to.east - from.east, north: to.north - from.north };
    const { deck, west, south, stepM, cols, rows, shares } = map;
    return [
      {
        ...{ west: west + by.east, south: south + by.north, stepM, cols, rows, shares },
        rings: map.rings.map((ring) =>
          ring.map(
            (at): ModelPoint => ({
              east: at.east + by.east,
              north: at.north + by.north,
              up: deck.a + deck.b * at.east + deck.c * at.north,
            }),
          ),
        ),
      },
    ];
  });
}

/** The place tapped with what it keeps; `null` where nothing is known of it. */
function spotOf(
  spot: SunSpot,
  read: {
    readonly stands: readonly PanelRowShown[];
    readonly suns: PanelSuns;
    readonly maps: readonly RoofSunMap[];
    readonly scene: RoofScene;
    readonly document: StudioDocument | null;
  },
): PanelsSunDrawn['spot'] {
  if ('row' in spot) {
    const row = read.stands.find(({ id }) => id === spot.row);
    const at = row?.model.panels.find(({ cell }) => cell === spot.cell)?.at;
    const share = read.suns.byRow?.get(spot.row)?.shares[spot.cell];
    return at === undefined || share === undefined
      ? null
      : { at, percent: Math.round(share * PERCENT) };
  }
  const roof = read.document?.roofs.findIndex(({ id }) => id === spot.on) ?? -1;
  const share = read.maps
    .filter(({ on }) => on === spot.on)
    .map((map) => roofSunAt(map, spot.at))
    .find((each) => each !== null);
  if (roof < 0 || share === undefined || share === null) return null;
  const { deck } = rowSurfaceOf(read.scene, roof, spot.at);
  const up = deck.a + deck.b * spot.at.east + deck.c * spot.at.north;
  return { at: { ...spot.at, up }, percent: Math.round(share * PERCENT) };
}
