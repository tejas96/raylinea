'use client';
import { may, mayFully } from '@raylinea/domain';
import { useMemo } from 'react';
import type { PanelsScreen } from './panels-screen-view';
import { useRights } from './use-rights';

/** What the reader's role allows of the catalog from here: a panel of their own added, and its price. */
export function usePanelRights(editable: boolean): PanelsScreen['rights'] {
  const rights = useRights();
  return useMemo(() => {
    const prices = mayFully(rights, 'onboarding.manage_catalog');
    return {
      adds: editable && (prices || may(rights, 'onboarding.add_own_catalog_items')),
      prices,
    };
  }, [rights, editable]);
}
