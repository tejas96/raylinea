import type { TranslatedText } from '@raylinea/contracts';
import type { InviteRefusal } from '@raylinea/domain';
import type { Ref } from 'react';
import type { FocusHandle } from '../../primitives/FocusAfter';
import type {
  InviteFieldBinder,
  InviteFormWords,
  InviteRole,
} from '../InviteForm/InviteForm.types';

/** One step the brand pane says comes after a send: what happens, and the line under it. */
export interface SetupInviteAfterStep {
  title: TranslatedText;
  line: TranslatedText | null;
}

/**
 * Every word the setup step draws, over the form's; `@raylinea/i18n`'s `inviteWords` and
 * `setupInviteWords` write them.
 */
export interface SetupInviteTeamWords extends InviteFormWords {
  title: TranslatedText;
  send: TranslatedText;
  skip: TranslatedText;
  /** The way on at the cap, where nothing can be sent. */
  continueSetup: TranslatedText;
  /** The refusal banner's act. */
  openTeam: TranslatedText;
  differentNumber: TranslatedText;
  /** *Invite lasts 7 days · cancel it from Team*, under the acts at 375 — at 1536 the brand pane says it. */
  lasts: TranslatedText;
  /** The brand pane at 1536: its heading, and what happens once the invite is sent. */
  afterYouSend: {
    heading: TranslatedText;
    message: SetupInviteAfterStep;
    lasts: SetupInviteAfterStep;
    join: SetupInviteAfterStep;
  };
}

/**
 * The invite step of setup (d-default and the refusals): the
 * one invite form in the onboarding frame, with *Skip for now* beside *Send invite*. A number
 * already on Team swaps the send for *Use a different number*; at the cap only *Continue setup*
 * is left. The banner's *Open Team* leaves the step for Team.
 */
export interface SetupInviteTeamProps {
  bind: InviteFieldBinder;
  words: SetupInviteTeamWords;
  /** The twelve presets in F2's order. */
  roles: readonly InviteRole[];
  /** The send is out: *Send invite* shows it is working. */
  sending: boolean;
  /** The step's answer is being recorded: every act holds, and *Continue setup* shows it is working. */
  leaving: boolean;
  /** As `InviteFormProps.presses`. */
  presses?: number;
  /** As `InviteFormProps.refusal`; the acts follow it. */
  refusal?: InviteRefusal | null;
  onSend: () => void;
  /** *Skip for now*, and *Continue setup* at the cap: leaves the step for good. */
  onSkip: () => void;
  onOpenTeam: () => void;
  /** Clears the number, takes the refusal down and sends the focus to the number. */
  onDifferentNumber: () => void;
  phoneRef?: Ref<FocusHandle>;
  /** As `DoorFrameProps.onFooterHeight`: the held acts' height, so the step's toast clears them. */
  onActsHeight?: (height: number) => void;
}
