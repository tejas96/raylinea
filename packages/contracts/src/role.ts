import { ALL_PAGES, ALL_RIGHTS, ROLE_NAME_MAX, ROLE_NOTE_MAX } from '@raylinea/domain';
import { initContract } from '@ts-rest/core';
import { z } from 'zod';
import { extensibleEnum, uuidSchema } from './common';
import { changeRefusals, recordRefusals, refusal, SEAT_MOVED, signedInRefusals } from './error';
import { namesOf, roleNameSchema } from './person';

const c = initContract();
const byId = z.object({ id: uuidSchema });
const rights = z.array(z.enum(namesOf(ALL_RIGHTS)));
const pages = z.array(z.enum(namesOf(ALL_PAGES)));
const roleName = z.string().trim().min(1).max(ROLE_NAME_MAX);
const roleNote = z.string().trim().max(ROLE_NOTE_MAX);
const ROLES_MAX = 100;

export const roleSchema = roleNameSchema.extend({
  /** One of the ready ones: it can be reset, and not deleted. */
  isReady: z.boolean(),
  /** Whether its rights and pages may change. Owner and partner only take another name. */
  isOpen: z.boolean(),
  /** These and `peopleCount` are empty for who manages neither the roles nor the team. */
  rights: z.array(extensibleEnum(namesOf(ALL_RIGHTS))),
  hiddenPages: z.array(extensibleEnum(namesOf(ALL_PAGES))),
  /** What it is for, in the company's own words. */
  note: z.string().nullable(),
  /** The roles whose people it may give work to, with the right for it. `null` is everybody. */
  givesTo: z.array(uuidSchema).nullable(),
  peopleCount: z.number().int(),
  version: z.number().int(),
  updatedAt: z.string().datetime(),
  updatedByName: z.string().nullable(),
});
export type Role = z.infer<typeof roleSchema>;

export const roleChangeSchema = z.object({
  version: z.number().int(),
  /** `null` gives a ready role its own name back. */
  name: roleName.nullable().optional(),
  note: roleNote.nullable().optional(),
  givesTo: z.array(uuidSchema).max(ROLES_MAX).nullable().optional(),
  /** Only those that were turned. All others stay as they are, whoever changed them meanwhile. */
  rights: z.object({ on: rights, off: rights }).optional(),
  pages: z.object({ shown: pages, hidden: pages }).optional(),
});
export type RoleChange = z.infer<typeof roleChangeSchema>;

/** What each role of the company may do and see. */
export const roleRoutes = c.router(
  {
    list: {
      method: 'GET',
      path: '',
      summary: 'The roles of the company, the ready ones first',
      responses: { 200: z.object({ items: z.array(roleSchema) }), ...signedInRefusals },
    },
    create: {
      method: 'POST',
      path: '',
      body: z.object({ fromId: uuidSchema, name: roleName, note: roleNote.nullable().optional() }),
      summary: 'Make a role as a copy of another',
      responses: {
        201: roleSchema,
        ...recordRefusals,
        409: refusal('NAME_TAKEN', SEAT_MOVED),
        422: refusal('ROLE_CLOSED', 'BEYOND_OWN_RIGHTS'),
      },
    },
    change: {
      method: 'PATCH',
      path: '/:id',
      pathParams: byId,
      body: roleChangeSchema,
      summary: 'Change a role; it counts at once for everybody who has it',
      responses: {
        200: roleSchema,
        ...changeRefusals,
        409: refusal('CONFLICT', 'NAME_TAKEN', SEAT_MOVED),
        422: refusal(
          'ROLE_CLOSED',
          'BEYOND_OWN_RIGHTS',
          'NEEDS_RIGHT',
          'RIGHT_LOCKED',
          'NAME_MISSING',
        ),
      },
    },
    reset: {
      method: 'POST',
      path: '/:id/reset',
      pathParams: byId,
      body: z.object({ version: z.number().int() }),
      summary: 'Give a role the rights and pages it started with',
      responses: {
        200: roleSchema,
        ...changeRefusals,
        422: refusal('ROLE_CLOSED', 'BEYOND_OWN_RIGHTS'),
      },
    },
    remove: {
      method: 'POST',
      path: '/:id/removal',
      pathParams: byId,
      body: z.object({ moveToId: uuidSchema.optional() }),
      summary: 'Delete a role and move its people and open invites to another',
      responses: {
        204: c.noBody(),
        ...recordRefusals,
        422: refusal('ROLE_READY', 'ROLE_IN_USE', 'BEYOND_OWN_RIGHTS'),
      },
    },
  },
  { pathPrefix: '/roles' },
);
