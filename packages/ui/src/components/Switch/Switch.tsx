import type { CSSProperties } from 'react';
import { useId } from 'react';
import { cn } from '../../shadcn/cn';
import { Switch as BaseSwitch } from '../../shadcn/switch';
import { hasErrorLine } from './Switch.logic';
import type { SwitchProps } from './Switch.types';

interface WebSwitchProps extends SwitchProps {
  className?: string;
  style?: CSSProperties;
}

/**
 * shadcn's switch, moved by Animate UI, under this package's contract.
 *
 * A switch can be the reason a send refused, so it takes `error`. The sentence CANNOT live inside
 * the `<label>` — clicking it would toggle the switch — so with an error the whole thing renders
 * inside a column wrapper, the track takes a danger ring, and `style` lands on the wrapper.
 *
 * A `description` is the opposite case: it lives inside the `<label>` so a click on it throws the
 * switch. The `<label>` would then name the input with both lines, so the input takes its name
 * from the title alone (`aria-labelledby`) and the description as its description.
 */
export function Switch({
  checked = false,
  onChange,
  label,
  description,
  toggleAt = 'start',
  ariaLabel,
  error,
  disabled = false,
  id,
  className,
  style,
}: WebSwitchProps) {
  const autoId = useId();
  const sid = id ?? autoId;
  const errId = `${sid}-err`;
  const titleId = `${sid}-title`;
  const descId = `${sid}-desc`;
  const hasError = hasErrorLine(error);
  const described = description !== undefined;
  const namedByTitle = described && label !== undefined && ariaLabel === undefined;
  const describedBy = [described ? descId : null, hasError ? errId : null]
    .filter((part) => part !== null)
    .join(' ');
  /* The track is drawn smaller than its target: the label is the hit box, and its words throw the
     switch too. */
  const control = (
    <label
      htmlFor={sid}
      className={cn(
        'hg-switch inline-flex min-h-touch cursor-pointer items-center gap-3',
        toggleAt === 'end' && 'flex min-w-0 flex-1 flex-row-reverse justify-between',
        disabled && 'cursor-not-allowed',
        !hasError && className,
      )}
      data-disabled={disabled}
      style={hasError ? undefined : style}
    >
      <BaseSwitch
        id={sid}
        className="hg-switch-track"
        checked={checked}
        onCheckedChange={(next) => onChange?.(next)}
        disabled={disabled}
        aria-label={ariaLabel}
        aria-labelledby={namedByTitle ? titleId : undefined}
        aria-invalid={hasError ? true : undefined}
        aria-describedby={describedBy === '' ? undefined : describedBy}
      />
      <SwitchWords
        label={label}
        description={description}
        fills={toggleAt === 'end'}
        titleId={titleId}
        descId={descId}
      />
    </label>
  );
  if (!hasError) {
    return control;
  }
  return (
    <div
      className={cn(
        'flex flex-col items-start gap-1',
        toggleAt === 'end' && 'min-w-0 flex-1 items-stretch',
        className,
      )}
      style={style}
    >
      {control}
      <span className="text-xs text-pretty text-destructive" id={errId}>
        {error}
      </span>
    </div>
  );
}

/** The words beside the track: the label alone, or the title over its description. */
function SwitchWords({
  label,
  description,
  fills,
  titleId,
  descId,
}: Pick<SwitchProps, 'label' | 'description'> & {
  fills: boolean;
  titleId: string;
  descId: string;
}) {
  const room = fills && 'min-w-0 flex-1';
  /* An off switch keeps readable words: they say which setting is off. */
  const ink = 'text-foreground in-data-[disabled=true]:text-muted-foreground';
  if (description === undefined) {
    return label !== undefined ? (
      <span className={cn('hg-switch-label text-sm', ink, room)}>{label}</span>
    ) : null;
  }
  return (
    <span className={cn('flex min-w-0 flex-col gap-0.5 text-start', room)}>
      {label !== undefined ? (
        <span className={cn('hg-switch-label text-body-sm font-medium', ink)} id={titleId}>
          {label}
        </span>
      ) : null}
      <span className="text-xs text-pretty text-muted-foreground" id={descId}>
        {description}
      </span>
    </span>
  );
}
