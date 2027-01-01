/** `SignaturePad`'s own words (`packages/ui`'s `SignaturePadWords`). What is signed is the screen's. */
import type { Translator } from '../runtime';

const SIGNATURE_PAD = {
  way: /*i18n*/ { id: 'How to sign' },
  draw: /*i18n*/ { id: 'Draw it' },
  type: /*i18n*/ { id: 'Type it' },
  drawHint: /*i18n*/ { id: 'Sign here' },
  typeHint: /*i18n*/ { id: 'Full name' },
  undo: /*i18n*/ { id: 'Take back the last line' },
  clear: /*i18n*/ { id: 'Clear the signature' },
  empty: /*i18n*/ { id: 'Not signed yet' },
  signed: /*i18n*/ { id: 'Signed' },
} as const;

export function signaturePadWords(t: Translator['t']) {
  return {
    way: t(SIGNATURE_PAD.way),
    draw: t(SIGNATURE_PAD.draw),
    type: t(SIGNATURE_PAD.type),
    drawHint: t(SIGNATURE_PAD.drawHint),
    typeHint: t(SIGNATURE_PAD.typeHint),
    undo: t(SIGNATURE_PAD.undo),
    clear: t(SIGNATURE_PAD.clear),
    empty: t(SIGNATURE_PAD.empty),
    signed: t(SIGNATURE_PAD.signed),
  };
}
