'use client';
import type {
  FormatPack,
  History,
  RoofFacts,
  RoofScene,
  SteelOwnSheet,
  StructureFoot,
  StudioDocument,
} from '@raylinea/domain';
import { useMemo } from 'react';
import type { PanelsCommit } from './panels-commit';
import type { SteelPartsDrawn } from './steel-drawn';
import type { EngineerScreen, SteelFollowScreen } from './steel-follow-view';
import type { FramesScreen } from './steel-frames-view';
import type { SteelOwnSaid } from './steel-own-said';
import { roofHereOf } from './steel-roof-here';
import type { SiteWeatherRead } from './use-site-weather';
import { useSteelEngineer } from './use-steel-engineer';
import { useSteelFollow } from './use-steel-follow';
import { useSteelFrames } from './use-steel-frames';

/**
 * What stands round the Structure step's own work: what changed while it was away, the
 * company's own frames and the engineer's list, each opened from More and closed back to the bar.
 */
export function useSteelAround(input: {
  readonly here: boolean;
  readonly document: StudioDocument | null;
  readonly asking: boolean;
  readonly latest: { readonly current: History<StudioDocument> | null };
  readonly system: (next: History<StudioDocument>) => void;
  readonly editable: boolean;
  readonly commit: PanelsCommit;
  readonly formats: FormatPack;
  readonly scene: RoofScene;
  readonly facts: RoofFacts;
  readonly site: SiteWeatherRead;
  readonly foot: StructureFoot | null;
  /** The Result step asks for the engineer's list: a person there may sign. */
  readonly signing: boolean;
  readonly own: SteelOwnSaid;
  readonly moves: {
    readonly close: () => void;
    readonly openOwn: (part: SteelOwnSheet) => void;
  };
}): {
  readonly screen: {
    readonly follow: SteelFollowScreen;
    readonly frames: FramesScreen | null;
    readonly engineer: EngineerScreen | null;
  };
  readonly lit: SteelPartsDrawn | null;
} {
  const { here, document, foot, own, moves, formats, scene, facts, site } = input;
  const follow = useSteelFollow({ ...input, answer: own.answer });
  const framesOpen = here && foot?.kind === 'frames';
  const codeWind = site.codeWind;
  const rule = formats.steel.edgeStrip;
  const made = own.answer?.made ?? null;
  // This roof's facts are worked out while the frames' sheet is open: the edge strip reads the roofs.
  const roofHere = useMemo(
    () =>
      framesOpen && document !== null
        ? roofHereOf({ document, scene, facts, rule, codeWind, made })
        : NO_HERE,
    [framesOpen, document, scene, facts, rule, codeWind, made],
  );
  const frames = useSteelFrames({
    open: framesOpen,
    document,
    latest: () => input.latest.current?.present ?? null,
    editable: input.editable,
    commit: input.commit,
    here: roofHere,
    land: formats.steel.land,
    close: moves.close,
    engineer: () => moves.openOwn('engineer'),
  });
  const engineer = useSteelEngineer({
    open: input.signing || (here && foot?.kind === 'engineer'),
    document,
    formats,
    scene,
    facts,
    weather: site,
    answer: own.answer,
    notes: own.notes,
    walks: own.walks,
    loads: own.loads,
    close: moves.close,
  });
  const screen = useMemo(
    () => ({ follow: follow.screen, frames, engineer }),
    [follow.screen, frames, engineer],
  );
  return { screen, lit: follow.lit };
}

const NO_HERE = {
  panelLongM: null,
  edgeStrip: null,
  lowM: null,
  spanM: null,
  tiltDeg: null,
  windMs: null,
  houseM: null,
  ground: null,
} as const;
