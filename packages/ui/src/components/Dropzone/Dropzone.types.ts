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

/**
 * **A place to add files**, and the files that were added with how far each has come. The caller sends
 * them. A file it cannot take is listed with the reason, and never reaches the caller.
 */
export interface DropzoneProps {
  readonly label: TranslatedText;
  /** The browser's own window to choose files opens at once: somebody has just asked for it. */
  readonly startsOpen?: boolean;
  readonly limits: DropzoneLimits;
  readonly files: readonly DropzoneFile[];
  /** What can be taken of a new lot, and how many of it were refused. */
  readonly onAdd: (files: readonly File[], refused: number) => void;
  /** Takes one away, also while it is being sent. */
  readonly onRemove: (key: string) => void;
  readonly disabled?: boolean;
  readonly error?: TranslatedText;
}
