import type { TranslatedText } from '@raylinea/contracts';
import { capExplainerPages, explainerPageAfter, explainerView } from '@raylinea/domain';
import { useT } from '@raylinea/i18n/react';
import { theme } from '@raylinea/theme';
import { useState } from 'react';
import type { Started } from '../../primitives/late';
import { Button } from '../../shadcn/button';
import type { OpenerProps } from '../../shadcn/opener';
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from '../../shadcn/popover';
import { AskButton } from './AskButton';
import type { ExplainerProps } from './Explainer.types';
import { ExplainerPage } from './ExplainerPage';

/** The ask with all it does, as soon as its code is there. */
export function OpenedExplainer({
  label,
  title,
  pages,
  inset = false,
  startsOpen = false,
}: Started<ExplainerProps>) {
  const t = useT();
  const [open, setOpen] = useState(startsOpen);
  const [page, setPage] = useState(0);
  const { kept } = capExplainerPages(pages);
  const { pager } = explainerView(page, kept.length);
  const turn = (move: 'back' | 'next') =>
    setPage((from) => explainerPageAfter(from, move, kept.length));
  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        if (next) setPage(0);
        setOpen(next);
      }}
    >
      <PopoverTrigger
        openOnHover
        delay={theme.motion.tipDelayMs}
        aria-label={label}
        render={(opener: OpenerProps) => <AskButton opener={opener} inset={inset} />}
      />
      <PopoverContent className="w-72 p-4">
        <PopoverTitle>{title}</PopoverTitle>
        <ExplainerPage at={page}>{kept[page]}</ExplainerPage>
        {pager === null ? null : (
          <div className="mt-3 flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-placeholder tabular-nums">
              {t('explainer.position', { page: pager.page, total: pager.total })}
            </span>
            <span className="flex gap-1.5">
              <PagerButton
                label={t('explainer.back')}
                off={!pager.canBack}
                onPress={() => turn('back')}
              />
              <PagerButton
                label={t('explainer.next')}
                off={!pager.canNext}
                onPress={() => turn('next')}
                main
              />
            </span>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}

/** Off at an end, and still focusable: the keyboard that stands on it is not dropped there. */
function PagerButton({
  label,
  off,
  main = false,
  onPress,
}: {
  label: TranslatedText;
  off: boolean;
  main?: boolean;
  onPress: () => void;
}) {
  return (
    <Button
      variant={main ? 'default' : 'ghost'}
      size="sm"
      aria-disabled={off}
      onClick={() => {
        if (!off) onPress();
      }}
    >
      {label}
    </Button>
  );
}
