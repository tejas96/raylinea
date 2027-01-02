import { z } from 'zod';
import { orStart } from '../market/stored-values';
import { CONNECTION_FACTS, type EnergyPack, NO_ENERGY, USE_KINDS } from './pack';

/** `pack.energy` as a row stores it, validated whole. */
export const ENERGY_PACK_SCHEMA: z.ZodType<EnergyPack, z.ZodTypeDef, unknown> = orStart(
  NO_ENERGY,
  z.object({
    asks: z.array(z.enum(CONNECTION_FACTS)),
    gridCompanies: z.array(z.object({ name: z.string(), regions: z.array(z.string()) })),
    useIs: z.enum(USE_KINDS),
  }),
);
