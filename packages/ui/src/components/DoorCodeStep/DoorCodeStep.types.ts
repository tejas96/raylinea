import type { TranslatedText } from '@raylinea/contracts';
import type { LoginFrame, LoginPress } from '@raylinea/domain';
import type { ReactNode } from 'react';
import type { DoorStory, DoorTaskMeasure } from '../DoorFrame/DoorFrame.types';
import type { ExplainerProps } from '../Explainer/Explainer.types';
import type { OtpInputWords } from '../OtpInput/OtpInput.types';
import type { TintedBlockProps } from '../TintedBlock/TintedBlock.types';

/**
 * Every word a code frame draws; `@raylinea/i18n`'s `signInWords` writes them. `null` where the
 * frame has no such part.
 */
export interface DoorCodeStepWords {
  /** The way back to the number step, in the header row. */
  changeNumber: TranslatedText;
  title: TranslatedText;
  /** The rule behind the frame, or the door's ask, beside the title. */
  explainer: ExplainerProps | null;
  /** The lead-in over the number: what was done to it. */
  sub: TranslatedText;
  /** "Links {email}" under the number while a Google login is being linked. */
  links: TranslatedText | null;
  block: Pick<TintedBlockProps, 'tone' | 'title'> | null;
  codeLabel: TranslatedText;
  /** The code boxes' spoken names. */
  otp: OtpInputWords;
  codeError: TranslatedText | null;
  primary: TranslatedText | null;
  /** The primary's accessible name where it says more than its label. */
  primaryAria: TranslatedText | null;
  resend: TranslatedText | null;
  /** The resend gap, in the waiting control's own label and its spoken name. */
  wait: { label: TranslatedText; spoken: TranslatedText } | null;
  call: TranslatedText | null;
  /** The Google way a frame keeps open; its sentence says why it still works. */
  google: { sentence: TranslatedText | null; label: TranslatedText; aria: TranslatedText } | null;
  foot: TranslatedText | null;
}

/**
 * The code family of either door — one frame per outcome, drawn once (the `m-*` code
 * states and `d-code-family`). The frame's structure is `domain`'s
 * and its words `i18n`'s; this draws them and raises the presses. The signup door passes its step
 * header, the wider measure and the code field's helper. A door with a step header places its
 * heading `sp-8` under it; a door without one opens its sheet with the heading, under the sky.
 */
export interface DoorCodeStepProps {
  /** The desktop sky panel's words about the product; the phone's band shows the scene alone. */
  story?: DoorStory;
  /**
   * The door's language control. It is page chrome from the door's breakpoint only: under it, and
   * on the phone, the header row holds the way back alone (the design "375 vertical layout"), so
   * the native half reads none.
   */
  language: ReactNode;
  words: DoorCodeStepWords;
  /** What the frame draws: the code field's state, and the press its primary and its resend raise. */
  frame: Pick<LoginFrame, 'code' | 'primary' | 'resend'>;
  /** The number the code went to, in E.164. */
  phone: string;
  code: string;
  onCode: (code: string) => void;
  /** A round trip is in flight: the primary spins and the code field waits. */
  busy: boolean;
  /** Google's sheet is opening: its control spins. */
  googleBusy: boolean;
  onPress: (control: LoginPress) => void;
  /** The signup's step header. */
  lead?: ReactNode;
  taskMeasure?: DoorTaskMeasure;
  /** The line under the code field. */
  helper?: TranslatedText;
}
