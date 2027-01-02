import { Injectable } from '@nestjs/common';
import type { EventType } from '@raylinea/domain';
import type { StoredEvent } from '../db/stored-event';
import { Registry } from '../registry';

/** What a module does after an event, a moment later and apart from the change itself. */
export interface EventListener {
  /** Permanent: a run that waits for its next try holds it. */
  readonly name: string;
  readonly types: readonly EventType[];
  /** How long one run may take; 1 when it is not said. */
  readonly minutes?: number;
  /** It can run twice for one event: make the second time change nothing. */
  handle(event: StoredEvent): Promise<void>;
}

/** Shared by the process, because `recordEvent` is a plain function: it writes no job nobody hears. */
const heard: EventListener[] = [];

export function isHeard(type: EventType): boolean {
  return heard.some((listener) => listener.types.includes(type));
}

/** Who acts on which event. A module registers in `onModuleInit`. */
@Injectable()
export class EventListeners extends Registry<EventListener> {
  override register(listener: EventListener): void {
    super.register(listener);
    heard.push(listener);
  }

  of(type: EventType): readonly EventListener[] {
    return this.all().filter((listener) => listener.types.includes(type));
  }
}
