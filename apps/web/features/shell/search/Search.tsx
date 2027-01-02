'use client';
import { SearchPalette } from '@raylinea/ui';
import { useState } from 'react';
import { addressOf, useGo } from '../../shared';
import { type SearchLocal, useFound } from './use-found';
import { usePageFinds } from './use-page-finds';

interface SearchProps extends SearchLocal {
  readonly open: boolean;
  readonly onClose: () => void;
}

/** One box for every page, every act and every record. */
export function Search({ open, onClose, pages, ...others }: SearchProps) {
  const local = { ...others, pages: usePageFinds(pages) };
  const go = useGo();
  const [typed, setTyped] = useState('');
  const found = useFound(typed, local);
  const close = () => {
    onClose();
    setTyped('');
  };
  return (
    <SearchPalette
      open={open}
      onClose={close}
      query={typed}
      onQuery={setTyped}
      found={found}
      onPick={({ key }) => {
        close();
        const own = [...local.pages, ...local.acts, ...local.questions].find(
          (each) => each.key === key,
        );
        if (own !== undefined) own.act();
        const [kind = '', id = ''] = key.split(':');
        const address = own === undefined ? addressOf(kind, id) : null;
        if (address !== null) go(address);
      }}
    />
  );
}
