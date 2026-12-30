/**
 * DrawingsPrint — the shared prop contract.
 *
 * PRINT SURFACE — the web prints it; a phone never produces the artefact. There is deliberately no
 * `DrawingsPrint.native.tsx`: `@page` and one-sheet-one-page have no React Native equivalent. This file stays
 * platform-neutral because both tsconfig projects compile it.
 */
import type { TranslatedText } from '@raylinea/contracts';
import type { DrawnSheet } from '@raylinea/domain';
import type { DesignDrawingProps } from '../DesignDrawing/DesignDrawing.types';

export interface DrawingsPrintProps extends Pick<DesignDrawingProps, 'logoUrl' | 'pictures'> {
  readonly sheets: readonly DrawnSheet[];
  /** What a screen reader calls a sheet. */
  readonly nameOf: (sheet: DrawnSheet) => TranslatedText;
}
