'use client';
import { useFileLinks } from '@raylinea/data/react';
import { type AvatarProps, hueOf } from '@raylinea/ui';

/** Anybody with a seat in the company, as another record names them. */
interface Person {
  readonly id: string;
  readonly name: string;
  readonly photoFileId: string | null;
}
type Face = Pick<AvatarProps, 'name' | 'hue' | 'photo'>;

/** The faces of a list, with one request for all photos. The same person has the same colour everywhere. */
export function useFaces(people: readonly (Person | null)[]): (person: Person) => Face {
  const photos = useFileLinks(people.map((person) => person?.photoFileId ?? null));
  return ({ id, name, photoFileId }) => ({
    name,
    hue: hueOf(id),
    photo:
      photos.kind === 'ready' && photoFileId !== null ? photos.value.get(photoFileId) : undefined,
  });
}
