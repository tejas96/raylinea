import {
  CORNERS_READ_MAX,
  FLAT_ROOF_WEARS,
  OBJECTS_READ_MAX,
  PICTURE_CHOICES,
  PICTURE_METRES_PER_UNIT_MAX,
  PICTURE_METRES_PER_UNIT_MIN,
  PICTURE_PLACES,
  PICTURE_SCALE_MAX,
  PICTURE_SCALE_MIN,
  PICTURE_SCALE_SOURCES,
  PLAN_SEE_THROUGH_MAX,
  PLAN_SEE_THROUGH_MIN,
  ROOFS_READ_MAX,
  SKY_PICTURE_GAPS,
  SKY_PICTURE_SOURCES,
  SKY_PICTURE_VIEWS,
  STUDIO_DOCUMENT_SCHEMA,
  VALUE_SETTERS,
} from '@raylinea/domain';
import { z } from 'zod';
import { extensibleEnum, memberRefSchema, uuidSchema } from '../common';
import { errorEnvelopeWithFacts } from '../error';
import { bomHandSchema } from './bom';
import { energyHandSchema } from './energy-hand';
import { objectsSettledSchema, siteObjectsSchema } from './objects';
import { studioPanelsSchema } from './panels';
import { cornersIn, groundPointSchema, roofLinkFaults, roofSchema } from './roof';
import { siteDataKeptSchema } from './site-data';
import { studioSteelSchema } from './steel';
import { studioWiringSchema } from './wiring';

/**
 * The design document on the wire: one per design, saved whole on each change. Its shape is
 * domain's `StudioDocument`; `schemaVersion` names the shape, and `version` counts the saves, so a
 * save that started from an older count is refused rather than laid over a newer one.
 */

const calendarDaySchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

/**
 * A picture of the company's own as it lies on the ground (domain's `LaidPicture`): which stored
 * picture, where its origin lies, its turn clockwise from north, and its scale and where that came
 * from.
 */
const laidPictureShape = {
  pictureId: uuidSchema,
  at: groundPointSchema,
  turnDeg: z.number().gt(-180).lte(180),
  metresPerUnit: z.number().min(PICTURE_METRES_PER_UNIT_MIN).max(PICTURE_METRES_PER_UNIT_MAX),
  scaleFrom: z.enum(PICTURE_SCALE_SOURCES),
};
/**
 * Each roof's shift from its place in `roofs` on one picture not on screen, by roof id (RFC "Lines
 * go with the picture"). A shift for a roof that is gone is kept and ignored, as a side list that no
 * longer matches is (`roof.ts`).
 */
const roofShiftsSchema = z
  .record(uuidSchema, groundPointSchema)
  .refine((shifts) => Object.keys(shifts).length <= ROOFS_READ_MAX, {
    message: 'A picture holds a shift for more roofs than a design keeps.',
  });

/**
 * Each ground thing's shift from its place in `objects` on one picture not on screen, by object id:
 * a thing on the ground keeps its own place per picture, as a roof does. A reader
 * ignores a shift for a thing that is gone; the next change drops it.
 */
const objectShiftsSchema = z
  .record(uuidSchema, groundPointSchema)
  .refine((shifts) => Object.keys(shifts).length <= OBJECTS_READ_MAX, {
    message: 'A picture holds a shift for more things than a design keeps.',
  });

export const laidPictureSchema = z.object(laidPictureShape).strict();
export const laidPlanSchema = z
  .object({
    ...laidPictureShape,
    seeThrough: z.number().int().min(PLAN_SEE_THROUGH_MIN).max(PLAN_SEE_THROUGH_MAX),
    locked: z.boolean(),
    hidden: z.boolean(),
    page: z.number().int().min(1),
  })
  .strict();

/**
 * `roofs`, `pictureScale`, `ownPicture` and `plan` came after the first documents were saved: a save may leave them out,
 * and a document stored without them reads as no roofs at the picture's own scale; one without
 * `ownPicture` or `plan` has no picture of the company's own and no plan.
 */
export const studioDocumentSchema = z
  .object({
    schemaVersion: z.literal(STUDIO_DOCUMENT_SCHEMA),
    picture: z.enum(PICTURE_CHOICES).nullable(),
    drawnOn: z
      .object({ source: z.string().min(1).max(40), takenOn: calendarDaySchema.nullable() })
      .strict()
      .nullable(),
    roofs: z.array(roofSchema).max(ROOFS_READ_MAX).default([]),
    pictureScale: z.number().min(PICTURE_SCALE_MIN).max(PICTURE_SCALE_MAX).default(1),
    // Absent until a studio lays one: a reader from before them refuses any key it does not know,
    // so an answer carries neither until the release that writes them.
    ownPicture: laidPictureSchema.nullable().optional(),
    plan: laidPlanSchema.nullable().optional(),
    stairsSkipped: z.boolean().optional(),
    // Part g's: the data the design's heights were made from and a person's answers. Read from
    // this release; written from the next (`CLAUDE.md` §8, expand then contract).
    site: siteDataKeptSchema.optional(),
    // Roof looks: read one release before a studio writes it (`CLAUDE.md` §8).
    flatRoofs: z.enum(FLAT_ROOF_WEARS).optional(),
    // Each roof's place per picture: read one release before a studio writes it (`CLAUDE.md` §8).
    linesOf: z.enum(PICTURE_PLACES).optional(),
    shiftBy: z.record(z.enum(PICTURE_PLACES), roofShiftsSchema).optional(),
    // Whose each roof's straight-down place is: read one release before a studio writes it
    // (`CLAUDE.md` §8). Absent: a roof with no shift of its own on any picture is the system's.
    truePlaceBy: z
      .record(uuidSchema, z.enum(VALUE_SETTERS))
      .refine((places) => Object.keys(places).length <= ROOFS_READ_MAX, {
        message: 'The design names whose place it is for more roofs than it keeps.',
      })
      .optional(),
    // What stands on and round the roof: read one release before a studio writes it
    // (`CLAUDE.md` §8). Absent: none, and no found thing answered.
    objects: siteObjectsSchema.optional(),
    objectsSettled: objectsSettledSchema.optional(),
    // Each ground thing's place per picture: read one release before a studio writes it
    // (`CLAUDE.md` §8). Absent for a thing: it stands where the roofs say that picture lies.
    objectShiftBy: z.record(z.enum(PICTURE_PLACES), objectShiftsSchema).optional(),
    // The panels on its roofs: read one release before a studio writes them
    // (`CLAUDE.md` §8). Absent: none.
    panels: studioPanelsSchema.optional(),
    // The steel under the panels: read one release before a studio writes it
    // (`CLAUDE.md` §8). Absent: no steel yet.
    steel: studioSteelSchema.optional(),
    // The strings, the inverters and the cables: read one release before a studio writes
    // them (`CLAUDE.md` §8). Absent: no wiring yet.
    wiring: studioWiringSchema.optional(),
    // What a person changed of the BOM: read one release before a studio writes it
    // (`CLAUDE.md` §8). Absent: nothing.
    bom: bomHandSchema.optional(),
    // What a person said of the losses in a year: read one release before a studio writes it
    // (`CLAUDE.md` §8). Absent: every start value stands.
    energy: energyHandSchema.optional(),
  })
  .strict()
  .refine((document) => cornersIn(document.roofs) <= CORNERS_READ_MAX, {
    message: 'The design holds too many corners.',
    path: ['roofs'],
  })
  .superRefine((document, ctx) => {
    for (const fault of roofLinkFaults(document.roofs)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'A roof stands on, or is part of, another roof, never itself and never in a ring.',
        path: ['roofs', fault.roof, fault.link],
      });
    }
  });
export type StudioDocumentWire = z.infer<typeof studioDocumentSchema>;

/** Who holds the design's turn to edit; `null` when no one does. `mine`: the reader holds it. */
export const editTurnSchema = z.object({ editor: memberRefSchema, mine: z.boolean() }).nullable();
export type EditTurnWire = z.infer<typeof editTurnSchema>;

/** A design's document as it stands: `version` 0 is a design no one has saved yet. */
export const designDocumentSchema = z.object({
  document: studioDocumentSchema,
  version: z.number().int().nonnegative(),
  savedAt: z.string().datetime().nullable(),
  savedBy: memberRefSchema.nullable(),
  editTurn: editTurnSchema,
});
export type DesignDocumentWire = z.infer<typeof designDocumentSchema>;

/**
 * A save: the whole document, the version the change was made on, and the opening of the studio
 * that made it — a random id each opening draws — so a save whose answer was lost is told apart
 * from the same person's save on another device.
 */
export const saveDocumentSchema = z
  .object({
    baseVersion: z.number().int().nonnegative(),
    document: studioDocumentSchema,
    opening: uuidSchema,
  })
  .strict();
export type SaveDocument = z.infer<typeof saveDocumentSchema>;

export const savedDocumentSchema = z.object({
  version: z.number().int().positive(),
  savedAt: z.string().datetime(),
});
export type SavedDocument = z.infer<typeof savedDocumentSchema>;

/** Someone saved after the version this save started from: who, and when. Nothing merges. */
export const DESIGN_SAVED_FIRST = 'DESIGN_SAVED_FIRST' as const;
/** Another person holds the design's turn to edit. */
export const DESIGN_EDIT_TURN_HELD = 'DESIGN_EDIT_TURN_HELD' as const;
export const designSaveConflictEnvelope = z.union([
  errorEnvelopeWithFacts(
    z.literal(DESIGN_SAVED_FIRST),
    z.object({
      version: z.number().int().positive(),
      savedAt: z.string().datetime(),
      savedBy: memberRefSchema.nullable(),
      /** The save that came first was this opening's own, whose answer was lost. */
      byThisOpening: z.boolean(),
    }),
  ),
  errorEnvelopeWithFacts(z.literal(DESIGN_EDIT_TURN_HELD), z.object({ editor: memberRefSchema })),
]);

/**
 * One piece of a sky picture and the ground it covers, in metres east and north of the pin. The
 * fallback's picture is fetched by the api for one opening and travels as the image itself, so no
 * browser keeps it; only the ground plan's pictures, which the browser loads from Google, are kept
 * there, for the 24 hours Google allows (the owner's ruling of 11 Dec 2026, `skyGroundSchema`).
 */
export const skyPicturePieceSchema = z.object({
  image: z.string().startsWith('data:image/'),
  west: z.number(),
  south: z.number(),
  east: z.number(),
  north: z.number(),
});
export type SkyPicturePiece = z.infer<typeof skyPicturePieceSchema>;

/**
 * Which picture the sky picture route answers: the sky picture, or with
 * `straight_down` Google's straight-down picture from the site's height data (domain's
 * `SKY_PICTURE_VIEWS`).
 */
export const skyPictureQuerySchema = z.object({ view: z.enum(SKY_PICTURE_VIEWS).optional() });
export type SkyPictureQuery = z.infer<typeof skyPictureQuerySchema>;

/** The sky picture of a design's site, or why there is none. */
export const skyPictureSchema = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('picture'),
    source: extensibleEnum(SKY_PICTURE_SOURCES),
    /** The provider's credit line, as the provider words it. */
    credit: z.string(),
    /** The picture's sharpness: the ground one pixel covers. */
    metresPerPixel: z.number().positive(),
    /** `YYYY-MM-DD`, or `null` when the provider does not say. */
    takenOn: calendarDaySchema.nullable(),
    pieces: z.array(skyPicturePieceSchema).min(1),
    /**
     * A softer picture round the sharp one, at a coarser zoom: the street and the neighbours, to
     * find the building and to move round it. Absent from an api older than it: read as none.
     */
    around: z.array(skyPicturePieceSchema).optional(),
    /**
     * The surround's sharpness, sent with a surround: the studio opens on it, so the first view
     * shows the street as before the sharp centre came. Absent from an api older than it.
     */
    aroundMetresPerPixel: z.number().positive().optional(),
  }),
  z.object({ kind: z.literal('none'), gap: extensibleEnum(SKY_PICTURE_GAPS) }),
]);
export type SkyPictureWire = z.infer<typeof skyPictureSchema>;
