'use client';
import type { StoredFile, TranslatedText } from '@raylinea/contracts';
import { FILE_KINDS, type FileKind } from '@raylinea/domain';
import { Dropzone } from '@raylinea/ui';
import { type OnAllSent, useFileSend } from './use-file-send';

interface FileSendProps {
  readonly kind: FileKind;
  readonly label: TranslatedText;
  /** The kinds of file in words: "PNG, JPEG or WebP". */
  readonly kinds: TranslatedText;
  /** How many may come at once. */
  readonly most: number;
  /** A file is with the server. Its id now goes into the record that it belongs to. */
  readonly onSent?: (file: StoredFile) => void;
  readonly onAllSent?: OnAllSent;
  /** The press that brought this place asked for a file already. */
  readonly startsOpen?: boolean;
}

/** A place to drop or choose files. Each goes out at once and shows how much of it has left. */
export function FileSend({
  kind,
  label,
  kinds,
  most,
  onSent,
  onAllSent,
  startsOpen,
}: FileSendProps) {
  const { files, add, remove, isSending } = useFileSend(kind, { onSent, onAllSent });
  const { types, maxBytes } = FILE_KINDS[kind];
  return (
    <Dropzone
      label={label}
      startsOpen={startsOpen}
      limits={{ accept: types, kinds, bytes: maxBytes, files: most }}
      files={files}
      onAdd={add}
      onRemove={remove}
      disabled={isSending}
    />
  );
}
