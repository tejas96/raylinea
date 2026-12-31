'use client';
import type { SiteWeatherWire } from '@raylinea/contracts';
import type {
  CardLine,
  FormatPack,
  History,
  RoofFacts,
  RoofScene,
  SteelStepEvent,
  SteelStepState,
  SteelTiedWhy,
  StudioDocument,
} from '@raylinea/domain';
import { wiringRulesOf } from '@raylinea/domain';
import { steelTablesOf } from '@raylinea/domain/studio-kernel';
import { useMemo, useState } from 'react';
import type { PanelsCommit } from './panels-commit';
import { useSameData } from './same-data';
import { useStableMoves } from './stable-moves';
import type { HeatC } from './steel-acts-shown';
import { partActsOf } from './steel-acts-shown';
import { STANDING } from './steel-card-keys';
import { givenUpOf } from './steel-change-anew';
import type { ActedLine } from './steel-change-span';
import type { RodFoot } from './steel-drawn';
import { steelInHandOf } from './steel-in-hand';
import { jointOf } from './steel-joint-bolts';
import { feetOf } from './steel-joints-of';
import { steelManyMoves } from './steel-many-moves';
import { apartOffOf, gapOffOf, steelPartExtraMoves } from './steel-part-extra-moves';
import { steelPartPullOf } from './steel-part-pull';
import { steelRailMoves } from './steel-rail-moves';
import { steelRailsOf } from './steel-rails-of';
import { firstRodOf, openRodFloorOf, rodActsOf, rodsLowOf } from './steel-rod-of';
import type { SteelStormSaid } from './steel-roofs-view';
import { steelRowMoves } from './steel-row-moves';
import { rowSheetOf } from './steel-row-sheet-of';
import { rowsListOf, slopeOf } from './steel-rows-of';
import type { SteelRowsScreen } from './steel-rows-view';
import { type SplitRoom, splitOf, steelSplitMoves } from './steel-split-of';
import type { StepSteels } from './use-steel-made';
import { weatherFactsOf } from './weather-shown';

/** The coldest night and the hottest air of the site, where its weather says them. */
export function heatCOf(wire: SiteWeatherWire | null): HeatC | null {
  const heat = weatherFactsOf(wire).heat;
  return heat.kind === 'known' && 'highC' in heat.value
    ? { lowC: heat.value.lowC, highC: heat.value.highC }
    : null;
}

/** How far the sea is from the site, km; no end where it is farther than the weather looks, `null` while that is not known. */
export function seaKmOf(wire: SiteWeatherWire | null): number | null {
  const sea = weatherFactsOf(wire).sea_km;
  if (sea.kind !== 'known') return null;
  return 'km' in sea.value ? sea.value.km : Number.POSITIVE_INFINITY;
}

/** The design's own steel as the maker made it; `null` while the card stands or it is not in. */
function ownMadeOf(answers: StepSteels['answers'], cardShown: boolean) {
  const got = cardShown ? undefined : answers.get(STANDING);
  return got === undefined || got === 'failed' ? null : got.made;
}

/** What More and the card read of the design: the roof whose fall opens, a rod, the rows and the changed ones. */
function moreOf(document: StudioDocument | null) {
  const rows = document?.steel?.rows ?? [];
  const lead = rows[0]?.row;
  return {
    slopeRoof: document?.panels?.rows.find((one) => one.id === lead)?.on ?? null,
    rod: firstRodOf(document) !== null,
    rowsCount:
      document?.steel === undefined ? 0 : steelTablesOf(document, document.steel).leads.length,
  };
}

/** The rows of the card's line a hand changed: what *Keep the rows I changed* counts; none with no line. */
function changedOn(document: StudioDocument | null, line: CardLine | null): number {
  if (line === null) return 0;
  const steel = document?.steel;
  if (document === null || steel === undefined) return 0;
  return givenUpOf(document, steel, new Set(line.rows)).length;
}

/**
 * The changes by hand to rows, joints and feet as the Structure step holds them:
 * each sheet read off the design's
 * own steel, the row lit in All steel, the rows picked there, and their acts.
 */
export function useSteelRows(input: {
  readonly here: boolean;
  readonly state: SteelStepState;
  readonly dispatch: (event: SteelStepEvent) => void;
  readonly cardShown: boolean;
  readonly answers: StepSteels['answers'];
  readonly document: StudioDocument | null;
  readonly latest: { readonly current: History<StudioDocument> | null };
  readonly editable: boolean;
  readonly commit: PanelsCommit;
  readonly formats: FormatPack;
  readonly roofFacts: RoofFacts;
  /** The roofs as the 3D draws them: a table's rows are laid on them. */
  readonly scene: RoofScene;
  readonly tied: SteelTiedWhy | null;
  /** The storm facts a plain start lacks, said on the feet's sheet as on the card. */
  readonly storm: SteelStormSaid | null;
  readonly heat: HeatC | null;
  /** The walkway offer was put off with *Not now*: All steel says so once, at its head. */
  readonly walksLater: boolean;
  /** The lightning rods on their roofs' floors: a drag of the open one reads its foot. */
  readonly rods: readonly RodFoot[];
  /**
   * The line the card that changes the steel acts on — the only one, or the one open among several —
   * whose rows *Keep the rows I changed* counts and acts on; `null` with several and none open.
   */
  readonly acted: ActedLine | null;
}): SteelRowsScreen {
  const { here, state, document, formats, scene, answers } = input;
  const facts = formats.steel;
  // What a row split in two is tried with: how its strings are cut, and what a panel needs round it.
  const rules = useMemo(() => wiringRulesOf(formats), [formats]);
  const [lit, setLit] = useState<number | null>(null);
  const made = ownMadeOf(answers, input.cardShown);
  const foot = here ? state.foot : null;
  const source = useMemo(() => ({ document, made, facts, scene }), [document, made, facts, scene]);
  const picked = foot?.kind === 'row' ? state.picked : null;
  const row = useSameData(useMemo(() => rowSheetOf(source, foot, picked), [source, foot, picked]));
  const joint = useSameData(useMemo(() => jointOf(source, foot), [source, foot]));
  const { tied, storm } = input;
  const feet = useSameData(
    useMemo(() => feetOf(source, foot, { tied, storm }), [source, foot, tied, storm]),
  );
  const rows = useSameData(rowsListOf(source, foot, state.picked, lit, input.walksLater));
  const slope = useSameData(slopeOf(source, foot));
  const rest = here && foot === null && input.editable && made !== null;
  const room = useMemo(
    (): SplitRoom => ({ facts: input.roofFacts, panel: formats.panels, scene }),
    [input.roofFacts, formats, scene],
  );
  const split = useSameData(
    useMemo(
      () => (rest ? splitOf(source, state.notHere, { room, rules }) : null),
      [rest, source, state.notHere, room, rules],
    ),
  );
  const { heat, roofFacts } = input;
  const rodsLow = useMemo(() => rodsLowOf(document, scene), [document, scene]);
  const rodFloor = useMemo(
    () => openRodFloorOf(document, roofFacts, foot),
    [document, roofFacts, foot],
  );
  const acts = useSameData(
    useMemo(
      () => partActsOf(source, foot, heat) ?? rodActsOf(source, foot, rodFloor),
      [source, foot, heat, rodFloor],
    ),
  );
  const rails = useSameData(steelRailsOf(document, made, foot, facts.edgeStrip));
  const pull = useSameData(
    input.editable ? steelPartPullOf(source, foot, input.rods, rodFloor) : null,
  );
  const open =
    [row, joint, feet, rows, slope, split, rails].some((one) => one !== null) ||
    foot?.kind === 'rod';
  const context = {
    ...{ state, dispatch: input.dispatch, commit: input.commit, editable: input.editable },
    ...{ light: setLit, cardLine: input.acted?.line ?? null },
  };
  const sourceNow = () => ({ document: input.latest.current?.present ?? null, made, facts, scene });
  const moves = useStableMoves({
    ...steelRowMoves({ ...context, source: sourceNow, rodFloor, rodsLow }),
    ...steelSplitMoves({ ...context, source: sourceNow, offered: () => split }),
    ...steelManyMoves({ ...context, source: sourceNow }),
    ...steelPartExtraMoves({ ...context, source: sourceNow, room: () => room }),
    ...steelRailMoves({ ...context, rails: () => rails, facts }),
  });
  const inHand = useMemo(
    () => steelInHandOf(made, document, foot, state.picked, lit),
    [made, document, foot, state.picked, lit],
  );
  const cuts = useMemo(
    () => made?.rows.some((table) => table.notes.some((note) => note.kind === 'run_long')) === true,
    [made],
  );
  const apartOff = useMemo(() => apartOffOf({ source, room }, foot), [source, room, foot]);
  const gapOff = useMemo(
    () => gapOffOf({ source, room, rules }, foot, { row, acts, cuts }),
    [source, room, rules, foot, row, acts, cuts],
  );
  const { slopeRoof, rod, rowsCount } = useMemo(() => moreOf(document), [document]);
  const cardLine = input.acted?.line ?? null;
  const changed = useMemo(() => changedOn(document, cardLine), [document, cardLine]);
  const keep = cardLine === null || !(cardLine.key in state.takeBack);
  // A roof with no steel of its own has none to take off.
  const stands =
    cardLine === null ||
    document?.steel?.rows.some((own) => cardLine.rows.includes(own.row)) === true;
  const change = useMemo(
    () => (foot?.kind === 'card' && rowsCount > 0 ? { changed, keep, stands } : null),
    [foot?.kind, rowsCount, changed, keep, stands],
  );
  return useMemo(
    () => ({
      row,
      joint,
      feet,
      rows,
      slope,
      split,
      acts,
      rails,
      pull,
      cuts,
      gapOff,
      apartOff,
      open,
      slopeRoof,
      rod,
      rodsLow: rodsLow.length,
      rowsCount,
      change,
      inHand,
      moves,
    }),
    [
      row,
      joint,
      feet,
      rows,
      slope,
      split,
      acts,
      rails,
      pull,
      cuts,
      gapOff,
      apartOff,
      open,
      slopeRoof,
      rod,
      rodsLow,
      rowsCount,
      change,
      inHand,
      moves,
    ],
  );
}
