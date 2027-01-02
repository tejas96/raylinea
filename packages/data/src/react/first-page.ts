'use client';
import { type QueryClient, type QueryKey, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

/** Where a page carries the answers that the server read for it. */
const PLACE = '__raylinea_first';

interface Answer {
  readonly key: QueryKey;
  readonly data: unknown;
}

/** As a line of script: nothing in it can end the script, or be read as the end of a line. */
const asScript = (answers: readonly Answer[]) =>
  JSON.stringify(answers).replace(
    /[<>&\u2028\u2029]/g,
    (sign) => `\\u${sign.charCodeAt(0).toString(16).padStart(4, '0')}`,
  );

/**
 * On the server: what was read for this page since the last time it was asked, as a script that stands in
 * front of the part of the page that was drawn from it. `null` when there is nothing new.
 */
export function useFirstAnswers(): () => string | null {
  const client = useQueryClient();
  const [sent] = useState(() => new Set<string>());
  return () => {
    const fresh = client
      .getQueryCache()
      .getAll()
      .filter(({ queryHash, state }) => state.data !== undefined && !sent.has(queryHash));
    if (fresh.length === 0) return null;
    for (const { queryHash } of fresh) sent.add(queryHash);
    const answers = fresh.map(({ queryKey, state }) => ({ key: queryKey, data: state.data }));
    return `(self.${PLACE}??=[]).push(${asScript(answers)})`;
  };
}

type Carried = (readonly Answer[])[];
const carried = () => {
  const page = window as unknown as Record<typeof PLACE, Carried | undefined>;
  page[PLACE] ??= [];
  return page[PLACE];
};

/** In the browser: puts them where the hooks look, before anything is drawn. */
export function takeFirstAnswers(client: QueryClient): void {
  if (typeof window === 'undefined') return;
  const take = (answers: readonly Answer[]) => {
    for (const { key, data } of answers) client.setQueryData(key, data);
  };
  const all = carried();
  all.forEach(take);
  // What was slow on the server comes while the rest of the page is alive already.
  const before = all.push.bind(all);
  all.push = (...more) => {
    more.forEach(take);
    return before(...more);
  };
}

/** Nothing of a person stays there once it was taken. */
export function forgetFirstAnswers(): void {
  carried().length = 0;
}
