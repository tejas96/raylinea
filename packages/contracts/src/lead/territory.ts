import { AREA_NAME_MAX, AREA_PLACES_MAX, PLACE_KINDS } from '@raylinea/domain';
import { initContract } from '@ts-rest/core';
import { z } from 'zod';
import { extensibleEnum, uuidSchema } from '../common';
import { changeRefusals, recordRefusals, refusal, signedInRefusals } from '../error';
import { memberFaceSchema } from '../person';

const c = initContract();
const byId = z.object({ id: uuidSchema });
const version = z.number().int();
const PEOPLE_MAX = 500;
const PLACE_MAX = 60;

const placeSchema = z.object({
  kind: z.enum(PLACE_KINDS),
  value: z.string().trim().min(1).max(PLACE_MAX),
});
const territorySchema = z.object({
  id: uuidSchema,
  name: z.string(),
  places: z.array(z.object({ kind: extensibleEnum(PLACE_KINDS), value: z.string() })),
  members: z.array(memberFaceSchema),
  /** Open leads whose house is there. */
  leads: z.number().int(),
  version,
});
export type Territory = z.infer<typeof territorySchema>;
const territoriesSchema = z.object({
  items: z.array(territorySchema),
  /** Open leads whose house is in no area. */
  leadsOutside: z.number().int(),
});
export type Territories = z.infer<typeof territoriesSchema>;
const areaFields = z.object({
  name: z.string().trim().min(1).max(AREA_NAME_MAX),
  places: z.array(placeSchema).max(AREA_PLACES_MAX),
  memberIds: z.array(uuidSchema).max(PEOPLE_MAX),
});
export type NewTerritory = z.infer<typeof areaFields>;
const refusedArea = refusal('NAME_TAKEN', 'TOO_MANY', 'NOT_ACTIVE', 'CANNOT_TAKE');

/** Areas that a company sells in, and whose they are. */
export const territoryRoutes = c.router(
  {
    list: {
      method: 'GET',
      path: '',
      summary: 'The areas with their people and their open leads',
      responses: { 200: territoriesSchema, ...signedInRefusals },
    },
    create: {
      method: 'POST',
      path: '',
      body: areaFields,
      summary: 'Draw an area',
      responses: { 200: territoriesSchema, ...signedInRefusals, 422: refusedArea },
    },
    change: {
      method: 'PATCH',
      path: '/:id',
      pathParams: byId,
      body: areaFields.partial().extend({ version }),
      summary: 'Change an area',
      responses: { 200: territoriesSchema, ...changeRefusals, 422: refusedArea },
    },
    remove: {
      method: 'DELETE',
      path: '/:id',
      pathParams: byId,
      body: c.noBody(),
      summary: 'Delete an area; its leads stay with whom they are',
      responses: { 200: territoriesSchema, ...recordRefusals },
    },
  },
  { pathPrefix: '/territories' },
);
