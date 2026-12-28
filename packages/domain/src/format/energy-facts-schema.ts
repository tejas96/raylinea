import { z } from 'zod';
import { ENERGY_SET } from '../studio/hand-energy';
import { PANEL_FALL_MAX_PCT } from '../studio/panels';
import {
  ENERGY_FACTS_DEFAULT as D,
  type EnergyMarketFacts,
  type StartPercent,
  WIRED_LOSSES,
} from './energy-facts';

/**
 * `pack.formats.energy` as a row stores it. Each fact a row may leave out reads the code's value, so a pack
 * stored before the energy facts opens with them all, and one stored before a later fact opens with that one. A
 * number and the paper it comes from stand, or are left out, together.
 */

const percent = z.number().min(0).max(100);
const source = z.string().min(1).max(400);
const from = (start: StartPercent, most = percent) =>
  z.object({ percent: most, source }).default(start);

/** One fact for each name, each with its own start. */
function each<Name extends string>(
  names: readonly Name[],
  starts: Readonly<Record<Name, StartPercent>>,
) {
  const shape = Object.fromEntries(names.map((name) => [name, from(starts[name])])) as Record<
    Name,
    ReturnType<typeof from>
  >;
  return z.object(shape).default({} as never);
}

const limitStep = z.object({ kwEach: z.number().positive().max(10), percent });

export const ENERGY_FACTS_SCHEMA = z.object({
  start: each(ENERGY_SET, D.start),
  unwired: each(WIRED_LOSSES, D.unwired),
  yearlyFall: from(D.yearlyFall, percent.max(PANEL_FALL_MAX_PCT.yearlyFallPct)),
  cableYear: from(D.cableYear),
  limit: z
    .object({
      kwhPerKwp: z.number().positive().max(10_000),
      steps: z
        .array(limitStep)
        .min(2)
        .max(60)
        .refine(
          (steps) => steps.every((step, i) => i === 0 || (steps[i - 1]?.kwEach ?? 0) < step.kwEach),
          'Steps are listed from the smallest inverter.',
        ),
      source,
    })
    .default({ ...D.limit, steps: [...D.limit.steps] }),
}) satisfies z.ZodType<EnergyMarketFacts, z.ZodTypeDef, unknown>;
