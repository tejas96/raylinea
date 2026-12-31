'use client';
import { type StudioDocument, sameBesideWiring } from '@raylinea/domain';
import { useMemo, useState } from 'react';

/** `true` for plain data — no function anywhere in it — so its JSON is the whole of it. */
type Plain<T> = T extends string | number | boolean | bigint | null | undefined
  ? true
  : T extends (...args: never[]) => unknown
    ? false
    : T extends readonly (infer Item)[]
      ? Plain<Item>
      : T extends object
        ? false extends { [K in keyof T]-?: Plain<T[K]> }[keyof T]
          ? false
          : true
        : true;

/**
 * The same object while its data stays: a small value a builder makes anew on every move (a bar, a
 * pair of flags, the parts focus shows) keeps the first object of that data, so a part that
 * compares its props by identity is drawn again only when what it shows changed. Plain data only:
 * a function in it would be left out of the comparison and kept from an older render, which the
 * type refuses.
 */
export function useSameData<T>(
  value: T,
  // A function anywhere in the value asks for an argument nobody can give: the call does not build.
  ..._plain: Plain<T> extends true ? [] : [never]
): T {
  const key = JSON.stringify(value);
  // biome-ignore lint/correctness/useExhaustiveDependencies: the key is the value's whole data, so the first object with it stands for every later equal one
  return useMemo(() => value, [key]);
}

/**
 * The same object while each of its fields stays what it was: a view built anew on every render, some
 * of whose fields are acts. Every value of one type has the same fields, in the same order.
 */
export function useSameFields<T extends object>(value: T): T {
  // biome-ignore lint/correctness/useExhaustiveDependencies: the fields are the whole of the value
  return useMemo(() => value, Object.values(value));
}

/** The two are one design but for what a person changed of its BOM, or said of its losses. */
export const sameBesideBom = (one: StudioDocument, other: StudioDocument): boolean =>
  [...new Set([...Object.keys(one), ...Object.keys(other)])].every(
    (key) =>
      key === 'bom' ||
      key === 'energy' ||
      one[key as keyof StudioDocument] === other[key as keyof StudioDocument],
  );

/**
 * The design, the same object while only what a person changed of its BOM or said of its losses changes: what
 * is drawn reads neither.
 */
export function useBesideBom(document: StudioDocument | null): StudioDocument | null {
  const [steady, setSteady] = useState(document);
  const same = document !== null && steady !== null && sameBesideBom(document, steady);
  if (!same && steady !== document) setSteady(document);
  return same ? steady : document;
}

/**
 * The design, the same object while only its strings and its cables change: the house and its panels read
 * neither, so a press in the Wiring step builds none of them again.
 */
export function useBesideWiring(document: StudioDocument | null): StudioDocument | null {
  const [steady, setSteady] = useState(document);
  const same = document !== null && steady !== null && sameBesideWiring(steady, document);
  if (!same && steady !== document) setSteady(document);
  return same ? steady : document;
}
