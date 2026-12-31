import type { Translator } from '../runtime';

/** What the documents that we make are called once saved; the ending comes from the file's type. */

const NAME = {
  proposal: /*i18n*/ { id: 'Proposal {number}, version {version}' },
  receipt: /*i18n*/ { id: 'Receipt {number}' },
  invoice: /*i18n*/ { id: 'Invoice {number}' },
  creditNote: /*i18n*/ { id: 'Credit note {number}' },
} as const;

export function fileNameWords(t: Translator['t']) {
  return {
    proposal: ({ number, version }: { readonly number: string; readonly version: number }) =>
      t(NAME.proposal, { number, version }),
    receipt: (number: string) => t(NAME.receipt, { number }),
    invoice: (number: string) => t(NAME.invoice, { number }),
    creditNote: (number: string) => t(NAME.creditNote, { number }),
  };
}
