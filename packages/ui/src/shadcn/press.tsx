import {
  Button as AnimatedButton,
  type ButtonProps as AnimatedButtonProps,
} from '@animate-ui/react/primitives/buttons/button';
import { useShouldReduceMotion } from '@animate-ui/react/utils/motion';
import { PRESS } from '@raylinea/theme';
import type { ReactNode } from 'react';
import type { PressableSink } from '../primitives/Pressable/Pressable.types';

const SINK: Record<PressableSink, number> = { control: PRESS.scale, icon: PRESS.iconScale };

/** What `Press` decides for itself, so no caller moves a press another way. */
type Decided = 'asChild' | 'initial' | 'whileHover' | 'whileTap' | 'hoverScale' | 'tapScale';

export type PressProps = Omit<
  Extract<AnimatedButtonProps, { asChild?: false }>,
  Decided | 'children'
> & {
  children?: ReactNode;
  /** An `icon` is smaller, so it sinks further. */
  sink?: PressableSink;
};

/** Off, at work, or the opener of a layer, which is placed by measuring it. */
const staysStill = (props: PressProps): boolean =>
  props.disabled === true ||
  props['aria-disabled'] === true ||
  props['aria-busy'] === true ||
  props['aria-expanded'] !== undefined;

/**
 * Animate UI's button: a press sinks it and it springs back. It is given `scale`, which leaves no
 * transform at rest. The library's own resting `scale(1)` would make every button the box its fixed
 * children are placed by, and a name tip (`Tip`) is one.
 */
export function Press({ sink = 'control', ...props }: PressProps) {
  const calm = useShouldReduceMotion();
  return (
    <AnimatedButton
      type="button"
      {...props}
      initial={undefined}
      whileHover={undefined}
      whileTap={calm || staysStill(props) ? undefined : { scale: SINK[sink] }}
    />
  );
}
