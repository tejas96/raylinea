/**
 * The first page: the steps of a new company's first days, and what a person has to do today. A later
 * part adds its names here, its reads to the api's registries and its words to the page's faces.
 */

/** In the order a new company takes them. Each ticks itself from the data. */
export const HOME_STEPS = [
  'company.address',
  'company.look',
  'team.invite',
  'lead.first',
  'task.first',
  'account.recovery',
] as const;
export type HomeStep = (typeof HOME_STEPS)[number];

/** What a line of the day is about. */
export const HOME_LINES = [
  'lead.unanswered',
  'lead.followUp',
  'lead.visit',
  'task.mine',
  'task.given',
  'team.invited',
] as const;
export type HomeLineKind = (typeof HOME_LINES)[number];

/** `next`: here already, and its time comes when the company works again. `others`: it is somebody else's turn. */
export const HOME_GROUPS = ['late', 'today', 'next', 'others'] as const;
export type HomeGroup = (typeof HOME_GROUPS)[number];

/**
 * What a person can put away for good: the first days, one step of them, the line that says they are over,
 * the welcome of somebody who was asked in, the tour, the to-do button.
 */
export const PUT_AWAY = [
  'firstDays',
  'ready',
  'welcome',
  'tour',
  'taskButton',
  ...HOME_STEPS,
] as const;
export type PutAway = (typeof PUT_AWAY)[number];

/** As many as a person reads in one look; the rest stand behind "all". */
export const HOME_LINES_SHOWN = 10;

interface HomePlace {
  readonly group: HomeGroup;
  /** The day it is due, or was sent. */
  readonly day: string | null;
  readonly time: string | null;
}

const LAST = '9999';
const placeOf = ({ group, day, time }: HomePlace) =>
  `${HOME_GROUPS.indexOf(group)} ${day ?? LAST} ${time ?? LAST}`;

/** The longest late first, then by the clock. */
export function inHomeOrder(one: HomePlace, other: HomePlace): number {
  return placeOf(one) < placeOf(other) ? -1 : Number(placeOf(one) > placeOf(other));
}
