'use client';
import {
  areaAdded,
  type GroundPoint,
  linesAdded,
  objectSpotAt,
  PANEL_ROD_LEAST_M,
  type PanelMarketFacts,
  type PanelsStepEvent,
  type PanelsStepState,
  panelsOf,
  type RoofFacts,
  type RoofScene,
  rodAdded,
  roofArea,
  SAFETY_KINDS,
  type SafetyItem,
  type SafetyKind,
  type SightAt,
  type StudioDocument,
  safetyHeightSet,
  safetyRemoved,
  wayWidthSet,
} from '@raylinea/domain';
import { type RoofStretch, wayOf } from '@raylinea/domain/studio-kernel';
import { useMemo } from 'react';
import { aKey } from '../client/creation-key';
import { useHeldNow } from './objects-hand-moves';
import type { PanelsCommit } from './panels-commit';
import { safetyDrawnOf } from './panels-safety-drawn';
import { areaRing, itemNear } from './panels-safety-near';
import type {
  LengthOnSlider,
  SafetyDrawView,
  SafetyHeld,
  SafetyItemView,
  SafetyMoves,
  SafetyView,
} from './panels-safety-view';
import { useRowsKeepLess } from './use-laid-way';
import { useRoofEdges } from './use-roof-edges';

/**
 * Safety and free space: the walkway's width, rails along the open edges,
 * lifelines, lightning rods and the areas a person keeps free. Each is put on the roof by one gesture,
 * and is one Undo step.
 */

const WAY = { max: 1.5, step: 0.05 } as const;
/** What each starts at and its slider's ends, in metres. */
const ROD = { start: 3, min: PANEL_ROD_LEAST_M, max: 10, step: 0.5 } as const;
const LINE = { max: 2, step: 0.05 } as const;
const LIFELINE_MIN_M = 0.5;
/** A line or an area shorter than this is a tap that slipped. */
const LEAST_M = 0.4;

export interface SafetyInput {
  readonly state: PanelsStepState;
  readonly document: StudioDocument | null;
  readonly shown: StudioDocument | null;
  readonly scene: RoofScene;
  readonly facts: RoofFacts;
  readonly panel: PanelMarketFacts;
  readonly latitude: number;
  readonly editable: boolean;
  readonly dispatch: (event: PanelsStepEvent) => void;
  readonly commit: PanelsCommit;
  /** The card says that an edge is open: the edges show. */
  readonly speaksOfEdges: boolean;
}

const countsOf = (document: StudioDocument): Readonly<Record<SafetyKind, number>> => {
  const { safety, keepFree } = panelsOf(document);
  const lines = (kind: string) => safety.lines.filter((line) => line.kind === kind).length;
  return {
    rail: lines('rail'),
    lifeline: lines('lifeline'),
    rod: safety.rods.length,
    area: keepFree.length,
  };
};

const lengthOf = ({ from, to }: { readonly from: GroundPoint; readonly to: GroundPoint }) =>
  Math.hypot(to.east - from.east, to.north - from.north);

/** The picked one as its card shows it; `null` once it is gone. */
function itemViewOf(
  item: SafetyItem,
  document: StudioDocument,
  panel: PanelMarketFacts,
  held: number | null,
): SafetyItemView | null {
  const { safety, keepFree } = panelsOf(document);
  const none = { item, height: null, metres: null, areaM2: null };
  if (item.kind === 'area') {
    const area = keepFree.find(({ id }) => id === item.id);
    return area === undefined ? null : { ...none, areaM2: roofArea(area.corners) };
  }
  if (item.kind === 'rod') {
    const rod = safety.rods.find(({ id }) => id === item.id);
    if (rod === undefined) return null;
    const { min, max, step } = ROD;
    const value = held ?? rod.height.metres;
    return { ...none, height: { value, min, max: Math.max(max, value), step } };
  }
  const line = safety.lines.find(({ id }) => id === item.id);
  if (line === undefined) return null;
  const value = held ?? line.height?.metres ?? panel.fallWallM;
  const min = item.kind === 'rail' ? panel.fallWallM : LIFELINE_MIN_M;
  const height = { value, min: Math.min(min, value), max: Math.max(LINE.max, value) };
  return { ...none, height: { ...height, step: LINE.step }, metres: lengthOf(line) };
}

export function usePanelsSafety(input: SafetyInput) {
  const { state, document, shown, scene, panel, editable, dispatch, commit } = input;
  const { foot } = state;
  const way = useHeldNow<number>();
  const height = useHeldNow<number>();
  const drawing = useHeldNow<SafetyHeld>();
  const railing = foot?.kind === 'draw' && foot.what === 'rail';
  const edges = useRoofEdges(input, railing || input.speaksOfEdges);
  const { open } = edges;
  const keptM = document === null ? 0 : wayOf(document, panel);
  const newRowsOnly = useRowsKeepLess(document, input.facts, keptM, foot?.kind === 'safety');
  const roofOf = (on: string) => document?.roofs.find(({ id }) => id === on);

  const view = useMemo((): SafetyView | null => {
    if (foot?.kind !== 'safety' || document === null) return null;
    const { rows } = panelsOf(document);
    const on = rows[0]?.on ?? document.roofs[0]?.id;
    const roof = document.roofs.find(({ id }) => id === on);
    const value = way.shown ?? keptM;
    const slide: LengthOnSlider = {
      value,
      min: Math.min(panel.personM, value),
      max: Math.max(WAY.max, value),
      step: WAY.step,
    };
    return {
      ...{ way: slide, newRowsOnly },
      edgeGap:
        roof === undefined
          ? null
          : { roof: roof.id, metres: roof.setback?.metres ?? input.facts.setbackM },
      counts: countsOf(document),
    };
  }, [foot, document, way.shown, keptM, newRowsOnly, panel, input.facts]);
  const draw = useMemo((): SafetyDrawView | null => {
    if (foot?.kind !== 'draw' || document === null) return null;
    const { what, onWall } = foot;
    return { what, onWall, open: open.length, count: countsOf(document)[what] };
  }, [foot, document, open]);
  const item = useMemo(
    () =>
      foot?.kind === 'item' && document !== null
        ? itemViewOf(foot.item, document, panel, height.shown)
        : null,
    [foot, document, panel, height.shown],
  );
  const picked = item?.item.id ?? null;
  const drawn = useMemo(
    () =>
      safetyDrawnOf({
        ...{ shown, scene, panel, open, picked },
        height: height.shown,
        held: drawing.shown,
        what: foot?.kind === 'draw' ? foot.what : null,
      }),
    [shown, scene, panel, open, picked, height.shown, drawing.shown, foot],
  );

  const spotOf = (sight: SightAt) => {
    const spot = objectSpotAt(scene, sight);
    const on = spot?.roof == null ? undefined : document?.roofs[spot.roof];
    return spot === null || on === undefined ? null : { on: on.id, at: spot.at };
  };
  const keepWay = (metres: number | null) => {
    way.set(null);
    if (metres !== null) commit((at) => wayWidthSet(at, metres));
  };
  const keepHeight = (metres: number | null) => {
    height.set(null);
    if (metres === null || foot?.kind !== 'item') return;
    const { item: on } = foot;
    commit((at) => safetyHeightSet(at, on, metres));
  };
  const railed = (at: StudioDocument, stretches: readonly RoofStretch[]) =>
    linesAdded(
      at,
      stretches.map((stretch) => ({ ...stretch, id: aKey(), kind: 'rail' })),
    );
  const railsOn = (stretches: readonly RoofStretch[]) => commit((at) => railed(at, stretches));
  const saysWall = (onWall: boolean) => {
    if (foot?.kind !== 'draw' || foot.onWall === onWall) return;
    dispatch({ type: 'draw_safety', what: foot.what, onWall });
  };
  const moves: SafetyMoves = {
    openSafety: () => dispatch({ type: 'open_safety' }),
    slideWay: (metres) => {
      if (editable) way.set(metres);
    },
    keepWay: () => keepWay(way.now.current),
    setWay: (metres) => keepWay(metres),
    drawSafety: (what) => dispatch({ type: 'draw_safety', what }),
    railAll: (roofs) => {
      const wanted = open.filter(({ on }) => roofs === undefined || roofs.includes(on));
      if (wanted.length > 0) railsOn(wanted);
      saysWall(false);
    },
    drawDown: (sight) => {
      if (!editable || foot?.kind !== 'draw') return false;
      if (foot.what !== 'lifeline' && foot.what !== 'area') return false;
      const spot = spotOf(sight);
      if (spot === null) return false;
      drawing.set({ on: spot.on, from: spot.at, to: spot.at });
      return true;
    },
    drawTo: (sight) => {
      const now = drawing.now.current;
      const spot = now === null ? null : spotOf(sight);
      // It stays on the roof it began on: off it, the line waits where it was.
      if (now !== null && spot !== null && spot.on === now.on) {
        drawing.set({ ...now, to: spot.at });
      }
    },
    drawUp: (keeps) => {
      const now = drawing.now.current;
      drawing.set(null);
      if (now === null || !keeps || foot?.kind !== 'draw' || lengthOf(now) < LEAST_M) return;
      const { on, from, to } = now;
      if (foot.what === 'lifeline') {
        commit((at) => linesAdded(at, [{ id: aKey(), on, kind: 'lifeline', from, to }]));
        return;
      }
      const corners = areaRing(roofOf(on), from, to);
      commit((at) => areaAdded(at, { id: aKey(), on, corners }));
    },
    drawTap: (sight, scale) => {
      const spot = spotOf(sight);
      if (!editable || foot?.kind !== 'draw' || spot === null || document === null) return;
      if (foot.what === 'rod') {
        commit((at) => rodAdded(at, { ...spot, id: aKey(), metres: ROD.start }));
        return;
      }
      if (foot.what !== 'rail') return;
      const { rail, open: edge, onWall } = edges.railAt(spot, scale);
      if (rail !== null) commit((at) => safetyRemoved(at, rail));
      if (edge !== null) railsOn([edge]);
      // That an edge has a wall, and takes no rail, is said until the next tap.
      saysWall(onWall);
    },
    slideHeight: (metres) => {
      if (editable) height.set(metres);
    },
    keepHeight: () => keepHeight(height.now.current),
    setHeight: (metres) => keepHeight(metres),
    removeItem: () => {
      if (foot?.kind !== 'item') return;
      const { item: gone } = foot;
      if (commit((at) => safetyRemoved(at, gone))) dispatch({ type: 'close' });
    },
  };
  /** One of them under a tap, beside the rows; `false` where none is. */
  const tapped = (sight: SightAt, scale: Parameters<SafetyMoves['drawTap']>[1]): boolean => {
    const spot = spotOf(sight);
    const near =
      spot === null || document === null ? null : itemNear(document, spot, scale, SAFETY_KINDS);
    if (near === null) return false;
    dispatch({ type: 'pick_safety', item: near });
    return true;
  };
  return {
    ...{ view, draw, item, drawn, moves, tapped },
    railsOn: (at: StudioDocument, roof: string) =>
      railed(
        at,
        open.filter(({ on }) => on === roof),
      ),
  };
}
