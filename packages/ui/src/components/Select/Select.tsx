import { useT } from '@raylinea/i18n/react';
import { useId } from 'react';
import { fieldBox } from '../../primitives/FieldBox';
import { type Before, late } from '../../primitives/late';
import { cn } from '../../shadcn/cn';
import { FIELD_LABEL, FieldMessage } from '../../shadcn/field';
import { SELECT_FIELD, SELECT_MARK, SELECT_SMALL } from '../../shadcn/select-field';
import { ShellGlyph } from '../AppShell/ShellGlyph';
import { optionsOf } from './Select.logic';
import type { WebSelectProps } from './Select.types';

/** The shut field. A press on it brings the list. */
const SelectBefore: Before<WebSelectProps> = ({
  value,
  options,
  label,
  placeholder,
  density = 'expressive',
  disabled = false,
  helper,
  error,
  ariaLabel,
  className,
  style,
  hold,
  start,
}) => {
  const t = useT();
  const id = useId();
  const chosen = optionsOf(options).find((option) => option.value === value)?.label;
  return (
    <div className={cn('min-w-0', className)} style={style}>
      {label === undefined ? null : (
        <div id={`${id}-label`} className={FIELD_LABEL}>
          {label}
        </div>
      )}
      <button
        ref={hold}
        type="button"
        disabled={disabled}
        onClick={start}
        className={cn(SELECT_FIELD, density === 'functional' && SELECT_SMALL)}
        data-placeholder={chosen === undefined ? '' : undefined}
        aria-haspopup="listbox"
        aria-expanded={false}
        aria-label={label === undefined ? ariaLabel : undefined}
        aria-labelledby={label === undefined ? undefined : `${id}-label ${id}-value`}
        aria-describedby={(error ?? helper) === undefined ? undefined : `${id}-note`}
        {...fieldBox({
          focused: false,
          tone: error === undefined ? 'none' : 'error',
          disabled,
          density,
        })}
      >
        <span id={`${id}-value`} className="min-w-0 truncate">
          {chosen ?? placeholder ?? t('select.placeholder')}
        </span>
        <span className={SELECT_MARK}>
          <ShellGlyph name="chevron" size="sm" tone="current" />
        </span>
      </button>
      <FieldMessage id={`${id}-note`} error={error} helper={helper} />
    </div>
  );
};

/**
 * A field that takes one of a list: shadcn's select, moved by Animate UI, under this package's
 * contract. The arrows, Home, End and typed letters walk the list, and Escape leaves the value as it
 * was. An option that is off stays in the walk, so its reason is heard.
 */
export const Select = late<WebSelectProps>(
  () => import('./OpenedSelect').then((file) => file.OpenedSelect),
  SelectBefore,
);
