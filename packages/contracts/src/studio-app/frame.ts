import { TOKEN_REFUSALS } from '@raylinea/domain';
import { z } from 'zod';

/**
 * What a product and the studio's page in its frame say to each other. The product lends the page a
 * token for the person who is signed in there; it travels in a message, never in the page's address,
 * and the page keeps it in memory alone. Each side sends to the other's exact address and hears that
 * address alone.
 *
 * One frame is one person: a product that has another person signed in makes a new frame, and the old one
 * takes no token of theirs. The frame needs `referrerpolicy="origin"`: a browser with no list of the
 * websites around a page tells it in no other way who shows it.
 *
 * A product outlives a release of the studio: each side reads a message with its schema here and drops
 * one it does not know. A change no old reader can drop is a new version beside this one.
 */
export const FRAME_BRIDGE_VERSION = 1 as const;

const version = z.literal(FRAME_BRIDGE_VERSION);

/** Studio → product: lend me a token, as the page starts and each time the last one lapsed. */
export const frameTokenNeededSchema = z.object({ v: version, kind: z.literal('token-needed') });
export type FrameTokenNeeded = z.infer<typeof frameTokenNeededSchema>;

/** Product → studio: the token, or why there is none. `not-now`: ask again later, and nothing is lost. */
export const frameLendSchema = z.discriminatedUnion('kind', [
  z.object({ v: version, kind: z.literal('token'), token: z.string().min(1) }),
  z.object({ v: version, kind: z.literal('no-token'), why: z.enum(TOKEN_REFUSALS) }),
]);
export type FrameLend = z.infer<typeof frameLendSchema>;
