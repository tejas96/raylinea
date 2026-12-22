'use client';
import type { SteelViewDrawn, StudioScreen } from '@raylinea/data/react';
import type { GroundPoint, MeasurementSystem, ModelPoint } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { useFormat } from '@raylinea/ui';
import { useMemo } from 'react';

/**
 * A view of the Structure step's steel as the scene takes it (`T-M05-005`): what it draws differently,
 * the camera it takes over, the words its marks say, and where a tap on the roof goes in the leg plan;
 * the words of the marks taps on the roof leave; the names of the things legs with no free place stand
 * on, as their note names them (`E02`); and the words on a picked lightning rod (`E24`).
 */
export interface SteelInScene {
  readonly view: SteelViewDrawn | null;
  readonly words: StudioCanvasWords['steel']['views'];
  readonly taps: StudioCanvasWords['steel']['taps'];
  readonly units: MeasurementSystem;
  readonly onPlanTap: (at: GroundPoint) => void;
  readonly things: readonly { readonly at: ModelPoint; readonly name: string }[];
  /** A rod's height by its number among the design's rods (`null`: the only one), and its earth wire. */
  readonly rod: {
    readonly mark: (n: number | null, metres: number) => string;
    readonly wire: string;
  };
}

export function useSteelInScene(
  { steel, units }: Pick<StudioScreen, 'steel' | 'units'>,
  words: StudioCanvasWords,
): SteelInScene {
  const { drawn } = steel.views;
  const { planTap } = steel.views.moves;
  const { views: own, taps } = words.steel;
  const names = steel.roofs.feet?.stuck?.names;
  // A thing of the Objects step by its kind's name; a slab joint as the taps name it; nothing else.
  const things = useMemo(
    () =>
      (names ?? []).flatMap(({ at, named, thing }) => {
        if (named !== null) return [{ at, name: words.objectKind(named) }];
        return thing === 'joint' ? [{ at, name: taps.joint }] : [];
      }),
    [names, words, taps],
  );
  const format = useFormat();
  const acts = words.steel.rows.act;
  const rod = useMemo(
    () => ({
      mark: (n: number | null, metres: number) =>
        acts.rodMark(n, format.steelLength(metres, units)),
      wire: acts.rodWire,
    }),
    [acts, format, units],
  );
  return useMemo(
    () => ({ view: drawn, words: own, taps, units, onPlanTap: planTap, things, rod }),
    [drawn, own, taps, units, planTap, things, rod],
  );
}
