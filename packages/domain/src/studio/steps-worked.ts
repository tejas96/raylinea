import type { SteelMarketFacts } from '../format/steel-facts';
import { PHASE_COUNT, type SupplyPhase } from '../format/supply-phase';
import { wiringCablesOf } from './cable-router';
import type { StudioDocument } from './document';
import type { LegsMade } from './drawing-words';
import type { RoofFacts } from './roof-levels';
import { roofSceneOf } from './roof-scene-build';
import { roofsWorked } from './roof-worked';
import { legsMadeOf } from './steel-counted';
import type { SteelMade } from './steel-maker';
import { steelAnswerOf } from './steel-maker-answer';
import { wiringLegsOf } from './wiring-legs';
import type { WiringRules } from './wiring-lengths';
import type { WiredAsk } from './wiring-parts';
import { onMeter } from './wiring-phases';
import { wiringWorkedOf } from './wiring-protect';
import { wiringReadOf } from './wiring-reads';
import { siteKw } from './wiring-site';
import { onLikelyMeter } from './wiring-supply';

/**
 * What the Structure step and the Wiring step work out of a design, in one go: for a server, which has the
 * design and no screens.
 */

export interface StepsAsk {
  readonly document: StudioDocument;
  readonly facts: RoofFacts;
  readonly latitude: number;
  readonly steel: SteelMarketFacts;
  readonly rules: WiringRules;
  /** What the site's meter has; `null`: nobody told. */
  readonly supplyPhase: SupplyPhase | null;
}

export interface StepsWorked {
  /** `null`: the design has no steel. */
  readonly legs: LegsMade | null;
  /** `null`: it has no wiring. */
  readonly wired: WiredAsk | null;
}

/** The steel of every row; `null`: no row has a frame. */
function steelMade({ document, facts, latitude, steel: pack }: StepsAsk): SteelMade | null {
  const { steel, ...bare } = document;
  if (steel === undefined || steel.rows.length === 0) return null;
  const ask = { document: bare, facts, latitude, steel, walkUnderFreeM: null, pack };
  return steelAnswerOf(ask).made;
}

/** The wiring as its meter makes it; its cables go down the legs of the steel. */
function wiredOf(ask: StepsAsk, made: SteelMade | null): WiredAsk | null {
  const { document, facts: roofs, latitude, rules, supplyPhase } = ask;
  if (document.wiring === undefined) return null;
  const { facts } = rules;
  const phases = supplyPhase && PHASE_COUNT[supplyPhase];
  const wiring = onMeter(document.wiring, phases);
  const likely = onLikelyMeter(wiring, phases, siteKw(document), facts.supply);
  const { legs, frames } = wiringLegsOf(made);
  const cables = wiringCablesOf({
    ...{ document: { ...document, wiring: likely }, wiring, frames, rules },
    scene: roofSceneOf(document, roofs, roofsWorked(document, roofs, latitude)),
    legs: new Map(Object.entries(legs)),
  });
  const shown = { ...document, wiring };
  const read = wiringReadOf(shown, wiring, rules);
  return {
    wiring,
    read,
    cables,
    facts,
    worked: wiringWorkedOf(shown, wiring, read, cables, rules),
  };
}

export function stepsWorkedOf(ask: StepsAsk): StepsWorked {
  const { document } = ask;
  const made = steelMade(ask);
  const { steel } = document;
  return {
    legs: made === null || steel === undefined ? null : legsMadeOf(made, document, steel),
    wired: wiredOf(ask, made),
  };
}
