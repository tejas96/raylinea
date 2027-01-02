'use client';
import {
  type ListState,
  type NamedLogEntry,
  readAs,
  useColleagues,
  useExportLog,
  useLog,
} from '@raylinea/data/react';
import { EVENT_AREAS } from '@raylinea/domain';
import { useT } from '@raylinea/i18n/react';
import {
  Button,
  DataTable,
  DateRangePicker,
  EmptyState,
  FilterBar,
  PageHead,
  useFormat,
  useToast,
} from '@raylinea/ui';
import { useState } from 'react';
import { saveFile } from '../../../lib/save-file';
import { useChangeWords, useEventWords, useRecordName, useRecords, useRefusal } from '../../shared';
import { LogEntryPanel } from './LogEntryPanel';

interface LogState extends ListState {
  readonly memberId: string;
  readonly area: string;
  readonly from: string;
  readonly to: string;
  readonly subjectId: string;
}

const START = { memberId: '', area: '', from: '', to: '', subjectId: '', search: '' } as const;

const isDay = (text: string) => /^\d{4}-\d{2}-\d{2}$/.test(text);

/** Only what is asked for: an empty value would ask for nothing. */
function filterOf({ search = '', memberId, area, from, to, subjectId }: LogState) {
  return {
    ...(search === '' ? {} : { search }),
    ...(memberId === '' ? {} : { memberId }),
    ...(area === '' ? {} : { area }),
    ...(subjectId === '' ? {} : { subjectId }),
    ...(isDay(from) ? { from } : {}),
    ...(isDay(to) ? { to } : {}),
  };
}

/** Who changed what, and when: with the old value and the new one. Nobody can write in it. */
export function LogPart() {
  const t = useT();
  const format = useFormat();
  const list = useRecords<LogState>(START);
  const { page, limit } = list.state;
  const filter = filterOf(list.state);
  const log = useLog({ ...filter, page, limit });
  const changesOf = useChangeWords();
  const recordName = useRecordName();
  const { sentenceOf, personOf } = useEventWords();
  const [open, setOpen] = useState<NamedLogEntry | null>(null);
  const whatOf = (entry: NamedLogEntry): string => {
    const what = sentenceOf(entry.type);
    const fields = changesOf(entry.changes).map(({ field }) => field);
    return fields.length === 0 ? what : t('log.whatOf', { what, fields: fields.join(', ') });
  };
  const empty = (
    <EmptyState
      scene="search"
      title={t('records.noneFound')}
      description={t('records.noneFoundWhat')}
    />
  );
  return (
    <div className="flex flex-col gap-(--sp-4)">
      <PageHead
        title={t('settings.log')}
        lead={t('log.lead')}
        act={<ExportLog filter={filter} />}
      />
      <LogFilters list={list} />
      <DataTable
        label={t('settings.log')}
        rows={readAs(log, ({ items }) => items)}
        keyOf={({ id }) => id}
        onOpen={setOpen}
        name={{
          key: 'what',
          head: t('log.what'),
          of: whatOf,
          href: () => '/settings/log',
        }}
        columns={[
          {
            key: 'record',
            head: t('log.record'),
            width: 'middle',
            cell: ({ subject }) => recordName(subject) ?? '',
          },
          { key: 'who', head: t('log.who'), width: 'middle', cell: personOf },
          {
            key: 'when',
            head: t('log.when'),
            width: 'middle',
            cell: ({ at }) => t('log.at', { day: format.date(at), time: format.clockAt(at) }),
          },
        ]}
        pager={
          log.kind === 'ready'
            ? { page, limit, totalCount: log.value.totalCount, onPage: list.goTo }
            : undefined
        }
        empty={empty}
      />
      <LogEntryPanel entry={open} onClose={() => setOpen(null)} />
    </div>
  );
}

function LogFilters({ list }: { list: ReturnType<typeof useRecords<LogState>> }) {
  const t = useT();
  const people = useColleagues();
  const { memberId, area, from, to, search = '' } = list.state;
  const areas = EVENT_AREAS.map((name) => ({ name, word: areaWord(name) })).flatMap(
    ({ name, word }) => (word === null ? [] : [{ value: name, label: t(`eventArea.${word}`) }]),
  );
  return (
    <FilterBar
      label={t('settings.log')}
      search={{ value: search, onChange: list.search, placeholder: t('log.search') }}
      onClear={list.clear}
      filters={[
        {
          key: 'person',
          label: t('log.who'),
          any: t('log.anybody'),
          chosen: memberId === '' ? null : memberId,
          onChange: (id) => list.set({ memberId: id ?? '' }),
          options:
            people.kind === 'ready'
              ? people.value.map(({ id, name }) => ({ value: id, label: name }))
              : [],
        },
        {
          key: 'area',
          label: t('log.area'),
          any: t('log.anyArea'),
          chosen: area === '' ? null : area,
          onChange: (next) => list.set({ area: next ?? '' }),
          options: areas,
        },
      ]}
      other={{
        isAsked: isDay(from) || isDay(to),
        field: (
          <DateRangePicker
            inBar
            label={t('log.days')}
            value={isDay(from) && isDay(to) ? { from, to } : null}
            onChange={(range) => list.set({ from: range?.from ?? '', to: range?.to ?? '' })}
            presets={[{ key: 'any', label: t('log.anyDay'), range: null }]}
          />
        ),
      }}
    />
  );
}

const WORDS = ['auth', 'company', 'file', 'log', 'role', 'task', 'team'] as const;
const areaWord = (name: string) => WORDS.find((each) => each === name) ?? null;

/** The same lines as a file for a table: with the filters that are on. */
function ExportLog({ filter }: { filter: ReturnType<typeof filterOf> }) {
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
