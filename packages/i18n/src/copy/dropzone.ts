/** `Dropzone`'s own words (`packages/ui`'s `DropzoneWords`). What a failed file says is the screen's. */
import type { Translator } from '../runtime';

const DROPZONE = {
  drop: /*i18n*/ { id: '{most, plural, one {Drag a file here} other {Drag files here}}' },
  letGo: /*i18n*/ { id: 'Let go to add' },
  choose: /*i18n*/ { id: '{most, plural, one {Choose a file} other {Choose files}}' },
  takes: /*i18n*/ { id: '{kinds}, up to {size} each' },
  wrongKind: /*i18n*/ { id: 'Not added. Use {kinds}' },
  tooBig: /*i18n*/ { id: 'Not added. It is bigger than {size}' },
  tooMany: /*i18n*/ {
    id: 'Not added. There is room for {files, plural, one {# file} other {# files}}',
  },
  waiting: /*i18n*/ { id: 'Waiting' },
  share: /*i18n*/ { id: '{share}%' },
  sent: /*i18n*/ { id: 'Uploaded' },
  retry: /*i18n*/ { id: 'Send {name} again' },
  remove: /*i18n*/ { id: 'Remove {name}' },
} as const;

/** `write` puts a figure in the company's own digits. */
export function dropzoneWords(t: Translator['t'], write: (figure: number) => string) {
  return {
    drop: (most: number) => t(DROPZONE.drop, { most }),
    letGo: t(DROPZONE.letGo),
    choose: (most: number) => t(DROPZONE.choose, { most }),
    takes: (kinds: string, size: string) => t(DROPZONE.takes, { kinds, size }),
    wrongKind: (kinds: string) => t(DROPZONE.wrongKind, { kinds }),
    tooBig: (size: string) => t(DROPZONE.tooBig, { size }),
    tooMany: (files: number) => t(DROPZONE.tooMany, { files }),
    waiting: t(DROPZONE.waiting),
    share: (share: number) => t(DROPZONE.share, { share: write(Math.round(share * 100)) }),
    sent: t(DROPZONE.sent),
    retry: (name: string) => t(DROPZONE.retry, { name }),
    remove: (name: string) => t(DROPZONE.remove, { name }),
  };
}
