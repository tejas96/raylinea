import { initContract } from '@ts-rest/core';
import { z } from 'zod';
import { signedInRefusals } from './error';

const c = initContract();

const foundPlaceSchema = z.object({
  /** The place in one line, to choose it from a list. */
  label: z.string(),
  /** By the names of the market's own form, as far as the map knows them. */
  address: z.record(z.string()),
  latitude: z.number(),
  longitude: z.number(),
  /** A house, or only its street, its town. */
  isHouse: z.boolean(),
});
export type FoundPlace = z.infer<typeof foundPlaceSchema>;

/** `away`: the service does not answer. `off`: none is set up. A typed address works without either. */
const placesSchema = z.object({
  state: z.enum(['there', 'away', 'off']),
  items: z.array(foundPlaceSchema),
  /** Whose data it is, as its licence asks. */
  credit: z.string().nullable(),
});
export type FoundPlaces = z.infer<typeof placesSchema>;

export const placeRoutes = c.router(
  {
    search: {
      method: 'GET',
      path: '',
      query: z.object({
        search: z.string().trim().min(3).max(200),
        latitude: z.coerce.number().min(-90).max(90).optional(),
        longitude: z.coerce.number().min(-180).max(180).optional(),
      }),
      summary: 'Addresses for what is typed',
      responses: { 200: placesSchema, ...signedInRefusals },
    },
    at: {
      method: 'GET',
      path: '/at',
      query: z.object({
        latitude: z.coerce.number().min(-90).max(90),
        longitude: z.coerce.number().min(-180).max(180),
      }),
      summary: 'The address of a pin',
      responses: { 200: placesSchema, ...signedInRefusals },
    },
  },
  { pathPrefix: '/places' },
);
