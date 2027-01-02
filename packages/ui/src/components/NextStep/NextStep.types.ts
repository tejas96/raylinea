import type { TranslatedText } from '@raylinea/contracts';
import type { WayPart } from '@raylinea/domain';

export interface NextAct {
  /** The verb and the thing, as the sentence says them. */
  readonly label: TranslatedText;
  readonly onPress: () => void;
  /** Its act is out. Give `true` or `false` where it can be. */
  readonly isOut?: boolean;
}

/** What to do now with a record: one sentence, and at most the two acts that answer it. */
export interface NextStepProps {
  /** Who does what, and why: at most two lines. */
  readonly sentence: TranslatedText;
  /** The record that the sentence names: the sentence opens it. */
  readonly open?: { readonly href: string; readonly onOpen: () => void };
  /** A rule or a limit, under the sentence. */
  readonly note?: TranslatedText;
  /** Without one nothing is to be done here, and the sentence is a quiet line. */
  readonly act?: NextAct;
  readonly other?: NextAct;
}

/** A page whose list has nothing yet. */
export interface FirstPageProps extends NextStepProps {
  /** The part of the way where its records stand. None for a page beside it: the team, the stock. */
  readonly at?: WayPart;
}
