import {
  Button as AnimatedButton,
  type ButtonProps as AnimatedButtonProps,
} from '@animate-ui/react/primitives/buttons/button';
import { useShouldReduceMotion } from '@animate-ui/react/utils/motion';
import { PRESS } from '@raylinea/theme';
import type { ComponentProps, ReactNode } from 'react';

/** How far a press sinks: a worded control, or an icon, which is smaller and so sinks further. */
const SINK = { control: PRESS.scale, icon: PRESS.iconScale } as const;

type Sink = keyof typeof SINK;

/**
 * A press sinks the control and it springs back. It is given `scale`, which leaves no transform at
 * rest. The library's own resting `scale(1)` would make every button the box its fixed children are
 * placed by, and a name tip (`Tip`) is one.
 */
function useSink(sink: Sink, still: boolean) {
  const calm = useShouldReduceMotion();
  return {
    initial: undefined,
    whileHover: undefined,
    whileTap: still || calm ? undefined : { scale: SINK[sink] },
  };
}

export type PressProps = Omit<
  Extract<AnimatedButtonProps, { asChild?: false }>,
  'asChild' | 'children'
> & {
  children?: ReactNode;
  sink?: Sink;
  /** Does not sink: it is off, or it opens a layer that is placed by measuring it. */
  still?: boolean;
};

/** Animate UI's button. */
export function Press({ sink = 'control', still = false, ...props }: PressProps) {
  return <AnimatedButton type="button" {...useSink(sink, still)} {...props} />;
}

/** A link that moves as a button does. */
export function PressLink({
  sink = 'control',
  children,
  ...props
}: ComponentProps<'a'> & { sink?: Sink }) {
  return (
    <AnimatedButton asChild {...useSink(sink, false)}>
      <a {...props}>{children}</a>
    </AnimatedButton>
  );
}
