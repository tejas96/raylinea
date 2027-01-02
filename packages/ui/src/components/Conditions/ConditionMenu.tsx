import type { TranslatedText } from '@raylinea/contracts';
import { type Before, late } from '../../primitives/late';
import { QuestionToggle } from '../FilterBar/QuestionToggle';
import type { ConditionsProps } from './Conditions.types';

export interface ConditionMenuProps extends ConditionsProps {
  readonly question: TranslatedText;
  /** What is asked already, in words. */
  readonly answer: string | null;
  /** The column that it opens on, with no way back to the others. */
  readonly only?: string;
}

const MenuBefore: Before<ConditionMenuProps> = ({ hold, start, question, answer }) => (
  <QuestionToggle
    ref={hold}
    aria-haspopup="dialog"
    aria-expanded={false}
    onClick={start}
    question={question}
    answer={answer}
  />
);

export const ConditionMenu = late<ConditionMenuProps>(
  () => import('./OpenedConditions').then((file) => file.OpenedConditions),
  MenuBefore,
);
