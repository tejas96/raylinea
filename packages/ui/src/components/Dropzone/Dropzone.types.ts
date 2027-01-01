import type { TranslatedText } from '@raylinea/contracts';

/** How far one file is on its way to the server. */
export type FileProgress =
  | { readonly state: 'waiting' }
  /** From 0 to 1. */
  | { readonly state: 'sending'; readonly share: number }
  | { readonly state: 'sent' }
  /** What is wrong; with `onRetry`, it can be sent again. */
  | {
      readonly state: 'failed';
      readonly error: TranslatedText;
      readonly onRetry?: () => void;
    };

export interface DropzoneFile {
  readonly key: string;
  /** With its ending, which says its mark. */
  readonly name: string;
  /** In bytes. */
  readonly size: number;
  readonly progress: FileProgress;
  /** A small picture of it, in place of its mark. */
  readonly preview?: string;
  /** Where it opens, once it is sent. */
  readonly href?: string;
}

/** What may be added. The server checks it again. */
export interface DropzoneLimits {
  /** As the browser's `accept` has it: `image/*`, `.pdf`. */
  readonly accept: readonly string[];
  /** The same for a person: *JPG, PNG or PDF*. */
  readonly kinds: TranslatedText;
  /** The most bytes one file may have. */
  readonly bytes: number;
  /** The most files in all. At that many, there is no place to add one. */
  readonly files: number;
}

/** The part's own words: `dropzoneWords`. */
export interface DropzoneWords {
  /** *Drag files here*, or *a file* where it takes one. Not drawn for a finger, which drags none. */
  readonly drop: (most: number) => TranslatedText;
  /** While files are over it: *Let go to add*. */
  readonly letGo: TranslatedText;
  readonly choose: (most: number) => TranslatedText;
  /** *JPG, PNG or PDF, up to 20 MB each*. */
  readonly takes: (kinds: string, size: string) => TranslatedText;
  /** Why one was not added. */
  readonly wrongKind: (kinds: string) => TranslatedText;
  readonly tooBig: (size: string) => TranslatedText;
  readonly tooMany: (files: number) => TranslatedText;
  readonly waiting: TranslatedText;
  /** *45%*. */
  readonly share: (share: number) => TranslatedText;
  readonly sent: TranslatedText;
  readonly retry: (name: string) => TranslatedText;
  readonly remove: (name: string) => TranslatedText;
}

/**
 * **A place to add files**, and the files that were added with how far each has come. The caller sends
 * them. A file it cannot take is listed with the reason, and never reaches the caller.
 */
export interface DropzoneProps {
  readonly label: TranslatedText;
  readonly words: DropzoneWords;
  readonly limits: DropzoneLimits;
  readonly files: readonly DropzoneFile[];
  readonly onAdd: (files: readonly File[]) => void;
  /** Takes one away, also while it is being sent. */
  readonly onRemove: (key: string) => void;
  readonly disabled?: boolean;
  readonly error?: TranslatedText;
}
