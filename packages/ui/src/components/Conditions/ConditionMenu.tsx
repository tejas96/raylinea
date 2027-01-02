import { type Before, late } from '../../primitives/late';
import { QuestionToggle } from '../FilterBar/QuestionToggle';
import type { ConditionMenuProps } from './Conditions.types';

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
