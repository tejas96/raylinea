'use client';
import type { DesignDetail } from '@raylinea/contracts';
import { type Coordinate, pinText } from '@raylinea/domain';
import { useRef, useState } from 'react';

/** The product moved the site after a roof was drawn on it, and the person has not answered yet. */
export interface MovedPlaceAsk {
  readonly asking: boolean;
  /** Not now: this place is not asked about again until the design is opened anew. */
  later(): void;
}

/** Whether the design, as it opens, tells its editor that the site has a new place. */
export function useMovedPlaceAsk({ canEdit, subject }: DesignDetail): MovedPlaceAsk {
  const place = canEdit && subject.movedPin !== undefined ? pinText(subject.movedPin) : null;
  const [put, setPut] = useState<string | null>(null);
  return { asking: place !== null && put !== place, later: () => setPut(place) };
}

/** The same place in Site details, where the answer goes with the next save. */
export interface MovedPlaceAnswer {
  /** The question still stands over the form. */
  readonly waits: boolean;
  /** The person answered, either way: the new place, for the caller that moves the pin to it. */
  answer(): Coordinate | null;
  /** The place that was answered, which a save names; `null` when there was no question. */
  answered(): Coordinate | null;
}

export function useMovedPlaceAnswer(place: Coordinate | undefined): MovedPlaceAnswer {
  const given = useRef<Coordinate | null>(null);
  const [answeredFor, setAnsweredFor] = useState<string | null>(null);
  const moved = place ?? null;
  return {
    waits: moved !== null && answeredFor !== pinText(moved),
    answer: () => {
      given.current = moved;
      setAnsweredFor(moved === null ? null : pinText(moved));
      return moved;
    },
    answered: () => given.current,
  };
}
