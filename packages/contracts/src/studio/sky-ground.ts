import { SKY_PICTURE_GAPS, SKY_PICTURE_SOURCES, TILE_ADDRESS_SLOTS } from '@raylinea/domain';
import { z } from 'zod';
import { extensibleEnum, geoPointSchema } from '../common';

/** A box of the site's ground, in metres east and north of the pin. */
const groundBoxShape = {
  west: z.number(),
  south: z.number(),
  east: z.number(),
  north: z.number(),
};

/** An address the browser loads from the map service itself: never one of ours. */
const providerAddressSchema = z.string().url().startsWith('https://');

/**
 * A picture of the ground the browser loads from Google itself (the owner's plan of
 * 11 Dec 2026): its address — signed with the api's secret where one is set — its zoom, the ground
 * one of its pixels covers, and the ground it covers. Google lets the browser keep it 24 hours.
 */
export const skyGroundPictureSchema = z.object({
  address: providerAddressSchema,
  zoom: z.number().int().nonnegative(),
  metresPerPixel: z.number().positive(),
  ...groundBoxShape,
});
export type SkyGroundPicture = z.infer<typeof skyGroundPictureSchema>;

/** An area of the ground and the sharpest zoom Google holds in it. */
export const skyGroundZoomAreaSchema = z.object({
  zoom: z.number().int().nonnegative(),
  ...groundBoxShape,
});

/** Google's line naming the imagery's owners, at one zoom: the line changes as the zoom does. */
export const skyGroundCreditSchema = z.object({
  zoom: z.number().int().nonnegative(),
  line: z.string(),
});

/**
 * The site's ground as the studio draws it, or why it cannot: one wide picture sized by the
 * design's mount, a wider one for zooming out (`widerZoomOf`), and the tiles' address,
 * sharpest-zoom areas and credit lines, for the sharp tiles loaded where a person zooms in.
 * The map itself is never stored by us: the browser loads every picture and tile from Google, which
 * lets it keep them 24 hours. The pictures of a design's house, taken over it for its proposal, are
 * stored: a proposal that was sent keeps showing them. A design with no ground plan falls back to the
 * sky picture route.
 */
export const skyGroundSchema = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('ground'),
    source: extensibleEnum(SKY_PICTURE_SOURCES),
    /** The pin the plan was made for: every box is in metres from it, and tiles are cut by it. */
    pin: geoPointSchema,
    wide: skyGroundPictureSchema,
    wider: skyGroundPictureSchema,
    /** The ground the studio may show: its farthest zoom out, round the pin. */
    reach: z.object(groundBoxShape),
    tiles: z.object({
      /** A tile's address, with `{z}`, `{x}` and `{y}` for its zoom, column and row. */
      address: providerAddressSchema
        .includes(TILE_ADDRESS_SLOTS.zoom)
        .includes(TILE_ADDRESS_SLOTS.column)
        .includes(TILE_ADDRESS_SLOTS.row),
      /** When the tile session ends: the ground plan is asked again before it. */
      endsAt: z.string().datetime(),
    }),
    /** Google's sharpest zoom at the pin: how close the camera comes. */
    sharpestZoom: z.number().int().nonnegative(),
    zoomAreas: z.array(skyGroundZoomAreaSchema),
    credits: z.array(skyGroundCreditSchema).min(1),
  }),
  z.object({ kind: z.literal('none'), gap: extensibleEnum(SKY_PICTURE_GAPS) }),
]);
export type SkyGroundWire = z.infer<typeof skyGroundSchema>;
export type SkyGround = Extract<SkyGroundWire, { kind: 'ground' }>;
