import type { CSSProperties } from 'react';
import { classNames } from '../../primitives/class-names';
import { pressOnEnterOrSpace } from '../../primitives/press-keys';
import { IconTile } from '../Card';
import { renderMarks } from '../ChipGroup';
import { renderGap } from '../NamedGap';
import { renderPending } from '../PendingAction';
import { renderProvenance } from '../Provenance';
import { renderAttribution } from '../ValueSource';
import { leadingTileSize } from './ListRow.logic';
import { isPendingInFlight } from './ListRow.pending';
import type { ListRowProps } from './ListRow.types';

interface WebListRowProps extends ListRowProps {
  className?: string;
  style?: CSSProperties;
}

/**
 * List row: a leading mark, two-line text, provenance slot, trailing action. No divider lines.
 *
 * At rest it reads `--surface-edge` — `none` in the base scope, the sanctioned hairline in
 * high-contrast field mode. Its edge is **not** hover-only; nothing in this system is.
 *
 * Three slots are law rather than layout: the provenance TIER has a declared slot (the third line
 * of the text column, so a tier never competes with the action in `trailing`), an absent subtitle
 * is a NAMED GAP rather than a blank line, and an act in flight is a LINE rather than a dim.
 */
export function ListRow({
  icon,
  iconColor = 'var(--accent)',
  iconShape = 'tint',
  avatar,
  title,
  subtitle,
  subtitleWrap = false,
  subtitleTone,
  gap,
  marks,
  provenance,
  attribution,
  pending,
  trailing,
  density = 'expressive',
  onClick,
  className,
  style,
}: WebListRowProps) {
  const gapNode = renderGap(gap, { scale: 'field' });
  const prov = renderProvenance(provenance, { size: 12 });
  const attr = renderAttribution(attribution, { size: 12 });
  const pend = renderPending(pending);
  /* A row with `onClick` is the target itself: a button with a tab stop, Enter and Space acting,
     as `Card` does. Its `trailing` then holds no control — a chevron, a mark — since a button
     cannot hold one. A row without it stays the DS's plain div, whose `trailing` may hold
     controls. */
  const act = onClick
    ? { role: 'button', tabIndex: 0, onClick, onKeyDown: pressOnEnterOrSpace(onClick) }
    : {};
  return (
    <div
      className={classNames('hg-list-row', className)}
      data-density={density}
      data-clickable={onClick ? 'true' : undefined}
      aria-busy={isPendingInFlight(pending) ? 'true' : undefined}
      style={style}
      {...act}
    >
      {avatar || (
        <Leading icon={icon} iconColor={iconColor} iconShape={iconShape} density={density} />
      )}
      <div className="hg-list-row-body">
        <div className="hg-list-row-title">{title}</div>
        {gapNode ? (
          <div className="hg-list-row-gap">{gapNode}</div>
        ) : subtitle ? (
          <div
            className="hg-list-row-subtitle"
            data-wrap={subtitleWrap ? 'whole' : undefined}
            data-tone={subtitleTone}
          >
            {subtitle}
          </div>
        ) : null}
        {marks ? <div className="hg-list-row-marks">{renderMarks(marks)}</div> : null}
        {attr ? <div className="hg-list-row-attribution">{attr}</div> : null}
        {prov ? <div className="hg-list-row-provenance">{prov}</div> : null}
        {pend ? <div className="hg-list-row-pending">{pend}</div> : null}
      </div>
      {trailing}
    </div>
  );
}

/** The row's leading mark: the icon on its tint, or on a lit pane; none without an icon. */
function Leading({
  icon,
  iconColor,
  iconShape,
  density,
}: Required<Pick<ListRowProps, 'iconColor' | 'iconShape' | 'density'>> &
  Pick<ListRowProps, 'icon'>) {
  if (icon === undefined || icon === null) return null;
  if (iconShape === 'pane') return <span className="hg-list-row-icon-pane">{icon}</span>;
  return (
    <IconTile color={iconColor} size={leadingTileSize(density)}>
      {icon}
    </IconTile>
  );
}
