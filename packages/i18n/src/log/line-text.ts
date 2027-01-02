import type { EventFacts } from '@raylinea/domain';
import type { SaidChange } from './change-text';
import { detailText } from './detail-text';
import { eventText } from './event-text';
import type { LogReader } from './reader';

/** One short value is all that they change, so the line says it instead of the name of the field. */
const SAID_WHOLE: ReadonlySet<string> = new Set([
  'team.roleGiven',
  'lead.stageChanged',
  'lead.given',
  'lead.revived',
]);

/** Its own words say what it changes, so the line does not name the field as well. */
const SAID_ALREADY: ReadonlySet<string> = new Set(['task.returned', 'lead.won', 'lead.lost']);

/** One line of the log as a sentence: "Role deleted: 3 people got the role Sales". */
export function lineText(
  reader: LogReader,
  event: { readonly type: string; readonly facts: EventFacts },
  changes: readonly Pick<SaidChange, 'field' | 'from' | 'to'>[],
): string {
  const { t } = reader;
  const what = eventText(t, event.type);
  const detail = detailText(reader, event.type, event.facts);
  const changed = SAID_ALREADY.has(event.type)
    ? []
    : changes.map(({ field, from, to }) =>
        SAID_WHOLE.has(event.type) ? t('log.became', { from, to }) : field,
      );
  const more = [detail, ...changed].filter((part) => part !== null).join(', ');
  return more === '' ? what : t('log.whatOf', { what, fields: more });
}
