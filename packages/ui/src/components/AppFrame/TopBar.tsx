import type { TranslatedText } from '@raylinea/contracts';
import { useT } from '@raylinea/i18n/react';
import { cn } from '../../shadcn/cn';
import { Keys } from '../../shadcn/kbd';
import { Press } from '../../shadcn/press';
import { ShellGlyph } from '../AppShell/ShellGlyph';
import { Button } from '../Button';
import { IconButton } from '../IconButton/IconButton';
import { Menu } from '../Menu/Menu';
import { PageTrail } from '../PageTrail/PageTrail';
import type { TopBarProps } from './AppFrame.types';
import { useSearchKeyCaps } from './use-search-key-caps';

interface TopBarOwnProps {
  bar: TopBarProps;
  /** The menu's button: beside the page's name on every width, so it never moves. */
  menu: { label: TranslatedText; open: boolean; onPress: () => void };
  wide: boolean;
}

/** The bar over a page: the menu's button, where the page stands, the search, and the acts of every page. */
export function TopBar({ bar, menu, wide }: TopBarOwnProps) {
  const t = useT();
  const keys = useSearchKeyCaps();
  return (
    // Beside the menu it is the head of the page's card, and the grey over it hides what scrolls by.
    <header className={cn('rl-top-bar sticky top-0 z-bar shrink-0', wide && 'bg-sidebar pt-2')}>
      <div
        className={cn(
          'flex h-topbar items-center gap-1 border-0 border-b border-solid border-border bg-card px-3 md:gap-3 md:px-4',
          wide && 'rounded-t-page border',
        )}
      >
        <div data-tour="menu-button" className="shrink-0">
          <IconButton
            variant="ghost"
            label={menu.label}
            onClick={menu.onPress}
            opener={{ 'aria-expanded': menu.open }}
          >
            <ShellGlyph name="sidebar" size="sm" tone="current" />
          </IconButton>
        </div>
        <div className="min-w-0 flex-1">
          <PageTrail
            oneLine
            trail={bar.trail}
            here={bar.here}
            label={t('frame.trail')}
            narrow={!wide && bar.trail.length > 0}
          />
        </div>
        {wide ? (
          <Press
            data-tour="search"
            aria-label={t('frame.search')}
            aria-keyshortcuts="Meta+K Control+K"
            onClick={bar.onSearch}
            className="flex h-control-sm w-56 shrink cursor-pointer items-center gap-2 rounded-md border-0 bg-background px-3 text-start text-sm text-placeholder inset-ring inset-ring-edge hover:bg-accent hover:text-foreground"
          >
            <ShellGlyph name="search" size="sm" tone="current" />
            <span className="min-w-0 flex-1 truncate">{t('frame.search')}</span>
            <Keys of={keys} />
          </Press>
        ) : (
          <div data-tour="search" className="shrink-0">
            <IconButton variant="ghost" label={t('frame.search')} onClick={bar.onSearch}>
              <ShellGlyph name="search" size="sm" tone="current" />
            </IconButton>
          </div>
        )}
        {bar.acts === undefined ? null : (
          <div data-tour="acts" className="flex shrink-0 items-center md:gap-2">
            {bar.acts}
          </div>
        )}
        {bar.make === undefined ? null : (
          <div data-tour="make" className="shrink-0">
            <MakeNew {...bar.make} wide={wide} />
          </div>
        )}
      </div>
    </header>
  );
}

function MakeNew({ label, items, wide }: NonNullable<TopBarProps['make']> & { wide: boolean }) {
  const icon = <ShellGlyph name="plus" size="sm" tone="current" />;
  return (
    <Menu
      items={items}
      label={label}
      trigger={(opener) =>
        wide ? (
          <Button size="sm" variant="secondary" icon={icon} opener={opener}>
            {label}
          </Button>
        ) : (
          <IconButton variant="ghost" label={label} opener={opener}>
            {icon}
          </IconButton>
        )
      }
    />
  );
}
