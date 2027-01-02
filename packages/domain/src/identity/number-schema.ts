import { z } from 'zod';
import { packLabel, packWhole } from '../market/stored-values';
import { CHECK_RULES, type CheckRule } from './check-digits';
import { type OfficialNumber, PLAIN_NUMBER, PRINTED_ON, type RegistrationKind } from './pack';

/** A rule of a newer release is one this code cannot work out, so it checks the pattern alone. */
export const checkRule: z.ZodType<CheckRule, z.ZodTypeDef, unknown> = z
  .string()
  .default('none')
  .transform((name) => CHECK_RULES.find((rule) => rule === name) ?? 'none');

/** An official number as a pack stores it. The defaults read a pack from before they were asked for. */
const officialNumberObject = z.object({
  type: z.string(),
  name: packLabel,
  isWord: z.boolean().default(PLAIN_NUMBER.isWord),
  pattern: z.string(),
  format: packLabel,
  signs: z.number().int().positive().nullable().default(null),
  ignores: z.string().default(''),
  check: checkRule,
  usual: z.string().nullable().default(null),
  shape: z.string().nullable().default(null),
  keepsMarks: z.boolean().default(false),
  secretWhen: z.string().nullable().default(null),
  mayFailCheck: z.boolean().default(PLAIN_NUMBER.mayFailCheck),
  isText: z.boolean().default(PLAIN_NUMBER.isText),
  tells: z.array(z.object({ what: z.string(), from: packWhole, to: packWhole })).default([]),
  holders: z
    .object({ at: packWhole, kinds: z.record(packLabel) })
    .nullable()
    .default(null),
  printedOn: z.enum(PRINTED_ON).default(PLAIN_NUMBER.printedOn),
  orPart: z.string().nullable().default(null),
  printedWith: z.string().nullable().default(null),
});
export const officialNumber: z.ZodType<OfficialNumber, z.ZodTypeDef, unknown> =
  officialNumberObject;

export const registrationKind: z.ZodType<RegistrationKind, z.ZodTypeDef, unknown> =
  officialNumberObject.extend({
    isByRegion: z.boolean(),
    ends: z.boolean(),
    issuer: packLabel.nullable(),
  });
