'use client';
import type { PanelsDrawn, SteelDrawn, StudioScreen, WiringDrawn } from '@raylinea/data/react';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { useFormat } from '@raylinea/ui';
import { type RefObject, useMemo, useRef } from 'react';
import type { MarkBox } from './row-handle-place';
import type { RowMarksFacts } from './row-marks-layer';
import type { WalkHandlesFeed } from './StudioSteelWalkways';
import type { SceneScreen } from './scene-screen';
import { type SteelInScene, useSteelInScene } from './steel-in-scene';
import type { SteelMarksHandle } from './steel-marks-tap';
import { type WiringMarksHandle, wiringMarksStand } from './wiring-marks-handle';

/**
 * The Panels step as the scene takes it: what it draws, and what the marks round a row say and do; the
 * steel under the panels, which turns them to glass in its own step; and the wiring that
 * joins them.
 */
export interface PanelsInScene {
  readonly drawn: PanelsDrawn;
  readonly steel: SteelDrawn;
  readonly marks: Pick<RowMarksFacts, 'units' | 'words' | 'moves' | 'layer' | 'wordsAt'> & {
    /** A share of the sun in whole percent, in words. */
    readonly saySun: (percent: number) => string;
  };
  /** The sizes on the steel, which hear each frame where the view stands; and the picked bars. */
  readonly sizes: {
    readonly handle: RefObject<SteelMarksHandle | null>;
    readonly bars: readonly number[];
    readonly spots: readonly number[];
    readonly screen: SceneScreen;
  };
  /** A view of the steel: how it draws the panels and the steel, its marks, and the camera it takes over. */
  readonly views: SteelInScene;
  /** The walkways' ends and corners over the 3D, which hear each frame where the view stands. */
  readonly walks: RefObject<WalkHandlesFeed | null>;
  /** The strings, the cables and the inverters, and their marks, which hear each frame. */
  readonly wiring: {
    readonly drawn: WiringDrawn;
    readonly marked: boolean;
    readonly handle: RefObject<WiringMarksHandle | null>;
    readonly screen: SceneScreen;
  };
}

export function usePanelsInScene(
  studio: StudioScreen,
  canvasWords: StudioCanvasWords,
  /** Where the marks are drawn: over the roof's own lines. */
  layer: RowMarksFacts['layer'],
): PanelsInScene {
  const { panels, panelsDrawn: drawn, steelDrawn: steel, units, steel: step } = studio;
  const { screenProjector: screen } = studio;
  const words = canvasWords.panel;
  const { rowMoves: moves } = panels;
  const format = useFormat();
  const wordsAt = useRef<readonly MarkBox[]>([]);
  const marks = useMemo(
    () => ({
      ...{ units, words, moves, layer, wordsAt },
      saySun: (percent: number) => words.sunSaid(words.sunShare(format.number(percent))),
    }),
    [units, words, moves, layer, format],
  );
  const handle = useRef<SteelMarksHandle>(null);
  // What is in hand, in the studio blue: the picked part, what an open sheet changes (`M08`, `M09`,
  // `M19`), or the rows lit and picked in All steel (`E11`, `E12`).
  const { bars, spots } = step.hand.inHand.lit;
  const sizes = useMemo(() => ({ handle, bars, spots, screen }), [bars, spots, screen]);
  const views = useSteelInScene(studio, canvasWords);
  const walks = useRef<WalkHandlesFeed>(null);
  const wires = useRef<WiringMarksHandle>(null);
  const { wiringDrawn } = studio;
  const marked = wiringMarksStand(studio);
  const wiring = useMemo(
    () => ({ drawn: wiringDrawn, marked, handle: wires, screen }),
    [wiringDrawn, marked, screen],
  );
  return useMemo(
    () => ({ drawn, steel, marks, sizes, views, walks, wiring }),
    [drawn, steel, marks, sizes, views, wiring],
  );
}
