import type { TranslatedText } from '@raylinea/contracts';
import type { GoogleLinkFrame, LoginPress } from '@raylinea/domain';
import type { ReactNode } from 'react';
import type { DoorStory } from '../DoorFrame/DoorFrame.types';
import type { ExplainerProps } from '../Explainer/Explainer.types';
import type { PhoneFieldWords } from '../PhoneField/PhoneField.types';
import type { TintedBlockProps } from '../TintedBlock/TintedBlock.types';

/**
 * Every word the link step draws; `@raylinea/i18n`'s `googleLinkWords` writes them. `null` where
 * the frame has no such part.
 */
export interface DoorLinkStepWords {
  title: TranslatedText;
  body: TranslatedText;
  /** The linking rule, beside the title on the open step; the locked step drops it. */
  explainer: ExplainerProps | null;
  tileOverline: TranslatedText;
  /** The Google login being linked. */
  // biome-ignore lint/plugin/copy-prop-type: the Google account's address
  email: string;
  /** Under the door's breakpoint "Not you?" sits under the tile; from it the shorter link sits under Send code. */
  anotherAccount: { underTile: TranslatedText; short: TranslatedText };
  /** The way back to the number step, in the header row. */
  useNumber: { label: TranslatedText; aria: TranslatedText };
  phoneLabel: TranslatedText;
  /** The number box's spoken name. */
  phoneField: PhoneFieldWords;
  /** The field's own answer to a number of the wrong length; absent as the step opens. */
  phoneError: TranslatedText | undefined;
  send: { label: TranslatedText; aria: TranslatedText } | null;
  /** The number is under its SMS lock: the block, and the sentence that says linking waits. */
  locked: { block: Pick<TintedBlockProps, 'tone' | 'title'>; sentence: TranslatedText } | null;
}

/**
 * The link step a first Google sign-in lands on:
 * the number the Google login joins, proven by its code. A locked number keeps the step and loses
 * Send code (`m-google-link-locked`). The frame's structure is `domain`'s and its words `i18n`'s;
 * this draws them and raises the presses.
 */
export interface DoorLinkStepProps {
  /** The desktop sky panel's words about the product; the phone's band shows the scene alone. */
  story?: DoorStory;
  /**
   * The door's language control. It is page chrome from the door's breakpoint only: under it, and
   * on the phone, the header row holds the way back alone (the design "375 vertical layout"), so
   * the native half reads none.
   */
  language: ReactNode;
  words: DoorLinkStepWords;
  /** What the frame draws: whether the number is locked, may be typed, and is being sent a code. */
  frame: Pick<GoogleLinkFrame, 'kind' | 'phoneEnabled' | 'sending'>;
  /** The number as typed, in E.164. */
  phone: string;
  onPhone: (phone: string) => void;
  /** A round trip is in flight: the way to another Google account waits. */
  busy: boolean;
  onPress: (control: Extract<LoginPress, 'use-number' | 'send' | 'google'>) => void;
}
