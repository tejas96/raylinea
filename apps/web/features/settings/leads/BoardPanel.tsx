'use client';
import type { LeadBoard } from '@raylinea/contracts';
import { useLeadSetUpActs } from '@raylinea/data/react';
import { BOARD_NAME_MAX, CUSTOMER_TYPES, type CustomerType } from '@raylinea/domain';
import { CheckboxGroup, Input } from '@raylinea/ui';
import { useState } from 'react';
import { FormPanel, useDealNames } from '../../shared';
import { useT } from './words';

interface BoardPanelProps {
  /** `null` makes a new one. */
  readonly board: LeadBoard | null;
  readonly open: boolean;
  readonly onClose: () => void;
  readonly onMade?: (id: string) => void;
}

/** The name of a board and the kinds of customer that stand on it. */
export function BoardPanel({ board, open, onClose, onMade }: BoardPanelProps) {
  const t = useT();
  const names = useDealNames();
  const { addBoard, changeBoard } = useLeadSetUpActs();
  const kept = {
    name: board === null ? '' : names.board(board),
    types: CUSTOMER_TYPES.filter((each) => board?.types.includes(each) === true),
  };
  const [name, setName] = useState<string | null>(null);
  const [types, setTypes] = useState<readonly CustomerType[] | null>(null);
  const [isAsked, setAsked] = useState(false);
  const act = board === null ? addBoard : changeBoard;
  const shown = { name: name ?? kept.name, types: types ?? kept.types };
  const isMissing = shown.name.trim() === '';
  const close = () => {
    setName(null);
    setTypes(null);
    setAsked(false);
    act.clear();
    onClose();
  };
  const send = async () => {
    setAsked(true);
    if (isMissing) return;
    const sent = { name: shown.name.trim(), types: [...shown.types] };
    const answer =
      board === null
        ? await addBoard.run(sent)
        : await changeBoard.run({
            ...{ id: board.id, version: board.version },
            ...(name === null ? {} : { name: sent.name }),
            ...(types === null ? {} : { types: sent.types }),
          });
    if (answer.kind !== 'done') return;
    const made = answer.output.boards.find((each) => each.name === sent.name);
    if (board === null && made !== undefined) onMade?.(made.id);
    close();
  };
  return (
    <FormPanel
      open={open}
      title={board === null ? t('leadSet.newBoard') : t('leadSet.changeBoard')}
      isDirty={name !== null || types !== null}
      isOut={act.pending}
      failure={act.failure}
      act={board === null ? t('leadSet.addBoard') : undefined}
      onSend={() => void send()}
      onClose={close}
    >
      <Input
        label={t('settings.name')}
        maxLength={BOARD_NAME_MAX}
        value={shown.name}
        onChange={setName}
        error={isAsked && isMissing ? t('leadSet.nameMissing') : undefined}
      />
      <CheckboxGroup
        label={t('leadSet.whoStands')}
        helper={t('leadSet.whoStandsWhat')}
        value={shown.types}
        onChange={setTypes}
        options={CUSTOMER_TYPES.map((each) => ({ value: each, label: names.type(each) }))}
      />
    </FormPanel>
  );
}
