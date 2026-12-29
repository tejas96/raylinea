'use client';
import type { DesignDetail, SiteWeatherWire } from '@raylinea/contracts';
import {
  type Coordinate,
  type FormatPack,
  type History,
  type RoofFacts,
  type RoofScene,
  type StepInHand,
  type StudioDocument,
  showsSteel,
} from '@raylinea/domain';
import type { SteelAnswer } from '@raylinea/domain/studio-kernel';
import { useMemo } from 'react';
import { type DesignChange, panelsCommitOf } from './panels-commit';
import { useSameData } from './same-data';
import type { SteelDrawn, SteelMarkedDrawn } from './steel-drawn';
import { steelFaultsMarked, steelNoRibMarked, steelStuckMarked } from './steel-marked';
import { type SteelCounted, steelReadOf } from './steel-read-of';
import type { SteelStorm } from './steel-roofs-view';
import { footHolds, type SteelScreen } from './steel-screen-view';
import { steelFootHeldOf } from './steel-step-shown';
import { steelStormMissingOf, steelTiedOf } from './steel-tied';
import type { StepRead } from './step-read';
import type { PanelGround } from './use-panel-design';
import { useSiteWeather } from './use-site-weather';
import { useSteelAround } from './use-steel-around';
import { heatCOf, seaKmOf } from './use-steel-rows';
import { useSteelStep } from './use-steel-step';
import type { StepsInHand } from './use-step-in-hand';
import { useStudioWeather } from './use-studio-weather';
import { type WiringLegs, wiringLegsOf } from './wiring-legs';

/**
 * The Structure step as the studio holds it: true steel under the panels, offered on one
 * card and taken with one yes, its bar at rest, and what the 3D draws of it; the code's wind of the
 * place on the card once the site's weather says it, block feet tied where cyclones passed or that wind
 * is high, and the weather view opened from the bar. LiDAR
 * only looks: no act of this step works inside it.
 */
export function useStudioSteel(input: {
  readonly designId: string;
  readonly formats: FormatPack;
  readonly document: StudioDocument | null;
  /** A change is held for a question: what it shows may still be taken back. */
  readonly asking: boolean;
  readonly latest: { readonly current: History<StudioDocument> | null };
  readonly change: DesignChange;
  /** A quiet write: shown, saved for an editor, never an Undo step. */
  readonly system: (next: History<StudioDocument>) => void;
  readonly setFull: (full: boolean) => void;
  readonly editable: boolean;
  readonly lidarOn: boolean;
  readonly facts: RoofFacts;
  readonly scene: RoofScene;
  readonly pin: Coordinate | null;
  readonly opened: DesignDetail | null;
  readonly steps: StepsInHand;
  readonly toStep: (step: StepInHand) => boolean;
  /** Into the Panels step with that panel row picked; the way back leads here again. */
  readonly toRow: (row: string) => void;
  /** Into the Panels step with a lightning rod to put up; its *Done* leads here again, to that rod. */
  readonly toRod: () => void;
  /** What the customer sees is open. */
  readonly customer: boolean;
  /** Of the Result step: a person who may sign has the engineer's list there; `marks`: over the steel too. */
  readonly signing: { readonly lists: boolean; readonly marks: boolean };
  /** What the Panels step's layout stands on, for the card's turned count (`R19`). */
  readonly ground: PanelGround | null;
}): {
  readonly screen: SteelScreen;
  readonly drawn: SteelDrawn;
  /** The legs of the design's own steel, by row, for the Wiring step's cables; `null` while it is made. */
  readonly legs: WiringLegs | null;
  /** The design's own steel for the Result step. */
  readonly read: StepRead<SteelCounted>;
} {
  const here = input.steps.step === 'structure';
  // On the Panels step the steel the first card offers is made ahead (`useSteelStep`): the weather its
  // feet start from is read there too, so the card's steel and the one made ahead are one.
  const ahead = input.steps.step === 'panels';
  // The Wiring step draws the steel that stands, and its cables go down a leg; the Result step counts it.
  const shown = !here && showsSteel(input.steps.step);
  const site = useSiteWeather(input.designId, here || ahead || shown, input.opened?.site ?? null);
  const counts = ahead && input.document?.wiring !== undefined;
  const editable = input.editable && !input.lidarOn;
  const weatherNow = site.read.kind === 'ready' ? site.read.value : null;
  const tieFrom = input.formats.steel.tieFromWindMs;
  const tiedNow = steelTiedOf(weatherNow, tieFrom);
  const tiedKey =
    tiedNow === null ? '' : tiedNow.kind === 'wind' ? `w${tiedNow.lowKmh}-${tiedNow.highKmh}` : 's';
  // biome-ignore lint/correctness/useExhaustiveDependencies: the key is the fact's whole data
  const tied = useMemo(() => tiedNow, [tiedKey]);
  const heatNow = heatCOf(weatherNow);
  // biome-ignore lint/correctness/useExhaustiveDependencies: the two numbers are the fact's whole data
  const heat = useMemo(() => heatNow, [heatNow?.lowC, heatNow?.highC]);
  // A storm fact the feet start from that is not in: could not be read (the facts read before stay,
  // and so do tied feet and the heat gap), still asked, or not known once the asking is done — a plain
  // start is never a silent one. Once they are in, or a fact read ties the feet, nothing is said.
  const missing = useSameData(weatherNow === null ? null : steelStormMissingOf(weatherNow, tied));
  const storm = stormOf(weatherNow, missing, site.failed);
  const steel = useSteelStep({
    ...input,
    here,
    ahead,
    shown,
    counts,
    editable,
    latitude: input.pin?.latitude ?? 0,
    codeWind: site.codeWind,
    tied,
    storm,
    heat,
    seaKm: seaKmOf(weatherNow),
  });
  const weather = useStudioWeather({
    site,
    open: steel.screen.foot?.kind === 'weather',
    document: input.document,
    scene: input.scene,
    facts: input.facts,
    rule: input.formats.steel.edgeStrip,
    made: steel.drawn.made,
    editable,
    latest: () => input.latest.current?.present ?? null,
    steel: input.formats.steel,
    commit: panelsCommitOf(input, 'steel'),
    close: steel.screen.moves.close,
    engineer: () => steel.screen.moves.openOwn('engineer'),
  });
  const around = useSteelAround({
    ...{ here, editable, site, own: steel.own, foot: steel.screen.foot, moves: steel.screen.moves },
    signing: input.signing.lists,
    ...{ document: input.document, asking: input.asking, latest: input.latest },
    system: input.system,
    ...{ formats: input.formats, scene: input.scene, facts: input.facts },
    commit: panelsCommitOf(input, 'steel'),
  });
  // The way back asks the weather first: Esc on All facts goes back to its chips, not out of the weather.
  const stepMoves = steel.screen.moves;
  const weatherBack = weather.back;
  const moves = useMemo(
    () => ({ ...stepMoves, back: () => weatherBack() || stepMoves.back() }),
    [stepMoves, weatherBack],
  );
  const screen = useMemo((): SteelScreen => {
    const all = { ...steel.screen, moves, weather: weather.screen, ...around.screen };
    const held = steelFootHeldOf(all);
    const footOpen = footHolds(held);
    return {
      ...all,
      held,
      footOpen,
      // The bar gives way to what holds the foot: never a sheet drawn over it.
      bar: footOpen ? null : all.bar,
      // The rows that changed while the step was away count on the amber dot too.
      toCheck: steel.screen.toCheck + around.screen.follow.count,
    };
  }, [steel.screen, moves, weather.screen, around.screen]);
  const listOpen = around.screen.engineer !== null && (here || input.signing.marks);
  const marked = useSteelMarked(screen, listOpen, steel.own.answer, steel.drawn.made);
  const drawn = useMemo(
    () => ({ ...steel.drawn, weather: weather.drawn, lit: around.lit, marked }),
    [steel.drawn, weather.drawn, around.lit, marked],
  );
  const own = steel.own.answer?.made ?? null;
  const { coming } = steel.own;
  const legs = useMemo(() => (coming ? null : wiringLegsOf(own)), [coming, own]);
  const seaKm = seaKmOf(weatherNow);
  const { retry } = stepMoves;
  const read = useMemo(
    () => steelReadOf(input.document, steel.own, input.formats, seaKm, retry),
    [input.document, steel.own, input.formats, seaKm, retry],
  );
  return { screen, drawn, legs, read };
}

const NO_MARKED: SteelMarkedDrawn = { bars: [], spots: [], feet: [] };

/** What the card says of a storm fact not in; `null` once every one is in. */
function stormOf(
  weather: SiteWeatherWire | null,
  missing: SteelStorm | null,
  failed: (() => void) | null,
): SteelStorm | null {
  if (weather !== null && missing === null) return null;
  if (failed !== null) return { kind: 'failed', retry: failed };
  return weather === null || weather.asking ? { kind: 'asking' } : missing;
}

/**
 * Orange on the steel: the checker's marks while the engineer's list names them, the points with no rib
 * while their sheet stands, else the legs with no free place while their note holds the foot — only over
 * the design's own steel as drawn.
 */
function useSteelMarked(
  screen: SteelScreen,
  /** The engineer's list stands open, here or before a sign. */
  listOpen: boolean,
  answer: SteelAnswer | null,
  made: SteelDrawn['made'],
): SteelMarkedDrawn {
  const stuckShown = screen.held?.kind === 'roofs' && screen.roofs.feet?.stuck != null;
  const ribsOpen = screen.roofs.ribs !== null;
  const own = answer !== null && made === answer.made ? answer : null;
  return useMemo((): SteelMarkedDrawn => {
    if (own === null) return NO_MARKED;
    if (listOpen) return steelFaultsMarked(own);
    if (ribsOpen) return steelNoRibMarked(own);
    return stuckShown ? steelStuckMarked(own) : NO_MARKED;
  }, [own, listOpen, ribsOpen, stuckShown]);
}
