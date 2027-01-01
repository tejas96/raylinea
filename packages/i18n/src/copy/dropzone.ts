/**
 * `Dropzone`'s own words (`packages/ui`'s `DropzoneWords`): the line under the act, a refused file's
 * line and the thumbnails' names — authored once.
 * Each line is one whole message; a size, a count or a name is its slot.
 */
import type { Translator } from '../runtime';

const DROPZONE = {
  uploading: /*i18n*/ { id: 'Uploading…' },
  captureOrUpload: /*i18n*/ { id: 'Tap to capture or upload' },
  tooLarge: /*i18n*/ {
    id: 'That file is over {size} MB. Retake the photo at a lower resolution or pick a smaller file.',
  },
  uploadedPhoto: /*i18n*/ { id: 'Uploaded photo' },
  removePhoto: /*i18n*/ { id: 'Remove photo' },
  removeNamed: /*i18n*/ { id: 'Remove {name}' },
} as const;

/** The line under the act: a drop target, or browse-only; images or PDFs. */
const BROWSE = {
  drop: {
    image: /*i18n*/ { id: 'Drop files here or tap to browse · JPG or PNG up to {size} MB' },
    pdf: /*i18n*/ { id: 'Drop files here or tap to browse · PDF up to {size} MB' },
  },
  tap: {
    image: /*i18n*/ { id: 'Tap to browse · JPG or PNG up to {size} MB' },
    pdf: /*i18n*/ { id: 'Tap to browse · PDF up to {size} MB' },
  },
} as const;

/** Every word `Dropzone` draws or speaks on its own, in the reader's language — its `words` prop. */
export function dropzoneWords(t: Translator['t']) {
  return {
    uploading: t(DROPZONE.uploading),
    captureOrUpload: t(DROPZONE.captureOrUpload),
    browse: (facts: {
      readonly drop: boolean;
      readonly kind: 'image' | 'pdf';
      readonly maxSizeMB: number;
    }) => t(BROWSE[facts.drop ? 'drop' : 'tap'][facts.kind], { size: facts.maxSizeMB }),
    tooLarge: (maxSizeMB: number) => t(DROPZONE.tooLarge, { size: maxSizeMB }),
    uploadedPhoto: t(DROPZONE.uploadedPhoto),
    remove: (name: string | undefined) =>
      name === undefined ? t(DROPZONE.removePhoto) : t(DROPZONE.removeNamed, { name }),
  };
}
