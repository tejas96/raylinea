import { checksTable, pointsTable, stepsTable } from './drawing-handover-rows';
import {
  type BoxLooked,
  CALL_WHEN,
  type HandoverStep,
  type HandoverWords,
  type YearlyCheck,
} from './drawing-handover-words';
import type { PlanAsk } from './drawing-plan';
import type { DrawingAsk } from './drawing-set';
import type { Fact } from './drawing-tables';
import type { DrawingWords } from './drawing-words';
import type { HandoverTable } from './handover-paper';
import { rodsOf } from './panels-safety';
import { spotKindOf } from './steel-maker-kinds';
import { feedingOf } from './wiring-lines';
import { type WiredAsk, wiringPartsOf } from './wiring-parts';
import { boardsNeeded, shutdownOf, staysLive } from './wiring-shutdown';

/** The O&M manual: how the plant of a design is switched off and on, cleaned, and looked at. */

interface Words {
  readonly drawing: DrawingWords;
  readonly own: HandoverWords;
}

const hasBattery = (wired: WiredAsk | null): boolean => (wired?.wiring.batteries ?? []).length > 0;

/** One switch after the other, as the customer's drawing has them, and then the same back to the first. */
function switchTables(wired: WiredAsk, { drawing, own }: Words): readonly HandoverTable[] {
  const { switchOff } = drawing.electric.safety;
  const { part, step } = own;
  const steps = shutdownOf(wired, wiringPartsOf(wired));
  const isLive = staysLive(wired);
  return [
    stepsTable(part.off, [
      ...steps.map(switchOff.step),
      ...(isLive ? [step.dark] : []),
      switchOff.still(isLive),
    ]),
    stepsTable(part.on, [
      ...[...steps].reverse().map(switchOff.stepOn),
      wired.wiring.grid === 'none' ? step.starts : step.starts_grid,
    ]),
  ];
}

/** From here on a person slips on a wet roof, whatever they wear. */
const STEEP_DEG = 10;

function cleanSteps({ document, tables }: PlanAsk, words: HandoverWords): readonly string[] {
  const steps: readonly (readonly [HandoverStep, boolean])[] = [
    ['dusty', true],
    ['cool', true],
    ['soft', true],
    ['keep_dry', true],
    ['never_stand', true],
    ['walkway', (document.steel?.walks ?? []).length > 0],
    ['steep', tables.some(({ ground }) => ground.slopeDeg >= STEEP_DEG)],
    ['broken', true],
  ];
  return steps.flatMap(([step, isIn]) => (isIn ? [words.step[step]] : []));
}

/** The boxes that the design has: many an inverter has all of a DCDB inside. */
function boxesOf(wired: WiredAsk): readonly BoxLooked[] {
  const { boards, mains } = boardsNeeded(wired);
  const has: readonly (readonly [BoxLooked, boolean])[] = [
    ['dc_box', wiringPartsOf(wired).boxes.some(({ dcdb }) => dcdb !== null)],
    ['combiner', wired.cables.combinerStands.length > 0],
    ['main_board', mains > 0],
    ['board', boards > 0],
  ];
  return has.flatMap(([box, isIn]) => (isIn ? [box] : []));
}

function yearlyChecks(ask: DrawingAsk & PlanAsk, words: HandoverWords): readonly Fact[] {
  const { document, wired, steel, yearKwh } = ask;
  const spots = steel?.made.spots.kind ?? [];
  const pits = wired?.cables.earth.pits.length ?? 0;
  const boxes = wired === null ? [] : boxesOf(wired);
  const looked = (checks: readonly (readonly [YearlyCheck, boolean])[]) =>
    checks.flatMap(([check, isIn]) => (isIn ? [words.yearly[check]] : []));
  return [
    ...looked([
      ['panels', true],
      ['steel', steel !== null],
      ['blocks', spots.some((kind) => spotKindOf(kind) === 'block')],
      ['rails', (document.panels?.safety?.lines ?? []).length > 0],
      ['cables', true],
      ['inverter', wired !== null && staysLive(wired)],
    ]),
    ...(boxes.length === 0 ? [] : [words.boxes(boxes)]),
    ...looked([
      ['battery', hasBattery(wired)],
      ['rods', rodsOf(document).length > 0],
    ]),
    ...(wired === null || pits === 0 ? [] : [words.earth(pits, wired.facts.earth.mostOhm)]),
    ...(typeof yearKwh === 'number' ? [words.energy(yearKwh)] : []),
  ];
}

/** Everything of the manual but what the plant is, and who to call. */
export function manualTables(ask: DrawingAsk & PlanAsk, words: Words): readonly HandoverTable[] {
  const { own } = words;
  const wired = feedingOf(ask.wired);
  return [
    ...(wired === null ? [] : switchTables(wired, words)),
    pointsTable(own.part.clean, cleanSteps(ask, own)),
    checksTable(own.part.yearly, yearlyChecks(ask, own)),
    pointsTable(
      own.part.call,
      CALL_WHEN.map((when) => own.call[when]),
    ),
  ];
}
