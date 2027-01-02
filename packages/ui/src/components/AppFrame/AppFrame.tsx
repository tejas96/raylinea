import { useT } from '@raylinea/i18n/react';
import { useId, useState } from 'react';
import { lateOver } from '../../primitives/late';
import { cn } from '../../shadcn/cn';
import { useDesktopShell } from '../AppShell/use-desktop-shell';
import type { AppFrameProps } from './AppFrame.types';
import { TopBar } from './TopBar';

const MenuOver = lateOver(() => import('./MenuOver').then((file) => file.MenuOver));

/**
 * The frame round every page: shadcn's sidebar beside it, or over it where the window has no room for
 * both. Beside the menu the page is a white card on the menu's grey, and the window scrolls it.
 */
export function AppFrame({ menu, beside: Beside, bar, folded, onFolded, children }: AppFrameProps) {
  const t = useT();
  const page = useId();
  const wide = useDesktopShell();
  const [out, setOut] = useState(false);
  // A window made wide has the menu beside the page, so the one over it does not wait to come back.
  if (wide === true && out) setOut(false);
  if (wide === null) return null;
  const button = wide
    ? {
        label: folded ? t('frame.unfoldMenu') : t('frame.foldMenu'),
        open: !folded,
        onPress: () => onFolded(!folded),
      }
    : { label: t('frame.openMenu'), open: out, onPress: () => setOut(true) };
  return (
    <div className="flex min-h-dvh bg-sidebar">
      <a
        href={`#${page}`}
        className="absolute start-2 top-2 z-skip -translate-y-16 rounded-md bg-card px-4 py-2 text-sm font-medium text-foreground no-underline shadow-md focus-visible:translate-y-0"
      >
        {t('frame.skip')}
      </a>
      {wide ? (
        <Beside menu={menu} folded={folded} onFolded={onFolded} />
      ) : (
        <MenuOver menu={menu} open={out} onClose={() => setOut(false)} />
      )}
      <div className={cn('rl-page flex min-w-0 flex-1 flex-col', wide && 'pe-2 pb-2')}>
        <TopBar bar={bar} menu={button} wide={wide} />
        <main
          id={page}
          tabIndex={-1}
          className={cn(
            'flex min-w-0 flex-1 scroll-mt-18 flex-col bg-card px-page-narrow pt-6 pb-[max(var(--sp-12),env(safe-area-inset-bottom))] outline-none! md:px-page',
            wide && 'rounded-b-page border border-t-0 border-solid border-border shadow-xs',
          )}
        >
          {children}
        </main>
      </div>
    </div>
  );
}
