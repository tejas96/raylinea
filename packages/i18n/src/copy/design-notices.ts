import type { TranslatedText } from '@raylinea/contracts';
import type { MessageRef, Translator } from '../runtime';

/**
 * The two notices of a design: one engineer is asked to sign it, and one person gets it back to change it. The
 * api renders each in the RECIPIENT's language when it emits and stores it as written.
 */
const DESIGN_NOTICES = {
  named: /*i18n*/ { id: 'Design {number}' },
  namedFor: /*i18n*/ { id: '{name}, Design {number}' },
  askedTitle: /*i18n*/ { id: 'Check and sign: {design}' },
  askedBody: /*i18n*/ { id: '{asker} asks you to check this design and sign it.' },
  askedNoteBody: /*i18n*/ { id: '{asker} asks you to check it and sign it: “{note}”' },
  returnedTitle: /*i18n*/ { id: 'Sent back: {design}' },
  returnedBody: /*i18n*/ { id: '{engineer}: “{note}”' },
} satisfies Record<string, MessageRef>;

interface NoticeText {
  title: TranslatedText;
  body: TranslatedText;
}

/** The design a notice is about: whose it is, and which of their designs. */
export interface NoticeDesign {
  readonly customer: string | null;
  readonly number: number;
}

const designNamed = (translate: Translator['t'], { customer, number }: NoticeDesign) =>
  customer === null
    ? translate(DESIGN_NOTICES.named, { number })
    : translate(DESIGN_NOTICES.namedFor, { name: customer, number });

export function designSignAskedNotice(
  translate: Translator['t'],
  design: NoticeDesign,
  { asker, note }: { readonly asker: string; readonly note: string | null },
): NoticeText {
  return {
    title: translate(DESIGN_NOTICES.askedTitle, { design: designNamed(translate, design) }),
    body:
      note === null
        ? translate(DESIGN_NOTICES.askedBody, { asker })
        : translate(DESIGN_NOTICES.askedNoteBody, { asker, note }),
  };
}

export function designReturnedNotice(
  translate: Translator['t'],
  design: NoticeDesign,
  { engineer, note }: { readonly engineer: string; readonly note: string },
): NoticeText {
  return {
    title: translate(DESIGN_NOTICES.returnedTitle, { design: designNamed(translate, design) }),
    body: translate(DESIGN_NOTICES.returnedBody, { engineer, note }),
  };
}
