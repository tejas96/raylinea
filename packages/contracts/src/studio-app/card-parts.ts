import { z } from 'zod';

/** The product's own id of a company, a person, a deal: its words, and never ours. */
export const refSchema = z.string().trim().min(1).max(120);

const PICTURE_BASE64_MAX = 1_400_000;
/** A picture goes in the card itself, so the studio opens no address that a product names. */
export const pictureOnCardSchema = z
  .object({
    contentType: z.enum(['image/png', 'image/jpeg']),
    base64: z
      .string()
      .min(1)
      .max(PICTURE_BASE64_MAX)
      .regex(/^[A-Za-z0-9+/]+={0,2}$/),
  })
  .strict();
export type PictureOnCard = z.infer<typeof pictureOnCardSchema>;

/** What became of a card: taken, or ignored because the studio has `number` already. */
export const cardTakenShape = { taken: z.boolean(), number: z.number().int().nonnegative() };
