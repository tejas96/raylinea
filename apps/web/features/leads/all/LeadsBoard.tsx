'use client';
import type { Lead, LeadStage } from '@raylinea/contracts';
import {
  readAs,
  useLeadActs,
  useLeadBoard,
  useLeadSetUp,
  useMoneyText,
} from '@raylinea/data/react';
import { STAGE_TONES } from '@raylinea/domain';
import {
  Avatar,
  Board,
  type BoardColumn,
  EmptyState,
  SegmentedControl,
  Text,
  useFormat,
  useLastReady,
} from '@raylinea/ui';
import { useState } from 'react';
import type { LeadPanelName } from '../../customer/panels';
import { RecordBar, useFaces, useGo, useSayFailure } from '../../shared';
import { useT } from '../words';
import { walkOf } from './LeadsList';
import { addressOfLead, type LeadsList } from './state';
import { useLeadConditions } from './use-lead-conditions';
import { useLeadFacts } from './use-lead-facts';
import { useLeadFilters } from './use-lead-filters';
import type { useLeadMenu } from './use-lead-menu';

const FACE = 24;
const CARDS = 25;
/** What one answer of the server holds; the list has all of them. */
const CARDS_MAX = 100;

interface LeadsBoardProps {
  readonly list: LeadsList;
  readonly menuOf: ReturnType<typeof useLeadMenu>;
  readonly onPanel: (lead: Lead, panel: LeadPanelName) => void;
}

/** A column for each stage. A card that goes to "Lost" asks why in the same move. */
export function LeadsBoard({ list, menuOf, onPanel }: LeadsBoardProps) {
  const t = useT();
  const go = useGo();
  const sayFailure = useSayFailure();
  const facts = useLeadFacts();
  const { move } = useLeadActs();
  const { names } = facts;
  const { board, read, limit, setLimit, isMore } = useBoard(list);
  const filters = useLeadFilters(list, { hasView: false });
  const { columns: conditions, onColumn } = useLeadConditions(list, board?.id);
  const columnsNow = read.kind === 'ready' ? read.value : [];
  const columns = useColumns({ board, read, limit, setLimit, isMore, names, list });
  const all = columnsNow.flatMap(({ leads }) => leads);
  const faceOf = useFaces(all.map(({ owner }) => owner));
  const stages = board?.stages ?? [];
  const put = async (lead: Lead, stageId: string) => {
    const stage = stages.find(({ id }) => id === stageId);
    if (stage?.meaning === 'lost') onPanel(lead, 'lost');
    else sayFailure(await move.run({ id: lead.id, stageId }));
  };
  return (
    <div className="flex flex-col gap-(--sp-4)">
      <div className="flex flex-wrap gap-(--sp-3)">
        {names.boards.length > 1 ? (
          <SegmentedControl
            ariaLabel={t('leadColumn.board')}
            value={board?.id ?? null}
            onChange={(boardId) => list.set({ boardId })}
            options={names.boards.map((each) => ({
              value: each.id,
              label: t('lead.fact', { said: names.board(each) }),
            }))}
          />
        ) : null}
        <div className="flex-1">
          <RecordBar
            label={t('leads.title')}
            list={list}
            search={t('leads.search')}
            filters={filters}
            conditions={conditions}
            onColumn={onColumn}
          />
        </div>
      </div>
      <Board<Lead, string>
        label={t('leads.title')}
        columns={columns}
        keyOf={({ id }) => id}
        nameOf={({ customer }) => customer.name}
        hrefOf={addressOfLead}
        face={({ owner }) => (owner === null ? null : <Avatar {...faceOf(owner)} size={FACE} />)}
        body={(lead) => <CardFacts about={facts.about(lead)} next={facts.next(lead)} />}
        onOpen={(lead) => {
          walkOf(all.filter(({ stageId }) => stageId === lead.stageId));
          go(addressOfLead(lead));
        }}
        movesOf={({ stageId }) => stages.flatMap(({ id }) => (id === stageId ? [] : [id]))}
        onMove={(lead, stageId) => void put(lead, stageId)}
        acts={(lead) => menuOf(lead, { onBoard: true })}
        empty={
          <EmptyState title={t('records.noneFound')} description={t('records.noneFoundWhat')} />
        }
      />
    </div>
  );
}

interface CardFactsProps {
  readonly about: string;
  readonly next: ReturnType<ReturnType<typeof useLeadFacts>['next']>;
}

function CardFacts({ about, next }: CardFactsProps) {
  return (
    <span className="flex flex-col gap-(--sp-1)">
      {about === '' ? null : <span className="wrap-anywhere">{about}</span>}
      <Text variant="caption" color={next.isLate ? 'danger' : 'secondary'}>
        {next.short}
      </Text>
    </span>
  );
}

/** A tone of a later release is a quiet one here. */
const toneOf = ({ tone }: LeadStage) => STAGE_TONES.find((each) => each === tone) ?? 'neutral';

function useBoard(list: LeadsList) {
  const setUp = useLeadSetUp();
  const [limit, setLimit] = useState(CARDS);
  const boards = setUp.kind === 'ready' ? setUp.value.boards : [];
  const board = boards.find(({ id }) => id === list.state.boardId) ?? boards[0] ?? null;
  const read = useLeadBoard(
    { ...list.state, view: 'all', boardId: undefined },
    { boardId: board?.id ?? null, limit },
  );
  // More cards come under those that stand there: the columns do not go away meanwhile.
  const last = useLastReady(read);
  const shown: typeof read = last === null ? read : { kind: 'ready', value: last };
  return { board, read: shown, limit, setLimit, isMore: read.kind === 'loading' };
}

interface ColumnsInput extends ReturnType<typeof useBoard> {
  readonly names: ReturnType<typeof useLeadFacts>['names'];
  readonly list: LeadsList;
}

function useColumns({ board, read, limit, setLimit, isMore, names, list }: ColumnsInput) {
  const t = useT();
  const format = useFormat();
  const { typedOf } = useMoneyText();
  const aboutOf = ({ turn, usualDays }: LeadStage) => {
    if (usualDays === null) return undefined;
    return turn === 'customer'
      ? t('leads.theirTurn', { days: usualDays })
      : t('leads.ourTurn', { days: usualDays });
  };
  return readAs(read, (columns): readonly BoardColumn<Lead>[] =>
    (board?.stages ?? []).map((stage) => {
      const column = columns.find(({ stageId }) => stageId === stage.id);
      const sum = column?.sumAmount ?? null;
      const count = column?.count ?? 0;
      return {
        key: stage.id,
        label: t('lead.fact', { said: names.stage(stage) }),
        tone: toneOf(stage),
        count,
        sum: sum === null ? undefined : format.compactMoney(typedOf(sum)),
        about: aboutOf(stage),
        cards: column?.leads ?? [],
        more: {
          loading: isMore,
          failed: false,
          onMore: () => {
            if (limit < CARDS_MAX) setLimit((now) => Math.min(now + CARDS, CARDS_MAX));
            else {
              const filter = { field: 'stage', is: 'anyOf' as const, values: [stage.id] };
              const others = list.state.filters.filter(({ field }) => field !== 'stage');
              list.set({ look: 'list', view: 'all', filters: [...others, filter] });
            }
          },
        },
      };
    }),
  );
}
