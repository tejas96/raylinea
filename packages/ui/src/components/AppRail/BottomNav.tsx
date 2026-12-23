import type { CSSProperties, Ref } from 'react';
import { classNames } from '../../primitives/class-names';
import { showsBadge } from '../AppShell/AppShell.types';
import { CountBadge } from '../AppShell/CountBadge';
import type { CoachMarkAnchor } from '../CoachMark/CoachMark.types';
import { isRefAnchor, navItemIcon, spokenItemName } from './AppRail.logic';
import type { BottomNavItem, BottomNavProps } from './AppRail.types';
import { isInView, PILL_NAV_SLOT_HEIGHT, PILL_NAV_SLOT_WIDTH, pressItem } from './AppRail.types';

type StyleVars = CSSProperties & Record<`--${string}`, string | number>;

interface WebBottomNavProps extends BottomNavProps {
  className?: string;
  style?: CSSProperties;
}

/**
 * The phone shell's footer: one white pill that floats, so it separates by its shadow
 * and never a line.
 *
 * Slots sit space-between at a fixed width, so More stays at the right end whatever the count and
 * no slot narrows under 44 when a long label is in view.
 */
export function BottomNav({
  label,
  items,
  value,
  onChange,
  floating = true,
  safeBottom = true,
  className,
  style,
}: WebBottomNavProps) {
  const rootStyle: StyleVars = {
    '--hg-pill-slot-width': `${PILL_NAV_SLOT_WIDTH}px`,
    '--hg-pill-slot-height': `${PILL_NAV_SLOT_HEIGHT}px`,
    ...style,
  };
  return (
    <nav
      aria-label={label}
      className={classNames('hg-bottom-nav', className)}
      data-floating={floating ? 'true' : undefined}
      data-safe-bottom={floating && safeBottom ? 'true' : undefined}
      style={rootStyle}
    >
      {items.map((item) => (
        <NavItem
          key={item.key}
          item={item}
          inView={isInView(item, value)}
          onClick={() => pressItem(item, onChange)}
        />
      ))}
    </nav>
  );
}

interface NavItemProps {
  item: BottomNavItem;
  inView: boolean;
  onClick: () => void;
}

/**
 * In view: the near-black pill with its icon in the pill's ink and its label. The role's action: a lit accent
 * circle, the one thing on the pill that acts rather than goes. Otherwise the icon alone.
 */
function NavItem({ item, inView, onClick }: NavItemProps) {
  return (
    <button
      ref={elementRef(item.anchor)}
      type="button"
      aria-current={inView ? 'page' : undefined}
      aria-label={spokenItemName(item)}
      onClick={onClick}
      className="hg-bottom-nav-item"
      data-in-view={inView ? 'true' : undefined}
      data-verb={item.verb ? 'true' : undefined}
    >
      <span className="hg-bottom-nav-icon">
        {navItemIcon(item, inView)}
        {showsBadge(item.badge) ? (
          <span className="hg-bottom-nav-badge">
            <CountBadge count={item.badge} />
          </span>
        ) : null}
      </span>
      {inView ? (
        <span className="hg-bottom-nav-label" aria-hidden="true">
          {item.label}
        </span>
      ) : null}
    </button>
  );
}

/** A coach mark reads the element this ref holds; a selector anchor needs no ref at all. */
function elementRef(anchor: CoachMarkAnchor | undefined): Ref<HTMLButtonElement> | undefined {
  if (!isRefAnchor(anchor)) return undefined;
  return anchor as Ref<HTMLButtonElement>;
}
