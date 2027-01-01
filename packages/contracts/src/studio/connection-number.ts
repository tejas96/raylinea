import { CONNECTION_NUMBER_MAX } from '@raylinea/domain';
import { z } from 'zod';

/** What the power company knows a site by: its consumer number, or its application number. */
export const connectionNumberSchema = z
  .string()
  .trim()
  .min(1)
  .max(CONNECTION_NUMBER_MAX)
  .nullable();
