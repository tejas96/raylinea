import type { Messages } from '@lingui/core';

/**
 * The separate studio stands beside a product that it does not know: there is no lead and no lead
 * page in it. Each sentence of a shared screen that names one is said there in these words. The
 * screens stay one and the same; only the catalog of that app differs.
 */
const IN_THE_STUDIO: Readonly<Record<string, { readonly id: string }>> = {
  // Where it leads, the product around the page says: to its own page, or to the proposals here.
  'Back to leads': /*i18n*/ { id: 'Back' },
  'Back to the lead': /*i18n*/ { id: 'Back' },
  'Back to {name}’s lead': /*i18n*/ { id: 'Back' },
  'This lead is closed. Reopen it to change its designs.': /*i18n*/ {
    id: 'This deal is closed. Its designs cannot change.',
  },
  'This lead is closed. Changes are not saved.': /*i18n*/ {
    id: 'This deal is closed. Changes are not saved.',
  },
  'This lead is closed, so it takes no proposal.': /*i18n*/ {
    id: 'This deal is closed, so it takes no proposal.',
  },
  'Not done. The lead is closed. Reopen the lead to make a proposal.': /*i18n*/ {
    id: 'Not done. This deal is closed, so it takes no proposal.',
  },
  'This design is full. Put the rest in a second design on this lead.': /*i18n*/ {
    id: 'This design is full. Remove something before you add more.',
  },
  'A copy brings every step filled. {name}’s details come from this lead.': /*i18n*/ {
    id: 'A copy brings every step filled, with {name}’s own details.',
  },
  'A copy brings every step filled. The customer’s name, phone and address come from the lead you pick.':
    /*i18n*/ {
      id: 'A copy brings every step filled. The name, phone and address come from the customer you pick.',
    },
  'From the lead': /*i18n*/ { id: 'From the customer’s details' },
  'Saved on the lead, so nobody asks {name} again.': /*i18n*/ {
    id: 'Saved with this customer, so nobody asks {name} again.',
  },
  'Saved on the lead for the survey and the project.': /*i18n*/ {
    id: 'Saved with this customer.',
  },
  'Nothing is deleted. It stays in the lead’s history.': /*i18n*/ {
    id: 'Nothing is deleted. You can still open it here.',
  },
  '{when}, from the link named {label}. Call them, then confirm the win.': /*i18n*/ {
    id: 'Accepted {when}, from the link named {label}.',
  },
  '{when}. Call them, then confirm the win.': /*i18n*/ { id: 'Accepted {when}.' },
  'Accepted {when} · confirm won': /*i18n*/ { id: 'Accepted {when}' },
  '“{words}” Call them, then mark lost or share again.': /*i18n*/ {
    id: '“{words}” Call them, or share it again.',
  },
  'Call them, then mark lost or share again.': /*i18n*/ { id: 'Call them, or share it again.' },
  'The price and the payment plan came from this proposal. Nobody typed them again.': /*i18n*/ {
    id: 'The customer is won with this proposal.',
  },
  'This lead moved to {person}': /*i18n*/ { id: 'This customer moved to {person}' },
  'Your last change was not saved. The draft stays with the lead, for {person}.': /*i18n*/ {
    id: 'Your last change was not saved. The draft stays with the customer, for {person}.',
  },
  'This lead moved to {name}': /*i18n*/ { id: 'This customer moved to {name}' },
  'This lead moved to someone else': /*i18n*/ { id: 'This customer moved to someone else' },
  'The lead has no sanctioned load': /*i18n*/ { id: 'The site has no sanctioned load' },
  'The lead has no supply phase': /*i18n*/ { id: 'The site has no supply phase' },
  'Use {number} for another lead': /*i18n*/ { id: 'Use {number} for another customer' },
  'Use this draft for another lead': /*i18n*/ { id: 'Use this draft for another customer' },
  'A proposal starts on a lead, or with New proposal.': /*i18n*/ {
    id: 'Start one with New proposal.',
  },
  'Search your leads': /*i18n*/ { id: 'Search your customers' },
  'No lead matches.': /*i18n*/ { id: 'No customer matches.' },
  'Loading your leads': /*i18n*/ { id: 'Loading your customers' },
  'Your leads did not load': /*i18n*/ { id: 'Your customers did not load' },
  'From your company profile. Change it in Settings; every new proposal follows.': /*i18n*/ {
    id: 'From the app your company uses. Change it there; every new proposal follows.',
  },
  'From the company profile. Only {owner} can change it.': /*i18n*/ {
    id: 'From the app your company uses',
  },
  'Left out, as the company has not added them: {facts}. Add them in Business profile.': /*i18n*/ {
    id: 'Left out, as the company has not added them: {facts}. Add them in the app your company uses.',
  },
  'A company cannot collect a tax it is not registered for. Add the number in Business profile when you have it.':
    /*i18n*/ {
      id: 'A company cannot collect a tax it is not registered for. Add the number in the app your company uses.',
    },
  'Left out, as the company has not added them: {facts}. {owner} can add them.': /*i18n*/ {
    id: 'Left out, as the company has not added them: {facts}. Add them in the app your company uses.',
  },
  'So no {tax} prints. {owner} can add the number.': /*i18n*/ {
    id: 'So no {tax} prints. Add the number in the app your company uses.',
  },
  'Only {owner} can add or change the bank account.': /*i18n*/ {
    id: 'Add or change the bank account in the app your company uses.',
  },
  '{name} can add it. You can still send.': /*i18n*/ {
    id: 'Add it in the app your company uses. You can still send.',
  },
  'The company’s owner can add it. You can still send.': /*i18n*/ {
    id: 'Add it in the app your company uses. You can still send.',
  },
  'Add it now and it prints on this and every proposal.': /*i18n*/ {
    id: 'Add it in the app your company uses. Then it prints on this and every proposal.',
  },
  'This opens WhatsApp. You pick the chat and send. A call to the customer is then put on your My Day for 2 days later.':
    /*i18n*/ { id: 'This opens WhatsApp. You pick the chat and send.' },
  'At Won, this becomes the project’s payment plan. Nobody types it again.': /*i18n*/ {
    id: 'The customer pays in these parts.',
  },
  'In force on the project · kept exactly as sent': /*i18n*/ {
    id: 'In force · kept exactly as sent',
  },
  'This lead is marked lost': /*i18n*/ { id: 'This deal is closed' },
  'Another lead of this customer has proposal {number}.': /*i18n*/ {
    id: 'Another deal of this customer has proposal {number}.',
  },
  'Another lead of this customer has a proposal draft.': /*i18n*/ {
    id: 'Another deal of this customer has a proposal draft.',
  },
  'Nobody else in your team can sign. Add a design engineer in Team.': /*i18n*/ {
    id: 'Nobody else in your team can sign. Add an editor in the app your company uses.',
  },
};

/** A language's catalog as the separate studio reads it. A sentence that a screen no longer says fails at once. */
export function studioWords(messages: Messages): Messages {
  const said = { ...messages };
  for (const [lead, { id }] of Object.entries(IN_THE_STUDIO)) {
    const words = messages[id];
    if (!(lead in messages) || words === undefined) {
      throw new Error(`studio-words.ts names a sentence that no catalog has: ${lead}`);
    }
    said[lead] = words;
  }
  return said;
}
