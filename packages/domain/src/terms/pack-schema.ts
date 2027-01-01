import { z } from 'zod';
import { packLabel } from '../market/stored-values';
import { TERM_NAMES, type TermsPack } from './pack';

/** `pack.terms` as a row stores it, validated whole. */
export const TERMS_PACK_SCHEMA: z.ZodType<TermsPack, z.ZodTypeDef, unknown> = z
  .object(Object.fromEntries(TERM_NAMES.map((name) => [name, packLabel.optional()])))
  .default({});
