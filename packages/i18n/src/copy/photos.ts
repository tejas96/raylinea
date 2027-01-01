/** What `PhotoGallery` and `PhotoRow` (`packages/ui`) say on their own. What a photo shows is the screen's. */
import type { Translator } from '../runtime';
import { listWords } from './data-table';

const PHOTOS = {
  open: /*i18n*/ { id: 'Open {name}' },
  more: /*i18n*/ { id: '{count, plural, one {# more photo} other {# more photos}}' },
  broken: /*i18n*/ { id: 'This photo did not come' },
  close: /*i18n*/ { id: 'Close' },
  previous: /*i18n*/ { id: 'Previous photo' },
  next: /*i18n*/ { id: 'Next photo' },
  zoomIn: /*i18n*/ { id: 'Zoom in' },
  zoomOut: /*i18n*/ { id: 'Zoom out' },
  place: /*i18n*/ { id: '{at} of {total}' },
  all: /*i18n*/ { id: 'All photos' },
  failed: /*i18n*/ { id: 'The photos did not come' },
} as const;

/** `write` puts a count in the company's own digits. */
export function photoWords(t: Translator['t'], write: (count: number) => string) {
  return {
    ...listWords(t),
    open: (name: string) => t(PHOTOS.open, { name }),
    more: (count: number) => t(PHOTOS.more, { count }),
    broken: t(PHOTOS.broken),
    close: t(PHOTOS.close),
    previous: t(PHOTOS.previous),
    next: t(PHOTOS.next),
    zoomIn: t(PHOTOS.zoomIn),
    zoomOut: t(PHOTOS.zoomOut),
    place: (at: number, count: number) => t(PHOTOS.place, { at: write(at), total: write(count) }),
    all: t(PHOTOS.all),
    failed: t(PHOTOS.failed),
  };
}
