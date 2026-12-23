import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import { View } from 'react-native';
import { DetailPanel } from '../DetailPanel/DetailPanel.native';
import { Modal } from '../Modal/Modal.native';
import { Sheet } from '../Sheet/Sheet.native';
import { SheetActions } from '../Sheet/SheetActions.native';

import type { EditorSurfaceProps } from './EditorSurface.types';
import {
  isDecision,
  isPanel,
  modalFormProps,
  PANEL_ABOVE,
  panelFormProps,
  resolveForForm,
  sheetFormProps,
} from './editor-form-props';
import { ModalStateBody } from './ModalStateBody.native';
import { PROBE_STYLE, useEditorForm, useLayerWidth } from './use-editor-form.native';

type NativeEditorSurfaceProps = EditorSurfaceProps & {
  style?: StyleProp<ViewStyle>;
};

/**
 * The one sheet grammar, PERFORMED instead of described: a sheet on mobile, a side panel on
 * desktop — sheets, not pages. Every editor in the product mounts this instead of picking a form.
 *
 * **The measurement is the layer's own width, never a hardcoded phone assumption.** A tablet in
 * landscape crosses 720 and gets the panel; a phone never does. Under `inset` a zero-height probe
 * measures the ancestor instead, so a device frame inside a specimen gets the sheet.
 *
 * **A decision takes the same switch with a different desktop form.** `desktop="modal"` renders a
 * centred `Modal` above the breakpoint and the same `Sheet` below it. `modal={false}` is not
 * honoured there.
 */
export function EditorSurface(props: NativeEditorSurfaceProps) {
  const {
    open = false,
    panelAbove = PANEL_ABOVE,
    children,
    desktop = 'panel',
    meta = null,
    inset = false,
    sheetProps = {},
    panelProps = {},
    modalProps = {},
    style,
  } = props;

  const { onLayout, width: layerWidth } = useLayerWidth(inset);
  /* Only `inset` needs a real probe: without it the layer IS the Portal host, whose width is the
     window's. Rendering the probe unconditionally would add a zero-height View to every screen. */
  const probe = inset ? <View onLayout={onLayout} style={PROBE_STYLE} /> : null;
  const panel = isPanel(layerWidth, panelAbove);
  const body: ReactNode = resolveForForm(children, panel, layerWidth);
  const metaRow: ReactNode = resolveForForm(meta, panel, layerWidth);

  if (!open || panel === null) {
    return probe;
  }

  /* A DECISION'S DESKTOP FORM IS CENTRED, NOT AN EDGE DRAWER. Modal is modal by definition, so
     `modal={false}` is not honoured here. `tone`, `icon` and `size` ride `modalProps`. */
  if (isDecision(panel, desktop)) {
    return (
      <>
        {probe}
        <Modal {...modalFormProps(props)} style={style} {...modalProps}>
          {props.read === undefined ? body : <ModalStateBody props={props}>{body}</ModalStateBody>}
        </Modal>
      </>
    );
  }

  if (panel) {
    return (
      <>
        {probe}
        <DetailPanel {...panelFormProps(props, metaRow)} style={style} {...panelProps}>
          {body}
        </DetailPanel>
      </>
    );
  }

  return (
    <>
      {probe}
      <Sheet {...sheetFormProps(props, metaRow)} style={style} {...sheetProps}>
        {body}
      </Sheet>
    </>
  );
}

/** `SheetActions` under the family name — the footer row, stacking below 320dp of its own width. */
EditorSurface.Actions = SheetActions;
EditorSurface.useEditorForm = useEditorForm;
