import { COMPANY_EVENTS } from './company-events';
import type { EventAction, EventLine } from './line';
import { TASK_EVENTS } from './task-events';

/**
 * Every event the product writes, by its permanent name `<area>.<what happened>`. Its sentence is the
 * word `event.<name>`. A new area adds its own file beside `task-events.ts` and one line here.
 */
export const EVENT_TYPES = { ...COMPANY_EVENTS, ...TASK_EVENTS } as const;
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

/** The part before the dot: what the log's area filter groups by. */
export function eventAreaOf(type: string): string {
  return type.slice(0, type.indexOf('.'));
}

export const EVENT_AREAS: readonly string[] = [...new Set(ALL_EVENT_TYPES.map(eventAreaOf))];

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
