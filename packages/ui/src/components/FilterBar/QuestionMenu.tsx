import { type Before, late } from '../../primitives/late';
import { Question, type QuestionMenuProps } from './Question';

const QuestionBefore: Before<QuestionMenuProps> = ({ hold, start, ...question }) => (
  <Question
    {...question}
    opener={{ ref: hold, 'aria-haspopup': 'menu', 'aria-expanded': false, onClick: start }}
  />
);

export const QuestionMenu = late<QuestionMenuProps>(
  () => import('./OpenedQuestion').then((file) => file.OpenedQuestion),
  QuestionBefore,
);
