'use client';
import { IconButton, ShellGlyph, Text } from '@raylinea/ui';
import { useGo } from '../../shared';
import { addressOfStop, useWalk } from '../walk';
import { useT } from '../words';

/** To the one before and after this customer in the list that they were opened from. */
export function WalkOn({ customerId }: { readonly customerId: string }) {
  const t = useT();
  const go = useGo();
  const walk = useWalk(customerId);
  if (walk === null || (walk.before === null && walk.after === null)) return null;
  const { before, after } = walk;
  return (
    <nav
      aria-label={t('customer.walk')}
      className="flex items-center justify-end gap-(--sp-1) pb-(--sp-2)"
    >
      <Text variant="caption" color="secondary">
        {t('customer.walk')}
      </Text>
      <IconButton
        variant="ghost"
        label={t('customer.before')}
        disabled={before === null}
        disabledReason={t('customer.noBefore')}
        onClick={() => {
          if (before !== null) go(addressOfStop(before));
        }}
      >
        <ShellGlyph name="chevron-left" size="sm" />
      </IconButton>
      <IconButton
        variant="ghost"
        label={t('customer.after')}
        disabled={after === null}
        disabledReason={t('customer.noAfter')}
        onClick={() => {
          if (after !== null) go(addressOfStop(after));
        }}
      >
        <ShellGlyph name="chevron-right" size="sm" />
      </IconButton>
    </nav>
  );
}
