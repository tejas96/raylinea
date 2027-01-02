'use client';
import type { LeadBoard, LeadStage } from '@raylinea/contracts';
import { mayStageGo, useLeadSetUpActs } from '@raylinea/data/react';
import { STAGE_PHASES, STAGE_TONES, type StagePhase } from '@raylinea/domain';
import { Menu, OrderList, Text, TextAct, ToneDot } from '@raylinea/ui';
import { useState } from 'react';
import { later, useDealNames, useSayFailure } from '../../shared';
import { useT } from './words';

const StagePanel = later(() => import('./StagePanel').then((file) => file.StagePanel));
const MoveThen = later(() => import('./MoveThen').then((file) => file.MoveThen));

const TURNS = ['us', 'customer', 'nobody'] as const;

/** The stages of a board under the part of the sale that they belong to. */
export function Stages({ board }: { readonly board: LeadBoard }) {
  const t = useT();
  const names = useDealNames();
  const sayFailure = useSayFailure();
  const { orderStages, removeStage } = useLeadSetUpActs();
  const [opened, setOpened] = useState<string | null>(null);
  const [adds, setAdds] = useState<StagePhase | null>(null);
  const [asks, setAsks] = useState<LeadStage | null>(null);
  const change = board.stages.find(({ id }) => id === opened) ?? null;
  const before = board.stages[board.stages.findIndex(({ id }) => id === asks?.id) - 1];
  const remove = async (id: string, moveToId?: string) => {
    sayFailure(await removeStage.run({ id, moveToId }));
    setAsks(null);
  };
  const order = (phase: StagePhase, ids: readonly string[]) =>
    void orderStages
      .run({
        boardId: board.id,
        ids: STAGE_PHASES.flatMap((each) =>
          each === phase
            ? ids
            : board.stages.filter((stage) => stage.phase === each).map(({ id }) => id),
        ),
      })
      .then(sayFailure);
  return (
    <>
      <div className="flex flex-col gap-(--sp-6)">
        {STAGE_PHASES.map((phase) => (
          <div key={phase} className="flex flex-col gap-(--sp-1)">
            <Text variant="label" as="h3" color="secondary">
              {t(`leadSet.phase.${phase}`)}
            </Text>
            <OrderList
              label={t(`leadSet.phase.${phase}`)}
              items={board.stages.filter((stage) => stage.phase === phase)}
              keyOf={({ id }) => id}
              nameOf={names.stage}
              isFixed={phase === 'closed'}
              onOrder={(ids) => order(phase, ids)}
            >
              {(stage) => (
                <StageLine
                  stage={stage}
                  onChange={() => setOpened(stage.id)}
                  onDelete={() => (stage.count === 0 ? void remove(stage.id) : setAsks(stage))}
                />
              )}
            </OrderList>
            {phase === 'closed' ? null : (
              <span className="pt-(--sp-1) text-sm">
                <TextAct onPress={() => setAdds(phase)}>{t('leadSet.addStage')}</TextAct>
              </span>
            )}
          </div>
        ))}
      </div>
      <StagePanel
        key={change === null ? 'none' : `${change.id}-${change.version}`}
        boardId={board.id}
        stage={change}
        phase={change?.phase}
        open={change !== null}
        onClose={() => setOpened(null)}
      />
      <StagePanel
        key={adds ?? 'new'}
        boardId={board.id}
        stage={null}
        phase={adds ?? undefined}
        open={adds !== null}
        onClose={() => setAdds(null)}
      />
      <MoveThen
        open={asks !== null}
        name={asks === null ? '' : names.stage(asks)}
        count={asks?.count ?? 0}
        to={board.stages
          .filter(({ id, phase }) => id !== asks?.id && phase !== 'closed')
          .map((each) => ({ value: each.id, label: names.stage(each) }))}
        start={before?.id}
        isOut={removeStage.pending}
        onMove={(to) => {
          if (asks !== null) void remove(asks.id, to);
        }}
        onClose={() => setAsks(null)}
      />
    </>
  );
}

interface StageLineProps {
  readonly stage: LeadStage;
  readonly onChange: () => void;
  readonly onDelete: () => void;
}

function StageLine({ stage, onChange, onDelete }: StageLineProps) {
  const t = useT();
  const names = useDealNames();
  const name = names.stage(stage);
  const { turn, usualDays, count } = stage;
  return (
    <div className="flex items-center gap-(--sp-3) py-(--sp-2)">
      <ToneDot tone={STAGE_TONES.find((each) => each === stage.tone) ?? 'neutral'} />
      <span className="flex flex-1 flex-col wrap-anywhere">
        <Text variant="label">{name}</Text>
        <Text variant="caption" color="secondary">
          {usualDays === null
            ? t(`leadSet.turn.${TURNS.find((each) => each === turn) ?? 'us'}`)
            : t(turn === 'customer' ? 'leadSet.customerDays' : 'leadSet.ourDays', {
                days: usualDays,
              })}
        </Text>
      </span>
      <Text variant="caption" color="secondary">
        {t('leadSet.leads', { count })}
      </Text>
      <Menu
        label={t('leadSet.moreOf', { name })}
        items={[
          { key: 'change', label: t('leadSet.changeStage'), onSelect: onChange },
          ...(mayStageGo(stage)
            ? [
                {
                  key: 'delete',
                  label: t('leadSet.deleteStage'),
                  destructive: true,
                  onSelect: onDelete,
                },
              ]
            : []),
        ]}
      />
    </div>
  );
}
