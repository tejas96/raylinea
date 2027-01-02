'use client';
import type { LogFilter } from '@raylinea/contracts';
import {
  type ListControls,
  type NamedLogEntry,
  readAs,
  useExportLog,
  useLog,
} from '@raylinea/data/react';
import { LOG_PAGE_SIZES } from '@raylinea/domain';
import { useT } from '@raylinea/i18n/react';
import { Button, DayList, EmptyState, PageHead, useFormat, useToast } from '@raylinea/ui';
import { useState } from 'react';
import { saveFile } from '../../../lib/save-file';
import { useLogWords, useMoment, useRecords, useRefusal } from '../../shared';
import { LogEntryPanel } from './LogEntryPanel';
import { LogFilters } from './LogFilters';
import { filterOf, type LogState, logStart } from './log-state';

/** Who changed what, and when: with the old value and the new one. Nobody can write in it. */
export function LogPart() {
  const t = useT();
  const list = useRecords<LogState>(logStart);
  const { fieldsNamed } = useLogWords();
  const fields = fieldsNamed(list.state.search ?? '');
  const filter = {
    ...filterOf(list.state),
    ...(fields.length === 0 ? {} : { fields: fields.join(',') }),
    ...(list.state.direction === 'asc' ? { order: 'oldest' as const } : {}),
  };
  const [open, setOpen] = useState<NamedLogEntry | null>(null);
  return (
    <div className="flex flex-col gap-(--sp-4)">
      <PageHead
        title={t('settings.log')}
        lead={t('log.lead')}
        act={<ExportLog filter={filter} />}
      />
      <LogFilters list={list} />
      <LogLines {...{ list, filter }} onOpen={setOpen} />
      <LogEntryPanel entry={open} onClose={() => setOpen(null)} />
    </div>
  );
}

interface LogLinesProps {
  readonly list: ListControls<LogState>;
  readonly filter: LogFilter;
  readonly onOpen: (entry: NamedLogEntry) => void;
}

function LogLines({ list, filter, onOpen }: LogLinesProps) {
  const t = useT();
  const format = useFormat();
  const { dayOf } = useMoment();
  const { page, limit } = list.state;
  const log = useLog({ ...filter, page, limit });
  const { lineOf, recordOf, personOf, roleOf, kindOf } = useLogWords();
  const isOldestFirst = list.state.direction === 'asc';
  return (
    <DayList
      label={t('settings.log')}
      heads={{
        time: t('log.when'),
        what: t('log.what'),
        who: t('log.who'),
        part: t('log.area'),
        from: t('log.address'),
      }}
      order={{
        isOldestFirst,
        turn: isOldestFirst ? t('log.newestFirst') : t('log.oldestFirst'),
        onTurn: () => list.set({ direction: isOldestFirst ? 'desc' : 'asc' }),
      }}
      rows={readAs(log, ({ items }) => items)}
      keyOf={({ id }) => id}
      onOpen={onOpen}
      lineOf={(entry) => {
        const { area } = kindOf(entry.type);
        const { role } = entry.actor;
        return {
          day: dayOf(entry.at),
          time: format.clockAt(entry.at),
          what: { main: lineOf(entry), more: recordOf(entry) },
          who: { main: personOf(entry), more: role === null ? null : roleOf(role) },
          // What was done is in the line itself; the panel has it with the rest.
          part: area ?? '',
          from: entry.address ?? '',
        };
      }}
      pager={
        log.kind === 'ready'
          ? {
              ...{ page, limit, totalCount: log.value.totalCount, onPage: list.goTo },
              sizes: LOG_PAGE_SIZES,
              onLimit: (next) => list.set({ limit: next }),
            }
          : undefined
      }
      empty={
        <EmptyState
          scene="search"
          title={t('records.noneFound')}
          description={t('records.noneFoundWhat')}
          action={
            <Button variant="secondary" onClick={list.clear}>
              {t('records.clear')}
            </Button>
          }
        />
      }
    />
  );
}

/** The same lines as a file for a table: with the filters that are on. */
function ExportLog({ filter }: { filter: LogFilter }) {
  const t = useT();
  const say = useRefusal();
  const toast = useToast();
  const format = useFormat();
  const read = useExportLog();
  const save = async (): Promise<void> => {
    const answer = await read.run(filter);
    if (answer.kind === 'failed') toast.say({ tone: 'danger', title: say(answer.error) });
    if (answer.kind !== 'done') return;
    const day = format.dayAt(new Date().toISOString());
    saveFile(`${t('log.file', { day })}.csv`, answer.output, 'text/csv;charset=utf-8');
  };
  return (
    <Button variant="secondary" loading={read.pending} onClick={() => void save()}>
      {t('log.export')}
    </Button>
  );
}
