import { SITE_NAME_MAX, SUPPLY_PHASES } from '@raylinea/domain';
import { z } from 'zod';
import { areaRefSchema, capturedAtSchema, extensibleEnum, geoPointSchema } from '../common';
import { sanctionedLoadSchema } from './site-load';
import { designMountSchema } from './vocabulary';

/**
 * The site a design is made for, as the studio reads and writes it. The host gives it and keeps
 * it: this shape names no record of the host's.
 */

export const studioSiteSchema = z.object({
  name: z.string().nullable(),
  address: z.string().nullable(),
  /** The exact point of the roof or the land. */
  pin: geoPointSchema.nullable(),
  /** The market pack's region code and the district, where one is known. */
  area: z.object({ area: z.string(), district: z.string().nullable() }).nullable(),
  /** The network operator, as the market's utility directory spells it. */
  utilityOperator: z.string().nullable(),
  supplyPhase: extensibleEnum(SUPPLY_PHASES).nullable(),
  sanctionedLoadKw: z.number().positive().nullable(),
});
export type StudioSiteWire = z.infer<typeof studioSiteSchema>;

/**
 * The site and the design's mount exactly as the read the form opened from gave them (`SiteSeen`).
 * Its own list, never the read's: a fact the read gains later is one an older client cannot send.
 */
export const siteSeenSchema = z.object({
  name: z.string().nullable(),
  address: z.string().nullable(),
  pin: geoPointSchema.nullable(),
  area: z.object({ area: z.string(), district: z.string().nullable() }).nullable(),
  utilityOperator: z.string().nullable(),
  supplyPhase: z.string().nullable(),
  sanctionedLoadKw: z.number().nullable(),
  mount: z.string(),
});

/**
 * Site details, saved whole when the person starts the design. Only the pin is required: a design
 * cannot start without a place, and every other fact can be given where a later step needs it.
 */
export const saveSiteSchema = z
  .object({
    name: z.string().trim().min(1).max(SITE_NAME_MAX).nullable(),
    address: z.string().trim().min(1).max(500).nullable(),
    pin: geoPointSchema,
    area: areaRefSchema.nullable(),
    utilityOperator: z.string().trim().min(1).max(120).nullable(),
    supplyPhase: z.enum(SUPPLY_PHASES).nullable(),
    sanctionedLoadKw: sanctionedLoadSchema.nullable(),
    /** Where the panels go. The design's own fact: one site can carry a roof and a ground design. */
    mount: designMountSchema,
    /**
     * The person agreed that a pin moved to another site takes the roofs drawn at the old one away.
     * Without it, such a save is refused (`roofs_off_site`) and nothing is written.
     */
    removeRoofs: z.boolean().optional(),
    /**
     * The site as the form read it when it opened. When it no longer reads so, someone saved since:
     * the save is refused (`site_changed`) and nothing is written. Absent from an older client,
     * whose save is taken as before.
     */
    seen: siteSeenSchema.optional(),
    /**
     * The moved place (`movedPin`) that the person was shown and answered with this save: the host asks
     * about it no more. Without it, a place that moved while the form was open still waits.
     */
    answersMove: geoPointSchema.optional(),
    capturedAt: capturedAtSchema,
  })
  .strict();
export type SaveSite = z.infer<typeof saveSiteSchema>;
