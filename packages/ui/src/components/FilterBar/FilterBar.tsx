import type { CSSProperties } from 'react';
import { classNames } from '../../primitives/class-names';
import { ShellGlyph } from '../AppShell/ShellGlyph';
import { filtersButtonName } from './FilterBar.logic';
import type { FiltersButtonProps } from './FilterBar.types';

interface WebFiltersButtonProps extends FiltersButtonProps {
  className?: string;
  style?: CSSProperties;
}

/**
 * The filter circle that opens the filter body — `FilterPanel`, **at every width**, beside the
 * search pill (`SearchField`'s `onFilterClick` draws it). 50 across, the primary fill
 * (pressed darker), radius `--r-field`, white sliders; the active count rides its top-right
 * corner. Not a phone affordance: on desktop the same body opens as a side panel, because a
 * six-dimension set has no room in a toolbar row at either size.
 */
export function FiltersButton({
  onClick,
  count = 0,
  label,
  activeLabel,
  className,
  style,
}: WebFiltersButtonProps) {
  return (
    <button
      type="button"
      className={classNames('hg-filters-button', className)}
      aria-label={filtersButtonName({ count, label, activeLabel })}
      title={label}
      onClick={onClick}
      style={style}
    >
      <ShellGlyph name="sliders" size="md" tone="current" />
      {count > 0 ? (
        <span className="hg-filters-badge" aria-hidden="true">
          {count}
        </span>
      ) : null}
    </button>
  );
}
