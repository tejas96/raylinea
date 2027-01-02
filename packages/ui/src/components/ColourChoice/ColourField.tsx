import { BRAND_COLOUR_PATTERN } from '@raylinea/domain';
import { MAIN_COLOUR_START, MAIN_COLOURS } from '@raylinea/theme';
import { useId } from 'react';
import { ShellGlyph } from '../AppShell/ShellGlyph';
import { Input } from '../Input';
import type { ColourFieldProps } from './ColourChoice.types';

const CODE = new RegExp(BRAND_COLOUR_PATTERN, 'i');
/** What the browser's own picker opens on while there is no colour yet. */
const START = MAIN_COLOURS[MAIN_COLOUR_START].light.accent;

/** The code in a field, and its colour as the press that opens the device's own picker. */
export function ColourField({ label, value, onChange, choose, helper, error }: ColourFieldProps) {
  const id = useId();
  const isRead = CODE.test(value);
  return (
    <div className="relative">
      <Input
        label={label}
        type="handle"
        maxLength={7}
        value={value}
        onChange={onChange}
        helper={helper}
        error={error}
        trailing={
          <label
            htmlFor={id}
            className="relative grid size-7 cursor-pointer place-items-center rounded-full inset-ring inset-ring-edge has-focus-visible:ring-2 has-focus-visible:ring-ring"
            style={isRead ? { background: value } : undefined}
          >
            {isRead ? null : <ShellGlyph name="palette" size="sm" />}
            <input
              id={id}
              type="color"
              aria-label={choose}
              value={isRead ? value : START}
              onChange={(event) => onChange(event.target.value)}
              className="absolute inset-0 cursor-pointer opacity-0"
            />
          </label>
        }
      />
    </div>
  );
}
