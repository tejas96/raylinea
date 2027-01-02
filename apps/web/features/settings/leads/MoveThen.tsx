'use client';
import { Button, Dialog, Select, type SelectOption } from '@raylinea/ui';
import { useState } from 'react';
import { useT } from './words';

interface MoveThenProps {
  readonly open: boolean;
  /** What is deleted. */
  readonly name: string;
  readonly count: number;
  readonly to: SelectOption[];
  /** Where most would put them: what stands next to it. */
  readonly start?: string;
  readonly isOut: boolean;
  readonly onMove: (to: string) => void;
  readonly onClose: () => void;
}

/** A stage or a board with leads goes only when its leads have another place. */
export function MoveThen({
  open,
  name,
  count,
  to,
  start = to[0]?.value,
  isOut,
  onMove,
  onClose,
}: MoveThenProps) {
  const t = useT();
  const [chosen, setChosen] = useState<string | null>(null);
  const target = to.some(({ value }) => value === chosen) ? (chosen ?? start) : start;
  return (
    <Dialog open={open} onClose={onClose} title={t('leadSet.deleteAsk', { name })}>
      <form
        method="post"
        className="flex flex-col gap-(--sp-4)"
        onSubmit={(event) => {
          event.preventDefault();
          if (target !== undefined) onMove(target);
        }}
      >
        <Select
          label={t('leadSet.goTo', { count })}
          value={target}
          onChange={setChosen}
          options={to}
        />
        <div className="flex flex-wrap justify-end gap-(--sp-2)">
          <Button variant="secondary" onClick={onClose}>
            {t('save.cancel')}
          </Button>
          <Button submits variant="destructive" loading={isOut}>
            {t('leadSet.moveAndDelete')}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
