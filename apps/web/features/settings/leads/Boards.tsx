'use client';
import type { LeadBoard } from '@raylinea/contracts';
import { useLeadSetUpActs } from '@raylinea/data/react';
import { Menu, SegmentedControl, Text, TextAct } from '@raylinea/ui';
import { useState } from 'react';
import { later, useDealNames, useSayFailure } from '../../shared';
import { Stages } from './Stages';
import { useT } from './words';

const BoardPanel = later(() => import('./BoardPanel').then((file) => file.BoardPanel));
const MoveThen = later(() => import('./MoveThen').then((file) => file.MoveThen));

/** One board at a time: whom it takes, and its stages in their order. */
export function Boards({ boards }: { readonly boards: readonly LeadBoard[] }) {
  const t = useT();
  const names = useDealNames();
  const sayFailure = useSayFailure();
  const { removeBoard, changeBoard } = useLeadSetUpActs();
  const [chosen, setChosen] = useState<string | null>(null);
  const [isNew, setNew] = useState(false);
  const [isOpen, setOpen] = useState(false);
  const [asks, setAsks] = useState(false);
  const board = boards.find(({ id }) => id === chosen) ?? boards[0];
  if (board === undefined) return null;
  const name = names.board(board);
  const remove = async (moveToId?: string) => {
    if (sayFailure(await removeBoard.run({ id: board.id, moveToId }))) setChosen(null);
    setAsks(false);
  };
  const types = board.types.map(names.type);
  return (
    <section aria-label={t('leadSet.boards')} className="flex flex-col gap-(--sp-4)">
      <div className="flex flex-wrap items-center justify-between gap-(--sp-3)">
        {boards.length === 1 ? (
          <Text variant="heading" as="h2">
            {name}
          </Text>
        ) : (
          <SegmentedControl
            ariaLabel={t('leadSet.boards')}
            value={board.id}
            onChange={setChosen}
            options={boards.map((each) => ({
              value: each.id,
              label: t('leadSet.fact', { said: names.board(each) }),
            }))}
          />
        )}
        <span className="text-sm">
          <TextAct onPress={() => setNew(true)}>{t('leadSet.newBoard')}</TextAct>
        </span>
      </div>
      <div className="flex items-center justify-between gap-(--sp-4)">
        <Text color="secondary">
          {board.isRest
            ? types.length === 0
              ? t('leadSet.takesAll')
              : t('leadSet.takesAndRest', { types: types.join(', ') })
            : types.length === 0
              ? t('leadSet.takesNone')
              : t('leadSet.takes', { types: types.join(', ') })}
        </Text>
        <Menu
          label={t('leadSet.moreOf', { name })}
          items={[
            { key: 'change', label: t('leadSet.changeBoard'), onSelect: () => setOpen(true) },
            ...(board.isRest
              ? []
              : [
                  {
                    key: 'rest',
                    label: t('leadSet.makeRest'),
                    onSelect: () =>
                      void changeBoard
                        .run({ id: board.id, version: board.version, isRest: true })
                        .then(sayFailure),
                  },
                  {
                    key: 'delete',
                    label: t('leadSet.deleteBoard'),
                    destructive: true,
                    onSelect: () => (board.count === 0 ? void remove() : setAsks(true)),
                  },
                ]),
          ]}
        />
      </div>
      <Stages key={board.id} board={board} />
      <BoardPanel
        key={`${board.id}-${board.version}`}
        board={board}
        open={isOpen}
        onClose={() => setOpen(false)}
      />
      <BoardPanel
        board={null}
        open={isNew}
        onClose={() => setNew(false)}
        onMade={(id) => setChosen(id)}
      />
      <MoveThen
        open={asks}
        name={name}
        count={board.count}
        to={boards
          .filter(({ id }) => id !== board.id)
          .map((each) => ({ value: each.id, label: names.board(each) }))}
        isOut={removeBoard.pending}
        onMove={(to) => void remove(to)}
        onClose={() => setAsks(false)}
      />
    </section>
  );
}
