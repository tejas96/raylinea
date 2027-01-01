import type { TranslatedText } from '@raylinea/contracts';
import type { Read } from '@raylinea/domain';
import type { ReactNode } from 'react';
import type { MenuItem } from '../Menu/Menu.types';
import type { ReadFrameWords } from '../ReadFrame/ReadFrame.types';

/** One photo of a site. Its two addresses may change at each read: a signed one runs out. */
export interface Photo {
  readonly key: string;
  /** What it shows: *Main meter*. A screen reader hears it in place of the picture. */
  readonly name: string;
  readonly src: string;
  /** A small copy, for the tile and until the whole one is there. */
  readonly thumb: string;
  /** Of `src`, in pixels, as it stands the right way up. */
  readonly width: number;
  readonly height: number;
  /** The instant it was taken, as ISO writes it. */
  readonly at?: string;
  /** Who took it. */
  readonly by?: string;
  /** What is wrong with it, and what to do: *Too dark. Take it again*. */
  readonly problem?: TranslatedText;
}

/** The words of a photo and of the window it opens in: `photoWords`. */
export interface PhotoWords {
  readonly open: (name: string) => TranslatedText;
  /** The photos that had no room in a row: *3 more photos*. */
  readonly more: (count: number) => TranslatedText;
  readonly broken: TranslatedText;
  readonly close: TranslatedText;
  readonly previous: TranslatedText;
  readonly next: TranslatedText;
  readonly zoomIn: TranslatedText;
  readonly zoomOut: TranslatedText;
  /** *3 of 7*, beside what the photo shows. */
  readonly place: (at: number, count: number) => TranslatedText;
  /** The row of small copies under the photo. */
  readonly all: TranslatedText;
  readonly acts: (name: string) => TranslatedText;
}

/** What can be done with one photo: download it, take it away. */
export type PhotoActs = (photo: Photo) => MenuItem[];

/**
 * **The photos of a site**, each with what it shows, when it was taken and what is wrong with it. One
 * opens over the whole window, with the others a key, a swipe or a press away.
 */
export interface PhotoGalleryProps {
  readonly label: TranslatedText;
  readonly photos: Read<readonly Photo[]>;
  readonly acts?: PhotoActs;
  /** In place of the photos when there are none: an `EmptyState`. */
  readonly empty: ReactNode;
  readonly words: PhotoWords & ReadFrameWords;
}

/** **A few photos inside something else**: an entry of a `Timeline`, a check of a visit. */
export interface PhotoRowProps {
  readonly label: TranslatedText;
  readonly photos: readonly Photo[];
  readonly acts?: PhotoActs;
  readonly words: PhotoWords;
}
