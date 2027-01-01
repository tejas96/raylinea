import { Combobox as ComboboxPrimitive } from '@animate-ui/react/primitives/base-ui/combobox';
import type { TranslatedText } from '@raylinea/contracts';
import { ShellGlyph } from '../components/AppShell/ShellGlyph';
import type { ShellGlyphName } from '../components/AppShell/ShellGlyph.icons';
import { type FieldBoxState, fieldBox } from '../primitives/FieldBox';
import { useFloatHost } from '../primitives/FloatHost';
import { cn, type Styled } from './cn';
import {
  FLOAT,
  FLOAT_CHOICE,
  FLOAT_CHOICES,
  FLOAT_EDGE,
  FLOAT_LIST,
  FLOAT_PLACE,
  FLOAT_ROW,
} from './float';
import { InputControl } from './input';

/** Base UI's combobox, moved by Animate UI: a field to type in, and the list of what fits the words. */
export const Combobox = ComboboxPrimitive.Root;
export const ComboboxList = ComboboxPrimitive.List;
export const ComboboxEmpty = ComboboxPrimitive.Empty;
export const ComboboxChips = ComboboxPrimitive.Chips;
export const useComboboxFilter = ComboboxPrimitive.useFilter;

/** The field's box. The list stands under it, as wide as it is. */
export function ComboboxBox({
  focused,
  tone,
  disabled,
  density,
  className,
  ...props
}: Omit<Styled<ComboboxPrimitive.InputGroup.Props>, keyof FieldBoxState> & FieldBoxState) {
  return (
    <ComboboxPrimitive.InputGroup
      data-slot="combobox-box"
      className={cn(
        'flex w-full min-w-0 items-center ps-3 pe-1',
        density === 'functional' ? 'min-h-control-sm' : 'min-h-control',
        className,
      )}
      {...fieldBox({ focused, tone, disabled, density })}
      {...props}
    />
  );
}

export function ComboboxInput(props: ComboboxPrimitive.Input.Props) {
  return (
    <ComboboxPrimitive.Input
      autoComplete="off"
      spellCheck={false}
      {...props}
      render={<InputControl />}
    />
  );
}

/** The mark at the field's end, which opens the list with the mouse or a finger. */
export function ComboboxOpener({
  glyph = 'chevron',
  className,
  ...props
}: Styled<ComboboxPrimitive.Trigger.Props> & { glyph?: ShellGlyphName }) {
  return (
    <ComboboxPrimitive.Trigger
      data-slot="combobox-opener"
      className={cn(
        'group grid h-control-sm min-w-8 shrink-0 cursor-pointer place-items-center rounded-sm text-muted-foreground off:cursor-not-allowed',
        className,
      )}
      {...props}
    >
      <span
        className={cn(
          'inline-flex',
          glyph === 'chevron'
            ? 'transition-[rotate] duration-(--dur-standard) group-data-popup-open:rotate-180 motion-reduce:transition-none'
            : 'text-placeholder',
        )}
      >
        <ShellGlyph name={glyph} size="sm" tone="current" />
      </span>
    </ComboboxPrimitive.Trigger>
  );
}

/** It keeps its field's width, so it does not change as the words do. */
export function ComboboxContent({ className, ...props }: Styled<ComboboxPrimitive.Popup.Props>) {
  const host = useFloatHost();
  return (
    <ComboboxPrimitive.Portal container={host}>
      <ComboboxPrimitive.Positioner
        className={FLOAT_PLACE}
        align="start"
        sideOffset={6}
        collisionPadding={FLOAT_EDGE}
      >
        <ComboboxPrimitive.Popup
          data-slot="combobox-content"
          className={cn(FLOAT, FLOAT_LIST, FLOAT_CHOICES, 'w-(--anchor-width)', className)}
          {...props}
        />
      </ComboboxPrimitive.Positioner>
    </ComboboxPrimitive.Portal>
  );
}

export function ComboboxItem({
  className,
  children,
  ...props
}: Styled<ComboboxPrimitive.Item.Props>) {
  return (
    <ComboboxPrimitive.Item
      data-slot="combobox-item"
      className={cn(FLOAT_ROW, FLOAT_CHOICE, className)}
      {...props}
    >
      {children}
      <ComboboxPrimitive.ItemIndicator className="grid shrink-0 place-items-center text-chosen">
        <ShellGlyph name="check" size="sm" tone="current" still />
      </ComboboxPrimitive.ItemIndicator>
    </ComboboxPrimitive.Item>
  );
}

/** One thing chosen, in the field itself. Backspace takes the last one away; locked, it has no ×. */
export function ComboboxChip({
  className,
  children,
  removeLabel,
  ...props
}: Styled<ComboboxPrimitive.Chip.Props> & { removeLabel: TranslatedText | undefined }) {
  return (
    <ComboboxPrimitive.Chip
      data-slot="combobox-chip"
      className={cn(
        'flex h-7 max-w-full min-w-0 items-center rounded-sm bg-muted ps-2 text-sm text-foreground',
        removeLabel === undefined && 'pe-2 text-muted-foreground',
        className,
      )}
      {...props}
    >
      <span className="min-w-0 truncate">{children}</span>
      {removeLabel === undefined ? null : (
        <ComboboxPrimitive.ChipRemove
          aria-label={removeLabel}
          className="relative grid size-7 shrink-0 cursor-pointer place-items-center rounded-sm text-muted-foreground before:absolute before:-inset-y-1 before:inset-x-0 hover:text-foreground off:cursor-not-allowed"
        >
          <ShellGlyph name="close" size="dense" tone="current" />
        </ComboboxPrimitive.ChipRemove>
      )}
    </ComboboxPrimitive.Chip>
  );
}
