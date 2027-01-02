import type { TranslatedText } from '@raylinea/contracts';
import type { ReactElement, ReactNode } from 'react';
import type { OpenerProps } from '../../shadcn/opener';

export interface TipProps {
  /** The name of a control that draws no word: its spoken name already, so a screen reader has it. */
  name?: TranslatedText;
  /** Why the control is off. It takes the name's place, and the control is described by it. */
  reason?: TranslatedText;
  /** What the control has of its own, or what another layer adds to it; `children` gets it back. */
  opener?: OpenerProps;
  children: (opener: OpenerProps) => ReactElement;
}

export interface PointTipProps {
  readonly open: boolean;
  /** What it points at. The caller opens it there; a screen reader has the words already. */
  readonly at: Element | null | undefined;
  readonly className?: string;
  readonly children: ReactNode;
}
