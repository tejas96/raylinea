import { SITE_ROOF_HINTS } from '@raylinea/domain';
import { z } from 'zod';
import {
  amountSchema,
  capturedAtSchema,
  currencyCodeSchema,
  extensibleEnum,
  geoPointSchema,
  memberRefSchema,
  phoneE164Schema,
  uuidSchema,
} from '../common';
import { errorEnvelopeWithFacts } from '../error';
import { studioSiteSchema } from './site';
import {
  designActRefusalSchema,
  designMountReadSchema,
  designStatusReadSchema,
} from './vocabulary';

/** The size of a design, as its own screens say it. */
export const designSizeSchema = z.object({
  capacityKw: z.number().positive(),
  panels: z.number().int().positive(),
});
export type DesignSizeWire = z.infer<typeof designSizeSchema>;

/** One design as a card and the studio's top bar show it. */
export const designSchema = z.object({
  id: uuidSchema,
  /** The N of "Design N": the server's count within the record the design hangs on. */
  ordinal: z.number().int().positive(),
  mount: designMountReadSchema,
  status: designStatusReadSchema,
  /** The one design of its set the company puts first for the customer. */
  recommended: z.boolean(),
  createdBy: memberRefSchema.nullable(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
export type DesignWire = z.infer<typeof designSchema>;

/**
 * Who a design is for and where the host keeps it. This block is the HOST's: Raylinea hangs a
 * design on a lead, and another host of the studio sends its own.
 */
export const designSubjectSchema = z.object({
  leadId: uuidSchema,
  /**
   * `false`: the reader opens the design and not its lead, and the phone and the bill are left out. Absent
   * from an api of before the BOM's rates, where only who may open the lead read its design.
   */
  mayOpenLead: z.boolean().optional(),
  customerName: z.string().nullable(),
  customerPhone: phoneE164Schema.nullable(),
  /**
   * What the host knows of the site's roof before any design: the first roof drawn starts as it.
   * Absent from an api of before part e, and `null` where the host knows nothing: both read as
   * none. An open set: a hint a later api adds reads as none on a studio that does not know it.
   */
  siteRoof: extensibleEnum(SITE_ROOF_HINTS).nullable().optional(),
  /*
   * What the host knows of how many panels the site needs. Each is absent where the
   * host does not know it, and from an api of before the Panels step. The studio computes no money.
   */
  /**
   * The units of a month the customer's bill pays for, in kWh: an estimate. A home's are read by its
   * power company's own steps where the market holds them, any other at `tariffPerKwh`.
   */
  monthlyUnitsKwh: z.number().nonnegative().optional(),
  /** The market's usual tariff those units are read at, to be said beside them; absent where steps were. */
  tariffPerKwh: amountSchema.optional(),
  /** The bill those units are read from; it and its currency travel together, with or without them. */
  monthlyBill: amountSchema.optional(),
  currencyCode: currencyCodeSchema.optional(),
  /** The site is a home. */
  isHome: z.boolean().optional(),
  /** The scheme marks a panel carries for this customer to get the incentive: those come first. */
  marksFirst: z.array(z.string()).optional(),
  /** The size past which the incentive grows no more, in kW. */
  incentiveCapKw: z.number().positive().optional(),
  /** What the power company knows the site by: a set of its papers starts with them. Absent where the host was told none. */
  consumerNumber: z.string().optional(),
  applicationNumber: z.string().optional(),
  /** The host moved the site here after a roof was drawn. The drawing stands until a person moves it, or keeps it. */
  movedPin: geoPointSchema.optional(),
});
export type DesignSubjectWire = z.infer<typeof designSubjectSchema>;

/** A design opened: the design, the site it is for, its subject, and whether the reader may change it. */
export const designDetailSchema = z.object({
  design: designSchema,
  site: studioSiteSchema,
  subject: designSubjectSchema,
  canEdit: z.boolean(),
});
export type DesignDetail = z.infer<typeof designDetailSchema>;

/** The designs hung on one record, newest first, and whether the reader may add one. */
export const designSetSchema = z.object({
  designs: z.array(
    designSchema.extend({
      /** `null` with no panels. Absent from an api of before, and of a drawing it cannot read. */
      size: designSizeSchema.nullable().optional(),
      /** Its house as it was last pictured, by a short-lived address; `null` for none. Absent from an api of before. */
      picture: z.object({ url: z.string().url(), googleMap: z.boolean() }).nullable().optional(),
    }),
  ),
  canDesign: z.boolean(),
});
export type DesignSet = z.infer<typeof designSetSchema>;
/** One design as its record's list has it: with its size and its house. */
export type ListedDesignWire = DesignSet['designs'][number];

export const designParamsSchema = z.object({ id: uuidSchema });
/** The record a design hangs on, by its id — in Raylinea, the lead. */
export const designHostParamsSchema = z.object({ id: uuidSchema });

/** A new design: an empty one, or a copy of another design of the same record. */
export const createDesignSchema = z
  .object({ copyOf: uuidSchema.nullable(), capturedAt: capturedAtSchema })
  .strict();
export type CreateDesign = z.infer<typeof createDesignSchema>;

export const recommendDesignSchema = z.object({ recommended: z.boolean() }).strict();
export type RecommendDesign = z.infer<typeof recommendDesignSchema>;

/** An act the studio refuses, with domain's reason. */
export const DESIGN_ACT_REFUSED = 'DESIGN_ACT_REFUSED' as const;
export const designActRefusedEnvelope = errorEnvelopeWithFacts(
  z.literal(DESIGN_ACT_REFUSED),
  z.object({ refusal: designActRefusalSchema }),
);
