import { FILE_CONTENT_TYPES, STUDIO_STEPS } from '@raylinea/domain';
import { z } from 'zod';
import { extensibleEnum, fileNameSchema, uuidSchema } from '../common';

/**
 * What a phone and a web page it shows in its web view say to each other, so the page is signed in
 * as the phone's person: the studio is one web page, and iOS and Android show it in
 * their app. The phone lends the page its short-lived API token, never its session; the token
 * travels in a message, never in the page's address, and the page keeps it in memory alone.
 *
 * An installed phone app outlives a release of the page, and the page outlives the app: each side
 * reads a message with `readSiteMapMessage`, which answers `null` for a version or a kind it does
 * not know. A change no old reader can drop is a new version beside this one.
 */
export const WEB_VIEW_BRIDGE_VERSION = 1 as const;

const version = z.literal(WEB_VIEW_BRIDGE_VERSION);

/** Phone → page: the token to sign in with, or `null` when the phone's person is signed out. */
export const webViewLendSchema = z.object({
  v: version,
  kind: z.literal('token'),
  token: z.string().min(1).nullable(),
});
export type WebViewLend = z.infer<typeof webViewLendSchema>;

/**
 * Phone → page: Android's system back, sent only to a page that said `back-here`. The page closes
 * the top thing open, or takes its own way back. A page older than this reads it as `null`.
 */
export const webViewBackSchema = z.object({ v: version, kind: z.literal('back') });
export type WebViewBack = z.infer<typeof webViewBackSchema>;

/**
 * Phone → page: the person swiped back (iOS) while the page holds the swipe (`unsent`): the page
 * closes what stands open over the studio, or asks whether to leave, as its own way back does, and
 * says `leave` only when they choose to. A page older than this reads it as `null`.
 */
export const webViewLeaveAskSchema = z.object({ v: version, kind: z.literal('leave-ask') });
export type WebViewLeaveAsk = z.infer<typeof webViewLeaveAskSchema>;

/**
 * Phone → page: how far the phone's own bars (the clock's bar, the home bar or Android's buttons)
 * reach over the page, in CSS pixels, sent when the page asks (`insets-needed`) and again when they
 * change. The studio runs its map under them and keeps its controls clear. A page older than this
 * reads it as `null`.
 */
export const webViewInsetsSchema = z.object({
  v: version,
  kind: z.literal('insets'),
  top: z.number().nonnegative(),
  right: z.number().nonnegative(),
  bottom: z.number().nonnegative(),
  left: z.number().nonnegative(),
});
export type WebViewInsets = z.infer<typeof webViewInsetsSchema>;

/**
 * Phone → page: this app saves files and sends them on, said when the page asks (`files-needed`). An app
 * older than this never says it, and the page then offers neither. A page older than this reads it as `null`.
 */
export const webViewFilesSchema = z.object({ v: version, kind: z.literal('files') });
export type WebViewFiles = z.infer<typeof webViewFilesSchema>;

/**
 * Phone → page: what became of a `save-file` or a `send-file`, by the file's address. `ok`: the phone took it,
 * also where the person closed its sheet again; not `ok`: it could not get the file or hand it on, and
 * the page says so.
 */
export const webViewFileDoneSchema = z.object({
  v: version,
  kind: z.literal('file-done'),
  url: z.string().url(),
  ok: z.boolean(),
});
export type WebViewFileDone = z.infer<typeof webViewFileDoneSchema>;

/**
 * Phone → page: a notice of this design was opened while the design is on the screen: the step it is about. The
 * page keeps what is not saved, where its address loaded again would lose it. A page older than this reads it as
 * `null`, and stays where it is.
 */
export const webViewStepSchema = z.object({
  v: version,
  kind: z.literal('step'),
  step: extensibleEnum(STUDIO_STEPS),
});
export type WebViewStep = z.infer<typeof webViewStepSchema>;

/**
 * Phone → page: this app opens a proposal in its own screens, said when the page asks (`proposals-needed`). An app
 * older than this never says it, and the page then says where the proposal is. A page older than this reads it as
 * `null`.
 */
export const webViewProposalsSchema = z.object({ v: version, kind: z.literal('proposals') });
export type WebViewProposals = z.infer<typeof webViewProposalsSchema>;

/** Where a proposal opens: to be filled in, or as it was made for the customer. */
export const PROPOSAL_PAGES = ['builder', 'proposal'] as const;
export type ProposalPageOpen = (typeof PROPOSAL_PAGES)[number];

/** A file at a short-lived address, which the phone reads itself: no byte goes through the bridge. */
const fileAt = {
  url: z.string().url(),
  name: fileNameSchema,
  type: extensibleEnum(FILE_CONTENT_TYPES),
};

/**
 * Page → phone. `token-needed`: the page is ready, or its token lapsed — send one. `leave`: the
 * person pressed the way back; the phone goes back a screen. `site`: the person asked to change the
 * site details; the phone opens its own Site details in the studio's place. `haptic`: the phone taps
 * — a light `selection` on a snap, a close or the slider's tick, a short `impact` on a refusal.
 * `back-here`: the page takes the system back itself — the phone sends it
 * `back` and goes no further, until `back-gone` says the page stopped listening; a phone that never
 * hears it leaves the screen on back, as before. `insets-needed`: the page runs under the phone's
 * bars — send `insets`. `unsent`: whether the page holds the swipe-back, for work not saved yet (a
 * change waiting or still out) or for something open that a swipe closes first — while it does, the
 * phone sends `leave-ask` instead. `files-needed`: does this app save and send files — say `files`.
 * `save-file`: the phone keeps the file — Android's browser downloads it, an iPhone asks in its Files sheet where
 * to. `send-file`: the phone's own share sheet opens with the file. Each is answered by `file-done`, but for one
 * that was dropped, and only the page of our own web app is heard. `drop-file`: nobody waits for the file any
 * more — one still on its way opens nothing. `proposals-needed`: does this app open proposals — say `proposals`.
 * `proposal`: the person goes on with the design's proposal; the phone opens its own page of it over the studio.
 * A phone app older than a kind reads it as `null` and does nothing.
 */
export const webViewAskSchema = z.discriminatedUnion('kind', [
  z.object({ v: version, kind: z.literal('token-needed') }),
  z.object({ v: version, kind: z.literal('leave') }),
  z.object({ v: version, kind: z.literal('site') }),
  z.object({ v: version, kind: z.literal('back-here') }),
  z.object({ v: version, kind: z.literal('back-gone') }),
  z.object({ v: version, kind: z.literal('insets-needed') }),
  z.object({ v: version, kind: z.literal('haptic'), strength: z.enum(['selection', 'impact']) }),
  z.object({ v: version, kind: z.literal('unsent'), unsent: z.boolean() }),
  z.object({ v: version, kind: z.literal('files-needed') }),
  z.object({ v: version, kind: z.literal('save-file'), ...fileAt }),
  z.object({ v: version, kind: z.literal('send-file'), ...fileAt }),
  z.object({ v: version, kind: z.literal('drop-file'), url: fileAt.url }),
  z.object({ v: version, kind: z.literal('proposals-needed') }),
  z.object({
    v: version,
    kind: z.literal('proposal'),
    proposalId: uuidSchema,
    page: z.enum(PROPOSAL_PAGES),
  }),
]);
export type WebViewAsk = z.infer<typeof webViewAskSchema>;
