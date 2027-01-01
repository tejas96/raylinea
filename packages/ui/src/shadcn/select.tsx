import { Select as SelectPrimitive } from '@animate-ui/react/primitives/base-ui/select';
import { ShellGlyph } from '../components/AppShell/ShellGlyph';
import { useFloatHost } from '../primitives/FloatHost';
import { cn, type Styled } from './cn';
import { FLOAT, FLOAT_EDGE, FLOAT_LIST, FLOAT_PLACE, FLOAT_ROW } from './float';

/** Base UI's select, moved by Animate UI: the list grows out of its field and the value rolls over. */
export const Select = SelectPrimitive.Root;
export const SelectLabel = SelectPrimitive.Label;
export const SelectValue = SelectPrimitive.Value;

/** The field's box is `fieldBox`'s, which its holder spreads on it. */
export function SelectTrigger({
  className,
  children,
  ...props
}: Styled<SelectPrimitive.Trigger.Props>) {
  return (
    <SelectPrimitive.Trigger
      data-slot="select-trigger"
      className={cn(
        'group flex h-control w-full shrink-0 cursor-pointer items-center justify-between gap-3 px-3 text-start text-field text-foreground off:cursor-not-allowed data-placeholder:not-off:text-placeholder',
        className,
      )}
      {...props}
    >
      <span className="min-w-0 truncate">{children}</span>
      <SelectPrimitive.Icon className="inline-flex shrink-0 text-muted-foreground transition-[rotate] duration-(--dur-standard) group-data-popup-open:rotate-180 motion-reduce:transition-none">
        <ShellGlyph name="chevron" size="sm" tone="current" />
      </SelectPrimitive.Icon>
    </SelectPrimitive.Trigger>
  );
}

export function SelectContent({
  className,
  children,
  ...props
}: Styled<SelectPrimitive.Popup.Props>) {
  const host = useFloatHost();
  return (
    <SelectPrimitive.Portal container={host}>
      <SelectPrimitive.Positioner
        className={FLOAT_PLACE}
        align="start"
        sideOffset={6}
        collisionPadding={FLOAT_EDGE}
        alignItemWithTrigger={false}
      >
        <SelectPrimitive.Popup
          data-slot="select-content"
          className={cn(
            FLOAT,
            FLOAT_LIST,
            'max-h-[min(var(--available-height),calc(var(--touch-min)*8))] min-w-(--anchor-width)',
            className,
          )}
          {...props}
        >
          <SelectPrimitive.List>{children}</SelectPrimitive.List>
        </SelectPrimitive.Popup>
      </SelectPrimitive.Positioner>
    </SelectPrimitive.Portal>
  );
}

export function SelectItem({ className, children, ...props }: Styled<SelectPrimitive.Item.Props>) {
  return (
    <SelectPrimitive.Item
      data-slot="select-item"
      className={cn(
        FLOAT_ROW,
        'justify-between gap-3 text-field data-selected:font-medium',
        className,
      )}
      {...props}
    >
      {children}
      <SelectPrimitive.ItemIndicator className="grid shrink-0 place-items-center text-chosen">
        <ShellGlyph name="check" size="sm" tone="current" still />
      </SelectPrimitive.ItemIndicator>
    </SelectPrimitive.Item>
  );
}

export const SelectItemText = SelectPrimitive.ItemText;
