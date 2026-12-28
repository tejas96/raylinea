'use client';
import type { CatalogItemWire } from '@raylinea/contracts';
import { useAddCatalogItem } from '@raylinea/data/react';
import type { ComponentKind } from '@raylinea/domain';
import { type AddItemCaller, catalogAddItemWords, catalogItemFailuresOf } from '@raylinea/i18n';
import { useI18n } from '@raylinea/i18n/react';
import { CatalogItemForm } from '@raylinea/ui';

/**
 * The add form a studio picker opens for a missing item: `useAddCatalogItem` holds
 * the draft and the write, `catalogAddItemWords` words it, `CatalogItemForm` draws it in a side
 * panel. It stays mounted until it has moved away; an opening after that starts on a fresh form.
 */
export function AddItemPanel({
  priced,
  kind,
  caller,
  onClose,
  onAdded,
  onSpreadsheet,
}: {
  priced: boolean;
  /** The kind the picker is picking. */
  kind: ComponentKind;
  caller: AddItemCaller;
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
