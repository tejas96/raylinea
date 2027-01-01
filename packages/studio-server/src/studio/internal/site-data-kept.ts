import {
  type HeightMapAnswer,
  heightGridWireSchema,
  pictureGridWireSchema,
  siteBuildingSchema,
  siteEaveSchema,
} from '@raylinea/contracts';
import {
  type Coordinate,
  type GroundBox,
  HEIGHT_DATA_KEEP_DAYS,
  HEIGHT_DATA_QUALITIES,
} from '@raylinea/domain';
import { gridToWire, pictureToWire, siteReadOf } from '@raylinea/domain/studio-kernel';
import { z } from 'zod';
import { bandsOf } from './geotiff-read';

/**
 * What the api keeps of a place's height data for up to 30 days, as Google's terms for it allow: Google's answers as they came — the panels step reads them later with no new call — and
 * the site data read from them, so a place is read once a month whoever designs there. Every kept
 * shape names the moment it was kept; one older than 30 days is never served.
 */

const DAY_MS = 86_400_000;
const KEEP_MS = HEIGHT_DATA_KEEP_DAYS * DAY_MS;

/** A call's middle, snapped to a grid about 22 m a side, so neighbours' pins share one call. */
const SNAP_DEG = 0.0002;

export const snapped = (point: Coordinate): Coordinate => ({
  latitude: Math.round(point.latitude / SNAP_DEG) * SNAP_DEG,
  longitude: Math.round(point.longitude / SNAP_DEG) * SNAP_DEG,
});

/** Four decimals of a degree, about 10 m: the snap's grid is coarser. */
const KEY_DIGITS = 4;
const RGB = 3;

/** Five decimals of a degree, about a metre: Google answers the one building nearest a point. */
const POINT_DIGITS = 5;
const pointOf = (point: Coordinate) =>
  `${point.latitude.toFixed(POINT_DIGITS)}_${point.longitude.toFixed(POINT_DIGITS)}`;

const placeOf = (point: Coordinate) =>
  `${point.latitude.toFixed(KEY_DIGITS)}_${point.longitude.toFixed(KEY_DIGITS)}`;

/** A place list covers a square a thousandth of a degree a side: about 110 m north to south. */
const SQUARES_PER_DEGREE = 1000;

/** A square of the place lists, by its south-west corner in thousandths of a degree. */
export interface Square {
  readonly north: number;
  readonly east: number;
}

export const squareOf = (point: Coordinate): Square => ({
  north: Math.floor(point.latitude * SQUARES_PER_DEGREE),
  east: Math.floor(point.longitude * SQUARES_PER_DEGREE),
});

export const keys = {
  heightMap: (call: Coordinate, radiusM: number, sharpest: boolean) =>
    `solar/height-map/${placeOf(call)}_${Math.round(radiusM)}${sharpest ? '_sharpest' : ''}.json`,
  building: (point: Coordinate) => `solar/building/${pointOf(point)}.json`,
  horizon: (call: Coordinate) => `pvgis/horizon/${placeOf(call)}.json`,
  skyShare: (call: Coordinate) => `pvgis/sky-share/${placeOf(call)}.json`,
  /** Which kept height map covers a pin: its own call's, wherever its roofs put that call. */
  pinMap: (pin: Coordinate) => `solar/pin-map/${pointOf(pin)}.json`,
  /** The place list of a square: the keys of the answers kept near it. */
  near: (square: Square) => `solar/near/${square.north}_${square.east}.json`,
};

/**
 * The kept shapes' version: a kept answer of another version — written by a release before a
 * change to these shapes — is read as none and asked again, never served as this shape.
 */
export const keptVersion = 1;

const keptSchema = { v: z.literal(keptVersion), keptAt: z.number() };
const dataOnSchema = z.string().nullable();

/** A height map as kept: read round its call's middle, on its own datum. */
export const keptHeightMapSchema = z.object({
  ...keptSchema,
  /** The point the map was asked and read round: every place in it is in metres from here. */
  middle: z.object({ latitude: z.number(), longitude: z.number() }),
  /**
   * Its places were read in true metres. Absent from a map a release before kept, whose metres north
   * were a round Earth's, 0.6 % too long: it is read again from its own files (`SiteDataStore.mapAt`).
   */
  trueMetres: z.literal(true).optional(),
  quality: z.enum(HEIGHT_DATA_QUALITIES),
  dataOn: dataOnSchema,
  /** Metres above sea level that the kept heights count from. */
  datumM: z.number(),
  /** The whole map at its own sharpness, metres east and north of the call's middle. */
  grid: heightGridWireSchema,
  buildings: z.array(siteBuildingSchema),
  eaves: z.array(siteEaveSchema),
  straightDown: pictureGridWireSchema.nullable(),
  /** Google's files as they came, as base64. */
  files: z.object({ surface: z.string(), buildings: z.string(), picture: z.string().nullable() }),
});
export type KeptHeightMap = z.infer<typeof keptHeightMapSchema>;

/** Where the height map covering a pin is kept: the straight-down picture is read from it. */
export const keptPinMapSchema = z.object({ ...keptSchema, key: z.string().min(1) });

/** A place Google holds no height map of — kept too, so it is not asked again for 30 days. */
export const keptNoMapSchema = z.object({ ...keptSchema, none: z.literal(true) });
export type KeptNoMap = z.infer<typeof keptNoMapSchema>;

const pointSchema = z.object({ latitude: z.number(), longitude: z.number() });
/** Absent from an answer kept before boxes were kept: such an answer serves only its own point. */
const boxSchema = z.object({ southWest: pointSchema, northEast: pointSchema }).optional();

/** Google's building nearest a point; `null` where it holds none, kept the same way. */
export const keptBuildingSchema = z.object({
  ...keptSchema,
  answer: z
    .object({
      quality: z.enum(HEIGHT_DATA_QUALITIES),
      dataOn: dataOnSchema,
      middle: pointSchema,
      box: boxSchema,
      faces: z.array(
        z.object({
          middle: pointSchema,
          box: boxSchema,
          slopeDeg: z.number(),
          facingDeg: z.number(),
          areaM2: z.number(),
          heightAboveSeaM: z.number(),
        }),
      ),
      reply: z.unknown(),
    })
    .nullable(),
});
export type KeptBuilding = z.infer<typeof keptBuildingSchema>;

/**
 * What is kept near a square: each kept answer's key and when it was kept, and for a height map
 * where it was asked and how far — our own asks, never Google's content. An answer is listed in
 * every square it can serve, so a reader reads one square.
 */
export const keptNearSchema = z.object({
  v: z.literal(keptVersion),
  lines: z.array(
    z.discriminatedUnion('kind', [
      z.object({ kind: z.literal('building'), key: z.string().min(1), keptAt: z.number() }),
      z.object({
        kind: z.literal('map'),
        key: z.string().min(1),
        keptAt: z.number(),
        middle: pointSchema,
        radiusM: z.number().positive(),
        sharpest: z.boolean(),
      }),
    ]),
  ),
});
export type NearLine = z.infer<typeof keptNearSchema>['lines'][number];

export const keptHorizonSchema = z.object({
  ...keptSchema,
  points: z
    .array(z.object({ bearingFromSouthDeg: z.number(), elevationDeg: z.number() }))
    .nullable(),
});
export type KeptHorizon = z.infer<typeof keptHorizonSchema>;

/** PVGIS's sky share of a level roof's light at a place; `null` over the sea. */
export const keptSkyShareSchema = z.object({
  ...keptSchema,
  share: z.number().min(0).max(1).nullable(),
});
export type KeptSkyShare = z.infer<typeof keptSkyShareSchema>;

/** Whether a kept answer may still be served at `now`. */
export const fresh = (kept: { readonly keptAt: number } | null, now: number): boolean =>
  kept !== null && now - kept.keptAt < KEEP_MS;

const WHOLE_MAP: GroundBox = { west: -1_000, east: 1_000, south: -1_000, north: 1_000 };

/** Google's height map read into what is kept; `null` where it holds no ground round the call. */
export async function keptHeightMapOf(
  call: Coordinate,
  answer: HeightMapAnswer,
  now: number,
): Promise<KeptHeightMap | null> {
  const [dsm] = await bandsOf(answer.surface);
  const [mask] = await bandsOf(answer.buildings);
  if (dsm === undefined || mask === undefined) throw new Error('a height map came with no band');
  const rgb = answer.picture === null ? null : await bandsOf(answer.picture);
  const read = siteReadOf({
    pin: call,
    dsm,
    mask,
    rgb:
      rgb !== null && rgb.length >= RGB
        ? [
            rgb[0] as (typeof rgb)[number],
            rgb[1] as (typeof rgb)[number],
            rgb[2] as (typeof rgb)[number],
          ]
        : null,
    near: WHOLE_MAP,
  });
  if (read === null) return null;
  return {
    v: keptVersion,
    keptAt: now,
    middle: { latitude: call.latitude, longitude: call.longitude },
    trueMetres: true,
    quality: answer.quality,
    dataOn: answer.dataOn,
    datumM: read.datumM,
    grid: gridToWire(read.near),
    buildings: read.buildings.map((building) => ({ ...building, outline: [...building.outline] })),
    eaves: [...read.eaves],
    straightDown: read.picture === null ? null : pictureToWire(read.picture),
    files: {
      surface: Buffer.from(answer.surface).toString('base64'),
      buildings: Buffer.from(answer.buildings).toString('base64'),
      picture: answer.picture === null ? null : Buffer.from(answer.picture).toString('base64'),
    },
  };
}

/** A kept height map read again from Google's files as they are kept, for as long as it was kept. */
export function heightMapReadAgain(kept: KeptHeightMap): Promise<KeptHeightMap | null> {
  const { surface, buildings, picture } = kept.files;
  const bytes = (file: string) => Buffer.from(file, 'base64');
  const answer = {
    ...{ quality: kept.quality, dataOn: kept.dataOn },
    ...{ surface: bytes(surface), buildings: bytes(buildings) },
    picture: picture === null ? null : bytes(picture),
  };
  return keptHeightMapOf(kept.middle, answer, kept.keptAt);
}
