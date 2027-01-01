import type { TranslatedText } from '@raylinea/contracts';

export interface DropzoneFile {
  id?: string | number;
  name?: string;
  /** Object URL or remote URL for the thumbnail. */
  url?: string;
  /** 0–100 while this file is uploading. */
  progress?: number;
}

/**
 * A file the user picked.
 *
 * The contract carries the file's facts plus its own handle beside them. Cast `source` at the edge
 * that consumes it — a `File` on web.
 */
export interface PickedFile {
  name: string;
  /** Bytes, where the browser reports it. */
  size?: number;
  /** MIME type, where the browser reports it. */
  type?: string;
  /** The file's own handle. */
  source: unknown;
}

/** What the line under the label names: whether the surface takes a drop, what it takes, its ceiling. */
export interface DropzoneBrowseFacts {
  /** A drop target; else it only browses. */
  readonly drop: boolean;
  readonly kind: 'image' | 'pdf';
  readonly maxSizeMB: number;
}

/**
 * Every word the capture area draws or speaks on its own, in the reader's language
 * (`packages/i18n`'s `dropzoneWords`). Required: the area holds no word of its own.
 */
export interface DropzoneWords {
  /** The line under the label while a file uploads — *Uploading…*. */
  uploading: TranslatedText;
  /** The line under a camera capture's label — *Tap to capture or upload*. */
  captureOrUpload: TranslatedText;
  /** The line under the label otherwise — *Drop files here or tap to browse · JPG or PNG up to 10 MB*. */
  browse: (facts: DropzoneBrowseFacts) => TranslatedText;
  /** A refused file when the caller words none: the problem and the fix — *That file is over 10 MB. …* */
  tooLarge: (maxSizeMB: number) => TranslatedText;
  /** A thumbnail's name when its file has none — *Uploaded photo*. */
  uploadedPhoto: TranslatedText;
  /** A thumbnail's remove control — *Remove {name}*, or *Remove photo* when the file has no name. */
  remove: (name: string | undefined) => TranslatedText;
}

export interface DropzoneProps {
  /** Every word the area says on its own — see `DropzoneWords`. */
  words: DropzoneWords;
  /** The act, always drawn — *Add roof photos*. */
  label: TranslatedText;
  hint?: TranslatedText;
  accept?: string;
  multiple?: boolean;
  /** "environment" opens the rear camera on Android — use for roof photos. */
  capture?: 'user' | 'environment';
  files?: DropzoneFile[];
  onFiles?: (files: PickedFile[]) => void;
  onRemove?: (file: DropzoneFile, index: number) => void;
  maxSizeMB?: number;
  state?: 'idle' | 'uploading' | 'error';
  /** State the problem and the fix. Without it, `words.tooLarge`. */
  errorMessage?: TranslatedText;
  /** 0–100 for the whole batch. */
  progress?: number | null;
  density?: 'expressive' | 'functional';
  disabled?: boolean;
}
