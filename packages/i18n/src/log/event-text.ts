import type { TranslatedText } from '@raylinea/contracts';
import {
  ALL_NUMBER_KINDS,
  type deviceNameOf,
  EVENT_ACTIONS,
  type EventFacts,
  eventAreaOf,
  eventLineOf,
  isEventType,
} from '@raylinea/domain';
import type { LogReader } from './reader';
import { roleText } from './value-text';

const AREAS = [
  'auth',
  'company',
  'customer',
  'file',
  'lead',
  'log',
  'note',
  'role',
  'support',
  'talk',
  'task',
  'team',
] as const;

/** The part of the product that a line is about. `null`: one that this release does not know. */
export function areaText(t: LogReader['t'], area: string): TranslatedText | null {
  const known = AREAS.find((each) => each === area);
  return known === undefined ? null : t(`eventArea.${known}`);
}

export function actionText(t: LogReader['t'], action: string): TranslatedText | null {
  const known = EVENT_ACTIONS.find((each) => each === action);
  return known === undefined ? null : t(`eventAction.${known}`);
}

/** What sort of thing an event was, and in which part of the product. */
export function kindText(
  t: LogReader['t'],
  type: string,
): { readonly action: TranslatedText | null; readonly area: TranslatedText | null } {
  return {
    action: isEventType(type) ? actionText(t, eventLineOf(type).action) : null,
    area: areaText(t, eventAreaOf(type)),
  };
}

/** "Chrome on Windows", as a person knows their own devices. */
export function deviceText(
  t: LogReader['t'],
  { browser, system }: ReturnType<typeof deviceNameOf>,
): string {
  if (browser !== null && system !== null) return t('me.deviceOn', { browser, system });
  return browser ?? system ?? t('me.deviceUnknown');
}

/** What happened: "Bank account changed". */
export function eventText(t: LogReader['t'], type: string): TranslatedText {
  return isEventType(type) ? t(`event.${type}`) : t('history.unknown');
}

/** What somebody did at the sign-in page, where nobody can say who it was. */
const isAtDoor = (type: string) => type === 'auth.passwordForgotten';

/** Who did it, where no person is known: the app by itself, or somebody at the sign-in page. */
export function nobodyText(t: LogReader['t'], type: string): TranslatedText {
  return isAtDoor(type) ? t('history.atDoor') : t('history.system');
}

/** What happened and by whom, in one sentence. `null`: no person is known. */
export function storyText(t: LogReader['t'], type: string, who: string | null): TranslatedText {
  const what = eventText(t, type);
  if (who !== null) return t('history.line', { what, who });
  return isAtDoor(type) ? t('history.lineAtDoor', { what }) : t('history.lineSystem', { what });
}

/** The record that a line is about, by the name it had on that day. */
export function recordText(
  { t }: Pick<LogReader, 't'>,
  { kind, label }: { readonly kind: string; readonly label: string | null },
  facts: EventFacts = {},
): string | null {
  const series = ALL_NUMBER_KINDS.find((each) => each === facts.numberKind);
  if (series !== undefined) return t(`numberKind.${series}`);
  return kind === 'role' && label !== null ? roleText({ t }, label) : label;
}
