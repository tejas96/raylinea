'use client';
import {
  type ProposalPageOpen,
  readSiteMapMessage,
  WEB_VIEW_BRIDGE_VERSION,
  type WebViewAsk,
  type WebViewInsets,
  webViewBackSchema,
  webViewFileDoneSchema,
  webViewFilesSchema,
  webViewInsetsSchema,
  webViewLeaveAskSchema,
  webViewLendSchema,
  webViewProposalsSchema,
  webViewStepSchema,
} from '@raylinea/contracts';
import type { BorrowedToken } from '@raylinea/data';

/** How long the page waits for the phone to lend a token before it reads as signed out. */
const LEND_WAIT_MS = 10_000;

interface PhoneHost {
  postMessage(message: string): void;
}

/** The phone app around this page, when the page is shown in its web view. */
function phoneHost(): PhoneHost | null {
  if (typeof window === 'undefined') return null;
  return (window as { ReactNativeWebView?: PhoneHost }).ReactNativeWebView ?? null;
}

/** Whether this page is shown inside the phone app's web view. */
export function inPhoneWebView(): boolean {
  return phoneHost() !== null;
}

function ask(message: WebViewAsk): void {
  phoneHost()?.postMessage(JSON.stringify(message));
}

/** Hears one kind of the phone's messages. Returns the way to stop listening. */
function hear<Message>(
  schema: Parameters<typeof readSiteMapMessage<Message>>[0],
  onHeard: (message: Message) => void,
): () => void {
  const heard = (event: Event) => {
    const message = readSiteMapMessage(schema, (event as MessageEvent).data);
    if (message !== null) onHeard(message);
  };
  // iOS hands a message to the window, Android to the document.
  window.addEventListener('message', heard);
  document.addEventListener('message', heard);
  return () => {
    window.removeEventListener('message', heard);
    document.removeEventListener('message', heard);
  };
}

/** The person pressed the way back: the phone goes back a screen. */
export function leaveToPhone(): void {
  ask({ v: WEB_VIEW_BRIDGE_VERSION, kind: 'leave' });
}

/** A moment the phone marks with a tap: a snap, a close, the slider's tick, or a refusal. */
export function hapticToPhone(strength: 'selection' | 'impact'): void {
  ask({ v: WEB_VIEW_BRIDGE_VERSION, kind: 'haptic', strength });
}

/** The person asked to change the site details: the phone opens its own Site details. */
export function siteToPhone(): void {
  ask({ v: WEB_VIEW_BRIDGE_VERSION, kind: 'site' });
}

/** Whether the page holds the phone's swipe-back: over work not saved yet, or something open to close first. */
export function unsentToPhone(unsent: boolean): void {
  ask({ v: WEB_VIEW_BRIDGE_VERSION, kind: 'unsent', unsent });
}

/**
 * The phone's swipe-back while the page holds it (`unsentToPhone`): `onAsk` closes what is open, or
 * asks whether to leave and says `leave` only when the person chooses to. Returns the way to stop
 * listening.
 */
export function leaveAskFromPhone(onAsk: () => void): () => void {
  return hear(webViewLeaveAskSchema, () => onAsk());
}

/**
 * The phone's system back, taken by this page: the phone is told the page takes it, and each back
 * runs `onBack`. Returns the way to stop listening.
 */
export function backFromPhone(onBack: () => void): () => void {
  const stop = hear(webViewBackSchema, () => onBack());
  ask({ v: WEB_VIEW_BRIDGE_VERSION, kind: 'back-here' });
  return () => {
    stop();
    ask({ v: WEB_VIEW_BRIDGE_VERSION, kind: 'back-gone' });
  };
}

/** A notice of the design on the screen was opened: the step it is about. Returns the way to stop listening. */
export function stepFromPhone(onStep: (step: string) => void): () => void {
  return hear(webViewStepSchema, ({ step }) => onStep(step));
}

/**
 * How far the phone's own bars reach over this page: asked for once, and heard again whenever they
 * change. Returns the way to stop listening.
 */
export function insetsFromPhone(onInsets: (insets: WebViewInsets) => void): () => void {
  const stop = hear(webViewInsetsSchema, onInsets);
  ask({ v: WEB_VIEW_BRIDGE_VERSION, kind: 'insets-needed' });
  return stop;
}

/** Whether this phone app saves files and sends them on: it says so once it is asked, an old one never. */
let phoneTakesFiles = false;
export const filesInPhone = (): boolean => phoneTakesFiles;

/** Asks for it; `onFiles` as the answer comes. Returns the way to stop listening. */
export function filesFromPhone(onFiles: () => void): () => void {
  const stop = hear(webViewFilesSchema, () => {
    phoneTakesFiles = true;
    onFiles();
  });
  ask({ v: WEB_VIEW_BRIDGE_VERSION, kind: 'files-needed' });
  return stop;
}

/** Whether this phone app opens a proposal in its own screens: it says so once it is asked, an old one never. */
let phoneOpensProposals = false;
export const proposalsInPhone = (): boolean => phoneOpensProposals;

/** Asks for it; `onProposals` as the answer comes. Returns the way to stop listening. */
export function proposalsFromPhone(onProposals: () => void): () => void {
  const stop = hear(webViewProposalsSchema, () => {
    phoneOpensProposals = true;
    onProposals();
  });
  ask({ v: WEB_VIEW_BRIDGE_VERSION, kind: 'proposals-needed' });
  return stop;
}

/** The person goes on with the design's proposal: the phone opens its own page of it. */
export function proposalToPhone(proposalId: string, page: ProposalPageOpen): void {
  ask({ v: WEB_VIEW_BRIDGE_VERSION, kind: 'proposal', proposalId, page });
}

/**
 * The phone saves a file, or opens its share sheet with it, and reads it at its address itself. It ends as the
 * phone says that it took it, and fails as it says that it could not; let go of, the phone opens nothing more.
 */
export function fileToPhone(
  kind: 'save-file' | 'send-file',
  { url, name, type }: Omit<Extract<WebViewAsk, { kind: 'send-file' }>, 'v' | 'kind'>,
  signal: AbortSignal,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const stop = hear(webViewFileDoneSchema, (done) => {
      if (done.url !== url) return;
      ended();
      if (done.ok) resolve();
      else reject(new Error('the phone could not take the file'));
    });
    const letGo = () => {
      ended();
      ask({ v: WEB_VIEW_BRIDGE_VERSION, kind: 'drop-file', url });
      reject(new Error('nobody waits for the file any more'));
    };
    const ended = () => {
      stop();
      signal.removeEventListener('abort', letGo);
    };
    signal.addEventListener('abort', letGo);
    ask({ v: WEB_VIEW_BRIDGE_VERSION, kind, url, name, type });
  });
}

/**
 * The sign-in the phone lends this page: its short-lived API token, asked for when the page
 * starts and again when it lapses, kept in memory alone — never stored and never in the address.
 * A phone that does not answer leaves the page signed out.
 */
export function tokenFromPhone(): BorrowedToken {
  let token: string | null | undefined;
  let pending: Promise<string | null> | null = null;
  let settle: ((lent: string | null) => void) | null = null;
  hear(webViewLendSchema, (lent) => {
    token = lent.token;
    settle?.(token);
  });
  const asked = (): Promise<string | null> => {
    pending ??= new Promise<string | null>((resolve) => {
      const wait = setTimeout(() => settle?.(null), LEND_WAIT_MS);
      settle = (lent) => {
        clearTimeout(wait);
        pending = null;
        settle = null;
        resolve(lent);
      };
      ask({ v: WEB_VIEW_BRIDGE_VERSION, kind: 'token-needed' });
    });
    return pending;
  };
  return {
    current: () => (token === undefined ? asked() : Promise.resolve(token)),
    renew: () => {
      token = undefined;
      return asked();
    },
  };
}
