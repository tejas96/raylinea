import { type Before, late } from '../../primitives/late';
import { AskButton } from './AskButton';
import type { ExplainerProps } from './Explainer.types';

const ExplainerBefore: Before<ExplainerProps> = ({ label, inset = false, hold, start }) => (
  <AskButton
    inset={inset}
    opener={{
      ref: hold,
      'aria-label': label,
      'aria-haspopup': 'dialog',
      'aria-expanded': false,
      onClick: start,
    }}
  />
);

/**
 * The ask: a press opens it, and a mouse that rests on it. It holds back nothing on the page, and it
 * opens on its first page each time.
 */
export const Explainer = late<ExplainerProps>(
  () => import('./OpenedExplainer').then((file) => file.OpenedExplainer),
  ExplainerBefore,
);
