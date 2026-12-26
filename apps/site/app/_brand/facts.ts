/**
 * What the owner has not decided yet. `undefined` is an open fact, and the page then shows its safe
 * stand-in. One answer changes one line here, and nothing else on the site.
 */
export const facts: {
  /** Where people make an account. Until then the main button books a demo. */
  signUp?: `https://${string}`;
  /** A booking calendar. It becomes the first button on the demo page. */
  calendar?: `https://${string}`;
  /** Digits only, with the country in front. */
  whatsapp?: string;
  email: string;
  phone?: string;
  legalName?: string;
  address?: string;
} = {
  email: 'hello@raylinea.com',
};
