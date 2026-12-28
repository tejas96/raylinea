import type { TranslatedText } from '@raylinea/contracts';
import { Keys } from '../../shadcn/kbd';
import { Press } from '../../shadcn/press';
import { ShellGlyph } from '../AppShell/ShellGlyph';
import { IconButton } from '../IconButton/IconButton';
import { PageTrail } from '../PageTrail/PageTrail';
import type { AppFrameWords, TopBarProps } from './AppFrame.types';
import { useSearchKeyCaps } from './use-search-key-caps';

interface TopBarOwnProps {
  bar: TopBarProps;
  /** The menu's button: beside the page's name on every width, so it never moves. */
  menu: { label: TranslatedText; open: boolean; onPress: () => void };
  wide: boolean;
  words: AppFrameWords;
}

/** The bar over a page: the menu's button, where the page stands, the search, and the acts of every page. */
export function TopBar({ bar, menu, wide, words }: TopBarOwnProps) {
  const keys = useSearchKeyCaps();
  return (
    <header className="hg-top-bar sticky top-0 z-20 flex h-topbar shrink-0 items-center gap-2 border-0 border-b border-solid border-border bg-card px-3 md:gap-3 md:px-4">
      <IconButton
        variant="ghost"
        label={menu.label}
        onClick={menu.onPress}
        opener={{ 'aria-expanded': menu.open }}
      >
        <ShellGlyph name="sidebar" size="nav" tone="current" />
      </IconButton>
      <div className="min-w-0 flex-1">
        <PageTrail
          oneLine
          trail={bar.trail}
          here={bar.here}
          label={words.trail}
          narrow={!wide && bar.trail.length > 0}
        />
      </div>
      {wide ? (
        <Press
          aria-label={words.search}
          aria-keyshortcuts="Meta+K Control+K"
          onClick={bar.onSearch}
          className="flex h-control w-64 shrink cursor-pointer items-center gap-2 rounded-md border-0 bg-muted px-3 text-left text-sm text-placeholder hover:bg-accent hover:text-foreground"
        >
          <ShellGlyph name="search" size="sm" tone="current" />
          <span className="min-w-0 flex-1 truncate">{words.search}</span>
          <Keys of={keys} />
        </Press>
      ) : (
        <IconButton variant="ghost" label={words.search} onClick={bar.onSearch}>
          <ShellGlyph name="search" size="nav" tone="current" />
        </IconButton>
      )}
      {bar.acts === undefined ? null : (
        <div className="flex shrink-0 items-center gap-2">{bar.acts}</div>
      )}
    </header>
  );
}
