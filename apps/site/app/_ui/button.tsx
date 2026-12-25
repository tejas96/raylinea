'use client';

import {
  Button as AnimatedButton,
  type ButtonProps as AnimatedButtonProps,
} from '@animate-ui/react/primitives/buttons/button';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from 'cn';

const buttonVariants = cva(
  "inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-md font-medium whitespace-nowrap transition-colors duration-(--feedback) select-none disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-5",
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground',
        ghost: 'text-foreground',
      },
      size: {
        default: 'h-control px-4 text-sm',
        large: 'h-target px-5 text-[15px]',
        icon: 'size-target',
      },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  },
);

type ButtonProps = Extract<AnimatedButtonProps, { asChild?: false }> &
  VariantProps<typeof buttonVariants>;

export function Button({ className, variant, size, type = 'button', ...props }: ButtonProps) {
  return (
    <AnimatedButton
      type={type}
      hoverScale={1.02}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  );
}
