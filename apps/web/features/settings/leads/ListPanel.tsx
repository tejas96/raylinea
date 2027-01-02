'use client';
import type { LeadChoice } from '@raylinea/contracts';
import { useLeadListActs } from '@raylinea/data/react';
import { CHOICE_NAME_MAX, type ChoiceList } from '@raylinea/domain';
import { Button, IconButton, Input, ShellGlyph, SidePanel, Switch, Text } from '@raylinea/ui';
import { useState } from 'react';
import { Failure, useHold, useLeave, useSayFailure } from '../../shared';
import { useT } from './words';

interface ListPanelProps {
  readonly list: ChoiceList;
  readonly items: readonly LeadChoice[];
  readonly nameOf: (choice: LeadChoice) => string;
  readonly open: boolean;
  readonly onClose: () => void;
}

/** One list. Each change holds at once: a line that is off is not offered any more, and old leads keep it. */
export function ListPanel({ list, items, nameOf, open, onClose }: ListPanelProps) {
  const t = useT();
  const sayFailure = useSayFailure();
  const { leave } = useLeave();
  const { addChoice, changeChoice } = useLeadListActs();
  const [name, setName] = useState('');
  const [renames, setRenames] = useState<{ id: string; name: string } | null>(null);
  const isHeld = name.trim() !== '' || renames !== null;
  useHold(open && isHeld);
  const close = () => {
    setName('');
    setRenames(null);
    addChoice.clear();
    onClose();
  };
  const add = async () => {
    if (name.trim() === '') return;
    const answer = await addChoice.run({ list, name: name.trim() });
    if (answer.kind === 'done') setName('');
  };
  const rename = async () => {
    if (renames === null || renames.name.trim() === '') return;
    if (sayFailure(await changeChoice.run({ id: renames.id, name: renames.name.trim() }))) {
      setRenames(null);
    }
  };
  return (
    <SidePanel open={open} onClose={() => leave(close)} title={t(`leadSet.list.${list}`)}>
      <div className="flex flex-col gap-(--sp-6)">
        <form
          method="post"
          className="flex items-end gap-(--sp-2)"
          onSubmit={(event) => {
            event.preventDefault();
            void add();
          }}
        >
          <div className="flex-1 wrap-anywhere">
            <Input
              label={t(`leadSet.addTo.${list}`)}
              maxLength={CHOICE_NAME_MAX}
              value={name}
              onChange={setName}
            />
          </div>
          <Button submits variant="secondary" loading={addChoice.pending}>
            {t('leadSet.add')}
          </Button>
        </form>
        <Failure of={addChoice.failure} />
        <ul className="flex flex-col gap-(--sp-3)">
          {items.map((each) => {
            const said = nameOf(each);
            return renames?.id === each.id ? (
              <li key={each.id}>
                <form
                  method="post"
                  className="flex items-end gap-(--sp-2)"
                  onSubmit={(event) => {
                    event.preventDefault();
                    void rename();
                  }}
                >
                  <div className="flex-1 wrap-anywhere">
                    <Input
                      label={t('leadSet.newName', { name: said })}
                      focusRequest={1}
                      maxLength={CHOICE_NAME_MAX}
                      value={renames.name}
                      onChange={(next) => setRenames({ id: each.id, name: next })}
                    />
                  </div>
                  <Button submits variant="secondary" loading={changeChoice.pending}>
                    {t('leadSet.rename')}
                  </Button>
                </form>
              </li>
            ) : (
              <li key={each.id} className="flex items-center gap-(--sp-3)">
                <span className="flex-1 wrap-anywhere">
                  {each.isFixed ? (
                    <Text>{said}</Text>
                  ) : (
                    <Switch
                      toggleAt="end"
                      label={t('leadSet.fact', { said })}
                      checked={!each.isOff}
                      onChange={(isOn) =>
                        void changeChoice.run({ id: each.id, isOff: !isOn }).then(sayFailure)
                      }
                    />
                  )}
                </span>
                <IconButton
                  variant="ghost"
                  label={t('leadSet.renameOf', { name: said })}
                  onClick={() => setRenames({ id: each.id, name: said })}
                >
                  <ShellGlyph name="pencil" size="sm" tone="current" />
                </IconButton>
              </li>
            );
          })}
        </ul>
      </div>
    </SidePanel>
  );
}
