import type { TranslatedText } from '@raylinea/contracts';
import type { ReactNode } from 'react';
import { Text } from '../../primitives/Text';
import { cn } from '../../shadcn/cn';

export interface SavedFootProps {
  /** Whether all is saved; none while `children` say why it is not. */
  readonly said?: TranslatedText;
  /** `danger`: something typed is wrong, so it waits. */
  readonly tone: 'quiet' | 'danger';
  /** In the foot of a panel: that stays in view by itself and has its own line. */
  readonly isOver?: boolean;
  readonly children?: ReactNode;
}

/**
 * The end of a form that saves while a person types. It stays in view on the longest page: with no save
 * button, this line is all that says that nothing is lost.
 */
export function SavedFoot({ said, tone, isOver = false, children }: SavedFootProps) {
  return (
    <div data-foot="" className={isOver ? undefined : 'sticky bottom-0 z-bar bg-card'}>
      <div
        className={cn(
          'flex flex-col gap-3',
          !isOver && 'border-0 border-t border-solid border-border py-3',
        )}
      >
        <div aria-live="polite" className="empty:hidden">
          {said === undefined ? null : (
            <Text color={tone === 'danger' ? 'danger' : 'secondary'}>{said}</Text>
          )}
        </div>
        {children}
      </div>
    </div>
  );
}
