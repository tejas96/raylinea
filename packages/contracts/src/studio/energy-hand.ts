import type { EnergyHand } from '@raylinea/domain';
import { z } from 'zod';

/** More names than a year ever has losses. */
const LOSSES_MAX = 40;

/** Losses of a year, in percent by name. A name that this release does not know is kept, not refused. */
export const lossesSchema = z
  .record(z.string().max(40), z.number().min(0).max(100))
  .refine((losses) => Object.keys(losses).length <= LOSSES_MAX, 'Too many losses.');

/**
 * What a person said of a design's losses in a year, each in percent by its name. A name or a part that this
 * release does not know is kept, not refused, so a design that a later release saved is saved again whole.
 */
export const energyHandSchema: z.ZodType<EnergyHand, z.ZodTypeDef, unknown> = z
  .object({ losses: lossesSchema.optional() })
  .passthrough();
