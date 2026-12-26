import type { MessageRef, Translator } from '../runtime';

/**
 * The words Raylinea hands a person to send the customer themselves (owner ruling 2026-11-10):
 * the phone's share sheet or a copy carries them, so no delivery is ever claimed.
 * Rendered by the api in the CUSTOMER's language, once, for that send.
 */
const PROJECT_MESSAGES = {
  handover: /*i18n*/ {
    id: 'Hello {customer}! Your solar system is now handed over to you. Your documents: {documents}. Thank you for choosing us. — {company}',
  },
  handoverNoName: /*i18n*/ {
    id: 'Hello! Your solar system is now handed over to you. Your documents: {documents}. Thank you for choosing us. — {company}',
  },
  handoverNoDocuments: /*i18n*/ {
    id: 'Hello {customer}! Your solar system is now handed over to you. Thank you for choosing us. — {company}',
  },
  handoverNoNameNoDocuments: /*i18n*/ {
    id: 'Hello! Your solar system is now handed over to you. Thank you for choosing us. — {company}',
  },
} satisfies Record<string, MessageRef>;

/**
 * The handover message: who, which documents, and the company that sends it. A project handed over
 * with no document done names none — never an empty list.
 */
export function handoverMessage(
  translate: Translator['t'],
  facts: { readonly customer: string | null; readonly documents: string; readonly company: string },
): string {
  const { customer, documents, company } = facts;
  const named = customer !== null;
  if (documents.trim() === '') {
    return named
      ? translate(PROJECT_MESSAGES.handoverNoDocuments, { customer, company })
      : translate(PROJECT_MESSAGES.handoverNoNameNoDocuments, { company });
  }
  return named
    ? translate(PROJECT_MESSAGES.handover, { customer, documents, company })
    : translate(PROJECT_MESSAGES.handoverNoName, { documents, company });
}
