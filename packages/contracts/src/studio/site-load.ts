import { SITE_LOAD_MAX_KW, SITE_LOAD_MIN_KW } from '@raylinea/domain';
import { z } from 'zod';

/** The load that the power company allows a site, in kW. */
export const sanctionedLoadSchema = z
  .number()
  .positive()
  .max(SITE_LOAD_MAX_KW)
  .refine((load) => load >= SITE_LOAD_MIN_KW, `At least ${SITE_LOAD_MIN_KW} kW.`);
