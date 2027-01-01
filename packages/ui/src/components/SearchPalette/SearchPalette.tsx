import type { Translate } from '@raylinea/i18n';
import { useT } from '@raylinea/i18n/react';
import { type ReactNode, useRef } from 'react';
import { useLastReady } from '../../primitives/use-last-ready';
import { useOverlay } from '../../primitives/use-overlay';
import { Command, CommandInput, CommandStatus } from '../../shadcn/command';
import { Dialog, DialogContent } from '../../shadcn/dialog';
import { Keys } from '../../shadcn/kbd';
import { Spinner } from '../../shadcn/spinner';
import { ShellGlyph } from '../AppShell/ShellGlyph';
import { RetryButton } from '../Button/RetryButton';
import { IconButton } from '../IconButton/IconButton';
import { StateRegion } from '../StateBody/StateRegion';
import type { SearchHit, SearchHitGroup, SearchPaletteProps } from './SearchPalette.types';
import { SearchRows } from './SearchRows';

const MOVE = ['↑', '↓'];
const OPEN = ['↵'];
const NONE: readonly SearchHitGroup[] = [];
const nameOf = (hit: SearchHit) => hit.label;

/** The search over everything: a field, and what it finds under it. */
export function SearchPalette({
  open,
  onClose,
  query,
  onQuery,
  found,
  onPick,
}: SearchPaletteProps) {
  const t = useT();
  const field = useRef<HTMLInputElement>(null);
  const last = useLastReady(found);
  const groups = last?.groups ?? NONE;
  const count = groups.reduce((sum, group) => sum + group.items.length, 0);
  const asked = query.trim();
  const waiting =
    found.kind === 'loading' || (found.kind === 'ready' && last?.query.trim() !== asked);
  return (
    <Dialog {...useOverlay(open, onClose)}>
      <DialogContent
        aria-label={t('search.title')}
        initialFocus={field}
        className="h-[min(calc(var(--sp-12)*11),calc(100dvh-var(--sp-16)*2))] max-w-palette gap-0 overflow-hidden p-0"
      >
        <Command value={query} onValueChange={onQuery} groups={groups} nameOf={nameOf}>
          <div className="flex h-14 shrink-0 items-center gap-3 border-0 border-b border-solid border-border ps-5 pe-3">
            <span className="grid size-4 shrink-0 place-items-center text-placeholder">
              {waiting ? <Spinner /> : <ShellGlyph name="search" size="sm" tone="current" />}
            </span>
            <CommandInput
              ref={field}
              aria-label={t('search.title')}
              placeholder={t('search.placeholder')}
              autoComplete="off"
              spellCheck={false}
            />
            <IconButton variant="ghost" label={t('common.close')} onClick={onClose}>
              <ShellGlyph name="close" size="sm" tone="current" />
            </IconButton>
          </div>
          {found.kind === 'failed' ? (
            <Middle>
              <StateRegion
                tone="warning"
                glyph="search"
                title={t('search.failed')}
                action={<RetryButton onRetry={found.retry} focusAfter={field} />}
              />
            </Middle>
          ) : count === 0 && !waiting && asked !== '' ? (
            <Middle>
              <StateRegion
                glyph="search"
                title={t('common.nothingFound', { query: asked })}
                message={t('search.noneHint')}
              />
            </Middle>
          ) : (
            <SearchRows query={query} waiting={waiting} onPick={onPick} />
          )}
          <CommandStatus className="rl-spoken-only">
            {saidOf({ failed: found.kind === 'failed', waiting, count, asked }, t)}
          </CommandStatus>
        </Command>
        <Foot />
      </DialogContent>
    </Dialog>
  );
}

/** What a screen reader hears of the answer. */
function saidOf(
  {
    failed,
    waiting,
    count,
    asked,
  }: { failed: boolean; waiting: boolean; count: number; asked: string },
  t: Translate,
) {
  if (failed) return t('search.failed');
  if (waiting) return t('common.searching');
  if (count > 0) return t('search.count', { count });
  return asked === '' ? null : t('common.nothingFound', { query: asked });
}

function Middle({ children }: { children: ReactNode }) {
  return <div className="grid min-h-0 flex-1 place-items-center p-6">{children}</div>;
}

/** What the keys do. A finger has none, so a window under a finger does not draw it. */
function Foot() {
  const t = useT();
  return (
    <div
      aria-hidden="true"
      className="flex h-10 shrink-0 items-center gap-4 border-0 border-t border-solid border-border bg-muted px-5 text-xs text-muted-foreground pointer-coarse:hidden"
    >
      <span className="flex items-center gap-1.5">
        <Keys of={MOVE} />
        {t('search.move')}
      </span>
      <span className="flex items-center gap-1.5">
        <Keys of={OPEN} />
        {t('search.open')}
      </span>
    </div>
  );
}
