'use client';
import type { CatalogItemWire } from '@raylinea/contracts';
import { useAddCatalogItem } from '@raylinea/data/react';
import type { ComponentKind } from '@raylinea/domain';
import { type AddItemCaller, catalogAddItemWords, catalogItemFailuresOf } from '@raylinea/i18n';
import { useI18n } from '@raylinea/i18n/react';
import { CatalogItemForm } from '@raylinea/ui';

/**
 * The add sheet opened from Catalog settings on the web: `useAddCatalogItem` holds
 * the draft and the write, `catalogAddItemWords` words it, `CatalogItemForm` draws it as the 900px
 * panel. Mounted only while open, so each opening starts on a fresh form.
 */
export function AddItemPanel({
  priced,
  kind = 'panel',
  caller = 'settings',
  onClose,
  onAdded,
  onSpreadsheet,
}: {
  priced: boolean;
  /** The kind the form opens on; a picker opens it on the kind it is picking. */
  kind?: ComponentKind;
  /** Who opened it: Catalog settings, or a picker adding a missing item in its own flow. */
  caller?: AddItemCaller;
  onClose: () => void;
  onAdded: (item: CatalogItemWire) => void;
  onSpreadsheet: () => void;
}) {
  const { t } = useI18n();
  const add = useAddCatalogItem({ kind, priced, onAdded, onClose, onSpreadsheet });
  const { form } = add;
  const words = catalogAddItemWords(t, {
    kind: form.draft.kind,
    caller,
    schemes: form.schemes,
    priced,
    copiedFrom: add.copiedFrom,
  });
  const failures = catalogItemFailuresOf(t, add.failures);
  return <CatalogItemForm open words={words} failures={failures} priced={priced} {...form} />;
}
