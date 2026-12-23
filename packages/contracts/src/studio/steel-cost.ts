import { STEEL_COST_WEIGHTS_MAX } from '@raylinea/domain';
import { z } from 'zod';
import { currencyCodeSchema, nonNegativeAmountSchema } from '../common';

/** One weight in kg: up to nine whole digits, so the steel of a plant of any size is priced. */
const KILOS = '\\d{1,9}(\\.\\d{1,3})?';

/**
 * `kg=813,924`: one to `STEEL_COST_WEIGHTS_MAX` weights in kg, each the kilos of the whole bars the
 * Parts list names. The price itself is worked out on the server: no device computes money.
 */
export const steelCostQuerySchema = z.object({
  kg: z
    .string()
    .regex(
      new RegExp(`^${KILOS}(,${KILOS}){0,${STEEL_COST_WEIGHTS_MAX - 1}}$`),
      `one to ${STEEL_COST_WEIGHTS_MAX} weights in kg, each with at most three decimals`,
    )
    .transform((list) => list.split(',').map(Number)),
});
export type SteelCostQuery = z.infer<typeof steelCostQuerySchema>;

/**
 * What the steel costs at the company's price for a kg of steel, the one `per_kg_steel` rate of its
 * price book in force: that rate, and one amount for each weight asked, in the same order. With no
 * such rate there is no price: `ratePerKg` is `null`, and the studio shows no amount anywhere.
 */
export const steelCostSchema = z.union([
  z.object({
    currencyCode: currencyCodeSchema,
    ratePerKg: nonNegativeAmountSchema,
    amounts: z.array(nonNegativeAmountSchema).min(1).max(STEEL_COST_WEIGHTS_MAX),
  }),
  z.object({ ratePerKg: z.null() }),
]);
export type SteelCostWire = z.infer<typeof steelCostSchema>;
