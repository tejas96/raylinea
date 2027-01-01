'use client';
import { opensSettingsRow } from '@raylinea/domain';
import { useState } from 'react';
import { type CatalogFacts, useCatalogFacts } from './use-catalog-items';
import { useRights } from './use-rights';

/** Catalog settings' two panels: *Items*, the resolved catalog, and *Rates*, the price book. */
export type CatalogPanel = 'items' | 'rates';

/**
 * Catalog settings as both screens draw it, assembled once: the
 * page's facts and which panel is shown. Each panel assembles its own part, so it starts afresh
 * each time it is shown.
 */
export interface CatalogSettingsScreen {
  /** The person's presets open the Catalog row, or they are in the separate studio, where a viewer reads the items; the web answers not found without. */
  readonly allowed: boolean;
  readonly facts: CatalogFacts;
  readonly panel: CatalogPanel;
  /** Nothing to switch between: a page that did not load is its error alone (s-error-load), and who sees no prices has no *Rates*. */
  readonly switchable: boolean;
  /** The *Items* figure once the page's facts are in; none while they are out or failed. */
  readonly itemsCount: number | undefined;
  /** Takes a switch's value: anything but *Rates* shows *Items*. */
  choosePanel(value: string): void;
}

export function useCatalogSettingsScreen(): CatalogSettingsScreen {
  const rights = useRights();
  const facts = useCatalogFacts();
  const [panel, setPanel] = useState<CatalogPanel>('items');
  return {
    allowed: facts.inStudio || opensSettingsRow(rights, 'catalog'),
    facts,
    panel,
    switchable: facts.seesPrices && facts.read.kind !== 'failed',
    itemsCount: facts.read.kind === 'ready' ? facts.allCount : undefined,
    choosePanel: (value) => setPanel(value === 'rates' ? 'rates' : 'items'),
  };
}
