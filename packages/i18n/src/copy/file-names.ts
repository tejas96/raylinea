import type { TranslatedText } from '@raylinea/contracts';
import type { DesignSignKind } from '@raylinea/domain';
import type { Translator } from '../runtime';
import { assembled } from './assembled';

/** What the documents that we make are called once saved; the ending comes from the file's type. */

const NAME = {
  proposal: /*i18n*/ { id: 'Proposal {number}, version {version}' },
  receipt: /*i18n*/ { id: 'Receipt {number}' },
  invoice: /*i18n*/ { id: 'Invoice {number}' },
  creditNote: /*i18n*/ { id: 'Credit note {number}' },
  design: /*i18n*/ { id: 'Design {number}' },
} as const;

/** The paper that an engineer from outside signed. */
const SIGNED_PAPER = {
  steel: /*i18n*/ { id: 'Signed paper - Steel' },
  electric: /*i18n*/ { id: 'Signed paper - Electric' },
} as const satisfies Record<DesignSignKind, unknown>;

export function fileNameWords(t: Translator['t']) {
  return {
    proposal: ({ number, version }: { readonly number: string; readonly version: number }) =>
      t(NAME.proposal, { number, version }),
    receipt: (number: string) => t(NAME.receipt, { number }),
    invoice: (number: string) => t(NAME.invoice, { number }),
    creditNote: (number: string) => t(NAME.creditNote, { number }),
    signedPaper: (kind: DesignSignKind) => t(SIGNED_PAPER[kind]),
    /** "BOM - Design 1 - Kulkarni"; `title`: the paper's own. */
    paper: (title: string, design: number, project: string | null): TranslatedText =>
      assembled(
        [title, t(NAME.design, { number: design }), project]
          .filter((part) => part !== null)
          .join(' - '),
      ),
  };
}
