import type { HousePicture } from '@raylinea/domain';
import { HOUSE_PICTURES } from '@raylinea/domain';
import { z } from 'zod';
import { uuidSchema } from '../common';

export const housePictureSchema = z.enum(HOUSE_PICTURES);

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
