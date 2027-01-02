import { z } from 'zod';
import { orStart } from '../market/stored-values';
import { NO_PRIVACY, type PrivacyPack } from './pack';

const time = z
  .object({ count: z.number().int().positive(), unit: z.enum(['days', 'workdays', 'months']) })
  .nullable();
const times = z.object({ confirm: time, answer: time, more: time });
const months = z.number().int().positive().nullable();

/** `pack.privacy` as a row stores it, validated whole. */
export const PRIVACY_PACK_SCHEMA: z.ZodType<PrivacyPack, z.ZodTypeDef, unknown> = orStart(
  NO_PRIVACY,
  z.object({
    requests: times,
    requestsByRegion: z.record(times),
    leadKeep: z.object({ usual: months, most: months }),
    notice: z.object({ isNeeded: z.boolean(), since: z.string().nullable(), within: time }),
  }),
);
