import {
  ALL_NOTICE_KINDS,
  ALL_PAGES,
  ALL_RIGHTS,
  LOOKS,
  MEASUREMENT_SYSTEMS,
  MENU_LOOKS,
  PASSWORD_MAX,
  PASSWORD_MIN,
  PERSON_NAME_MAX,
  PUT_AWAY,
  ROLE_PRESETS,
} from '@raylinea/domain';
import { z } from 'zod';
import { currencyCodeSchema, extensibleEnum, uuidSchema } from './common';
import { marketCodeSchema, ownRulesReadSchema } from './market';

/** The shapes that sign-in, the team and the profile share. */

const LOGIN_MAX = 254;

/** A list that holds at least one name, as `z.enum` and `extensibleEnum` ask for it. */
export const namesOf = <N extends string>(names: readonly N[]) => names as readonly [N, ...N[]];

export const personNameSchema = z.string().trim().min(1).max(PERSON_NAME_MAX);
export const passwordSchema = z.string().min(PASSWORD_MIN).max(PASSWORD_MAX);
/** A password that is checked, not chosen: an old short one must still reach the check. */
export const typedPasswordSchema = z.string().min(1).max(PASSWORD_MAX);

/** One field takes both. `marketCode` is the country the page shows beside a number. */
export const loginFieldsSchema = z.object({
  login: z.string().trim().min(1).max(LOGIN_MAX),
  marketCode: marketCodeSchema.optional(),
});

export const roleNameSchema = z.object({
  id: uuidSchema,
  /** `null` on a ready role: the reader's own word for `preset`. */
  name: z.string().nullable(),
  preset: extensibleEnum(ROLE_PRESETS),
});
export type RoleName = z.infer<typeof roleNameSchema>;

/** A member as another record names them. */
export const memberFaceSchema = z.object({
  id: uuidSchema,
  name: z.string(),
  photoFileId: uuidSchema.nullable(),
});
export type MemberFace = z.infer<typeof memberFaceSchema>;

/** Who signed in, where, and what they may do there. The frame of the app is drawn from this alone. */
export const meSchema = z.object({
  person: z.object({
    id: uuidSchema,
    name: z.string(),
    email: z.string().nullable(),
    phoneE164: z.string().nullable(),
    language: z.string(),
    look: extensibleEnum(LOOKS),
    menuLook: extensibleEnum(MENU_LOOKS),
    /** `null` follows the company. */
    measurementSystem: extensibleEnum(MEASUREMENT_SYSTEMS).nullable(),
    /** Set while a deletion of the account waits. */
    deletesAt: z.string().datetime().nullable(),
    /** When their recovery code was made; `null` while they have none. */
    recoveryMadeAt: z.string().datetime().nullable(),
  }),
  /**
   * Somebody else chose the password. Until the person chose their own nothing else opens, and this
   * answer names no company.
   */
  mustChoosePassword: z.boolean(),
  /** Every company the person may enter now. */
  companies: z.array(
    z.object({ id: uuidSchema, name: z.string(), role: roleNameSchema, isCurrent: z.boolean() }),
  ),
  /** Companies whose door is shut to the person, and why, so that they are not left to guess. */
  closedPlaces: z.array(
    z.object({
      id: uuidSchema,
      name: z.string(),
      /**
       * `ended`: the company took the access away. `waits`: another company helped with the password, and
       * somebody there has to let them in again. `waitsOwner`: the same for its owner, whom nobody there
       * can let in: a link to their own mail does, and a recovery code.
       */
      why: extensibleEnum(['ended', 'waits', 'waitsOwner']),
    }),
  ),
  /** `null` until the person makes a company or accepts an invite. */
  member: z
    .object({
      id: uuidSchema,
      name: z.string(),
      role: roleNameSchema,
      isOwner: z.boolean(),
      rights: z.array(extensibleEnum(namesOf(ALL_RIGHTS))),
      hiddenPages: z.array(extensibleEnum(namesOf(ALL_PAGES))),
      mutedNotices: z.array(extensibleEnum(namesOf(ALL_NOTICE_KINDS))),
      /** The kinds that also come by the browser, and by mail. */
      browserNotices: z.array(extensibleEnum(namesOf(ALL_NOTICE_KINDS))),
      mailNotices: z.array(extensibleEnum(namesOf(ALL_NOTICE_KINDS))),
      /** What they want to see no more on the first page and round it. */
      putAway: z.array(extensibleEnum(PUT_AWAY)),
      photoFileId: uuidSchema.nullable(),
    })
    .nullable(),
  company: z
    .object({
      id: uuidSchema,
      name: z.string(),
      colour: z.string().nullable(),
      logoFileId: uuidSchema.nullable(),
      marketCode: marketCodeSchema,
      /** The published revision of the market's pack: another one means read the pack again. */
      packRevision: z.number().int(),
      currencyCode: currencyCodeSchema,
      /** What it chose itself where no pack of its country says it; `null` in every other market. */
      own: ownRulesReadSchema.nullable(),
      timeZone: z.string(),
      measurementSystem: extensibleEnum(MEASUREMENT_SYSTEMS),
      deletesAt: z.string().datetime().nullable(),
    })
    .nullable(),
  /** A mark of what the person may do here now. Every answer carries it too, in `RIGHTS_MARK_HEADER`. */
  rightsMark: z.string(),
  /**
   * The teammate as whom the person worked until the right for it went. Nothing is written until they go
   * on as themselves (`auth.stopActing`).
   */
  actingEnded: z.object({ name: z.string().nullable() }).nullable(),
  /** The name of the person who works as `member`, while somebody does. */
  actingName: z.string().nullable(),
  /** Set while the person only looks at the app as `member`, or as a role, sees it. Nothing is written then. */
  looking: z
    .object({
      kind: extensibleEnum(['member', 'role']),
      /** The teammate's name; for a role the company's own name for it, `null` for a ready one. */
      name: z.string().nullable(),
    })
    .nullable(),
  /** What this installation can do: without a mail service every link is copied by hand. */
  services: z.object({ mail: z.boolean(), files: z.boolean() }),
});
export type Me = z.infer<typeof meSchema>;

export const deviceSchema = z.object({
  id: uuidSchema,
  /** The browser and the system as the device names them. */
  device: z.string(),
  address: z.string().nullable(),
  /** Where the address is: a country, or `US-TX`. `null` where no edge in front of the api says it. */
  region: z.string().nullable(),
  signedInAt: z.string().datetime(),
  lastSeenAt: z.string().datetime(),
  isThis: z.boolean(),
});
export type Device = z.infer<typeof deviceSchema>;

/** A one-time link that a person can send by any means. */
export const secretLinkSchema = z.object({
  link: z.string().url(),
  expiresAt: z.string().datetime(),
  /** Whether a mail with it went out. */
  isMailed: z.boolean(),
});
export type SecretLink = z.infer<typeof secretLinkSchema>;

export const LINK_TOKEN_MAX = 100;
/** The secret part of a link. Always in a body: an address is written to logs. */
export const linkTokenSchema = z.string().min(1).max(LINK_TOKEN_MAX);
