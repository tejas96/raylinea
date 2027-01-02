import {
  dayAt,
  deviceNameOf,
  formatClockAt,
  formatDate,
  LOG_FILE_LINES_MAX,
  type MarketPack,
} from '@raylinea/domain';
import {
  changesText,
  createTranslator,
  detailText,
  deviceText,
  eventText,
  kindText,
  type LogReader,
  nobodyText,
  recordText,
  roleText,
} from '@raylinea/i18n';
import type { Actor } from '../../common/auth/actor';
import type { EventRow } from './event.repository';

/** How each line of the log stands in a file for a table, in the words that the screen has for it. */
export interface LogFile {
  readonly name: string;
  readonly head: readonly string[];
  /** The last line of a file that could not hold all. */
  readonly end: string;
  readonly line: (row: EventRow) => string[];
}

export async function logFileFor(actor: Actor, pack: MarketPack): Promise<LogFile> {
  const { language, timeZone } = actor;
  const { formats } = pack;
  const { t, marketWords } = await createTranslator(language, formats);
  const dayOf = (day: string) => formatDate(formats, day, language);
  const reader: LogReader = { language, t, marketWords, pack, dayOf };
  const personOf = ({ type, actingName, actorName, actorKind }: EventRow) =>
    actingName ?? actorName ?? (actorKind === 'system' ? nobodyText(t, type) : '');
  return {
    name: `${t('log.file', { day: dayAt(formats, Date.now()) })}.csv`,
    end: t('log.fileEnds', { count: LOG_FILE_LINES_MAX }),
    head: [
      // Who opens the file elsewhere does not know whose clock it is on.
      t('log.whenIn', { zone: timeZone }),
      t('log.who'),
      t('log.role'),
      t('log.as'),
      t('log.what'),
      t('log.action'),
      t('log.area'),
      t('log.record'),
      t('log.detail'),
      t('log.changes'),
      t('log.address'),
      t('log.device'),
      t('log.request'),
    ],
    line: (row) => [
      `${dayAt(formats, row.at)} ${formatClockAt(formats, row.at.toISOString())}`,
      personOf(row),
      row.actorRole === null ? '' : roleText(reader, row.actorRole),
      row.actingName === null ? '' : (row.actorName ?? ''),
      eventText(t, row.type),
      kindText(t, row.type).action ?? '',
      kindText(t, row.type).area ?? '',
      recordText(reader, { kind: row.subjectKind, label: row.subjectLabel }, row.facts) ?? '',
      detailText(reader, row.type, row.facts) ?? '',
      changesText(reader, row.changes)
        .map(({ field, from, to }) => t('log.change', { field, from, to }))
        .join('; '),
      row.address ?? '',
      row.device === null ? '' : deviceText(t, deviceNameOf(row.device)),
      row.requestId ?? '',
    ],
  };
}
