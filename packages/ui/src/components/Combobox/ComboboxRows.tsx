import type { TranslatedText } from '@raylinea/contracts';
import type { Read } from '@raylinea/domain';
import { useT } from '@raylinea/i18n/react';
import type { FocusAfter } from '../../primitives/FocusAfter';
import { ComboboxContent, ComboboxEmpty, ComboboxItem, ComboboxList } from '../../shadcn/combobox';
import { ActionReason } from '../ActionReason';
import { ShellGlyph } from '../AppShell/ShellGlyph';
import { RetryButton } from '../Button/RetryButton';
import { FoundName } from '../SearchPalette/FoundName';
import type { ComboboxAdd, ComboboxOption } from './Combobox.types';
import { isAdd } from './use-options';

interface ComboboxRowsProps {
  query: string;
  found: Read<readonly ComboboxOption[]>;
  none: TranslatedText | undefined;
  add: ComboboxAdd | undefined;
  /** Where the keyboard goes once *Try again* has left. */
  input: FocusAfter;
}

/** The list under the field: what fits, or why nothing is there. */
export function ComboboxRows({ query, found, none, add, input }: ComboboxRowsProps) {
  const t = useT();
  return (
    <ComboboxContent>
      <ComboboxEmpty className="text-sm text-pretty text-muted-foreground not-empty:px-2.5 not-empty:py-2">
        {found.kind === 'failed' ? (
          <span className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
            {t('combobox.failed')}
            <RetryButton size="sm" onRetry={found.retry} focusAfter={input} />
          </span>
        ) : none !== undefined ? (
          none
        ) : found.kind === 'loading' ? (
          t('common.searching')
        ) : query === '' ? (
          // With nothing typed, the list itself is empty.
          t('combobox.empty')
        ) : (
          t('common.nothingFound', { query })
        )}
      </ComboboxEmpty>
      <ComboboxList
        data-waiting={found.kind === 'loading'}
        className="outline-none transition-opacity data-[waiting=true]:opacity-60"
      >
        {(option: ComboboxOption) =>
          add !== undefined && isAdd(option) ? (
            <ComboboxItem key={option.value} value={option} className="justify-start gap-2.5">
              <ShellGlyph name="plus" size="sm" tone="current" />
              <span className="min-w-0 wrap-anywhere">{add.label(option.label)}</span>
            </ComboboxItem>
          ) : (
            <OptionRow key={option.value} option={option} query={query} />
          )
        }
      </ComboboxList>
    </ComboboxContent>
  );
}

function OptionRow({ option, query }: { option: ComboboxOption; query: string }) {
  const { label, about, disabled = false, disabledReason } = option;
  const reason = disabled ? disabledReason : undefined;
  return (
    <ComboboxItem value={option} disabled={disabled}>
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="wrap-anywhere">
          <FoundName name={label} query={query} />
        </span>
        {about === undefined ? null : (
          <span className="text-xs font-normal wrap-anywhere text-muted-foreground tabular-nums">
            <FoundName name={about} query={query} />
          </span>
        )}
        {reason === undefined ? null : <ActionReason reason={reason} />}
      </span>
    </ComboboxItem>
  );
}
