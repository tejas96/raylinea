import type { TranslatedText } from '@raylinea/contracts';
import type { StudioCanvasWords } from '@raylinea/i18n';
import type { PictureOption } from './StudioPickerRow';

/** Google's straight-down picture as the panel offers it. */
export interface StraightDown {
  /** Its line: who gave it, its sharpness and date, what it is for. */
  readonly line: TranslatedText;
  /** It shows in place of the sky picture now. */
  readonly on: boolean;
  readonly onPick: (on: boolean) => void;
  /** Line up, on its row: the straight-down picture, then the line-up sheet; `null` where not. */
  readonly onLineUp: (() => void) | null;
}

/** The pictures the panel offers: the sky picture, Google's straight-down one where offered, yours, none. */
export function optionsOf(
  sharpness: string | null,
  takenOn: string | null,
  words: StudioCanvasWords,
  straight: StraightDown | null,
  /** Your picture is the one picked, and it did not load. */
  ownLost: boolean,
): readonly PictureOption[] {
  const skyLine =
    sharpness === null
      ? words.skyLoading
      : takenOn === null
        ? words.siteSkyUndated(words.source('google'), sharpness)
        : words.pictureLine(words.source('google'), `${sharpness} · ${takenOn}`);
  return [
    { choice: 'sky', glyph: 'image', title: words.skyPicture, line: skyLine, off: null },
    ...(straight === null
      ? []
      : [
          {
            choice: 'straight_down' as const,
            glyph: 'image' as const,
            title: words.siteStraightDown,
            line: straight.line,
            off: null,
          },
        ]),
    {
      choice: 'own',
      glyph: 'camera',
      title: words.yourPicture,
      line: ownLost ? words.ownLost : words.yourLine,
      off: null,
    },
    { choice: 'none', glyph: 'grid', title: words.noPicture, line: words.noLine, off: null },
  ];
}
