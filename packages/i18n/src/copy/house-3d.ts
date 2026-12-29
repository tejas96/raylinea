import type { Translator } from '../runtime';
import { qrCodeWords } from './qr-code';

/** The customer's own house in 3D, which they turn and move the sun over, in the customer's voice. */
const HOUSE_3D = {
  see: /*i18n*/ { id: 'See it in 3D' },
  title: /*i18n*/ { id: 'Your house' },
  said: /*i18n*/ { id: '{panels, plural, one {# panel} other {# panels}}, {size} kW' },
  finger: /*i18n*/ { id: 'Turn the house with your finger. Move the sun.' },
  mouse: /*i18n*/ { id: 'Turn the house with the mouse. Move the sun.' },
  fingerStill: /*i18n*/ { id: 'Turn the house with your finger.' },
  mouseStill: /*i18n*/ { id: 'Turn the house with the mouse.' },
  stage: /*i18n*/ { id: 'Your house in 3D. The arrow keys turn it.' },
  time: /*i18n*/ { id: 'Time of day' },
  loading: /*i18n*/ { id: 'Your house is on its way…' },
  failed: /*i18n*/ { id: 'The 3D did not load.' },
  offline: /*i18n*/ { id: 'No connection.' },
  again: /*i18n*/ { id: 'Try again' },
  close: /*i18n*/ { id: 'Close' },
  choice: /*i18n*/ { id: 'Let the customer turn the house in 3D' },
  choiceLine: /*i18n*/ {
    id: 'In the link. It shows the house and the panels, no sizes and no cost.',
  },
  scanTitle: /*i18n*/ { id: 'Turn your house in 3D' },
  scanLine: /*i18n*/ {
    id: 'Scan this with your phone, or open your link. You can move the sun, too.',
  },
  scanDraft: /*i18n*/ { id: 'The code comes when you make the proposal.' },
} as const;

export function house3dWords(t: Translator['t']) {
  return {
    /** On the picture of the house: it opens the 3D. */
    see: t(HOUSE_3D.see),
    title: t(HOUSE_3D.title),
    said: (panels: number, size: string) => t(HOUSE_3D.said, { panels, size }),
    /** What to do with it, by hand or by mouse; with no word of the sun on a day that has none. */
    how: (mouse: boolean, sun: boolean) => {
      if (sun) return t(mouse ? HOUSE_3D.mouse : HOUSE_3D.finger);
      return t(mouse ? HOUSE_3D.mouseStill : HOUSE_3D.fingerStill);
    },
    /** Spoken for the 3D itself. */
    stage: t(HOUSE_3D.stage),
    /** The slider's spoken name. */
    time: t(HOUSE_3D.time),
    loading: t(HOUSE_3D.loading),
    failed: (offline: boolean) => t(offline ? HOUSE_3D.offline : HOUSE_3D.failed),
    again: t(HOUSE_3D.again),
    close: t(HOUSE_3D.close),
  };
}

/** The company's own choice of it, in the proposal's system step. */
export function house3dChoiceWords(t: Translator['t']) {
  return { house3d: t(HOUSE_3D.choice), house3dLine: t(HOUSE_3D.choiceLine) };
}

/** Beside the code on paper that opens it. A draft says when the code comes: with the version it becomes. */
export function house3dScanWords(t: Translator['t'], draft: boolean) {
  const title = t(HOUSE_3D.scanTitle);
  return {
    title,
    line: t(HOUSE_3D.scanLine),
    ...(draft && { draft: t(HOUSE_3D.scanDraft) }),
    code: { ...qrCodeWords(t, title), label: title },
  };
}
