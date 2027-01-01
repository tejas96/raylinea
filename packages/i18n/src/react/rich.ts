'use client';
import { createElement, Fragment, type ReactNode, useCallback } from 'react';
import type { RichWords } from '../made/words';
import type { RichWordName } from '../translator';
import { useReader } from './provider';

type Wrap = (words: ReactNode) => ReactNode;
type RichValues<Values> = {
  [Name in keyof Values]: Values[Name] extends 'tag' ? Wrap : Values[Name];
};

/** The parts as children of one element, so none needs a key. */
const lineOf = (parts: readonly ReactNode[]): ReactNode => createElement(Fragment, null, ...parts);

/** Words with bold or a link in them: `rich('terms.read', { link: (words) => <a href="…">{words}</a> })`. */
export function useRich(): <Name extends RichWordName>(
  name: Name,
  values: RichValues<RichWords[Name]>,
) => ReactNode {
  const { rich } = useReader();
  return useCallback(
    (name, values) => {
      const given = Object.entries(values).map(([key, value]) => [
        key,
        typeof value === 'function'
          ? (words: readonly ReactNode[]) => (value as Wrap)(lineOf(words))
          : value,
      ]);
      return lineOf(rich<typeof name, ReactNode>(name, Object.fromEntries(given)));
    },
    [rich],
  );
}
