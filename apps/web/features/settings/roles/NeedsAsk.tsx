'use client';
import type { Right } from '@raylinea/domain';
import { useT } from '@raylinea/i18n/react';
import { Button, Dialog, Text } from '@raylinea/ui';

interface NeedsAskProps {
  /** The right that was pressed; `null` while nothing is asked. */
  readonly right: Right | null;
  /** What the role lacks for it, in words. */
  readonly needs: string | null;
  readonly onYes: () => void;
  readonly onClose: () => void;
}

/** A right that does nothing alone: the others are ticked with it only when the person says so. */
export function NeedsAsk({ right, needs, onYes, onClose }: NeedsAskProps) {
  const t = useT();
  return (
    <Dialog
      open={right !== null}
      onClose={onClose}
      title={
        right === null ? t('roles.needsMore') : t('roles.needsAsk', { right: t(`right.${right}`) })
      }
    >
      <div className="flex flex-col gap-(--sp-4)">
        <Text>{t('roles.needsWhat', { names: needs ?? '' })}</Text>
        <div className="flex flex-wrap justify-end gap-(--sp-2)">
          <Button variant="secondary" onClick={onClose}>
            {t('save.cancel')}
          </Button>
          <Button onClick={onYes}>{t('roles.tickAll')}</Button>
        </div>
      </div>
    </Dialog>
  );
}
