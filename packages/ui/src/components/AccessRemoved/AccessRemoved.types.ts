import type { TranslatedText } from '@raylinea/contracts';
/**
 * The company removed this person, said plainly, with one way on — sign out to the door.
 * "Contact your admin" opens nothing, so it is never a button. Every word arrives as a prop.
 */
export interface AccessRemovedProps {
  title: TranslatedText;
  description: TranslatedText;
  /** "Sign in with another account". */
  actionLabel: TranslatedText;
  onAction: () => void;
  /** The sign-out is out: a second press sends nothing. */
  pending: boolean;
}
