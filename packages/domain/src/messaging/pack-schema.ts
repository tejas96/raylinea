import { z } from 'zod';
import { packLabel } from '../market/stored-values';
import type { MessagingPack, PlatformMessageKind } from './pack';

/** `pack.messaging` as a row stores it, validated whole and re-minted. */
export const MESSAGING_PACK_SCHEMA: z.ZodType<MessagingPack, z.ZodTypeDef, unknown> = z.object({
  senderRegistration: z.object({ platform: z.string(), levels: z.array(z.string()) }).nullable(),
  templates: z.object({
    sign_in_code: packLabel,
    team_invite: packLabel,
  } satisfies Record<PlatformMessageKind, z.ZodTypeAny>),
});
