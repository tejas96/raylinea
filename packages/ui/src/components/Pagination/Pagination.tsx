import { useT } from '@raylinea/i18n/react';
import { motion } from 'motion/react';
import { useId } from 'react';
import { useOwnWidth } from '../../primitives/use-own-width';
import { cn } from '../../shadcn/cn';
import { Glide } from '../../shadcn/glide';
import { Press } from '../../shadcn/press';
import { ShellGlyph } from '../AppShell/ShellGlyph';
import { IconButton } from '../IconButton/IconButton';
import { useFormat } from '../LanguageProvider/use-format';
import { Select } from '../Select/Select';
import { lastPage, pageRange, pageSlots, showsNumbers } from './Pagination.logic';
import type { Pager, PaginationProps } from './Pagination.types';

/** What is in view at the start, the pages at the end. A narrow row keeps the two arrows alone. */
export function Pagination({ pager, className }: PaginationProps & { className?: string }) {
  const t = useT();
  const [row, width] = useOwnWidth();
  const { page, totalCount, onPage } = pager;
  const { from, to } = pageRange(pager);
  const last = lastPage(pager);
  return (
    <div ref={row} className={cn('flex min-h-12 items-center justify-end gap-4', className)}>
      <span role="status" className="min-w-0 flex-1 text-sm text-muted-foreground tabular-nums">
        {t('pages.range', { from, to, total: totalCount })}
      </span>
      <Sizes {...pager} />
      {last === 1 ? null : (
        // The fill is measured from the row, or a page with fewer records would throw it across.
        <motion.nav
          layout="position"
          layoutRoot
          aria-label={t('pages.name')}
          className="flex shrink-0 items-center gap-0.5"
        >
          <IconButton
            variant="ghost"
            label={t('pages.previous')}
            disabled={page <= 1}
            onClick={() => onPage(page - 1)}
          >
            <ShellGlyph name="chevron-left" size="sm" tone="current" />
          </IconButton>
          {width !== null && showsNumbers(width) ? (
            <Numbers page={page} last={last} onPage={onPage} />
          ) : null}
          <IconButton
            variant="ghost"
            label={t('pages.next')}
            disabled={page >= last}
            onClick={() => onPage(page + 1)}
          >
            <ShellGlyph name="chevron-right" size="sm" tone="current" />
          </IconButton>
        </motion.nav>
      )}
    </div>
  );
}

/** How many rows a page holds. */
function Sizes({ sizes, limit, onLimit }: Pager) {
  const t = useT();
  if (sizes === undefined || onLimit === undefined) return null;
  return (
    <Select
      ariaLabel={t('pages.sizes')}
      density="functional"
      className="shrink-0"
      value={String(limit)}
      options={sizes.map((count) => ({ value: String(count), label: t('pages.size', { count }) }))}
      onChange={(next) => onLimit(Number(next))}
    />
  );
}

interface NumbersProps {
  page: number;
  last: number;
  onPage: PaginationProps['pager']['onPage'];
}

function Numbers({ page, last, onPage }: NumbersProps) {
  const t = useT();
  const format = useFormat();
  const lit = useId();
  return (
    <ul className="m-0 flex list-none items-center gap-0.5 p-0">
      {pageSlots(page, last).map(({ key, page: at }) => (
        <li key={key} className="relative grid h-touch min-w-touch place-items-center text-sm">
          {at === null ? (
            <span className="inline-flex text-placeholder">
              <ShellGlyph name="dots" size="dense" tone="current" />
            </span>
          ) : (
            <>
              {at === page ? <Glide id={lit} className="rounded-md bg-accent" /> : null}
              <Press
                aria-label={t('pages.page', { page: at })}
                aria-current={at === page ? 'page' : undefined}
                className={cn(
                  'relative size-full cursor-pointer rounded-md bg-transparent px-1.5 tabular-nums transition-colors',
                  at === page
                    ? 'font-medium text-foreground'
                    : 'text-muted-foreground hover:text-foreground',
                )}
                onClick={() => onPage(at)}
              >
                {format.number(at)}
              </Press>
            </>
          )}
        </li>
      ))}
    </ul>
  );
}
