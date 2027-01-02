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
 * A product outlives a release of the studio: each side drops a message it does not know, and works with
 * a side that never sends one. A change no old reader can drop is a new version beside this one.
 * The product's side is `packages/studio-connect`, which reads the studio's messages by these types.
 */
export const FRAME_BRIDGE_VERSION = 1 as const;

const version = z.literal(FRAME_BRIDGE_VERSION);

/** Where a way out of the studio leads: the deal the person worked on, or the product's own start. */
export type FrameExit = { readonly to: 'deal'; readonly dealId: string } | { readonly to: 'home' };

/** May the product close the page? `asking`: the studio asks the person now, and answers again after it. */
export type FrameLeaveAnswer = 'yes' | 'stay' | 'asking';

type Said<Kind extends string, Facts = unknown> = {
  readonly v: typeof FRAME_BRIDGE_VERSION;
  readonly kind: Kind;
} & Facts;

/** Studio → product: lend me a token, as the page starts and each time the last one lapsed. */
export type FrameTokenNeeded = Said<'token-needed'>;
/** Studio → product: the page that is open now, as the product may open it again. */
export type FramePage = Said<'page', { readonly path: string }>;
/** Studio → product: the person left. Said only where the product takes them (`exits`). */
export type FrameLeft = Said<'exit', FrameExit>;
/** Studio → product: to the `leave-ask` of the same number. */
export type FrameLeaveAnswered = Said<
  'leave-answer',
  { readonly ask: number; readonly answer: FrameLeaveAnswer }
>;
export type FrameSaid = FrameTokenNeeded | FramePage | FrameLeft | FrameLeaveAnswered;

/** Product → studio: the token, or why there is none. `not-now`: ask again later, and nothing is lost. */
export const frameLendSchema = z.discriminatedUnion('kind', [
  z.object({ v: version, kind: z.literal('token'), token: z.string().min(1) }),
  z.object({ v: version, kind: z.literal('no-token'), why: z.enum(TOKEN_REFUSALS) }),
]);
export type FrameLend = z.infer<typeof frameLendSchema>;

/** Product → studio: how the page stands in the product, whole each time. Sent as it starts and at each change. */
export const frameSetupSchema = z.object({
  v: version,
  kind: z.literal('setup'),
  /** `null`: as the device. */
  theme: z.enum(['light', 'dark']).nullable(),
  /**
   * The part of the frame that the person sees while the phone's keyboard covers the rest, in the frame's
   * own pixels; else `null`. Only the product's page knows it: a frame is as high with a keyboard as without.
   */
  seen: z.object({ top: z.number(), height: z.number() }).nullable(),
  /** The product shows a page of its own when the person leaves. Without it the studio leads to its own list. */
  exits: z.boolean(),
});
export type FrameSetup = z.infer<typeof frameSetupSchema>;

/** Product → studio: the product is about to close the page. */
export const frameLeaveAskSchema = z.object({
  v: version,
  kind: z.literal('leave-ask'),
  ask: z.number().int(),
});
export type FrameLeaveAsk = z.infer<typeof frameLeaveAskSchema>;
