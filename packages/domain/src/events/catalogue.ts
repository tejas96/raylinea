import { TIMELINE_PARTS, type TimelinePart } from '../leads';
import { COMPANY_EVENTS } from './company-events';
import { LEAD_EVENTS } from './lead-events';
import type { EventAction, EventLine } from './line';
import { TASK_EVENTS } from './task-events';

/**
 * Every event the product writes, by its permanent name `<area>.<what happened>`. Its sentence is the
 * word `event.<name>`. A new area adds its own file beside `task-events.ts` and one line here.
 */
export const EVENT_TYPES = { ...COMPANY_EVENTS, ...TASK_EVENTS, ...LEAD_EVENTS } as const;
export type EventType = keyof typeof EVENT_TYPES;

const LINES: Readonly<Record<EventType, EventLine>> = EVENT_TYPES;

export const ALL_EVENT_TYPES = Object.keys(EVENT_TYPES) as readonly EventType[];

/** A stored event can carry a name that only a newer release knows. */
export function isEventType(name: string): name is EventType {
  return Object.hasOwn(EVENT_TYPES, name);
}

export function eventLineOf(type: EventType): EventLine {
  return LINES[type];
}

/** The lines that stay as long as the market's law asks, whatever a company chose for its log. */
export const PROOF_EVENT_TYPES = ALL_EVENT_TYPES.filter((type) => LINES[type].isProof === true);

/** More lines than any table program is read with; fewer days give the rest. */
export const LOG_FILE_LINES_MAX = 50_000;

/** The part before the dot: what the log's area filter groups by. */
export function eventAreaOf(type: string): string {
  return type.slice(0, type.indexOf('.'));
}

export const EVENT_AREAS: readonly string[] = [...new Set(ALL_EVENT_TYPES.map(eventAreaOf))];

/** The types that stand on a customer's timeline, in all its parts or in one. */
export function timelineTypesOf(part?: TimelinePart): readonly EventType[] {
  return ALL_EVENT_TYPES.filter((type) => {
    const { shows } = LINES[type];
    return shows !== undefined && (part === undefined || shows === part);
  });
}

/** The parts that can have a line today: a part without one gets no button. */
export const TIMELINE_PARTS_SHOWN = TIMELINE_PARTS.filter(
  (part) => timelineTypesOf(part).length > 0,
);

/** The types a filter of the log stands for. */
export function eventTypesOf(filter: {
  readonly area?: string;
  readonly action?: EventAction;
}): readonly EventType[] {
  return ALL_EVENT_TYPES.filter(
    (type) =>
      (filter.area === undefined || eventAreaOf(type) === filter.area) &&
      (filter.action === undefined || LINES[type].action === filter.action),
  );
}
