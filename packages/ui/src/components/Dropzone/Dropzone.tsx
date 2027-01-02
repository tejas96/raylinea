import type { TranslatedText } from '@raylinea/contracts';
import { useT } from '@raylinea/i18n/react';
import { AnimatePresence } from 'motion/react';
import { type RefObject, useEffect, useId, useRef, useState } from 'react';
import { type FocusAfter, type FocusHandle, useFocusAfter } from '../../primitives/FocusAfter';
import { cn } from '../../shadcn/cn';
import { FIELD_LABEL, FieldMessage } from '../../shadcn/field';
import { Unfold } from '../../shadcn/unfold';
import { ShellGlyph } from '../AppShell/ShellGlyph';
import { Button } from '../Button/Button';
import { useFormat } from '../LanguageProvider/use-format';
import { type Refusal, sortFiles } from './Dropzone.logic';
import type { DropzoneProps } from './Dropzone.types';
import { FileRow } from './FileRow';
import { useFileDrag } from './use-file-drag';

interface Refused {
  readonly key: string;
  readonly file: File;
  readonly why: Refusal;
}

export function Dropzone({
  label,
  limits,
  files,
  onAdd,
  onRemove,
  disabled = false,
  error,
  startsOpen = false,
}: DropzoneProps) {
  const t = useT();
  const format = useFormat();
  const id = useId();
  const part = useRef<HTMLDivElement>(null);
  const choose = useRef<FocusHandle>(null);
  const input = useRef<HTMLInputElement>(null);
  const [refused, setRefused] = useState<readonly Refused[]>([]);
  const lots = useRef(0);
  const opens = useRef(startsOpen);
  useEffect(() => {
    if (opens.current) input.current?.click();
    opens.current = false;
  }, []);
  const add = (dropped: readonly File[]) => {
    const sorted = sortFiles(dropped, limits, files.length);
    // Each new lot takes the place of the last one's refusals.
    lots.current += 1;
    setRefused(sorted.refused.map((one, at) => ({ ...one, key: `refused ${lots.current} ${at}` })));
    onAdd(sorted.taken, sorted.refused.length);
  };
  const { over, zone } = useFileDrag(add, disabled);
  const most = format.fileSize(limits.bytes);
  const reason: Record<Refusal, () => TranslatedText> = {
    kind: () => t('files.wrongKind', { kinds: limits.kinds }),
    size: () => t('files.tooBig', { size: most }),
    count: () => t('files.tooMany', { files: limits.files }),
  };
  const open = files.length < limits.files;
  return (
    // biome-ignore lint/a11y/useSemanticElements: a fieldset draws a box and a legend of its own
    <div
      ref={part}
      role="group"
      tabIndex={-1}
      aria-labelledby={`${id}-label`}
      aria-describedby={error === undefined ? undefined : `${id}-note`}
      className="min-w-0 outline-none"
    >
      <span id={`${id}-label`} className={FIELD_LABEL}>
        {label}
      </span>
      <AnimatePresence initial={false}>
        {open ? (
          <Unfold key="place">
            <div
              data-slot="dropzone"
              data-over={over}
              className={cn(
                'group/drop flex flex-wrap items-center gap-x-3 gap-y-2.5 rounded-lg border border-dashed border-input-hover p-3 transition-colors data-[over=true]:border-solid data-[over=true]:border-ring data-[over=true]:bg-accent',
                error !== undefined && 'border-destructive',
                disabled && 'border-border',
              )}
              {...zone}
            >
              <span className="grid size-9 shrink-0 place-items-center rounded-sm bg-muted text-muted-foreground transition-[translate] duration-(--dur-standard) group-data-[over=true]/drop:-translate-y-0.5 motion-reduce:transition-none">
                <ShellGlyph name="upload" size="sm" tone="current" />
              </span>
              <span className="flex min-w-40 flex-1 flex-col gap-0.5">
                <span
                  className={cn(
                    'text-sm pointer-coarse:hidden',
                    disabled ? 'text-muted-foreground' : 'text-foreground',
                  )}
                >
                  {over ? t('files.letGo') : t('files.drop', { most: limits.files })}
                </span>
                <span className="text-xs text-pretty text-muted-foreground">
                  {t('files.takes', { kinds: limits.kinds, size: most, most: limits.files })}
                </span>
              </span>
              <ChooseButton
                button={choose}
                label={t('files.choose', { most: limits.files })}
                disabled={disabled}
                onPress={() => input.current?.click()}
                focusAfter={part}
              />
              <input
                ref={input}
                type="file"
                hidden
                multiple={limits.files > 1}
                accept={limits.accept.join(',')}
                onChange={(event) => {
                  add([...(event.target.files ?? [])]);
                  // The same file, chosen again, is a change too.
                  event.target.value = '';
                }}
              />
            </div>
          </Unfold>
        ) : null}
      </AnimatePresence>
      <ul aria-live="polite" className="m-0 list-none p-0 not-empty:mt-1.5">
        <AnimatePresence initial={false}>
          {files.map(({ key, ...file }) => (
            <FileRow
              key={key}
              file={file}
              locked={disabled}
              onRemove={() => onRemove(key)}
              focusAfter={open ? choose : part}
            />
          ))}
          {refused.map(({ key, file, why }) => (
            <FileRow
              key={key}
              file={{
                name: file.name,
                size: file.size,
                progress: { state: 'failed', error: reason[why]() },
              }}
              locked={false}
              onRemove={() => setRefused((rows) => rows.filter((row) => row.key !== key))}
              focusAfter={open ? choose : part}
            />
          ))}
        </AnimatePresence>
      </ul>
      <FieldMessage id={`${id}-note`} error={error} helper={undefined} />
    </div>
  );
}

interface ChooseButtonProps {
  button: RefObject<FocusHandle | null>;
  label: TranslatedText;
  disabled: boolean;
  onPress: () => void;
  focusAfter: FocusAfter;
}

/** It leaves with the place once the last file is in, and says where the keyboard goes then. */
function ChooseButton({ button, label, disabled, onPress, focusAfter }: ChooseButtonProps) {
  const leaving = useFocusAfter(focusAfter);
  return (
    <Button
      ref={button}
      variant="secondary"
      size="sm"
      disabled={disabled}
      className="max-md:w-full"
      onClick={leaving(onPress)}
    >
      {label}
    </Button>
  );
}
