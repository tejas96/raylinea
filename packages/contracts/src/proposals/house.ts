import type { House3dCast, House3dFacts, House3dFile, HousePicture } from '@raylinea/domain';
import { HOUSE_PICTURE_KINDS, house3dPlaceOf } from '@raylinea/domain';
import { z } from 'zod';
import { geoPointSchema, uuidSchema } from '../common';

export const housePictureSchema = z.enum(HOUSE_PICTURE_KINDS);

const ofEach = <Schema extends z.ZodType>(schema: Schema) =>
  ({ cover: schema, whole: schema, top: schema, close: schema }) satisfies Record<
    HousePicture,
    Schema
  >;

/** The stored files of a house's pictures: all of them. */
export const houseFilesSchema = z.object(ofEach(uuidSchema)).strict();

/** The house as a document shows it, by short-lived addresses. */
export const shownHouseSchema = z.object({
  ...ofEach(z.string().url()),
  /** The house is the cover, in place of the picture of step 1. */
  onCover: z.boolean(),
  /** Google's map lies under it: its credit is printed with each. */
  googleMap: z.boolean(),
});
export type ShownHouse = z.infer<typeof shownHouseSchema>;

const ofEach3dFile = <Schema extends z.ZodType>(schema: Schema) =>
  ({ model: schema, ground: schema }) satisfies Record<House3dFile, Schema>;

/** The stored files of a house in 3D: both. */
export const house3dFilesSchema = z.object(ofEach3dFile(uuidSchema)).strict();

/** The house in 3D as a document has it. */
export const shownHouse3dSchema = z.object({
  /** The customer may turn it. `false`: a person switched it off, and nothing of it is handed out. */
  shown: z.boolean(),
  /** Its files by short-lived addresses; `null` while it is off. */
  files: z.object(ofEach3dFile(z.string().url())).nullable(),
  /** Google's map lies under it: its credit is shown with it. */
  googleMap: z.boolean(),
  /**
   * The link that the code on paper opens: the customer's own, or on a second contact's copy that contact's.
   * `null`: the paper is of a draft, whose code comes with the version it becomes; the 3D is off; the customer's
   * link was closed; the reader may not hand out a link; or they are on one already.
   */
  link: z.string().url().nullable(),
});
export type ShownHouse3d = z.infer<typeof shownHouse3dSchema>;

/** What a house's 3D file says beside its shapes, held to on every read of one: it was written on a device. */
export const house3dFactsSchema: z.ZodType<House3dFacts, z.ZodTypeDef, unknown> = z.object({
  turn: z.number(),
  middle: z.object({ east: z.number(), north: z.number(), up: z.number() }),
  reachM: z.number().positive(),
  way: z.number(),
  place: geoPointSchema.transform(house3dPlaceOf),
  timeZone: z.string().min(1),
});

/** The same of one of its surfaces: a page never fails for one that it cannot read. */
export const house3dCastSchema = z
  .object({
    none: z.literal(true).optional(),
    thin: z.literal(true).optional(),
    pastM: z.number().nonnegative().optional(),
  } satisfies Record<keyof House3dCast, z.ZodTypeAny>)
  .catch({}) satisfies z.ZodType<House3dCast, z.ZodTypeDef, unknown>;
