import { mergeProps } from '@base-ui/react/merge-props';
import { type ComponentPropsWithRef, type Ref, useCallback } from 'react';

/** Motion's button has its own of these, and whether it is off is the button's to say. */
type ButtonsOwn =
  | 'onAnimationStart'
  | 'onDrag'
  | 'onDragEnd'
  | 'onDragStart'
  | 'style'
  | 'disabled';

/**
 * What a layer (a menu, a popover, a tip) adds to the button that opens it: its handlers, its state
 * and its ref. The layer hands them over; a screen never writes them.
 */
export type OpenerProps = Omit<ComponentPropsWithRef<'button'>, ButtonsOwn>;

/** Two layers' props on one button: every handler of both runs. The ref is the second's. */
export function joinOpeners(
  first: Omit<OpenerProps, 'ref'>,
  second: OpenerProps | undefined,
): OpenerProps {
  return second === undefined ? first : mergeProps<'button'>(first, second);
}

/** One ref for an element two parts hold; it changes only when one of the two does. */
export function useJoinedRef<Node>(mine: Ref<Node> | undefined, theirs: Ref<Node> | undefined) {
  return useCallback(
    (node: Node | null) => {
      for (const ref of [mine, theirs]) {
        if (typeof ref === 'function') ref(node);
        else if (ref) ref.current = node;
      }
    },
    [mine, theirs],
  );
}
