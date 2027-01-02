'use client';
import type { FoundPlaces } from '@raylinea/contracts';
import type { Read } from '@raylinea/domain';
import { companyReads } from '../cache/keys';
import type { Spot } from '../place/repository';
import { useAction } from './action';
import { useCompanyRead } from './company-read';
import { useRepositories } from './context';
import { useSettled } from './settled';

export type { Spot };

/** So few letters name no place, and the map's server is asked for nothing. */
/** Fewer letters find half the country. */
export const PLACE_LETTERS_MIN = 3;

/** Addresses for some letters, those near `near` first. */
export function usePlaces(typed: string, near: Spot | null = null): Read<FoundPlaces> {
  const { place } = useRepositories();
  const text = useSettled(typed.trim());
  return useCompanyRead(
    companyReads.places(text, near),
    (signal) => place.search(text, near, signal),
    { enabled: text.length >= PLACE_LETTERS_MIN },
  );
}

/** The address of a spot, when somebody asks for it. */
export function usePlaceAt() {
  const { place } = useRepositories();
  return useAction((spot: Spot) => place.at(spot));
}
