import {
  barGrowthMm,
  MM_PER_M,
  type PanelRow,
  type PurlinsAt,
  purlinLandsAt,
  STEEL_NUDGE_M,
  type SteelFrame,
  type SteelPick,
  type StructureFoot,
  steelInSunC,
} from '@raylinea/domain';
import {
  barKindOf,
  length3,
  minus3,
  pointOf,
  ROOF_RAIL_BARS,
  type SteelMade,
  spotCodeOf,
} from '@raylinea/domain/studio-kernel';
import { joinDropFor, partTargetOf } from './steel-acts-of';
import { nearestOn } from './steel-joint-of';
import { steelRowAt } from './steel-number-of';
import { steelPartAt, steelPickOfSpot } from './steel-pick';
import type { RowsSource } from './steel-rows-of';
import type { SteelBarActs, SteelHeatView } from './steel-rows-view';

/**
 * What a picked part that is no leg offers at the foot: a purlin's place and the panel's
 * clamp zones it may stand in, a brace's way, a long bar's join with the row's growth in the heat, a
 * beam's bolts and the lines it may move to, a rafter's *Shape* (its section) and a rail's *Supports*.
 */

/** The coldest night and the hottest air of the place, °C, where its weather says them. */
export interface HeatC {
  readonly lowC: number;
  readonly highC: number;
}

const CLEAT = spotCodeOf('cleat');
/** A cleat this near a purlin holds it. */
const CLEAT_ON_M = 0.15;
/** A move shorter than this is none: a purlin's place is saved to the millimetre. */
const MOVES_M = 0.0005;

/** The first cleat that bolts a purlin to a rafter, as a pick: its sheet names the purlin's bolts. */
function cleatOf(made: SteelMade, table: number, bars: readonly number[]) {
  const range = made.rows[table]?.spots;
  if (range === undefined) return null;
  for (let i = range[0]; i < range[1]; i++) {
    if (made.spots.kind[i] !== CLEAT) continue;
    const at = pointOf(made.spots.at, i);
    if (bars.some((bar) => length3(minus3(nearestOn(made, bar, at), at)) < CLEAT_ON_M))
      return steelPickOfSpot(made, i);
  }
  return null;
}

/** Where a clamp may hold a panel up its tier, metres from the tier's low edge, both ends. */
function zonesOf(source: RowsSource, row: PanelRow, frame: SteelFrame, upM: number) {
  const spec = source.document?.panels?.kinds.find((kind) => kind.id === row.kind)?.spec;
  const from = spec?.clampFromMm;
  const to = spec?.clampToMm;
  if (from != null && to != null && row.way === 'upright') {
    const [a, b] = [from / MM_PER_M, to / MM_PER_M];
    return [[a, b] as const, [upM - b, upM - a] as const];
  }
  const share = frame.clampShare.share * upM;
  const slack = source.facts.clamp.slackMm / MM_PER_M;
  return [
    [share - slack, share + slack] as const,
    [upM - share - slack, upM - share + slack] as const,
  ];
}

/** Whether an arrow moves a purlin down its panels, and up them: not past their edge. */
function purlinWaysOf({ lines, places }: PurlinsAt, index: number): readonly [boolean, boolean] {
  const at = places[index] ?? 0;
  const to = (by: number) => purlinLandsAt(lines, places, index, at + by) - at;
  return [to(-STEEL_NUDGE_M) < -MOVES_M, to(STEEL_NUDGE_M) > MOVES_M];
}

/** How much a row grows from the coldest night to steel in the sun, where the weather says it. */
function heatOf(lengthM: number, frame: SteelFrame, heat: HeatC | null): SteelHeatView | null {
  if (heat === null) return null;
  return {
    lengthM,
    growMm: Math.round(barGrowthMm(lengthM, heat.lowC, heat.highC)),
    lowC: heat.lowC,
    sunC: steelInSunC(heat.highC),
    due: lengthM > frame.runM.metres,
    runM: frame.runM.metres,
  };
}

/** A picked rafter (its section) or a rail (its supports); `null` for any other part. */
function rafterOf(source: RowsSource, pick: SteelPick): SteelBarActs | null {
  const at = source.made === null ? null : steelPartAt(source.made, pick);
  if (pick.part !== 'bar' || at === null) return null;
  if (ROOF_RAIL_BARS.has(pick.kind)) return { kind: 'rail' };
  return barKindOf(pick.kind) === 'rafter' ? { kind: 'rafter' } : null;
}

/** The acts the picked part offers at the foot; `null` for a leg or a part with none of these. */
export function partActsOf(
  source: RowsSource,
  foot: StructureFoot | null,
  heat: HeatC | null,
): SteelBarActs | null {
  if (foot?.kind !== 'part') return null;
  const target = partTargetOf(source, foot.pick);
  if (target === null) return rafterOf(source, foot.pick);
  if (target.kind === 'purlin') {
    const { row, frame, at, index } = target;
    const spec = source.document?.panels?.kinds.find((kind) => kind.id === row.kind)?.spec;
    const upM = (row.way === 'upright' ? spec?.lengthMm : spec?.widthMm) ?? 0;
    const zones = zonesOf(source, row, frame, upM / MM_PER_M);
    return {
      kind: 'purlin',
      atM: at.places[index] ?? 0,
      lengths: target.lengths,
      zones,
      canMove: purlinWaysOf(at, index),
      canDrop: at.places.length > 1,
      bolted: frame.hold === 'bolts',
      row: row.id,
      joint: source.made === null ? null : cleatOf(source.made, foot.pick.row, target.bars),
    };
  }
  if (target.kind === 'brace')
    return { kind: 'brace', way: target.way, canCopy: target.way === 'along' && target.bays > 1 };
  if (target.kind === 'join') {
    const x = target.joins[target.index] ?? 0;
    const fromLegM = Math.min(...target.lines.map((line) => Math.abs(line - x)));
    return {
      kind: 'join',
      fromLegM,
      drop: joinDropFor(target)?.kind ?? null,
      heat: heatOf(target.run.to - target.run.from, target.frame, heat),
      barM: target.frame.barM.metres,
    };
  }
  const frame = steelRowAt(source.document, source.made, foot.pick.row)?.frame;
  if (frame === undefined) return null;
  const ids = target.ids;
  const [a, b] = [ids.indexOf(target.beam.from), ids.indexOf(target.beam.to)];
  return { kind: 'beam', bolt: frame.bolts.leg_rafter, canMove: [a > 0, b + 1 < ids.length] };
}
