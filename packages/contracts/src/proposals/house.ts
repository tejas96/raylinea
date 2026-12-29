import type {
  House3dCast,
  House3dFacts,
  House3dFile,
  HousePicture,
  HouseSunFacts,
  HouseSunRead,
  SunPicture,
} from '@raylinea/domain';
import {
  HOUSE_PICTURE_KINDS,
  house3dPlaceOf,
  SHADE_SOURCES,
  SHADE_SOURCES_SHOWN,
} from '@raylinea/domain';
import { z } from 'zod';
import { extensibleEnum, geoPointSchema, uuidSchema } from '../common';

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

const ofEachSun = <Schema extends z.ZodType>(schema: Schema) =>
  ({
    sun_year: schema,
    sun_longest_morning: schema,
    sun_longest_noon: schema,
    sun_longest_afternoon: schema,
    sun_shortest_morning: schema,
    sun_shortest_noon: schema,
    sun_shortest_afternoon: schema,
  }) satisfies Record<SunPicture, Schema>;

/** The stored files of the pictures of the sun on a house's panels: all of them. */
export const sunFilesSchema = z.object(ofEachSun(uuidSchema)).strict();

const LAST_HOUR = 23;
const share = z.number().min(0).max(1);
const sunHourSchema = z.object({
  /** The hour of the site's own clock. */
  clock: z.number().int().min(0).max(LAST_HOUR),
  /** The panels that shade lies on. */
  shaded: z.number().int().nonnegative(),
});
const sunDaySchema = z.object({
  /** The day is its 21st: June is the longest north of the equator, December south of it. */
  month: z.union([z.literal(6), z.literal(12)]),
  hours: z.object({ morning: sunHourSchema, noon: sunHourSchema, afternoon: sunHourSchema }),
});
const sunFactsShape = {
  panels: z.number().int().positive(),
  /** The share of the year's sun that reaches the panels, and what the panel with the least keeps. */
  share,
  least: share,
  /** The scan of the place was read, so what stands near the house is in it. */
  scanned: z.boolean(),
  days: z.object({ longest: sunDaySchema, shortest: sunDaySchema }),
};

/** The sun on a design's panels as its device worked it out. */
export const houseSunFactsSchema = z
  .object({
    ...sunFactsShape,
    /** What makes the shade, the largest first. */
    from: z.array(z.enum(SHADE_SOURCES)).max(SHADE_SOURCES_SHOWN),
  })
  .refine(({ days }) => days.longest.month !== days.shortest.month, {
    message: 'The longest and the shortest day are of one month.',
  })
  .refine(
    ({ panels, days }) =>
      Object.values(days).every(({ hours }) =>
        Object.values(hours).every(({ shaded }) => shaded <= panels),
      ),
    { message: 'Shade lies on more panels than there are.' },
  ) satisfies z.ZodType<HouseSunFacts>;

const shownSunShape = {
  facts: z.object({ ...sunFactsShape, from: z.array(extensibleEnum(SHADE_SOURCES)) }),
  pictures: z.object(ofEachSun(z.string().url())),
  /** Google's map lies under it: its credit is printed with them. */
  googleMap: z.boolean(),
};
/** Named, as the document's own schema is: spelled out in it, its type is too deep. */
export interface ShownSunSchema extends z.ZodObject<typeof shownSunShape> {}
/** The sun and the shade on the house as a document shows them, its pictures by short-lived addresses. */
export const shownSunSchema: ShownSunSchema = z.object(shownSunShape);
export type ShownSun = z.infer<typeof shownSunSchema>;

/** The sun on a house as its page and its card are drawn; with no `pictures` it is the platform's own example. */
export interface DrawnSun extends Pick<ShownSun, 'googleMap'> {
  readonly facts: HouseSunRead;
  readonly pictures: ShownSun['pictures'] | null;
}
