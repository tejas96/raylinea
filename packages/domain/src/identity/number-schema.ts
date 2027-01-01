import { z } from 'zod';
import { packLabel } from '../market/stored-values';
import { CHECK_RULES, type CheckRule } from './check-digits';
import type { OfficialNumber } from './pack';

/** A rule of a newer release is one this code cannot work out, so it checks the pattern alone. */
export const checkRule: z.ZodType<CheckRule, z.ZodTypeDef, unknown> = z
  .string()
  .default('none')
  .transform((name) => CHECK_RULES.find((rule) => rule === name) ?? 'none');

/** An official number as a pack stores it. The defaults read a pack from before they were asked for. */
export const officialNumber: z.ZodType<OfficialNumber, z.ZodTypeDef, unknown> = z.object({
  type: z.string(),
  name: packLabel,
  pattern: z.string(),
  format: packLabel,
  ignores: z.string().default(''),
  check: checkRule,
  usual: z.string().nullable().default(null),
  shape: z.string().nullable().default(null),
  keepsMarks: z.boolean().default(false),
  secretWhen: z.string().nullable().default(null),
});
