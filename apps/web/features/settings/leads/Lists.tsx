'use client';
import type { LeadChoice } from '@raylinea/contracts';
import { CHOICE_LISTS, type ChoiceList } from '@raylinea/domain';
import { Button, SettingRow } from '@raylinea/ui';
import { useState } from 'react';
import { later, useDealNames } from '../../shared';
import { useT } from './words';

const ListPanel = later(() => import('./ListPanel').then((file) => file.ListPanel));

/** Where leads come from, and why they are lost: short lists that the company makes its own. */
export function Lists({ choices }: { readonly choices: readonly LeadChoice[] }) {
  const t = useT();
  const names = useDealNames();
  const [open, setOpen] = useState<ChoiceList | null>(null);
  const nameOf = ({ list, key }: LeadChoice) =>
    list === 'source' ? names.source(key) : names.lostReason(key);
  return (
    <div>
      {CHOICE_LISTS.map((list) => (
        <SettingRow
          key={list}
          name={t(`leadSet.list.${list}`)}
          about={choices
            .filter((each) => each.list === list && !each.isOff)
            .map(nameOf)
            .join(', ')}
        >
          <Button
            size="sm"
            variant="secondary"
            spokenName={t(`leadSet.changeList.${list}`)}
            onClick={() => setOpen(list)}
          >
            {t('leadSet.change')}
          </Button>
        </SettingRow>
      ))}
      {CHOICE_LISTS.map((list) => (
        <ListPanel
          key={list}
          list={list}
          items={choices.filter((each) => each.list === list)}
          nameOf={nameOf}
          open={open === list}
          onClose={() => setOpen(null)}
        />
      ))}
    </div>
  );
}
