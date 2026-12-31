/**
 * DesignDrawing — the shared prop contract.
 *
 * PRINT SURFACE — the web draws and prints it; a phone never produces the artefact. There is deliberately no
 * `DesignDrawing.native.tsx`: one drawing is one sheet of paper, which has no React Native equivalent. The phone
 * app shows the studio, and its drawings in it, in its web view. This file stays platform-neutral because both
 * tsconfig projects compile it.
 */
import type { TranslatedText } from '@raylinea/contracts';
import type { DrawnSheet } from '@raylinea/domain';

export interface DesignDrawingProps {
  /** As the domain's `drawingsFramed` made it: its words are in the papers' one language. */
  readonly sheet: DrawnSheet;
  /** What a screen reader calls it; `null` where its name stands beside it. */
  readonly label: TranslatedText | null;
  /** The company's logo; `null` until its picture is there and where it has none: its first letters stand there. */
  readonly logoUrl: string | null;
  /** The pictures of the 3D by the names that its rooms ask for; one that is not here leaves its room empty. */
  readonly pictures?: Readonly<Record<string, string>> | undefined;
}
