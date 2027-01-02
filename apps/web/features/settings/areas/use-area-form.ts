'use client';
import type { Territory } from '@raylinea/contracts';
import { useAreaActs } from '@raylinea/data/react';
import type { Place, PlaceKind } from '@raylinea/domain';
import type { ComboboxOption } from '@raylinea/ui';
import { useState } from 'react';
import { useRegions } from '../../shared';

/** The parts of an address that are typed as a list of names or of first signs. */
export const TYPED_KINDS = ['district', 'city', 'postCode'] as const;
type TypedKind = (typeof TYPED_KINDS)[number];

interface Typed {
  readonly name?: string;
  readonly regions?: readonly ComboboxOption[];
  readonly lists?: Readonly<Partial<Record<TypedKind, string>>>;
  readonly members?: readonly ComboboxOption[];
}

/** People write a list with commas, with lines or both. */
const wordsIn = (text: string) => [
  ...new Set(
    text
      .split(/[,;\n]/u)
      .map((word) => word.trim())
      .filter((word) => word !== ''),
  ),
];
const placesOf = (kind: PlaceKind, values: readonly string[]): Place[] =>
  values.map((value) => ({ kind, value }));
const NO_AREA: Pick<Territory, 'name' | 'places' | 'members'> = {
  name: '',
  places: [],
  members: [],
};

/** What stands in the form of an area, kept or typed, and the one act that sends it. */
export function useAreaForm(area: Territory | null, onClose: () => void) {
  const regions = useRegions();
  const { add, change } = useAreaActs();
  const [typed, setTyped] = useState<Typed>({});
  const [isAsked, setAsked] = useState(false);
  const act = area === null ? add : change;
  const kept = area ?? NO_AREA;
  const valuesOf = (kind: PlaceKind) =>
    kept.places.filter((each) => each.kind === kind).map(({ value }) => value);
  const value = {
    name: typed.name ?? kept.name,
    regions:
      typed.regions ??
      valuesOf('region').map((code) => ({ value: code, label: regions.nameOf(code) })),
    listOf: (kind: TypedKind) => typed.lists?.[kind] ?? valuesOf(kind).join(', '),
    members: typed.members ?? kept.members.map(({ id, name }) => ({ value: id, label: name })),
  };
  const places = [
    ...placesOf(
      'region',
      value.regions.map(({ value: code }) => code),
    ),
    ...TYPED_KINDS.flatMap((kind) => placesOf(kind, wordsIn(value.listOf(kind)))),
  ];
  const isNameMissing = value.name.trim() === '';
  const close = () => {
    setTyped({});
    setAsked(false);
    act.clear();
    onClose();
  };
  return {
    value,
    regions: regions.options,
    set: (part: Omit<Typed, 'lists'>) => setTyped((now) => ({ ...now, ...part })),
    setList: (kind: TypedKind, text: string) =>
      setTyped((now) => ({ ...now, lists: { ...now.lists, [kind]: text } })),
    isDirty: Object.keys(typed).length > 0,
    isOut: act.pending,
    failure: act.failure,
    isNameAsked: isAsked && isNameMissing,
    isPlaceAsked: isAsked && places.length === 0,
    close,
    send: async () => {
      setAsked(true);
      if (isNameMissing || places.length === 0) return;
      const sent = {
        name: value.name.trim(),
        places,
        memberIds: value.members.map(({ value: id }) => id),
      };
      const answer =
        area === null
          ? await add.run(sent)
          : await change.run({ id: area.id, version: area.version, ...sent });
      if (answer.kind === 'done') close();
    },
  };
}
