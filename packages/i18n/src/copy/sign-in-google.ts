import type { TranslatedText } from '@raylinea/contracts';
/**
 * The Google door's own words: the Google control on the phone step, and the link
 * step a first Google sign-in lands on. Keyed by what `packages/domain` decides (`phoneGoogle`,
 * `googleLinkFrame`); the code step's Google words are `signInWords`'.
 */
import {
  type BlockAnnouncement,
  type BlockTone,
  type ExplainerPagerWords,
  type GoogleLinkFrame,
  OTP_INVALIDATIONS_TO_LOCK,
  OTP_LOCK_MINUTES,
  OTP_MAX_FAILED_VERIFIES,
  type PhoneDigitsMismatch,
  type PhoneGoogle,
} from '@raylinea/domain';
import type { Translator } from '../runtime';
import { type ExplainerWords, explainerPagerWords } from './explainer';
import { phoneFieldWords } from './phone-field';
import { SIGN_IN } from './sign-in';

/** A tinted block's words on the door: what happened, and why when the title alone does not say. */
export interface DoorBlockWords {
  readonly tone: BlockTone;
  readonly title: TranslatedText;
  /** Omitted where the title says it all, as the lock's does. */
  readonly body?: TranslatedText;
  /** How it is spoken when it appears; omitted, it is read in its place like any text. */
  readonly announce?: BlockAnnouncement;
}

/** The phone step's Google part: the "or", the control, and a sign-in that did not finish. */
export interface PhoneGoogleWords {
  readonly or: TranslatedText;
  readonly label: TranslatedText;
  /** The account rule lives here, not in a caption. */
  readonly aria: TranslatedText;
  readonly failed: DoorBlockWords | null;
}

export function phoneGoogleWords(
  translate: Translator['t'],
  google: PhoneGoogle,
): PhoneGoogleWords {
  return {
    or: translate(SIGN_IN.or),
    label: translate(SIGN_IN.continueWithGoogle),
    aria: translate(google.busy ? SIGN_IN.openingGoogle : SIGN_IN.continueWithGoogleLabel),
    failed: google.failed
      ? {
          tone: 'danger',
          title: translate(SIGN_IN.googleFailedTitle),
          body: translate(SIGN_IN.googleFailedBody),
        }
      : null,
  };
}

/** Every string the link step draws; `null` where its frame has no such part. */
export interface GoogleLinkWords {
  readonly title: TranslatedText;
  readonly body: TranslatedText;
  /** Beside the title on the open step, with its pager's words; the locked step drops it. */
  readonly explainer: (ExplainerWords & ExplainerPagerWords) | null;
  readonly tileOverline: TranslatedText;
  readonly email: string;
  /** The phone puts "Not you?" under the tile; the desktop's shorter link sits under Send code. */
  readonly anotherAccount: { readonly underTile: TranslatedText; readonly short: TranslatedText };
  readonly useNumber: { readonly label: TranslatedText; readonly aria: TranslatedText };
  readonly phoneLabel: TranslatedText;
  /** The number box's spoken name. */
  readonly phoneField: ReturnType<typeof phoneFieldWords>;
  /** The field's own answer to a number of the wrong length; absent as the step opens. */
  readonly phoneError: TranslatedText | undefined;
  readonly send: { readonly label: TranslatedText; readonly aria: TranslatedText } | null;
  readonly locked: { readonly block: DoorBlockWords; readonly sentence: TranslatedText } | null;
}

export function googleLinkWords(
  translate: Translator['t'],
  frame: GoogleLinkFrame,
  email: string,
  problem: PhoneDigitsMismatch | null,
): GoogleLinkWords {
  const values = {
    chain: OTP_INVALIDATIONS_TO_LOCK,
    lockMinutes: OTP_LOCK_MINUTES,
    tries: OTP_MAX_FAILED_VERIFIES,
  };
  const t = (message: Parameters<Translator['t']>[0]) => translate(message, values);
  const locked = frame.kind === 'link-locked';
  return {
    title: t(SIGN_IN.confirmYourNumber),
    body: t(SIGN_IN.linkingBody),
    explainer: locked
      ? null
      : {
          label: t(SIGN_IN.linkingExplainerLabel),
          title: t(SIGN_IN.linkingExplainerTitle),
          pages: [t(SIGN_IN.linkingExplainerIntro), t(SIGN_IN.linkingExplainerPage)],
          ...explainerPagerWords(translate),
        },
    tileOverline: t(SIGN_IN.signingInWithGoogle),
    email,
    anotherAccount: {
      underTile: t(SIGN_IN.notYouUseAnotherGoogle),
      short: t(SIGN_IN.useAnotherGoogle),
    },
    useNumber: { label: t(SIGN_IN.useMyNumberInstead), aria: t(SIGN_IN.useMyNumberInsteadLabel) },
    phoneLabel: t(SIGN_IN.mobileNumber),
    phoneField: phoneFieldWords(translate),
    phoneError:
      problem === null
        ? undefined
        : translate(SIGN_IN.digitsMismatch, { typed: problem.typed, needed: problem.needed }),
    send: frame.sendOffered
      ? {
          label: t(frame.sending ? SIGN_IN.sendingTheCode : SIGN_IN.sendCode),
          aria: t(SIGN_IN.sendCodeAndLinkLabel),
        }
      : null,
    locked: locked
      ? {
          block: {
            tone: 'danger',
            title: t(SIGN_IN.lockedBlockTitle),
          },
          sentence: t(SIGN_IN.linkLockedSentence),
        }
      : null,
  };
}
