'use client';

import { ConfirmDialog } from '../ConfirmDialog';
import { SidePanel, useSidePanelWide } from '../SidePanel';
import type { CatalogItemFormProps } from './CatalogItemForm.types';
import { ItemFormBody } from './ItemFormBody';
import { ItemFormFoot } from './ItemFormFoot';
import './CatalogItemForm.css';

/** The add form in a side panel; any way out of a form with something in it asks over it first. */
export function CatalogItemForm(props: CatalogItemFormProps) {
  const { words } = props;
  const wide = useSidePanelWide();
  return (
    <>
      <SidePanel
        open={props.open}
        onClose={props.onCancel}
        closeLabel={words.close}
        overline={words.overline === '' ? undefined : words.overline}
        title={words.title}
        footer={<ItemFormFoot props={props} wide={wide} />}
      >
        <ItemFormBody props={props} wide={wide} />
      </SidePanel>
      <ConfirmDialog
        open={props.open && props.confirmingDiscard}
        title={words.discard.title}
        lead={words.discard.lead}
        body={words.discard.body}
        confirm={words.discard.discard}
        cancel={words.discard.keep}
        onConfirm={props.onDiscard}
        onCancel={props.onKeep}
      />
    </>
  );
}
