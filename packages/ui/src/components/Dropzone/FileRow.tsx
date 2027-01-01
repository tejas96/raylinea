import type { TranslatedText } from '@raylinea/contracts';
import { useRef } from 'react';
import type { FocusAfter } from '../../primitives/FocusAfter';
import { useFocusAfter } from '../../primitives/FocusAfter';
import { Pop } from '../../shadcn/pop';
import { Progress, ProgressIndicator, ProgressTrack } from '../../shadcn/progress';
import { Unfold } from '../../shadcn/unfold';
import { ShellGlyph } from '../AppShell/ShellGlyph';
import { IconButton } from '../IconButton/IconButton';
import { useFormat } from '../MarketProvider/market-context';
import { markOf } from './Dropzone.logic';
import type { DropzoneFile, DropzoneWords } from './Dropzone.types';

interface FileRowProps {
  file: Omit<DropzoneFile, 'key'>;
  words: DropzoneWords;
  /** It can only be read. */
  locked: boolean;
  onRemove: () => void;
  /** Where the keyboard goes once the row has left. */
  focusAfter: FocusAfter;
}

/** One file: what it is, how far it has come, and its acts at the end. */
export function FileRow({ file, words, locked, onRemove, focusAfter }: FileRowProps) {
  const leaving = useFocusAfter(focusAfter);
  const row = useRef<HTMLDivElement>(null);
  const { name, progress, preview, href } = file;
  const { state } = progress;
  const onRetry = state === 'failed' && !locked ? progress.onRetry : undefined;
  return (
    <Unfold as="li">
      <div
        ref={row}
        tabIndex={-1}
        data-slot="file-row"
        className="flex items-center gap-3 py-1.5 outline-none"
      >
        <span className="grid size-9 shrink-0 place-items-center overflow-hidden rounded-sm bg-muted text-muted-foreground">
          {preview === undefined ? (
            <ShellGlyph name={markOf(name)} size="sm" tone="current" />
          ) : (
            <img src={preview} alt="" className="size-full object-cover" />
          )}
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          {href !== undefined && state === 'sent' ? (
            <a href={href} className="truncate text-sm text-foreground hover:underline">
              {name}
            </a>
          ) : (
            <span className="truncate text-sm text-foreground">{name}</span>
          )}
          <FileStand file={file} words={words} />
        </div>
        <span className="flex shrink-0 items-center">
          {state === 'sending' ? (
            <span aria-hidden="true" className="px-1 text-xs text-muted-foreground tabular-nums">
              {words.share(progress.share)}
            </span>
          ) : null}
          <Pop show={state === 'sent'} className="inline-flex px-1 text-success">
            <ShellGlyph name="check" size="sm" tone="current" label={words.sent} />
          </Pop>
          {onRetry === undefined ? null : (
            <RetryPress label={words.retry(name)} onRetry={onRetry} focusAfter={row} />
          )}
          {locked ? null : (
            <IconButton
              variant="ghost"
              size={32}
              label={words.remove(name)}
              onClick={leaving(onRemove)}
            >
              <ShellGlyph name="close" size="sm" tone="current" />
            </IconButton>
          )}
        </span>
      </div>
    </Unfold>
  );
}

interface RetryPressProps {
  label: TranslatedText;
  onRetry: () => void;
  focusAfter: FocusAfter;
}

/** It leaves once the file is on its way again; the keyboard stays in the row. */
function RetryPress({ label, onRetry, focusAfter }: RetryPressProps) {
  const leaving = useFocusAfter(focusAfter);
  return (
    <IconButton variant="ghost" size={32} label={label} onClick={leaving(onRetry)}>
      <ShellGlyph name="retry" size="sm" tone="current" />
    </IconButton>
  );
}

/** Under the name: its size, how far it has come, or what is wrong. */
function FileStand({ file, words }: Pick<FileRowProps, 'file' | 'words'>) {
  const format = useFormat();
  const { name, size, progress } = file;
  if (progress.state === 'sending')
    return (
      <Progress
        value={Math.round(progress.share * 100)}
        aria-label={name}
        getAriaValueText={() => words.share(progress.share)}
        className="flex h-lh items-center text-xs"
      >
        <ProgressTrack waiting={false}>
          <ProgressIndicator />
        </ProgressTrack>
      </Progress>
    );
  if (progress.state === 'failed')
    return <span className="text-xs text-pretty text-destructive">{progress.error}</span>;
  return (
    <span className="text-xs text-muted-foreground tabular-nums">
      {progress.state === 'waiting' ? words.waiting : format.fileSize(size)}
    </span>
  );
}
