'use client';
import { SearchPalette } from '@raylinea/ui';
import { useState } from 'react';
import { useGo } from '../../shared';
import { addressOf } from '../menu/records';
import { type SearchLocal, useFound } from './use-found';

interface SearchProps extends SearchLocal {
  readonly open: boolean;
  readonly onClose: () => void;
}

/** One box for every page, every act and every record. */
export function Search({ open, onClose, pages, acts }: SearchProps) {
  const go = useGo();
  const [typed, setTyped] = useState('');
  const found = useFound(typed, { pages, acts });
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
        const own = [...pages, ...acts].find((each) => each.key === key);
        if (own !== undefined) own.act();
        const [kind = '', id = ''] = key.split(':');
        const address = own === undefined ? addressOf(kind, id) : null;
        if (address !== null) go(address);
      }}
    />
  );
}
