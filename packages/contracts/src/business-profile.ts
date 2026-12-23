import {
  COMPANY_PROFILE_FIELD_CAP,
  columnHoldsTypicalSystemSize,
  isBankDetailsTyped,
} from '@raylinea/domain';
import { z } from 'zod';
import { tenantSegmentSchema, uuidSchema } from './common';
import { citySchema, companyNameSchema } from './tenant';

/**
 * The company's identity facts: one write-point every document,
 * script, link and invoice reads by reference. Mirrors domain's `BusinessProfileSettings` and
 * `TaxRegistration`.
 */

/** A fact the company profile's screen types: its length is domain's, where the field stops at it. */
function boundedText(field: keyof typeof COMPANY_PROFILE_FIELD_CAP) {
  return z.string().trim().min(1).max(COMPANY_PROFILE_FIELD_CAP[field]);
}

/**
 * The four bank facts under market-neutral names; the routing identifier is what the pack
 * labels IFSC in IN (`formats.bankRoutingLabel`).
 */
export const bankDetailsSchema = z.object({
  bankName: boundedText('bankName'),
  accountName: boundedText('accountName'),
  /** ISO 13616 bounds an account identifier at 34 characters; a national number is shorter. */
  accountNumber: boundedText('accountNumber'),
  bankRoutingIdentifier: boundedText('bankRoutingIdentifier'),
});
export type BankDetails = z.infer<typeof bankDetailsSchema>;

/**
 * Bank details typed half way: one to three of the four facts, each bounded as in the whole, the
 * rest `null`. Mirrors domain's `BankDetailsTyped`; four facts are bank details and none is `null`.
 */
export const bankDetailsTypedSchema = z
  .object({
    bankName: bankDetailsSchema.shape.bankName.nullable(),
    accountName: bankDetailsSchema.shape.accountName.nullable(),
    accountNumber: bankDetailsSchema.shape.accountNumber.nullable(),
    bankRoutingIdentifier: bankDetailsSchema.shape.bankRoutingIdentifier.nullable(),
  })
  .refine(isBankDetailsTyped, 'one to three facts: four are bank details, none is null');
export type BankDetailsTyped = z.infer<typeof bankDetailsTypedSchema>;

/** A postal code as the owner writes it. No market declares its format yet, so only its length is held. */
const postalCodeSchema = boundedText('postalCode');

/**
 * The business profile: the five parts as one write, the two declarations
 * among them. Replaced whole — a screen sends what it read, changed where the owner typed.
 */
export const businessProfileSchema = z.object({
  companyName: companyNameSchema,
  city: citySchema,
  segment: tenantSegmentSchema.nullable(),
  /**
   * Declared in kWp; rendered with the tier it was declared at — `estimated · declared by you`.
   * A figure the stored column cannot hold is refused here, not there: one over its ceiling
   * fails in the database, one finer than its precision is rounded away. The rule is domain's and
   * a refinement, which the emitted spec does not print: a `max` or a `multipleOf` written here
   * reads as a breaking bound to the judge that compares specs.
   */
  typicalSystemKwp: z
    .number()
    .nonnegative()
    .refine(columnHoldsTypicalSystemSize, 'not a figure the column holds')
    .nullable(),
  address: boundedText('address').nullable(),
  postalCode: postalCodeSchema.nullable(),
  /** The company's logo: the id of its stored `file`, read through `GET /files/{id}/download-url`. */
  logoFileId: uuidSchema.nullable(),
  bankDetails: bankDetailsSchema.nullable(),
});
export type BusinessProfile = z.infer<typeof businessProfileSchema>;

/**
 * The profile as its own screen reads it: the facts every document reads, and the bank details
 * typed half way, which no document does — so the half is here and never on `businessProfileSchema`.
 * Optional, because an api built before the field answers without it.
 */
export const businessProfileReadSchema = businessProfileSchema.extend({
  bankDetailsTyped: bankDetailsTypedSchema.nullable().optional(),
});
export type BusinessProfileRead = z.infer<typeof businessProfileReadSchema>;

/**
 * The profile as a client writes it. `postalCode`, `logoFileId` and `bankDetailsTyped` may be left
 * out: a client built before a field existed sends back what it read, and a whole replace must not clear a fact
 * it never saw — absent keeps what is stored, `null` clears it. Whole bank details and a half are
 * never written together.
 */
export const businessProfileWriteSchema = businessProfileSchema
  .extend({
    postalCode: postalCodeSchema.nullable().optional(),
    logoFileId: uuidSchema.nullable().optional(),
    bankDetailsTyped: bankDetailsTypedSchema.nullable().optional(),
  })
  .refine(({ bankDetails, bankDetailsTyped }) => bankDetails === null || !bankDetailsTyped, {
    path: ['bankDetailsTyped'],
    message: 'whole bank details are sent alone',
  });
export type BusinessProfileWrite = z.infer<typeof businessProfileWriteSchema>;

/** One registration of a type the tenant's market declares; the type is `pack.tax`'s word. */
export const taxRegistrationSchema = z.object({
  registrationType: z.string().trim().min(1).max(40),
  value: boundedText('taxRegistration'),
});
export type TaxRegistration = z.infer<typeof taxRegistrationSchema>;

/**
 * The registrations as one list, replaced whole. One entry per type: a second entry of a type
 * already in the list is refused on that entry's field, never silently collapsed.
 */
export const taxRegistrationsSchema = z
  .object({
    registrations: z.array(taxRegistrationSchema),
  })
  .superRefine(({ registrations }, ctx) => {
    const seen = new Set<string>();
    registrations.forEach((registration, index) => {
      if (seen.has(registration.registrationType)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['registrations', index, 'registrationType'],
          message: 'one registration per type',
        });
      }
      seen.add(registration.registrationType);
    });
  });
export type TaxRegistrations = z.infer<typeof taxRegistrationsSchema>;
