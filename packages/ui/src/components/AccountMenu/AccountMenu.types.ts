import type { TranslatedText } from '@raylinea/contracts';
import type { MenuAlign } from '../Menu/Menu.types';

/**
 * The avatar's menu: the published grievance contact and
 * sign-out — two items, neither destructive, since sign-out keeps the person's work.
 * Every word arrives as a prop.
 */
export interface AccountMenuProps {
  /** The person's name — the avatar's initials. */
  name: string;
  /** The avatar button's accessible name: whose account, and what it opens. */
  triggerName: TranslatedText;
  /** The list's accessible name. */
  menuLabel: TranslatedText;
  grievanceLabel: TranslatedText;
  signOutLabel: TranslatedText;
  onGrievance: () => void;
  onSignOut: () => void;
  /** Which edge the list lines up with: the phone's top bar opens it leftward from the end. */
  align: MenuAlign;
  /**
   * The trigger as the whole row — the avatar, the name, an optional quiet line (the role and the
   * company) and an up-down mark — so the row reads as one that opens. Without it, the avatar alone.
   */
  row?: { caption?: TranslatedText };
}

/** The whole-row trigger's words: whose account, the quiet line under it, and its spoken name. */
export interface AccountRowProps {
  name: string;
  caption?: TranslatedText;
  label: TranslatedText;
}
