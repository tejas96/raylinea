import {
  OBJECT_FOUND_KEY_MAX,
  OBJECT_HEIGHT_MAX_M,
  OBJECT_HEIGHT_MIN_M,
  OBJECT_KEEP_CLEAR_MAX_M,
  OBJECT_OUTLINE_CORNERS_MAX,
  OBJECT_OUTLINE_CORNERS_TOTAL_MAX,
  OBJECT_SHAPES,
  OBJECT_SIZE_MAX_M,
  OBJECT_SIZE_MIN_M,
  OBJECTS_READ_MAX,
  OBJECTS_SETTLED_MAX,
  VALUE_SETTERS,
} from '@raylinea/domain';
import { z } from 'zod';
import { uuidSchema } from '../common';
import { groundPointSchema, setMetres, storedName } from './roof';

/**
 * What stands on and round the roof on the wire (domain's `SiteObject`). Every reader
 * takes it one release before any studio writes it (`CLAUDE.md` §8, expand then contract): the
 * document schema is `.strict()`, so a reader from before it refuses a design that carries it.
 */

const setSwitch = z.object({ on: z.boolean(), setBy: z.enum(VALUE_SETTERS) }).strict();
const objectSize = setMetres(OBJECT_SIZE_MIN_M, OBJECT_SIZE_MAX_M);
/** The finder's key of a found thing: its kind and where it stands, made in the browser. */
const foundKey = z
  .string()
  .max(OBJECT_FOUND_KEY_MAX)
  .regex(/^[a-z0-9:._-]+$/);

export const siteObjectSchema = z
  .object({
    id: uuidSchema,
    kind: storedName,
    at: groundPointSchema,
    turnDeg: z.number().gt(-180).lte(180),
    on: uuidSchema.optional(),
    width: objectSize,
    depth: objectSize,
    height: setMetres(OBJECT_HEIGHT_MIN_M, OBJECT_HEIGHT_MAX_M),
    keepClear: setMetres(0, OBJECT_KEEP_CLEAR_MAX_M).optional(),
    castsShadow: setSwitch.optional(),
    blocksPanels: setSwitch.optional(),
    outline: z.array(groundPointSchema).min(3).max(OBJECT_OUTLINE_CORNERS_MAX).optional(),
    found: foundKey.optional(),
    locked: z.boolean().optional(),
    shape: z.enum(OBJECT_SHAPES).optional(),
  })
  .strict();
export type SiteObjectWire = z.infer<typeof siteObjectSchema>;

/** The things a design holds: up to `OBJECTS_READ_MAX`, each id once, their outlines within the total. */
export const siteObjectsSchema = z
  .array(siteObjectSchema)
  .max(OBJECTS_READ_MAX)
  .refine((objects) => new Set(objects.map((object) => object.id)).size === objects.length, {
    message: 'Each thing on the design has its own id.',
  })
  .refine(
    (objects) =>
      objects.reduce((sum, object) => sum + (object.outline?.length ?? 0), 0) <=
      OBJECT_OUTLINE_CORNERS_TOTAL_MAX,
    { message: 'The things hold more outline corners than a design keeps.' },
  );

/** The found things a person answered, by the finder's key. */
export const objectsSettledSchema = z.array(foundKey).max(OBJECTS_SETTLED_MAX);
